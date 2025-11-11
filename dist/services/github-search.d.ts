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
export declare function searchGitHub(query: string, options?: {
    /** GitHub API token for authentication (optional) */
    token?: string;
    /** Maximum number of results to return */
    maxResults?: number;
    /** Include package.json data if available */
    includePackageJson?: boolean;
}): Promise<MCPSearchResult[]>;
/**
 * Clear the GitHub search cache
 *
 * @example
 * ```typescript
 * clearCache();
 * console.log('GitHub search cache cleared');
 * ```
 */
export declare function clearCache(): void;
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
export declare function getCacheStats(): {
    size: number;
    maxSize: number;
};
//# sourceMappingURL=github-search.d.ts.map