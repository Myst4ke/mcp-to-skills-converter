/**
 * GitHub API Search Service
 *
 * Service for searching GitHub repositories for MCP packages using the GitHub REST API.
 * Supports optional authentication for increased rate limits, implements caching,
 * and provides graceful error handling.
 *
 * @module github-search
 */

import { MCPSearchResult } from '../types/mcp-search.js';
import { createHttpClient, get, HttpClientError } from '../utils/http-client.js';
import { config } from '../config/search-config.js';

/**
 * GitHub repository response from API
 */
interface GitHubRepository {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  license: {
    spdx_id: string;
    name: string;
  } | null;
  topics: string[];
  owner: {
    login: string;
  };
  created_at: string;
  updated_at: string;
  pushed_at: string;
  default_branch: string;
}

/**
 * GitHub search API response
 */
interface GitHubSearchResponse {
  total_count: number;
  incomplete_results: boolean;
  items: GitHubRepository[];
}

/**
 * GitHub package.json content from repository
 */
interface GitHubPackageJson {
  name?: string;
  version?: string;
  description?: string;
  keywords?: string[];
  author?: string | { name: string };
  license?: string;
  homepage?: string;
  repository?: string | { url: string };
}

/**
 * Cache for GitHub search results
 */
const searchCache = new Map<string, { results: MCPSearchResult[]; expiresAt: number }>();

/**
 * Cache TTL in milliseconds (24 hours)
 */
const CACHE_TTL_MS = config.cache.ttlHours * 60 * 60 * 1000;

/**
 * Get cached search results if available and not expired
 */
function getCachedResults(query: string): MCPSearchResult[] | null {
  if (!config.cache.enabled) {
    return null;
  }

  const cached = searchCache.get(query);
  if (!cached) {
    return null;
  }

  // Check if expired
  if (Date.now() > cached.expiresAt) {
    searchCache.delete(query);
    return null;
  }

  if (config.log.debugApiCalls) {
    console.log(`[GitHub] Cache HIT for query: "${query}"`);
  }

  return cached.results;
}

/**
 * Set cached search results
 */
function setCachedResults(query: string, results: MCPSearchResult[]): void {
  if (!config.cache.enabled) {
    return;
  }

  const expiresAt = Date.now() + CACHE_TTL_MS;
  searchCache.set(query, { results, expiresAt });

  // Enforce max cache size
  if (searchCache.size > config.cache.maxSize) {
    // Remove oldest entries (first ones in the Map)
    const entriesToRemove = searchCache.size - config.cache.maxSize;
    const keys = Array.from(searchCache.keys());
    for (let i = 0; i < entriesToRemove; i++) {
      searchCache.delete(keys[i]);
    }
  }

  if (config.log.debugApiCalls) {
    console.log(`[GitHub] Cached ${results.length} results for query: "${query}"`);
  }
}

/**
 * Parse GitHub repository into MCPSearchResult
 */
function parseRepositoryToMCP(repo: GitHubRepository, packageJson?: GitHubPackageJson): MCPSearchResult {
  // Extract version from package.json or default to '0.0.0'
  const version = packageJson?.version || '0.0.0';

  // Use package.json description if available, otherwise repo description
  const description = packageJson?.description || repo.description || 'No description available';

  // Extract author
  let author = repo.owner.login;
  if (packageJson?.author) {
    author = typeof packageJson.author === 'string'
      ? packageJson.author
      : packageJson.author.name;
  }

  // Extract license
  const license = packageJson?.license || repo.license?.spdx_id || undefined;

  // Extract repository URL
  const repository = repo.html_url;

  // Extract homepage
  const homepage = packageJson?.homepage || repo.homepage || repo.html_url;

  // Combine keywords from package.json and topics
  const keywords = [
    ...(packageJson?.keywords || []),
    ...repo.topics,
  ];

  return {
    name: packageJson?.name || repo.full_name,
    description,
    version,
    source: 'github',
    installed: false,
    metadata: {
      author,
      license,
      homepage,
      keywords: keywords.length > 0 ? keywords : undefined,
      repository,
      lastUpdated: new Date(repo.pushed_at),
      stars: repo.stargazers_count,
    },
  };
}

/**
 * Fetch package.json from a GitHub repository
 */
async function fetchPackageJson(
  client: ReturnType<typeof createHttpClient>,
  repoFullName: string,
  defaultBranch: string
): Promise<GitHubPackageJson | undefined> {
  try {
    const url = `${config.api.githubApiUrl}/repos/${repoFullName}/contents/package.json?ref=${defaultBranch}`;
    const response = await get<{ content: string; encoding: string }>(client, url);

    if (response.status === 200 && response.data.content) {
      // Decode base64 content
      const content = Buffer.from(response.data.content, 'base64').toString('utf-8');
      const packageJson = JSON.parse(content) as GitHubPackageJson;
      return packageJson;
    }
  } catch (error) {
    // Package.json not found or error fetching it, continue without it
    if (config.log.debugApiCalls) {
      console.warn(`[GitHub] Could not fetch package.json for ${repoFullName}:`, error);
    }
  }

  return undefined;
}

