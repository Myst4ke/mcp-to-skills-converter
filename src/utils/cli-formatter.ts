/**
 * CLI Formatter Utilities
 *
 * Provides formatting utilities for CLI output including colored text,
 * search result formatting, and table displays.
 *
 * @module cli-formatter
 */

import chalk from 'chalk';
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
export function formatSearchResult(
  result: MCPSearchResult,
  index: number,
  options: FormatOptions = {}
): string {
  const {
    color = true,
    showInstalled = true,
    showVersion = true,
    showSource = true,
    showScore = false,
    maxDescriptionLength = 80,
  } = options;

  const lines: string[] = [];

  // Line 1: Number and name with optional installation badge
  let line1 = `${index}. ${result.name}`;
  if (showInstalled && result.installed) {
    line1 += color ? chalk.green(' [INSTALLED]') : ' [INSTALLED]';
  }
  lines.push(color ? chalk.bold.cyan(line1) : line1);

  // Line 2: Description (truncated if too long)
  let description = result.description;
  if (description.length > maxDescriptionLength) {
    description = description.substring(0, maxDescriptionLength - 3) + '...';
  }
  lines.push(`   ${color ? chalk.gray(description) : description}`);

  // Line 3: Metadata (version, source, score)
  const metadataItems: string[] = [];

  if (showVersion) {
    metadataItems.push(`Version: ${result.version}`);
  }

  if (showSource) {
    const sourceColor = getSourceColor(result.source);
    const sourceText = `Source: ${result.source}`;
    metadataItems.push(color ? sourceColor(sourceText) : sourceText);
  }

  if (showScore && result.similarityScore !== undefined) {
    const scoreText = `Match: ${(result.similarityScore * 100).toFixed(0)}%`;
    metadataItems.push(color ? chalk.yellow(scoreText) : scoreText);
  }

  if (metadataItems.length > 0) {
    const metadataLine = `   ${metadataItems.join(' | ')}`;
    lines.push(color ? chalk.dim(metadataLine) : metadataLine);
  }

  return lines.join('\n');
}

/**
 * Get color function for source
 *
 * @param source - MCP source type
 * @returns Chalk color function
 */
function getSourceColor(source: string): (text: string) => string {
  switch (source) {
    case 'npm':
      return chalk.red;
    case 'github':
      return chalk.blue;
    case 'local':
      return chalk.green;
    default:
      return chalk.white;
  }
}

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
export function formatSearchResults(
  results: MCPSearchResult[],
  options: FormatOptions = {}
): string {
  if (results.length === 0) {
    return '';
  }

  return results
    .map((result, index) => formatSearchResult(result, index + 1, options))
    .join('\n\n');
}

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
export function formatSearchHeader(
  query: string,
  count: number,
  color = true
): string {
  const header = `Search results for "${query}" (${count} found)`;
  return color ? chalk.bold.white(header) : header;
}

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
export function formatEmptyResults(_query: string, color = true): string {
  const lines = [
    color ? chalk.yellow('No MCPs found matching your query.') : 'No MCPs found matching your query.',
    '',
    'Suggestions:',
    '  - Check your spelling',
    '  - Try a more general search term',
    '  - Try searching for common MCP keywords like "filesystem", "git", "slack"',
    '  - Browse the npm registry at https://www.npmjs.com/search?q=keywords:mcp',
    '',
  ];

  return lines.join('\n');
}

/**
 * Format error message for search failures
 *
 * @param error - Error that occurred
 * @param color - Use colored output
 * @returns Formatted error message
 */
export function formatSearchError(error: Error, color = true): string {
  const lines = [
    color ? chalk.red.bold('Search Error') : 'Search Error',
    '',
    color ? chalk.red(error.message) : error.message,
    '',
  ];

  // Add helpful suggestions based on error type
  if (error.message.includes('network') || error.message.includes('connection')) {
    lines.push('Suggestions:');
    lines.push('  - Check your internet connection');
    lines.push('  - Try again in a few moments');
    lines.push('  - Check if you can access npm and GitHub in your browser');
    lines.push('');
  } else if (error.message.includes('timeout')) {
    lines.push('Suggestions:');
    lines.push('  - The search took too long - try again');
    lines.push('  - Check your internet connection speed');
    lines.push('');
  } else if (error.message.includes('rate limit')) {
    lines.push('Suggestions:');
    lines.push('  - You have made too many requests');
    lines.push('  - Wait a few minutes and try again');
    lines.push('  - For GitHub: Set GITHUB_TOKEN environment variable for higher limits');
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Format a progress message
 *
 * @param message - Progress message
 * @param color - Use colored output
 * @returns Formatted progress message
 */
export function formatProgress(message: string, color = true): string {
  return color ? chalk.cyan(message) : message;
}

/**
 * Format a success message
 *
 * @param message - Success message
 * @param color - Use colored output
 * @returns Formatted success message
 */
export function formatSuccess(message: string, color = true): string {
  return color ? chalk.green(message) : message;
}

/**
 * Format a warning message
 *
 * @param message - Warning message
 * @param color - Use colored output
 * @returns Formatted warning message
 */
export function formatWarning(message: string, color = true): string {
  return color ? chalk.yellow(message) : message;
}

/**
 * Create a separator line
 *
 * @param width - Width of the separator (default: 80)
 * @param char - Character to use (default: '-')
 * @param color - Use colored output
 * @returns Separator line
 */
export function formatSeparator(
  width = 80,
  char = '-',
  color = true
): string {
  const line = char.repeat(width);
  return color ? chalk.dim(line) : line;
}

/**
 * Format installation status badge
 *
 * @param installed - Whether the MCP is installed
 * @param color - Use colored output
 * @returns Formatted status badge
 */
export function formatInstallStatus(installed: boolean, color = true): string {
  if (installed) {
    return color ? chalk.green('[INSTALLED]') : '[INSTALLED]';
  } else {
    return color ? chalk.gray('[NOT INSTALLED]') : '[NOT INSTALLED]';
  }
}
