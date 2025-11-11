/**
 * Local MCP scanner service
 *
 * This module provides functionality to scan the local file system for installed
 * MCP packages, reading their metadata from package.json or mcp.json files.
 *
 * @module local-scanner
 */

import * as path from 'path';
import { MCPSearchResult } from '../types/mcp-search.js';
import {
  scanDirectory,
  safeParseJsonFile,
  pathExists,
  expandTilde,
  getStandardMCPDirectories,
  // findFiles, // Unused - commented out
} from '../utils/file-system.js';

/**
 * Package.json structure (minimal subset needed for MCP detection)
 *
 * @interface PackageJson
 * @property {string} name - Package name
 * @property {string} [version] - Package version
 * @property {string} [description] - Package description
 * @property {string} [author] - Package author
 * @property {string} [license] - Package license
 * @property {string[]} [keywords] - Package keywords
 * @property {string | object} [repository] - Repository information
 * @property {object} [mcp] - MCP-specific configuration
 */
interface PackageJson {
  name: string;
  version?: string;
  description?: string;
  author?: string | { name: string; email?: string };
  license?: string;
  keywords?: string[];
  repository?: string | { url: string };
  homepage?: string;
  mcp?: {
    version?: string;
    [key: string]: unknown;
  };
}

/**
 * MCP.json structure (custom MCP metadata file)
 *
 * @interface MCPJson
 * @property {string} name - MCP name
 * @property {string} [version] - MCP version
 * @property {string} [description] - MCP description
 * @property {string} [author] - MCP author
 * @property {string} [license] - MCP license
 * @property {string[]} [keywords] - MCP keywords
 */
interface MCPJson {
  name: string;
  version?: string;
  description?: string;
  author?: string | { name: string; email?: string };
  license?: string;
  keywords?: string[];
  homepage?: string;
}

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
 * Result of scanning a single directory
 *
 * @interface DirectoryScanResult
 * @property {string} directory - Directory that was scanned
 * @property {MCPSearchResult[]} mcps - MCPs found in this directory
 * @property {string[]} warnings - Warnings encountered during scan
 * @property {string[]} errors - Errors encountered during scan
 */
interface DirectoryScanResult {
  directory: string;
  mcps: MCPSearchResult[];
  warnings: string[];
  errors: string[];
}

/**
 * Extract author name from package.json author field
 *
 * @param {string | object} author - Author field from package.json
 * @returns {string | undefined} Author name or undefined
 */
function extractAuthorName(
  author: string | { name: string; email?: string } | undefined
): string | undefined {
  if (!author) return undefined;
  if (typeof author === 'string') return author;
  return author.name;
}

/**
 * Extract repository URL from package.json repository field
 *
 * @param {string | object} repository - Repository field from package.json
 * @returns {string | undefined} Repository URL or undefined
 */
function extractRepositoryUrl(
  repository: string | { url: string } | undefined
): string | undefined {
  if (!repository) return undefined;
  if (typeof repository === 'string') return repository;
  return repository.url;
}

/**
 * Parse package.json and convert to MCPSearchResult
 *
 * @param {PackageJson} packageJson - Parsed package.json content
 * @param {string} installPath - Absolute path to the MCP installation directory
 * @returns {MCPSearchResult | null} MCP search result or null if invalid
 */
function packageJsonToMCPResult(
  packageJson: PackageJson,
  installPath: string
): MCPSearchResult | null {
  // Validate required fields
  if (!packageJson.name) {
    return null;
  }

  const result: MCPSearchResult = {
    name: packageJson.name,
    description: packageJson.description || 'No description available',
    version: packageJson.version || '0.0.0',
    source: 'local',
    installed: true,
    installPath,
    metadata: {
      author: extractAuthorName(packageJson.author),
      license: packageJson.license,
      homepage: packageJson.homepage,
      keywords: packageJson.keywords,
      repository: extractRepositoryUrl(packageJson.repository),
    },
  };

  return result;
}

/**
 * Parse mcp.json and convert to MCPSearchResult
 *
 * @param {MCPJson} mcpJson - Parsed mcp.json content
 * @param {string} installPath - Absolute path to the MCP installation directory
 * @returns {MCPSearchResult | null} MCP search result or null if invalid
 */
function mcpJsonToMCPResult(
  mcpJson: MCPJson,
  installPath: string
): MCPSearchResult | null {
  // Validate required fields
  if (!mcpJson.name) {
    return null;
  }

  const result: MCPSearchResult = {
    name: mcpJson.name,
    description: mcpJson.description || 'No description available',
    version: mcpJson.version || '0.0.0',
    source: 'local',
    installed: true,
    installPath,
    metadata: {
      author: extractAuthorName(mcpJson.author),
      license: mcpJson.license,
      homepage: mcpJson.homepage,
      keywords: mcpJson.keywords,
    },
  };

  return result;
}

/**
 * Check if a directory contains an MCP package
 *
 * Looks for package.json or mcp.json files and verifies they contain MCP-related
 * metadata (keywords, mcp configuration, etc.).
 *
 * @param {string} dirPath - Directory path to check
 * @returns {Promise<MCPSearchResult | null>} MCP result if found, null otherwise
 */
