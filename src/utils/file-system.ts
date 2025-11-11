/**
 * File system utilities for MCP discovery
 *
 * This module provides reusable utilities for file system operations,
 * including safe JSON parsing, directory scanning, and error handling.
 *
 * @module file-system
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { homedir } from 'os';

/**
 * Result of a safe JSON parse operation
 *
 * @interface ParseResult
 * @template T - Expected type of the parsed JSON
 * @property {boolean} success - Whether parsing succeeded
 * @property {T} [data] - Parsed data (only present if success is true)
 * @property {string} [error] - Error message (only present if success is false)
 */
export interface ParseResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Result of a directory scan operation
 *
 * @interface ScanResult
 * @property {string[]} directories - List of subdirectory paths found
 * @property {string[]} files - List of file paths found
 * @property {string[]} errors - List of error messages encountered during scan
 */
export interface ScanResult {
  directories: string[];
  files: string[];
  errors: string[];
}

/**
 * Safely parse JSON file with error handling
 *
 * Reads a JSON file and attempts to parse it, returning a result object
 * that indicates success or failure. This prevents crashes from malformed
 * JSON files.
 *
 * @template T - Expected type of the parsed JSON
 * @param {string} filePath - Absolute path to the JSON file
 * @returns {Promise<ParseResult<T>>} Result object with success status and data or error
 *
 * @example
 * ```typescript
 * const result = await safeParseJsonFile<PackageJson>('/path/to/package.json');
 * if (result.success) {
 *   console.log('Package name:', result.data.name);
 * } else {
 *   console.error('Failed to parse:', result.error);
 * }
 * ```
 */
export async function safeParseJsonFile<T>(
  filePath: string
): Promise<ParseResult<T>> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(content) as T;
    return { success: true, data };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: `Failed to parse ${filePath}: ${errorMessage}`,
    };
  }
}

/**
 * Check if a path exists and is accessible
 *
 * @param {string} targetPath - Path to check
 * @returns {Promise<boolean>} True if path exists and is accessible
 *
 * @example
 * ```typescript
 * if (await pathExists('/path/to/directory')) {
 *   console.log('Directory exists');
 * }
 * ```
 */
export async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a path is a directory
 *
 * @param {string} targetPath - Path to check
 * @returns {Promise<boolean>} True if path is a directory
 *
 * @example
 * ```typescript
 * if (await isDirectory('/path/to/item')) {
 *   console.log('Path is a directory');
 * }
 * ```
 */
