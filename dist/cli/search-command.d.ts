/**
 * CLI Search Command
 *
 * Provides command-line interface for MCP search functionality.
 * Accepts user queries, displays search results in a formatted list,
 * shows loading indicators during search, and handles errors gracefully.
 *
 * @module search-command
 */
import { MCPSearchResult } from '../types/mcp-search.js';
import { SelectionResult } from './selection-prompt.js';
/**
 * Options for the search command
 */
export interface SearchCommandOptions {
    /** Enable verbose output */
    verbose?: boolean;
    /** Disable color output */
    noColor?: boolean;
    /** Maximum number of results (default: 5) */
    maxResults?: number;
    /** GitHub token for authentication */
    githubToken?: string;
    /** Enable GitHub search (default: true) */
    includeGitHub?: boolean;
    /** Enable npm search (default: true) */
    includeNpm?: boolean;
    /** Enable local scan (default: true) */
    includeLocal?: boolean;
    /** Show similarity scores */
    showScores?: boolean;
    /** Enable interactive selection prompt (default: false) */
    interactive?: boolean;
    /** Require confirmation before returning selection (default: true) */
    requireConfirmation?: boolean;
    /** Allow cancellation in selection (default: true) */
    allowCancel?: boolean;
}
/**
 * Execute MCP search command
 *
 * This is the main entry point for the CLI search functionality.
 * It orchestrates the search process, displays progress indicators,
 * formats results, and handles errors.
 *
 * @param query - Search query string
 * @param options - Command options
 * @returns Promise resolving to search results
 *
 * @example
 * ```typescript
 * // Basic search
 * const results = await searchCommand('filesystem');
 *
 * // Search with options
 * const results = await searchCommand('github', {
 *   verbose: true,
 *   maxResults: 10,
 *   showScores: true
 * });
 *
 * // Search with custom sources
 * const localOnly = await searchCommand('slack', {
 *   includeGitHub: false,
 *   includeNpm: false,
 *   includeLocal: true
 * });
 * ```
 */
export declare function searchCommand(query: string, options?: SearchCommandOptions): Promise<MCPSearchResult[]>;
/**
 * Execute MCP search with interactive selection
 *
 * This function combines search and selection into a single workflow.
 * It performs the search, displays results, and prompts the user to
 * select an MCP or cancel.
 *
 * @param query - Search query string
 * @param options - Command options
 * @returns Promise resolving to selection result
 *
 * @example
 * ```typescript
 * // Search with interactive selection
 * const { selected, cancelled } = await searchAndSelect('filesystem');
 *
 * if (cancelled) {
 *   console.log('Search cancelled');
 *   return;
 * }
 *
 * console.log(`Installing ${selected.name}...`);
 * ```
 */
export declare function searchAndSelect(query: string, options?: SearchCommandOptions): Promise<SelectionResult>;
/**
 * Parse command-line arguments and execute search
 *
 * This function is designed to be called from a CLI entry point.
 * It parses arguments and executes the search command.
 *
 * @param args - Command-line arguments (excluding node and script name)
 * @returns Promise resolving when search is complete
 *
 * @example
 * ```typescript
 * // From CLI: node search.js filesystem --verbose --max-results=10
 * await runSearchFromCLI(['filesystem', '--verbose', '--max-results=10']);
 * ```
 */
export declare function runSearchFromCLI(args: string[]): Promise<void>;
/**
 * Default export
 */
export default searchCommand;
//# sourceMappingURL=search-command.d.ts.map