/**
 * Search GitHub for MCP repositories
 *
 * Queries the GitHub REST API for repositories matching the search term with "mcp" or
 * "model-context-protocol" topics. Parses repository metadata and attempts to fetch
 * package.json for additional information.
 *
 * @param query - Search term
 * @param options - Search options
 * @returns Promise resolving to array of MCPSearchResult
 * @throws {HttpClientError} If API request fails
 *
 * @example
 * ```typescript
 * const results = await searchGitHub('filesystem');
 * results.forEach(mcp => {
 *   console.log(`${mcp.name}: ${mcp.description}`);
 *   console.log(`  Stars: ${mcp.metadata?.stars || 0}`);
 * });
 * ```
 */
export async function searchGitHub(
  query: string,
  options: {
    /** GitHub API token for authentication (optional) */
    token?: string;
    /** Maximum number of results to return */
    maxResults?: number;
    /** Include package.json data if available */
    includePackageJson?: boolean;
  } = {}
): Promise<MCPSearchResult[]> {
  const {
    token = config.api.githubToken,
    maxResults = config.search.maxResults,
    includePackageJson = true,
  } = options;

  // Check cache first
  const cacheKey = `github:${query}:${maxResults}`;
  const cachedResults = getCachedResults(cacheKey);
  if (cachedResults) {
    return cachedResults;
  }

  // Create HTTP client with GitHub-specific headers
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
  };

  // Add authentication if token is provided
  if (token) {
    headers['Authorization'] = `token ${token}`;
  }

  const client = createHttpClient({
    timeoutMs: config.api.timeoutMs,
    maxRetryAttempts: config.api.maxRetryAttempts,
    retryBaseDelayMs: config.api.retryBaseDelayMs,
    headers,
  });

  try {
    // Build search query
    // Search for repositories with "mcp" or "model-context-protocol" in topics or name
    const searchQuery = `${query} topic:mcp OR topic:model-context-protocol OR ${query} in:name`;
    const encodedQuery = encodeURIComponent(searchQuery);
    const url = `${config.api.githubApiUrl}/search/repositories?q=${encodedQuery}&per_page=${maxResults}&sort=stars&order=desc`;

    if (config.log.debugApiCalls) {
      console.log(`[GitHub] Searching: ${url}`);
    }

    // Make the search request
    const response = await get<GitHubSearchResponse>(client, url);

    if (response.status !== 200) {
      throw new HttpClientError(
        `GitHub API returned status ${response.status}`,
        response.status
      );
    }

    const searchResponse = response.data;

    if (config.log.debugApiCalls) {
      console.log(`[GitHub] Found ${searchResponse.total_count} repositories (showing ${searchResponse.items.length})`);
    }

    // Parse repositories into MCPSearchResult format
    const results: MCPSearchResult[] = [];

    for (const repo of searchResponse.items) {
      let packageJson: GitHubPackageJson | undefined;

      // Fetch package.json if requested
      if (includePackageJson) {
        packageJson = await fetchPackageJson(client, repo.full_name, repo.default_branch);
      }

      const mcpResult = parseRepositoryToMCP(repo, packageJson);
      results.push(mcpResult);
    }

    // Cache the results
    setCachedResults(cacheKey, results);

    return results;
  } catch (error) {
    if (error instanceof HttpClientError) {
      // Handle rate limiting
      if (error.isRateLimit) {
        const message = token
          ? 'GitHub API rate limit exceeded. Please try again later.'
          : 'GitHub API rate limit exceeded. Consider providing a GitHub token to increase rate limits.';
        throw new Error(message);
      }

      // Handle timeout
      if (error.isTimeout) {
        throw new Error(`GitHub API request timed out after ${config.api.timeoutMs}ms`);
      }

      // Handle network errors
      if (error.isNetworkError) {
        throw new Error('Failed to connect to GitHub API. Please check your network connection.');
      }

      // Other HTTP errors
      throw new Error(`GitHub API error: ${error.message}`);
    }

    // Unknown error
    throw new Error(`Failed to search GitHub: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Clear the GitHub search cache
 *
 * @example
 * ```typescript
 * clearCache();
 * console.log('GitHub search cache cleared');
 * ```
 */
export function clearCache(): void {
  searchCache.clear();
  if (config.log.debugApiCalls) {
    console.log('[GitHub] Cache cleared');
  }
}

/**
 * Get cache statistics
 *
 * @returns Cache statistics
 *
 * @example
 * ```typescript
 * const stats = getCacheStats();
 * console.log(`Cache: ${stats.size}/${stats.maxSize} entries`);
 * ```
 */
export function getCacheStats(): { size: number; maxSize: number } {
  return {
    size: searchCache.size,
    maxSize: config.cache.maxSize,
  };
}
