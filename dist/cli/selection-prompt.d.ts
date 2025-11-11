/**
 * Interactive Selection Prompt
 *
 * Provides an interactive prompt for users to select an MCP from search results
 * or cancel the selection. Handles input validation, error recovery, and
 * confirmation before returning the selected MCP.
 *
 * @module selection-prompt
 */
import { MCPSearchResult } from '../types/mcp-search.js';
/**
 * Options for the selection prompt
 */
export interface SelectionPromptOptions {
    /** Enable colored output (default: true) */
    color?: boolean;
    /** Require confirmation before returning (default: true) */
    requireConfirmation?: boolean;
    /** Allow cancellation (default: true) */
    allowCancel?: boolean;
}
/**
 * Result of the selection prompt
 */
export interface SelectionResult {
    /** The selected MCP, or null if cancelled */
    selected: MCPSearchResult | null;
    /** Whether the selection was cancelled */
    cancelled: boolean;
    /** The index of the selected item (0-based), or -1 if cancelled */
    selectedIndex: number;
}
/**
 * Display an interactive selection prompt for MCP results
 *
 * Allows the user to choose from a numbered list of search results or cancel.
 * Validates input, handles errors with retry, and optionally confirms selection
 * before returning.
 *
 * @param results - Array of search results to choose from
 * @param options - Prompt options
 * @returns Promise resolving to the selection result
 *
 * @example
 * ```typescript
 * const results = await searchMCPs('filesystem');
 * const { selected, cancelled } = await promptForSelection(results);
 *
 * if (cancelled) {
 *   console.log('Search cancelled');
 *   return;
 * }
 *
 * console.log(`You selected: ${selected.name}`);
 * ```
 */
export declare function promptForSelection(results: MCPSearchResult[], options?: SelectionPromptOptions): Promise<SelectionResult>;
/**
 * Validate selection input (for manual input mode)
 *
 * This function validates manual input when not using inquirer's list prompt.
 * It checks that the input is either a valid number (1-N) or 'c' for cancel.
 *
 * @param input - User input string
 * @param maxValue - Maximum valid number (number of results)
 * @param allowCancel - Whether 'c' is allowed for cancellation
 * @returns Validation result with valid flag and error message
 *
 * @example
 * ```typescript
 * const validation = validateSelectionInput('3', 5, true);
 * if (validation.valid) {
 *   console.log('Valid selection');
 * } else {
 *   console.error(validation.error);
 * }
 * ```
 */
export declare function validateSelectionInput(input: string, maxValue: number, allowCancel?: boolean): {
    valid: boolean;
    error?: string;
    value?: number;
};
/**
 * Default export
 */
export default promptForSelection;
//# sourceMappingURL=selection-prompt.d.ts.map