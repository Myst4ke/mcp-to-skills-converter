/**
 * Local MCP scanner service
 *
 * This module provides functionality to scan the local file system for installed
 * MCP packages, reading their metadata from package.json or mcp.json files.
 *
 * @module local-scanner
 */
import { MCPSearchResult } from '../types/mcp-search.js';
/**
 * Options for local MCP scanning
 *
 * @interface ScanOptions
 * @property {string[]} [additionalPaths] - Additional directories to scan beyond standard locations
 * @property {boolean} [verbose] - Enable verbose logging
 * @property {(message: string) => void} [logger] - Custom logger function
 */
export interface ScanOptions {
    additionalPaths?: string[];
    verbose?: boolean;
    logger?: (message: string) => void;
}
/**
 * Scan local file system for installed MCP packages
 *
 * Scans standard MCP directories and any additional paths provided in options.
 * Returns all discovered MCPs with their metadata and installation paths.
 *
 * @param {ScanOptions} [options] - Scan options
 * @returns {Promise<MCPSearchResult[]>} List of installed MCPs found
 *
 * @example
 * ```typescript
 * // Scan standard directories
 * const mcps = await scanLocalMCPs();
 * console.log(`Found ${mcps.length} installed MCPs`);
 *
 * // Scan with additional paths and verbose logging
 * const mcps = await scanLocalMCPs({
 *   additionalPaths: ['/custom/mcp/path'],
 *   verbose: true,
 *   logger: (msg) => console.log(msg)
 * });
 * ```
 */
export declare function scanLocalMCPs(options?: ScanOptions): Promise<MCPSearchResult[]>;
/**
 * Find a specific MCP by name in local installations
 *
 * @param {string} name - MCP name to search for
 * @param {ScanOptions} [options] - Scan options
 * @returns {Promise<MCPSearchResult | null>} MCP if found, null otherwise
 *
 * @example
 * ```typescript
 * const mcp = await findLocalMCP('filesystem-server');
 * if (mcp) {
 *   console.log(`Found at: ${mcp.installPath}`);
 * } else {
 *   console.log('MCP not installed locally');
 * }
 * ```
 */
export declare function findLocalMCP(name: string, options?: ScanOptions): Promise<MCPSearchResult | null>;
/**
 * Check if an MCP is installed locally
 *
 * @param {string} name - MCP name to check
 * @returns {Promise<boolean>} True if MCP is installed locally
 *
 * @example
 * ```typescript
 * if (await isMCPInstalled('filesystem-server')) {
 *   console.log('MCP is already installed');
 * }
 * ```
 */
export declare function isMCPInstalled(name: string): Promise<boolean>;
//# sourceMappingURL=local-scanner.d.ts.map