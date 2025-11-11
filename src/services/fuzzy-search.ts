/**
 * Fuzzy search service using fuse.js
 *
 * This module implements intelligent fuzzy matching for MCP search queries,
 * handling exact matches, typos, and partial name matching with configurable
 * similarity thresholds.
 *
 * @module fuzzy-search
 */

import Fuse, { IFuseOptions } from 'fuse.js';
import { MCPSearchResult } from '../types/mcp-search.js';

/**
 * Fuse.js configuration options for MCP search
 *
 * - threshold: 0.4 = 60% similarity required (lower = stricter matching)
 * - keys: Search in both 'name' and 'description' fields
 * - includeScore: Include similarity scores in results for ranking
 * - ignoreLocation: Don't penalize matches based on position in string
 * - minMatchCharLength: Require at least 2 consecutive matching characters
 */
const FUSE_OPTIONS: IFuseOptions<MCPSearchResult> = {
  threshold: 0.4,
  keys: ['name', 'description'],
  includeScore: true,
  ignoreLocation: true,
  minMatchCharLength: 2,
  distance: 100,
  useExtendedSearch: false,
};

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
 * Normalize a search query for consistent matching
 *
 * - Converts to lowercase for case-insensitive matching
 * - Trims whitespace
 * - Removes extra internal spaces
 *
 * @param query - Raw search query string
 * @returns Normalized query string
 */
function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Check if query exactly matches any MCP name (case-insensitive)
 *
 * Exact matches are prioritized and returned immediately with a
 * perfect similarity score of 0.
 *
 * @param query - Normalized search query
 * @param mcpList - List of MCPs to search
 * @returns Exact match with score 0, or null if no exact match
 */
function findExactMatch(
  query: string,
  mcpList: MCPSearchResult[]
): MCPSearchResult | null {
  const exactMatch = mcpList.find(
    (mcp) => mcp.name.toLowerCase() === query
  );

  if (exactMatch) {
    return {
      ...exactMatch,
      similarityScore: 0, // Perfect match = 0 in fuse.js scoring
    };
  }

  return null;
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
export function fuzzySearch(
  query: string,
  mcpList: MCPSearchResult[],
  options: FuzzySearchOptions = {}
): MCPSearchResult[] {
  const {
    maxResults = 5,
    threshold = FUSE_OPTIONS.threshold,
  } = options;

  // Handle edge case: empty query
  if (!query || query.trim() === '') {
    return [];
  }

  // Handle edge case: empty MCP list
  if (!mcpList || mcpList.length === 0) {
    return [];
  }

  // Normalize query for consistent matching
  const normalizedQuery = normalizeQuery(query);

  // Check for exact match first (prioritized)
  const exactMatch = findExactMatch(normalizedQuery, mcpList);
  if (exactMatch) {
    return [exactMatch];
  }

  // Configure fuse.js with custom or default threshold
  const fuseOptions: IFuseOptions<MCPSearchResult> = {
    ...FUSE_OPTIONS,
    threshold,
  };

  // Initialize fuse.js with MCP list
  const fuse = new Fuse(mcpList, fuseOptions);

  // Perform fuzzy search
  const results = fuse.search(normalizedQuery);

  // Handle edge case: no matches found
  if (results.length === 0) {
    return [];
  }

  // Map results and attach similarity scores
  // Note: Fuse.js score is 0 (exact) to 1 (poor match)
  // Lower scores = better matches
  const rankedResults = results
    .slice(0, maxResults)
    .map((result) => ({
      ...result.item,
      similarityScore: result.score ?? 1,
    }))
    .sort((a, b) => {
      // Sort by similarity score (lower is better)
      const scoreDiff = (a.similarityScore ?? 1) - (b.similarityScore ?? 1);
      if (scoreDiff !== 0) return scoreDiff;

      // If scores are equal, prioritize installed MCPs
      if (a.installed && !b.installed) return -1;
      if (!a.installed && b.installed) return 1;

      // If both installed or both not installed, sort alphabetically
      return a.name.localeCompare(b.name);
    });

  return rankedResults;
}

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
export function batchFuzzySearch(
  queries: string[],
  mcpList: MCPSearchResult[],
  options: FuzzySearchOptions = {}
): MCPSearchResult[] {
  if (!queries || queries.length === 0) {
    return [];
  }

  // Perform search for each query
  const allResults = queries.flatMap((query) =>
    fuzzySearch(query, mcpList, options)
  );

  // Deduplicate by name (keep best score for each MCP)
  const deduplicatedMap = new Map<string, MCPSearchResult>();

  for (const result of allResults) {
    const existing = deduplicatedMap.get(result.name);

    if (!existing) {
      deduplicatedMap.set(result.name, result);
    } else {
      // Keep the result with better (lower) similarity score
      const existingScore = existing.similarityScore ?? 1;
      const currentScore = result.similarityScore ?? 1;

      if (currentScore < existingScore) {
        deduplicatedMap.set(result.name, result);
      }
    }
  }

  // Convert back to array and sort by score
  const results = Array.from(deduplicatedMap.values()).sort((a, b) => {
    const scoreA = a.similarityScore ?? 1;
    const scoreB = b.similarityScore ?? 1;
    return scoreA - scoreB;
  });

  // Return top N results
  const { maxResults = 5 } = options;
  return results.slice(0, maxResults);
}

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
export function getSearchSuggestions(
  partialQuery: string,
  mcpList: MCPSearchResult[],
  maxSuggestions: number = 5
): MCPSearchResult[] {
  // Require minimum 2 characters for suggestions
  if (!partialQuery || partialQuery.trim().length < 2) {
    return [];
  }

  const normalized = normalizeQuery(partialQuery);

  // Filter MCPs where name or description contains the partial query
  const suggestions = mcpList
    .filter((mcp) => {
      const nameMatch = mcp.name.toLowerCase().includes(normalized);
      const descMatch = mcp.description.toLowerCase().includes(normalized);
      return nameMatch || descMatch;
    })
    .slice(0, maxSuggestions);

  return suggestions;
}

/**
 * Export default fuzzySearch function
 */
export default fuzzySearch;
