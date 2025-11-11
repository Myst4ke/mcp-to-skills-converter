/**
 * File system utilities for MCP discovery
 *
 * This module provides reusable utilities for file system operations,
 * including safe JSON parsing, directory scanning, and error handling.
 *
 * @module file-system
 */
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
export declare function safeParseJsonFile<T>(filePath: string): Promise<ParseResult<T>>;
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
export declare function pathExists(targetPath: string): Promise<boolean>;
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
export declare function isDirectory(targetPath: string): Promise<boolean>;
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
export declare function scanDirectory(dirPath: string, options?: {
    recursive?: boolean;
    maxDepth?: number;
}): Promise<ScanResult>;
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
export declare function findFiles(dirPath: string, pattern: string | RegExp, options?: {
    recursive?: boolean;
}): Promise<string[]>;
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
export declare function expandTilde(targetPath: string): string;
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
export declare function getStandardMCPDirectories(): string[];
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
export declare function safeReadFile(filePath: string): Promise<string | null>;
//# sourceMappingURL=file-system.d.ts.map