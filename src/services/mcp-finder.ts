/**
 * MCP Finder - Search Result Aggregator
 *
 * Orchestrates parallel searches across npm, GitHub, and local sources,
 * merges results, removes duplicates, applies fuzzy matching, and returns
 * top results sorted by relevance.
 *
 * This is the main entry point for MCP search functionality.
 *
 * @module mcp-finder
 */

import { MCPSearchResult } from '../types/mcp-search.js';
import { fuzzySearch } from './fuzzy-search.js';
import { createNpmRegistryService, NpmRegistryConfig } from './npm-registry.js';
import { searchGitHub } from './github-search.js';
import { scanLocalMCPs, ScanOptions } from './local-scanner.js';
import {
  withRetry,
  wrapError,
  AllSourcesFailedError,
  ErrorLogger,
  defaultErrorLogger,
  RetryConfig,
} from '../utils/error-handler.js';
import { Cache, CacheConfig, getGlobalCache } from './cache.js';
import {
  validateQuery,
  // validateQueryStrict, // Unused - for strict mode validation
  // ValidationLogger, // Unused - for custom logging
  // QueryValidationOptions, // Unused - for custom validation options
} from '../utils/input-validator.js';

/**
 * Configuration for MCP Finder
 */
export interface MCPFinderConfig {
  /** npm registry configuration */
  npm?: Partial<NpmRegistryConfig>;
  /** GitHub API token for authentication (optional) */
  githubToken?: string;
  /** Local scan options */
  local?: ScanOptions;
  /** Maximum number of results to return (default: 5) */
  maxResults?: number;
  /** Enable verbose logging */
  verbose?: boolean;
  /** Custom logger function */
  logger?: (message: string) => void;
  /** Include GitHub search (default: true) */
  includeGitHub?: boolean;
  /** Include npm search (default: true) */
  includeNpm?: boolean;
  /** Include local scan (default: true) */
  includeLocal?: boolean;
  /** Error logger for handling errors */
  errorLogger?: ErrorLogger;
  /** Retry configuration for failed requests */
  retry?: RetryConfig;
  /** Fallback to local search if online sources fail (default: true) */
  fallbackToLocal?: boolean;
  /** Cache configuration */
  cache?: CacheConfig;
  /** Enable caching (default: true) */
  enableCache?: boolean;
}

/**
 * Result from a single search source
 */
interface SourceSearchResult {
  source: 'npm' | 'github' | 'local';
  status: 'fulfilled' | 'rejected';
  results?: MCPSearchResult[];
  error?: string;
}

/**
 * Normalize MCP name for deduplication
 *
 * Handles common name variations like:
 * - @scope/package vs package
 * - mcp-server-name vs server-name vs name
 *
 * @param name - MCP name to normalize
 * @returns Normalized name for comparison
 */
