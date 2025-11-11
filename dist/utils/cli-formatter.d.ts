/**
 * CLI Formatter Utilities
 *
 * Provides formatting utilities for CLI output including colored text,
 * search result formatting, and table displays.
 *
 * @module cli-formatter
 */
import { MCPSearchResult } from '../types/mcp-search.js';
/**
 * Format options for search results display
 */
export interface FormatOptions {
    /** Show color output (default: true) */
    color?: boolean;
    /** Show installation status (default: true) */
    showInstalled?: boolean;
    /** Show version information (default: true) */
    showVersion?: boolean;
    /** Show source information (default: true) */
    showSource?: boolean;
    /** Show similarity scores (default: false) */
    showScore?: boolean;
    /** Maximum description length (default: 80) */
    maxDescriptionLength?: number;
}
/**
 * Format a single search result as a numbered list item
 *
 * @param result - MCP search result to format
 * @param index - Position in the list (1-based)
 * @param options - Formatting options
 * @returns Formatted string
 *
 * @example
 * ```typescript
 * const result = {
 *   name: '@modelcontextprotocol/server-filesystem',
 *   description: 'MCP server for filesystem operations',
 *   version: '2.1.0',
 *   source: 'npm',
 *   installed: true
 * };
 * console.log(formatSearchResult(result, 1));
 * // Output:
 * // 1. @modelcontextprotocol/server-filesystem [INSTALLED]
 * //    MCP server for filesystem operations
 * //    Version: 2.1.0 | Source: npm
 * ```
 */
export declare function formatSearchResult(result: MCPSearchResult, index: number, options?: FormatOptions): string;
/**
 * Format multiple search results as a numbered list
 *
 * @param results - Array of search results
 * @param options - Formatting options
 * @returns Formatted multi-line string
 *
 * @example
 * ```typescript
 * const results = [
 *   { name: 'mcp-filesystem', description: 'Filesystem operations', version: '1.0.0', source: 'npm', installed: false },
 *   { name: 'mcp-github', description: 'GitHub integration', version: '2.0.0', source: 'github', installed: true }
 * ];
 * console.log(formatSearchResults(results));
 * ```
 */
export declare function formatSearchResults(results: MCPSearchResult[], options?: FormatOptions): string;
/**
 * Format header for search results
 *
 * @param query - Search query that was used
 * @param count - Number of results found
 * @param color - Use colored output
 * @returns Formatted header string
 *
 * @example
 * ```typescript
 * console.log(formatSearchHeader('filesystem', 3));
 * // Output: Search results for "filesystem" (3 found)
 * ```
 */
export declare function formatSearchHeader(query: string, count: number, color?: boolean): string;
/**
 * Format empty results message
 *
 * @param _query - Search query that was used (for future use)
 * @param color - Use colored output
 * @returns Formatted message with suggestions
 *
 * @example
 * ```typescript
 * console.log(formatEmptyResults('xyzabc'));
 * ```
 */
export declare function formatEmptyResults(_query: string, color?: boolean): string;
/**
 * Format error message for search failures
 *
 * @param error - Error that occurred
 * @param color - Use colored output
 * @returns Formatted error message
 */
export declare function formatSearchError(error: Error, color?: boolean): string;
/**
 * Format a progress message
 *
 * @param message - Progress message
 * @param color - Use colored output
 * @returns Formatted progress message
 */
export declare function formatProgress(message: string, color?: boolean): string;
/**
 * Format a success message
 *
 * @param message - Success message
 * @param color - Use colored output
 * @returns Formatted success message
 */
export declare function formatSuccess(message: string, color?: boolean): string;
/**
 * Format a warning message
 *
 * @param message - Warning message
 * @param color - Use colored output
 * @returns Formatted warning message
 */
export declare function formatWarning(message: string, color?: boolean): string;
/**
 * Create a separator line
 *
 * @param width - Width of the separator (default: 80)
 * @param char - Character to use (default: '-')
 * @param color - Use colored output
 * @returns Separator line
 */
export declare function formatSeparator(width?: number, char?: string, color?: boolean): string;
/**
 * Format installation status badge
 *
 * @param installed - Whether the MCP is installed
 * @param color - Use colored output
 * @returns Formatted status badge
 */
export declare function formatInstallStatus(installed: boolean, color?: boolean): string;
//# sourceMappingURL=cli-formatter.d.ts.map