async function checkDirectoryForMCP(
  dirPath: string
): Promise<MCPSearchResult | null> {
  // Try package.json first
  const packageJsonPath = path.join(dirPath, 'package.json');
  if (await pathExists(packageJsonPath)) {
    const parseResult = await safeParseJsonFile<PackageJson>(packageJsonPath);

    if (parseResult.success && parseResult.data) {
      const pkg = parseResult.data;

      // Check if it's an MCP package
      const isMCP =
        pkg.mcp !== undefined ||
        (pkg.keywords &&
          pkg.keywords.some((kw) =>
            kw.toLowerCase().includes('mcp') || kw.toLowerCase().includes('model-context-protocol')
          )) ||
        pkg.name.toLowerCase().includes('mcp');

      if (isMCP) {
        return packageJsonToMCPResult(pkg, dirPath);
      }
    }
  }

  // Try mcp.json as fallback
  const mcpJsonPath = path.join(dirPath, 'mcp.json');
  if (await pathExists(mcpJsonPath)) {
    const parseResult = await safeParseJsonFile<MCPJson>(mcpJsonPath);

    if (parseResult.success && parseResult.data) {
      return mcpJsonToMCPResult(parseResult.data, dirPath);
    }
  }

  return null;
}

/**
 * Scan a single directory for installed MCPs
 *
 * @param {string} dirPath - Directory path to scan
 * @param {ScanOptions} [options] - Scan options
 * @returns {Promise<DirectoryScanResult>} Scan results for this directory
 */
async function scanSingleDirectory(
  dirPath: string,
  options: ScanOptions = {}
): Promise<DirectoryScanResult> {
  const { verbose = false, logger = console.log } = options;
  const result: DirectoryScanResult = {
    directory: dirPath,
    mcps: [],
    warnings: [],
    errors: [],
  };

  // Expand tilde in path
  const expandedPath = expandTilde(dirPath);

  if (verbose) {
    logger(`Scanning directory: ${expandedPath}`);
  }

  // Check if directory exists
  if (!(await pathExists(expandedPath))) {
    result.warnings.push(`Directory does not exist: ${expandedPath}`);
    return result;
  }

  try {
    // Scan for subdirectories (potential MCP packages)
    const scanResult = await scanDirectory(expandedPath, { recursive: false });

    if (scanResult.errors.length > 0) {
      result.warnings.push(...scanResult.errors);
    }

    // Check each subdirectory for MCP packages
    for (const subDir of scanResult.directories) {
      try {
        const mcpResult = await checkDirectoryForMCP(subDir);
        if (mcpResult) {
          result.mcps.push(mcpResult);
          if (verbose) {
            logger(`  Found MCP: ${mcpResult.name} (${mcpResult.version})`);
          }
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        result.warnings.push(
          `Error checking directory ${subDir}: ${errorMessage}`
        );
      }
    }

    // Also check if the directory itself is an MCP package
    try {
      const mcpResult = await checkDirectoryForMCP(expandedPath);
      if (mcpResult) {
        result.mcps.push(mcpResult);
        if (verbose) {
          logger(`  Found MCP: ${mcpResult.name} (${mcpResult.version})`);
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      result.warnings.push(
        `Error checking directory ${expandedPath}: ${errorMessage}`
      );
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(
      `Failed to scan directory ${expandedPath}: ${errorMessage}`
    );
  }

  return result;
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
export async function scanLocalMCPs(
  options: ScanOptions = {}
): Promise<MCPSearchResult[]> {
  const { additionalPaths = [], verbose = false, logger = console.log } = options;

  if (verbose) {
    logger('Starting local MCP scan...');
  }

  // Collect all directories to scan
  const directoriesToScan = [
    ...getStandardMCPDirectories(),
    ...additionalPaths,
  ];

  if (verbose) {
    logger(`Scanning ${directoriesToScan.length} directories`);
  }

  // Scan all directories
  const scanResults = await Promise.all(
    directoriesToScan.map((dir) => scanSingleDirectory(dir, options))
  );

  // Collect all MCPs and deduplicate by name
  const mcpMap = new Map<string, MCPSearchResult>();
  const allWarnings: string[] = [];
  const allErrors: string[] = [];

  for (const scanResult of scanResults) {
    // Collect warnings and errors
    allWarnings.push(...scanResult.warnings);
    allErrors.push(...scanResult.errors);

    // Add MCPs to map (first occurrence wins for deduplication)
    for (const mcp of scanResult.mcps) {
      if (!mcpMap.has(mcp.name)) {
        mcpMap.set(mcp.name, mcp);
      } else if (verbose) {
        logger(
          `  Skipping duplicate MCP: ${mcp.name} at ${mcp.installPath}`
        );
      }
    }
  }

  // Log summary
  if (verbose) {
    logger(`\nScan complete:`);
    logger(`  Found ${mcpMap.size} unique MCPs`);
    logger(`  Warnings: ${allWarnings.length}`);
    logger(`  Errors: ${allErrors.length}`);
  }

  // Log warnings if present
  if (allWarnings.length > 0 && verbose) {
    logger('\nWarnings:');
    allWarnings.forEach((warning) => logger(`  - ${warning}`));
  }

  // Log errors if present (always log errors, even in non-verbose mode)
  if (allErrors.length > 0) {
    const errorLogger = verbose ? logger : console.error;
    errorLogger('\nErrors during local MCP scan:');
    allErrors.forEach((error) => errorLogger(`  - ${error}`));
  }

  return Array.from(mcpMap.values());
}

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
export async function findLocalMCP(
  name: string,
  options: ScanOptions = {}
): Promise<MCPSearchResult | null> {
  const mcps = await scanLocalMCPs(options);
  return mcps.find((mcp) => mcp.name === name) || null;
}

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
export async function isMCPInstalled(name: string): Promise<boolean> {
  const mcp = await findLocalMCP(name, { verbose: false });
  return mcp !== null;
}
