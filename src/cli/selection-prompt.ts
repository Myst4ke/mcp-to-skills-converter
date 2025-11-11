/**
 * Interactive Selection Prompt
 *
 * Provides an interactive prompt for users to select an MCP from search results
 * or cancel the selection. Handles input validation, error recovery, and
 * confirmation before returning the selected MCP.
 *
 * @module selection-prompt
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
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
export async function promptForSelection(
  results: MCPSearchResult[],
  options: SelectionPromptOptions = {}
): Promise<SelectionResult> {
  const {
    color = true,
    requireConfirmation = true,
    allowCancel = true,
  } = options;

  // Handle empty results
  if (results.length === 0) {
    return {
      selected: null,
      cancelled: true,
      selectedIndex: -1,
    };
  }

  // Build choices list
  const choices = results.map((result, index) => ({
    name: formatChoice(result, index + 1, color),
    value: index,
    short: result.name,
  }));

  // Add cancel option if allowed
  if (allowCancel) {
    choices.push({
      name: color ? chalk.gray('Cancel') : 'Cancel',
      value: -1,
      short: 'Cancelled',
    });
  }

  try {
    // Prompt for selection
    const answer = await inquirer.prompt<{ selection: number }>([
      {
        type: 'list',
        name: 'selection',
        message: formatPromptMessage(results.length, allowCancel, color),
        choices,
        pageSize: Math.min(results.length + (allowCancel ? 1 : 0), 15),
        loop: false,
      },
    ]);

    // Handle cancellation
    if (answer.selection === -1) {
      return {
        selected: null,
        cancelled: true,
        selectedIndex: -1,
      };
    }

    const selectedIndex = answer.selection;
    const selected = results[selectedIndex];

    // Confirm selection if required
    if (requireConfirmation) {
      const confirmed = await confirmSelection(selected, color);
      if (!confirmed) {
        // Retry selection
        console.log(''); // Empty line for spacing
        return promptForSelection(results, options);
      }
    }

    return {
      selected,
      cancelled: false,
      selectedIndex,
    };
  } catch (error) {
    // Handle interruption (Ctrl+C)
    if (error && typeof error === 'object' && 'isTtyError' in error) {
      console.log(color ? chalk.yellow('\n\nSelection cancelled') : '\n\nSelection cancelled');
    } else {
      console.error(color ? chalk.red(`\nSelection error: ${error}`) : `\nSelection error: ${error}`);
    }

    return {
      selected: null,
      cancelled: true,
      selectedIndex: -1,
    };
  }
}

/**
 * Format a single choice for display in the selection list
 *
 * @param result - MCP search result
 * @param index - Display index (1-based)
 * @param color - Whether to use colored output
 * @returns Formatted choice string
 */
function formatChoice(
  result: MCPSearchResult,
  index: number,
  color: boolean
): string {
  const parts: string[] = [];

  // Index number
  parts.push(color ? chalk.cyan(`${index}.`) : `${index}.`);

  // Name (bold if installed)
  if (result.installed) {
    parts.push(color ? chalk.bold.green(result.name) : `${result.name} (installed)`);
  } else {
    parts.push(color ? chalk.bold(result.name) : result.name);
  }

  // Version
  parts.push(color ? chalk.gray(`v${result.version}`) : `v${result.version}`);

  // Source badge
  const sourceBadge = formatSourceBadge(result.source, color);
  parts.push(sourceBadge);

  // Description (truncated)
  const description = truncateDescription(result.description, 60);
  parts.push(color ? chalk.dim(` - ${description}`) : ` - ${description}`);

  return parts.join(' ');
}

/**
 * Format the prompt message
 *
 * @param count - Number of results
 * @param allowCancel - Whether cancellation is allowed
 * @param color - Whether to use colored output
 * @returns Formatted message
 */
function formatPromptMessage(
  count: number,
  allowCancel: boolean,
  color: boolean
): string {
  const resultText = count === 1 ? 'result' : 'results';
  const cancelText = allowCancel ? " or 'Cancel' to cancel" : '';

  if (color) {
    return chalk.bold.cyan(`Select MCP (${count} ${resultText})${cancelText}:`);
  }

  return `Select MCP (${count} ${resultText})${cancelText}:`;
}

/**
 * Format a source badge
 *
 * @param source - MCP source
 * @param color - Whether to use colored output
 * @returns Formatted badge
 */
function formatSourceBadge(source: string, color: boolean): string {
  if (!color) {
    return `[${source}]`;
  }

  switch (source) {
    case 'npm':
      return chalk.bgRed.white.bold(' npm ');
    case 'github':
      return chalk.bgBlue.white.bold(' github ');
    case 'local':
      return chalk.bgGreen.white.bold(' local ');
    default:
      return chalk.bgGray.white.bold(` ${source} `);
  }
}

