/**
 * CLI Search Command
 *
 * Provides command-line interface for MCP search functionality.
 * Accepts user queries, displays search results in a formatted list,
 * shows loading indicators during search, and handles errors gracefully.
 *
 * @module search-command
 */

import ora, { Ora } from 'ora';
import { findMCPs, MCPFinderConfig } from '../services/mcp-finder.js';
import { MCPSearchResult } from '../types/mcp-search.js';
import {
  formatSearchHeader,
  formatSearchResults,
  formatEmptyResults,
  formatSearchError,
  formatSeparator,
  FormatOptions,
} from '../utils/cli-formatter.js';
import {
  promptForSelection,
  SelectionResult,
  SelectionPromptOptions,
} from './selection-prompt.js';
import { validateQuery } from '../utils/input-validator.js';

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
export async function searchCommand(
  query: string,
  options: SearchCommandOptions = {}
): Promise<MCPSearchResult[]> {
  const {
    verbose = false,
    noColor = false,
    maxResults = 5,
    githubToken,
    includeGitHub = true,
    includeNpm = true,
    includeLocal = true,
    showScores = false,
  } = options;

  // Determine if we should use color (enabled by default unless explicitly disabled)
  const useColor = !noColor;

  // Validate and sanitize query
  const validationResult = validateQuery(query, {
    minLength: 1,
    maxLength: 100,
    allowSpecialChars: true,
    strict: false,
  });

  if (!validationResult.valid) {
    const errorMessage = formatSearchError(
      new Error(validationResult.error || 'Invalid search query'),
      useColor
    );
    console.error(errorMessage);
    throw new Error(validationResult.error || 'Invalid search query');
  }

  // Use sanitized query for search
  const sanitizedQuery = validationResult.sanitized!;

  // Configure MCP finder
  const finderConfig: MCPFinderConfig = {
    maxResults,
    verbose,
    githubToken,
    includeGitHub,
    includeNpm,
    includeLocal,
  };

  // Create spinner for progress indication
  let spinner: Ora | undefined;
  if (!verbose) {
    spinner = ora({
      text: `Searching for MCPs matching "${sanitizedQuery}"...`,
      color: 'cyan',
    }).start();
  }

  try {
    // Execute search with sanitized query
    const results = await findMCPs(sanitizedQuery, finderConfig);

    // Stop spinner on success
    if (spinner) {
      spinner.succeed(`Search completed`);
    }

    // Display results (use sanitized query for display)
    displayResults(sanitizedQuery, results, {
      color: useColor,
      showScores,
      maxResults,
    });

    return results;
  } catch (error) {
    // Stop spinner on error
    if (spinner) {
      spinner.fail('Search failed');
    }

    // Format and display error
    const errorMessage = formatSearchError(
      error instanceof Error ? error : new Error(String(error)),
      useColor
    );
    console.error('\n' + errorMessage);

    throw error;
  }
}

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
export async function searchAndSelect(
  query: string,
  options: SearchCommandOptions = {}
): Promise<SelectionResult> {
  // Execute search
  const results = await searchCommand(query, {
    ...options,
    interactive: false, // Don't trigger selection within searchCommand
  });

  // Handle empty results
  if (results.length === 0) {
    return {
      selected: null,
      cancelled: true,
      selectedIndex: -1,
    };
  }

  // Prepare selection options
  const selectionOptions: SelectionPromptOptions = {
    color: !options.noColor,
    requireConfirmation: options.requireConfirmation ?? true,
    allowCancel: options.allowCancel ?? true,
  };

  // Prompt for selection
  console.log(''); // Empty line for spacing
  const result = await promptForSelection(results, selectionOptions);

  // Handle cancellation
  if (result.cancelled) {
    console.log(
      options.noColor
        ? '\nSearch cancelled by user'
        : '\n' + require('chalk').default.yellow('Search cancelled by user')
    );
  }

  return result;
}

/**
 * Display search results in formatted output
 *
 * @param query - Original search query
 * @param results - Search results to display
 * @param options - Display options
 */
function displayResults(
  query: string,
  results: MCPSearchResult[],
  options: {
    color: boolean;
    showScores: boolean;
    maxResults: number;
  }
): void {
  const { color, showScores, maxResults } = options;

  console.log(''); // Empty line for spacing

  // Display header
  const header = formatSearchHeader(query, results.length, color);
  console.log(header);
  console.log(formatSeparator(80, '-', color));
  console.log(''); // Empty line for spacing

  // Display results or empty message
  if (results.length === 0) {
    const emptyMessage = formatEmptyResults(query, color);
    console.log(emptyMessage);
  } else {
    // Format options for results
    const formatOptions: FormatOptions = {
      color,
      showInstalled: true,
      showVersion: true,
      showSource: true,
      showScore: showScores,
      maxDescriptionLength: 80,
    };

    const formattedResults = formatSearchResults(results, formatOptions);
    console.log(formattedResults);
    console.log(''); // Empty line for spacing

    // Show truncation notice if more results available
    if (results.length === maxResults) {
      console.log(formatSeparator(80, '-', color));
      const notice = `Showing top ${maxResults} results. Use --max-results to see more.`;
      console.log(color ? '💡 ' + notice : notice);
      console.log(''); // Empty line for spacing
    }
  }
}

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
export async function runSearchFromCLI(args: string[]): Promise<void> {
  // Parse arguments
  const options: SearchCommandOptions = {};
  let query = '';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg.startsWith('--')) {
      // Parse option flags
      const flagName = arg.substring(2);

      if (flagName === 'verbose') {
        options.verbose = true;
      } else if (flagName === 'no-color') {
        options.noColor = true;
      } else if (flagName === 'show-scores') {
        options.showScores = true;
      } else if (flagName === 'no-github') {
        options.includeGitHub = false;
      } else if (flagName === 'no-npm') {
        options.includeNpm = false;
      } else if (flagName === 'no-local') {
        options.includeLocal = false;
      } else if (flagName.startsWith('max-results=')) {
        const value = parseInt(flagName.split('=')[1], 10);
        if (!isNaN(value) && value > 0) {
          options.maxResults = value;
        }
      } else if (flagName.startsWith('github-token=')) {
        options.githubToken = flagName.split('=')[1];
      }
    } else if (!query) {
      // First non-flag argument is the query
      query = arg;
    }
  }

  // Validate query
  if (!query) {
    console.error('Error: Search query is required\n');
    console.log('Usage: mcp-search <query> [options]\n');
    console.log('Options:');
    console.log('  --verbose              Enable verbose output');
    console.log('  --no-color             Disable colored output');
    console.log('  --show-scores          Show similarity scores');
    console.log('  --max-results=N        Maximum number of results (default: 5)');
    console.log('  --github-token=TOKEN   GitHub API token for authentication');
    console.log('  --no-github            Disable GitHub search');
    console.log('  --no-npm               Disable npm search');
    console.log('  --no-local             Disable local scan');
    console.log('\nExamples:');
    console.log('  mcp-search filesystem');
    console.log('  mcp-search github --verbose --max-results=10');
    console.log('  mcp-search slack --no-github --no-npm');
    process.exit(1);
  }

  try {
    await searchCommand(query, options);
    process.exit(0);
  } catch (error) {
    // Error already logged by searchCommand
    process.exit(1);
  }
}

/**
 * Default export
 */
export default searchCommand;