function normalizeMCPName(name: string): string {
  let normalized = name.toLowerCase().trim();

  // Remove scope prefix (@scope/)
  normalized = normalized.replace(/^@[^/]+\//, '');

  // Remove common prefixes
  normalized = normalized.replace(/^mcp-server-/, '');
  normalized = normalized.replace(/^mcp-/, '');
  normalized = normalized.replace(/^server-/, '');

  return normalized;
}

/**
 * Deduplicate MCPs by name, preferring local installations
 *
 * When multiple MCPs have the same normalized name:
 * 1. Prefer local installations over remote
 * 2. For remote MCPs, prefer npm over GitHub
 * 3. Keep the one with the most metadata
 *
 * @param mcps - Array of MCPs to deduplicate
 * @returns Deduplicated array of MCPs
 */
function deduplicateMCPs(mcps: MCPSearchResult[]): MCPSearchResult[] {
  const mcpMap = new Map<string, MCPSearchResult>();

  for (const mcp of mcps) {
    const normalizedName = normalizeMCPName(mcp.name);
    const existing = mcpMap.get(normalizedName);

    if (!existing) {
      mcpMap.set(normalizedName, mcp);
      continue;
    }

    // Prioritization logic:
    // 1. Local installations always win
    if (mcp.installed && !existing.installed) {
      mcpMap.set(normalizedName, mcp);
      continue;
    }

    // 2. Keep existing if it's installed and new one isn't
    if (existing.installed && !mcp.installed) {
      continue;
    }

    // 3. Both installed or both not installed - prefer npm over GitHub
    if (mcp.source === 'npm' && existing.source === 'github') {
      mcpMap.set(normalizedName, mcp);
      continue;
    }

    // 4. Keep existing npm over new GitHub
    if (existing.source === 'npm' && mcp.source === 'github') {
      continue;
    }

    // 5. Same source or GitHub vs GitHub - keep the one with more metadata
    const mcpMetadataCount = mcp.metadata
      ? Object.values(mcp.metadata).filter((v) => v !== undefined).length
      : 0;
    const existingMetadataCount = existing.metadata
      ? Object.values(existing.metadata).filter((v) => v !== undefined).length
      : 0;

    if (mcpMetadataCount > existingMetadataCount) {
      mcpMap.set(normalizedName, mcp);
    }
  }

  return Array.from(mcpMap.values());
}

/**
 * Merge results from all sources and mark local installations
 *
 * @param sourceResults - Results from each search source
 * @returns Merged and deduplicated results
 */
function mergeResults(sourceResults: SourceSearchResult[]): MCPSearchResult[] {
  // Collect all results from successful searches
  const allResults: MCPSearchResult[] = [];

  for (const sourceResult of sourceResults) {
    if (sourceResult.status === 'fulfilled' && sourceResult.results) {
      allResults.push(...sourceResult.results);
    }
  }

  // Get local MCPs for cross-referencing
  const localMCPs = allResults.filter((mcp) => mcp.source === 'local');
  const localMCPNames = new Set(
    localMCPs.map((mcp) => normalizeMCPName(mcp.name))
  );

  // Mark remote MCPs as installed if they exist locally
  const enrichedResults = allResults.map((mcp) => {
    if (mcp.source !== 'local' && localMCPNames.has(normalizeMCPName(mcp.name))) {
      const localMCP = localMCPs.find(
        (local) => normalizeMCPName(local.name) === normalizeMCPName(mcp.name)
      );
      return {
        ...mcp,
        installed: true,
        installPath: localMCP?.installPath,
      };
    }
    return mcp;
  });

  // Deduplicate by normalized name
  return deduplicateMCPs(enrichedResults);
}

/**
 * Search for MCP packages across all sources
 *
 * Executes parallel searches across npm, GitHub, and local file system,
 * merges results, removes duplicates, applies fuzzy matching to the merged
 * results, and returns top N sorted by relevance.
 *
 * Features:
 * - Parallel execution using Promise.allSettled (no single point of failure)
 * - Exponential backoff retry for transient failures (max 3 attempts)
 * - Graceful handling of partial failures (continues if some sources fail)
 * - Automatic fallback to local search if all online sources fail
 * - Deduplication by normalized name with preference for local installations
 * - Fuzzy matching on merged results for better relevance
 * - Source information included for each result
 * - Comprehensive error logging and user-friendly error messages
 *
 * @param query - Search query string
 * @param config - Finder configuration options
 * @returns Promise resolving to array of top N matching MCPs
 *
 * @example
 * ```typescript
 * // Basic search
 * const results = await findMCPs('filesystem');
 * console.log(`Found ${results.length} MCPs`);
 * results.forEach(mcp => {
 *   console.log(`${mcp.name} (${mcp.source}) - ${mcp.installed ? 'Installed' : 'Not installed'}`);
 * });
 *
 * // Search with custom configuration
 * const results = await findMCPs('github', {
 *   maxResults: 10,
 *   verbose: true,
 *   githubToken: process.env.GITHUB_TOKEN,
 *   includeGitHub: true,
 *   includeNpm: true,
 *   includeLocal: true
 * });
 *
 * // Search with selective sources
 * const localOnly = await findMCPs('slack', {
 *   includeGitHub: false,
 *   includeNpm: false,
 *   includeLocal: true
 * });
 * ```
 */
export async function findMCPs(
  query: string,
  config: MCPFinderConfig = {}
): Promise<MCPSearchResult[]> {
  const {
    npm: npmConfig,
    githubToken,
    local: localConfig,
    maxResults = 5,
    verbose = false,
    logger = console.log,
    includeGitHub = true,
    includeNpm = true,
    includeLocal = true,
    errorLogger = defaultErrorLogger,
    retry: retryConfig,
    fallbackToLocal = true,
    cache: cacheConfig,
    enableCache = true,
  } = config;

  // Validate and sanitize query
  const validationResult = validateQuery(query, {
    minLength: 1,
    maxLength: 100,
    allowSpecialChars: true,
    strict: false,
  });

  if (!validationResult.valid) {
    throw new Error(validationResult.error || 'Invalid search query');
  }

  const trimmedQuery = validationResult.sanitized!;

  // Initialize cache
  const cache = enableCache ? getGlobalCache(cacheConfig) : null;
  const cacheKey = cache ? Cache.generateKey(trimmedQuery) : '';

  // Check cache first
  if (cache && enableCache) {
    const cachedResults = cache.get(cacheKey);
    if (cachedResults) {
      if (verbose) {
        logger(`\n💾 Cache hit! Returning cached results for "${trimmedQuery}"`);
        const stats = cache.getStats();
        logger(`   Cache stats: ${stats.hits} hits, ${stats.misses} misses (${stats.hitRate}% hit rate)`);
      }
      return cachedResults;
    }

    if (verbose) {
      logger(`\n💾 Cache miss for "${trimmedQuery}"`);
    }
  }

  if (verbose) {
    logger(`\n🔍 Searching for MCPs matching: "${trimmedQuery}"`);
    logger(`Sources: ${[
      includeNpm && 'npm',
      includeGitHub && 'GitHub',
      includeLocal && 'local',
    ].filter(Boolean).join(', ')}`);
  }

  // Create array of search promises
  const searchPromises: Promise<MCPSearchResult[]>[] = [];
  const sourceNames: Array<'npm' | 'github' | 'local'> = [];

  // npm search with retry
  if (includeNpm) {
    sourceNames.push('npm');
    searchPromises.push(
      (async () => {
        if (verbose) {
          logger('  Searching npm registry...');
        }
        try {
          return await withRetry(
            async () => {
              const npmService = createNpmRegistryService(npmConfig);
              return npmService.search(trimmedQuery);
            },
            retryConfig,
            errorLogger
          );
        } catch (error) {
          throw wrapError(error, 'npm', 'npm registry search failed');
        }
      })()
    );
  }

  // GitHub search with retry
  if (includeGitHub) {
    sourceNames.push('github');
    searchPromises.push(
      (async () => {
        if (verbose) {
          logger('  Searching GitHub...');
        }
        try {
          return await withRetry(
            async () => searchGitHub(trimmedQuery, { token: githubToken }),
            retryConfig,
            errorLogger
          );
        } catch (error) {
          throw wrapError(error, 'github', 'GitHub search failed');
        }
      })()
    );
  }

  // Local scan (no retry needed for local operations)
  if (includeLocal) {
    sourceNames.push('local');
    searchPromises.push(
      (async () => {
        if (verbose) {
          logger('  Scanning local installations...');
        }
        try {
          return await scanLocalMCPs({ ...localConfig, verbose: false });
        } catch (error) {
          throw wrapError(error, 'local', 'Local scan failed');
        }
      })()
    );
  }

  // Execute all searches in parallel (continue even if some fail)
  const settledResults = await Promise.allSettled(searchPromises);

  // Map settled results to source results
  const sourceResults: SourceSearchResult[] = settledResults.map(
    (result, index) => {
      const source = sourceNames[index];

      if (result.status === 'fulfilled') {
        if (verbose) {
          logger(`  ✓ ${source}: Found ${result.value.length} results`);
        }
        return {
          source,
          status: 'fulfilled',
          results: result.value,
        };
      } else {
        const errorMessage = result.reason instanceof Error
          ? result.reason.message
          : String(result.reason);

        if (verbose) {
          logger(`  ✗ ${source}: ${errorMessage}`);
        }

        // Log errors using error logger
        errorLogger.warn(
          `${source} search failed: ${errorMessage}`
        );

        return {
          source,
          status: 'rejected',
          error: errorMessage,
        };
      }
    }
  );

  // Check if all searches failed
  const allFailed = sourceResults.every((result) => result.status === 'rejected');
  if (allFailed) {
    // Check if we should fallback to local search
    if (fallbackToLocal && !includeLocal) {
      if (verbose) {
        logger('\n⚠️  All online sources failed. Falling back to local search...');
      }
      errorLogger.warn('All online sources failed, attempting local search fallback');

      try {
        const localResults = await scanLocalMCPs({ ...localConfig, verbose: false });
        if (localResults.length > 0) {
          const fuzzyResults = fuzzySearch(trimmedQuery, localResults, {
            maxResults,
            threshold: 0.4,
          });

          if (verbose) {
            logger(`✓ Found ${fuzzyResults.length} results locally`);
          }

          // Store in cache before returning
          if (cache && enableCache) {
            cache.set(cacheKey, fuzzyResults);
          }

          return fuzzyResults;
        }
      } catch (fallbackError) {
        errorLogger.error('Local search fallback also failed', fallbackError as Error);
      }
    }

    // Collect failed sources for detailed error
    const failedSources = sourceResults.map((result) => ({
      source: result.source,
      error: result.error || 'Unknown error',
    }));

    throw new AllSourcesFailedError(failedSources);
  }

  // Merge results from all sources
  if (verbose) {
    logger('\n📦 Merging and deduplicating results...');
  }

  const mergedResults = mergeResults(sourceResults);

  if (verbose) {
    logger(`  Merged to ${mergedResults.length} unique MCPs`);
  }

  // Apply fuzzy matching to merged results
  if (verbose) {
    logger('\n🔎 Applying fuzzy matching...');
  }

  const fuzzyResults = fuzzySearch(trimmedQuery, mergedResults, {
    maxResults,
    threshold: 0.4,
  });

  if (verbose) {
    logger(`  Returning top ${fuzzyResults.length} matches`);
  }

  // Provide summary of failed sources if any
  const failedSources = sourceResults.filter((r) => r.status === 'rejected');
  if (failedSources.length > 0 && verbose) {
    logger('\n⚠️  Note: Some sources were unavailable:');
    failedSources.forEach((source) => {
      logger(`  - ${source.source}: ${source.error}`);
    });
  }

  if (verbose) {
    logger(''); // Empty line for spacing
  }

  // Store results in cache
  if (cache && enableCache) {
    cache.set(cacheKey, fuzzyResults);
    if (verbose) {
      const stats = cache.getStats();
      logger(`💾 Cached results (cache size: ${stats.size}/${cache.size ? cache.size() : 'unlimited'})`);
    }
  }

  return fuzzyResults;
}

/**
 * Get detailed search diagnostics
 *
 * Performs a search and returns detailed information about what happened
 * at each stage (parallel searches, merging, deduplication, fuzzy matching).
 * Useful for debugging and understanding search behavior.
 *
 * @param query - Search query string
 * @param config - Finder configuration options
 * @returns Detailed diagnostic information
 *
 * @example
 * ```typescript
 * const diagnostics = await getSearchDiagnostics('filesystem');
 * console.log('npm results:', diagnostics.sources.npm.count);
 * console.log('GitHub results:', diagnostics.sources.github.count);
 * console.log('Local results:', diagnostics.sources.local.count);
 * console.log('After deduplication:', diagnostics.afterDeduplication);
 * console.log('Final results:', diagnostics.finalResults.length);
 * ```
 */
export async function getSearchDiagnostics(
  query: string,
  config: MCPFinderConfig = {}
): Promise<{
  query: string;
  sources: {
    npm: { status: string; count: number; error?: string };
    github: { status: string; count: number; error?: string };
    local: { status: string; count: number; error?: string };
  };
  afterMerge: number;
  afterDeduplication: number;
  afterFuzzyMatch: number;
  finalResults: MCPSearchResult[];
}> {
  // Track each stage manually for diagnostics
  const diagnostics = {
    query,
    sources: {
      npm: { status: 'skipped', count: 0 },
      github: { status: 'skipped', count: 0 },
      local: { status: 'skipped', count: 0 },
    },
    afterMerge: 0,
    afterDeduplication: 0,
    afterFuzzyMatch: 0,
    finalResults: [] as MCPSearchResult[],
  };

  const {
    npm: npmConfig,
    githubToken,
    local: localConfig,
    maxResults = 5,
    includeGitHub = true,
    includeNpm = true,
    includeLocal = true,
  } = config;

  const trimmedQuery = query.trim();
  const searchPromises: Promise<MCPSearchResult[]>[] = [];
  const sourceNames: Array<'npm' | 'github' | 'local'> = [];

  // npm search
  if (includeNpm) {
    sourceNames.push('npm');
    searchPromises.push(
      (async () => {
        const npmService = createNpmRegistryService(npmConfig);
        return npmService.search(trimmedQuery);
      })()
    );
  }

  // GitHub search
  if (includeGitHub) {
    sourceNames.push('github');
    searchPromises.push(searchGitHub(trimmedQuery, { token: githubToken }));
  }

  // Local scan
  if (includeLocal) {
    sourceNames.push('local');
    searchPromises.push(scanLocalMCPs({ ...localConfig, verbose: false }));
  }

  // Execute searches
  const settledResults = await Promise.allSettled(searchPromises);

  // Map results to diagnostics
  const sourceResults: SourceSearchResult[] = settledResults.map(
    (result, index) => {
      const source = sourceNames[index];

      if (result.status === 'fulfilled') {
        diagnostics.sources[source] = {
          status: 'success',
          count: result.value.length,
        };
        return {
          source,
          status: 'fulfilled',
          results: result.value,
        };
      } else {
        const errorMessage = result.reason instanceof Error
          ? result.reason.message
          : String(result.reason);

        diagnostics.sources[source] = {
          status: 'failed',
          count: 0,
        } as any; // Type assertion for diagnostics with error field
        return {
          source,
          status: 'rejected',
          error: errorMessage,
        };
      }
    }
  );

  // Merge
  const allResults: MCPSearchResult[] = [];
  for (const sourceResult of sourceResults) {
    if (sourceResult.status === 'fulfilled' && sourceResult.results) {
      allResults.push(...sourceResult.results);
    }
  }
  diagnostics.afterMerge = allResults.length;

  // Deduplicate
  const mergedResults = mergeResults(sourceResults);
  diagnostics.afterDeduplication = mergedResults.length;

  // Fuzzy match
  const fuzzyResults = fuzzySearch(trimmedQuery, mergedResults, {
    maxResults,
    threshold: 0.4,
  });
  diagnostics.afterFuzzyMatch = fuzzyResults.length;
  diagnostics.finalResults = fuzzyResults;

  return diagnostics;
}

/**
 * Default export
 */
export default findMCPs;