/**
 * Truncate description to fit display
 *
 * @param description - Original description
 * @param maxLength - Maximum length
 * @returns Truncated description
 */
function truncateDescription(description: string, maxLength: number): string {
  if (description.length <= maxLength) {
    return description;
  }

  return description.substring(0, maxLength - 3) + '...';
}

/**
 * Confirm the user's selection
 *
 * @param selected - Selected MCP
 * @param color - Whether to use colored output
 * @returns Promise resolving to true if confirmed, false otherwise
 */
async function confirmSelection(
  selected: MCPSearchResult,
  color: boolean
): Promise<boolean> {
  console.log(''); // Empty line for spacing

  // Display selection details
  displaySelectionDetails(selected, color);

  // Ask for confirmation
  const answer = await inquirer.prompt<{ confirmed: boolean }>([
    {
      type: 'confirm',
      name: 'confirmed',
      message: 'Proceed with this MCP?',
      default: true,
    },
  ]);

  return answer.confirmed;
}

/**
 * Display detailed information about the selected MCP
 *
 * @param selected - Selected MCP
 * @param color - Whether to use colored output
 */
function displaySelectionDetails(
  selected: MCPSearchResult,
  color: boolean
): void {
  const title = color
    ? chalk.bold.cyan('Selected MCP:')
    : 'Selected MCP:';
  console.log(title);
  console.log(''); // Empty line

  // Name
  const name = color ? chalk.bold(selected.name) : selected.name;
  console.log(`  Name:        ${name}`);

  // Description
  const description = color ? chalk.dim(selected.description) : selected.description;
  console.log(`  Description: ${description}`);

  // Version
  const version = color ? chalk.cyan(selected.version) : selected.version;
  console.log(`  Version:     ${version}`);

  // Source
  const source = formatSourceBadge(selected.source, color);
  console.log(`  Source:      ${source}`);

  // Installation status
  if (selected.installed && selected.installPath) {
    const status = color ? chalk.green('Installed') : 'Installed';
    const path = color ? chalk.gray(selected.installPath) : selected.installPath;
    console.log(`  Status:      ${status}`);
    console.log(`  Path:        ${path}`);
  } else {
    const status = color ? chalk.yellow('Not installed') : 'Not installed';
    console.log(`  Status:      ${status}`);
  }

  // Additional metadata if available
  if (selected.metadata) {
    if (selected.metadata.author) {
      const author = color ? chalk.dim(selected.metadata.author) : selected.metadata.author;
      console.log(`  Author:      ${author}`);
    }

    if (selected.metadata.license) {
      const license = color ? chalk.dim(selected.metadata.license) : selected.metadata.license;
      console.log(`  License:     ${license}`);
    }

    if (selected.metadata.homepage) {
      const homepage = color ? chalk.blue.underline(selected.metadata.homepage) : selected.metadata.homepage;
      console.log(`  Homepage:    ${homepage}`);
    }

    if (selected.metadata.downloads !== undefined) {
      const downloads = color
        ? chalk.yellow(selected.metadata.downloads.toLocaleString())
        : selected.metadata.downloads.toLocaleString();
      console.log(`  Downloads:   ${downloads}`);
    }

    if (selected.metadata.stars !== undefined) {
      const stars = color
        ? chalk.yellow(selected.metadata.stars.toLocaleString())
        : selected.metadata.stars.toLocaleString();
      console.log(`  Stars:       ${stars}`);
    }
  }

  console.log(''); // Empty line
}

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
export function validateSelectionInput(
  input: string,
  maxValue: number,
  allowCancel: boolean = true
): { valid: boolean; error?: string; value?: number } {
  const trimmed = input.trim().toLowerCase();

  // Check for cancellation
  if (allowCancel && trimmed === 'c') {
    return { valid: true, value: -1 };
  }

  // Check if input is a number
  const num = parseInt(trimmed, 10);
  if (isNaN(num)) {
    const cancelHint = allowCancel ? " or 'c' to cancel" : '';
    return {
      valid: false,
      error: `Invalid input. Please enter a number between 1 and ${maxValue}${cancelHint}.`,
    };
  }

  // Check if number is in valid range
  if (num < 1 || num > maxValue) {
    return {
      valid: false,
      error: `Number out of range. Please enter a number between 1 and ${maxValue}.`,
    };
  }

  return { valid: true, value: num - 1 }; // Convert to 0-based index
}

/**
 * Default export
 */
export default promptForSelection;
