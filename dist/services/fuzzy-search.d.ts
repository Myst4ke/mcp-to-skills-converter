/**
 * Fuzzy search service using fuse.js
 *
 * This module implements intelligent fuzzy matching for MCP search queries,
 * handling exact matches, typos, and partial name matching with configurable
 * similarity thresholds.
 *
 * @module fuzzy-search
 */
import { MCPSearchResult } from '../types/mcp-search.js';
/**
 * Options for fuzzy search
 */
export interface FuzzySearchOptions {
    /** Maximum number of results to return (default: 5) */
    maxResults?: number;
    /** Override fuzzy threshold (0-1, default: 0.4) */
    threshold?: number;
}
/**
 * Perform fuzzy search on MCP list
 *
 * Uses fuse.js to find MCPs matching the query with configurable
 * similarity threshold. Returns results sorted by relevance with
 * similarity scores attached.
 *
 * Features:
 * - Exact matches prioritized (returned immediately with score 0)
 * - Fuzzy matching with 60% similarity threshold (configurable)
 * - Searches both name and description fields
 * - Returns top N results sorted by relevance
 * - Handles edge cases (empty query, empty list, no matches)
 *
 * @param query - Search query string (e.g., "filesystem", "git", "slack")
 * @param mcpList - List of MCP packages to search
 * @param options - Optional search configuration
 * @returns Array of matching MCPs sorted by relevance (max 5 by default)
 *
 * @example
 * ```typescript
 * const mcps: MCPSearchResult[] = [
 *   { name: 'filesystem-mcp', description: 'File operations', version: '1.0.0', source: 'npm', installed: false },
 *   { name: 'github-mcp', description: 'GitHub API integration', version: '2.0.0', source: 'npm', installed: false },
 * ];
 *
 * // Exact match
 * const exactResults = fuzzySearch('filesystem-mcp', mcps);
 * // Returns: [{ ...filesystem-mcp, similarityScore: 0 }]
 *
 * // Fuzzy match with typo
 * const fuzzyResults = fuzzySearch('filesysem', mcps);
 * // Returns: [{ ...filesystem-mcp, similarityScore: 0.25 }]
 *
 * // Partial match
 * const partialResults = fuzzySearch('file', mcps);
 * // Returns: [{ ...filesystem-mcp, similarityScore: 0.35 }]
 *
 * // No matches
 * const noResults = fuzzySearch('xyz', mcps);
 * // Returns: []
 * ```
 */
export declare function fuzzySearch(query: string, mcpList: MCPSearchResult[], options?: FuzzySearchOptions): MCPSearchResult[];
/**
 * Search multiple queries in batch
 *
 * Useful for searching with multiple related terms or variations.
 * Results are deduplicated and merged by name.
 *
 * @param queries - Array of search query strings
 * @param mcpList - List of MCP packages to search
 * @param options - Optional search configuration
 * @returns Deduplicated array of matching MCPs sorted by relevance
 *
 * @example
 * ```typescript
 * const mcps: MCPSearchResult[] = [...];
 * const results = batchFuzzySearch(['file', 'filesystem', 'fs'], mcps);
 * // Returns: Merged results from all three queries, deduplicated by name
 * ```
 */
export declare function batchFuzzySearch(queries: string[], mcpList: MCPSearchResult[], options?: FuzzySearchOptions): MCPSearchResult[];
/**
 * Get search suggestions based on partial query
 *
 * Returns MCPs that might match what the user is trying to type.
 * Useful for autocomplete or search-as-you-type features.
 *
 * @param partialQuery - Incomplete search query (minimum 2 characters)
 * @param mcpList - List of MCP packages to search
 * @param maxSuggestions - Maximum number of suggestions (default: 5)
 * @returns Array of suggested MCPs
 *
 * @example
 * ```typescript
 * const mcps: MCPSearchResult[] = [...];
 * const suggestions = getSearchSuggestions('fil', mcps, 3);
 * // Returns: Up to 3 MCPs with names/descriptions starting with or containing 'fil'
 * ```
 */
export declare function getSearchSuggestions(partialQuery: string, mcpList: MCPSearchResult[], maxSuggestions?: number): MCPSearchResult[];
/**
 * Export default fuzzySearch function
 */
export default fuzzySearch;
//# sourceMappingURL=fuzzy-search.d.ts.map