export async function isDirectory(targetPath: string): Promise<boolean> {
  try {
    const stats = await fs.stat(targetPath);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Scan a directory for subdirectories and files
 *
 * Reads a directory and returns lists of subdirectories and files.
 * Handles permission errors gracefully by logging them and continuing.
 *
 * @param {string} dirPath - Directory path to scan
 * @param {object} options - Scan options
 * @param {boolean} [options.recursive=false] - Whether to scan recursively
 * @param {number} [options.maxDepth=1] - Maximum recursion depth (only used if recursive is true)
 * @returns {Promise<ScanResult>} Scan results with directories, files, and errors
 *
 * @example
 * ```typescript
 * const result = await scanDirectory('/path/to/dir', { recursive: false });
 * console.log(`Found ${result.directories.length} directories`);
 * console.log(`Found ${result.files.length} files`);
 * if (result.errors.length > 0) {
 *   console.warn('Errors:', result.errors);
 * }
 * ```
 */
export async function scanDirectory(
  dirPath: string,
  options: { recursive?: boolean; maxDepth?: number } = {}
): Promise<ScanResult> {
  const { recursive = false, maxDepth = 1 } = options;
  const result: ScanResult = {
    directories: [],
    files: [],
    errors: [],
  };

  try {
    // Check if directory exists and is accessible
    if (!(await pathExists(dirPath))) {
      result.errors.push(`Directory does not exist: ${dirPath}`);
      return result;
    }

    if (!(await isDirectory(dirPath))) {
      result.errors.push(`Path is not a directory: ${dirPath}`);
      return result;
    }

    // Read directory contents
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      try {
        if (entry.isDirectory()) {
          result.directories.push(fullPath);

          // Recursive scan if enabled and within depth limit
          if (recursive && maxDepth > 1) {
            const subResult = await scanDirectory(fullPath, {
              recursive: true,
              maxDepth: maxDepth - 1,
            });
            result.directories.push(...subResult.directories);
            result.files.push(...subResult.files);
            result.errors.push(...subResult.errors);
          }
        } else if (entry.isFile()) {
          result.files.push(fullPath);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        result.errors.push(`Error accessing ${fullPath}: ${errorMessage}`);
      }
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(`Error scanning directory ${dirPath}: ${errorMessage}`);
  }

  return result;
}

/**
 * Find files matching a specific pattern in a directory
 *
 * @param {string} dirPath - Directory to search
 * @param {string | RegExp} pattern - Pattern to match (filename or regex)
 * @param {object} options - Search options
 * @param {boolean} [options.recursive=false] - Whether to search recursively
 * @returns {Promise<string[]>} List of matching file paths
 *
 * @example
 * ```typescript
 * // Find all package.json files
 * const packageFiles = await findFiles('/path/to/dir', 'package.json', { recursive: true });
 *
 * // Find all JSON files using regex
 * const jsonFiles = await findFiles('/path/to/dir', /\.json$/, { recursive: true });
 * ```
 */
export async function findFiles(
  dirPath: string,
  pattern: string | RegExp,
  options: { recursive?: boolean } = {}
): Promise<string[]> {
  const { recursive = false } = options;
  const scanResult = await scanDirectory(dirPath, {
    recursive,
    maxDepth: recursive ? 10 : 1,
  });

  // Convert string pattern to regex if needed
  const regex =
    typeof pattern === 'string'
      ? new RegExp(`^${pattern.replace(/\*/g, '.*')}$`)
      : pattern;

  // Filter files that match the pattern
  return scanResult.files.filter((file) => {
    const basename = path.basename(file);
    return regex.test(basename);
  });
}

/**
 * Expand tilde (~) in path to user's home directory
 *
 * @param {string} targetPath - Path that may contain ~
 * @returns {string} Expanded path
 *
 * @example
 * ```typescript
 * const expanded = expandTilde('~/.claude/mcps');
 * // Returns: '/home/username/.claude/mcps' on Linux
 * // Returns: 'C:\\Users\\username\\.claude\\mcps' on Windows
 * ```
 */
export function expandTilde(targetPath: string): string {
  if (targetPath.startsWith('~/') || targetPath === '~') {
    return path.join(homedir(), targetPath.slice(1));
  }
  return targetPath;
}

/**
 * Get standard MCP directory locations
 *
 * Returns a list of standard directories where MCPs may be installed.
 * This includes the Claude Code default directory and common alternatives.
 *
 * @returns {string[]} List of absolute paths to check for installed MCPs
 *
 * @example
 * ```typescript
 * const mcpDirs = getStandardMCPDirectories();
 * console.log('Checking directories:', mcpDirs);
 * ```
 */
export function getStandardMCPDirectories(): string[] {
  const home = homedir();

  return [
    // Claude Code default MCP directory
    path.join(home, '.claude', 'mcps'),

    // Alternative common locations
    path.join(home, '.config', 'claude', 'mcps'),
    path.join(home, 'AppData', 'Local', 'Claude', 'mcps'), // Windows
    path.join(home, 'Library', 'Application Support', 'Claude', 'mcps'), // macOS

    // Global node_modules (for globally installed npm packages)
    path.join(home, '.npm-global', 'lib', 'node_modules'),
    path.join(home, '.yarn', 'global', 'node_modules'),
  ];
}

/**
 * Read file safely with error handling
 *
 * @param {string} filePath - File path to read
 * @returns {Promise<string | null>} File contents or null if error
 *
 * @example
 * ```typescript
 * const content = await safeReadFile('/path/to/file.txt');
 * if (content !== null) {
 *   console.log('File contents:', content);
 * }
 * ```
 */
export async function safeReadFile(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch {
    return null;
  }
}
