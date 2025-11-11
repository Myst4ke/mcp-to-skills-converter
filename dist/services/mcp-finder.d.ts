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
import { NpmRegistryConfig } from './npm-registry.js';
import { ScanOptions } from './local-scanner.js';
import { ErrorLogger, RetryConfig } from '../utils/error-handler.js';
import { CacheConfig } from './cache.js';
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
export declare function findMCPs(query: string, config?: MCPFinderConfig): Promise<MCPSearchResult[]>;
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
export declare function getSearchDiagnostics(query: string, config?: MCPFinderConfig): Promise<{
    query: string;
    sources: {
        npm: {
            status: string;
            count: number;
            error?: string;
        };
        github: {
            status: string;
            count: number;
            error?: string;
        };
        local: {
            status: string;
            count: number;
            error?: string;
        };
    };
    afterMerge: number;
    afterDeduplication: number;
    afterFuzzyMatch: number;
    finalResults: MCPSearchResult[];
}>;
/**
 * Default export
 */
export default findMCPs;
//# sourceMappingURL=mcp-finder.d.ts.map