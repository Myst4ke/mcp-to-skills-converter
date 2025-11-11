/**
 * Data model for MCP search functionality
 *
 * This module defines the core types and interfaces for the MCP Finder system,
 * including search results, metadata, and source information.
 *
 * @module mcp-search
 */
/**
 * Source of an MCP package
 *
 * Represents where an MCP was discovered:
 * - npm: Found in the npm registry
 * - github: Found via GitHub API search
 * - local: Found on the local filesystem
 *
 * @example
 * ```typescript
 * const source: MCPSource = 'npm';
 * ```
 */
export type MCPSource = 'npm' | 'github' | 'local';
/**
 * Additional metadata about an MCP package
 *
 * Contains supplementary information that helps users make informed
 * decisions when selecting MCPs.
 *
 * @interface MCPMetadata
 * @property {string} [author] - Package author or maintainer name
 * @property {string} [license] - Software license (e.g., "MIT", "Apache-2.0")
 * @property {string} [homepage] - URL to the package homepage or repository
 * @property {string[]} [keywords] - Keywords or tags associated with the package
 * @property {string} [repository] - Repository URL (e.g., GitHub repository)
 * @property {Date} [lastUpdated] - Timestamp of the last package update
 * @property {number} [downloads] - Download count (for npm packages)
 * @property {number} [stars] - Star count (for GitHub repositories)
 *
 * @example
 * ```typescript
 * const metadata: MCPMetadata = {
 *   author: 'john-doe',
 *   license: 'MIT',
 *   homepage: 'https://github.com/john-doe/my-mcp',
 *   keywords: ['mcp', 'automation', 'cli'],
 *   repository: 'https://github.com/john-doe/my-mcp',
 *   lastUpdated: new Date('2025-01-15'),
 *   downloads: 5000,
 *   stars: 120
 * };
 * ```
 */
export interface MCPMetadata {
    author?: string;
    license?: string;
    homepage?: string;
    keywords?: string[];
    repository?: string;
    lastUpdated?: Date;
    downloads?: number;
    stars?: number;
}
/**
 * Complete MCP search result
 *
 * Represents a single MCP package found during search, containing
 * all information needed for display, selection, and installation.
 *
 * @interface MCPSearchResult
 * @property {string} name - Package name (unique identifier)
 * @property {string} description - Brief description of the MCP's functionality
 * @property {string} version - Semantic version string (e.g., "1.2.3")
 * @property {MCPSource} source - Where the MCP was discovered
 * @property {boolean} installed - Whether the MCP is already installed locally
 * @property {string} [installPath] - Local filesystem path (only for installed MCPs)
 * @property {number} [similarityScore] - Fuzzy match score (0-1, higher is better)
 * @property {MCPMetadata} [metadata] - Additional package metadata
 *
 * @example
 * ```typescript
 * const result: MCPSearchResult = {
 *   name: '@modelcontextprotocol/server-filesystem',
 *   description: 'MCP server for filesystem operations',
 *   version: '2.1.0',
 *   source: 'npm',
 *   installed: false,
 *   similarityScore: 0.95,
 *   metadata: {
 *     author: 'Anthropic',
 *     license: 'MIT',
 *     homepage: 'https://github.com/modelcontextprotocol/servers',
 *     keywords: ['mcp', 'filesystem', 'server'],
 *     downloads: 12500
 *   }
 * };
 * ```
 */
export interface MCPSearchResult {
    name: string;
    description: string;
    version: string;
    source: MCPSource;
    installed: boolean;
    installPath?: string;
    similarityScore?: number;
    metadata?: MCPMetadata;
}
/**
 * Type guard to check if a value is a valid MCPSource
 *
 * @param {unknown} value - Value to check
 * @returns {value is MCPSource} True if value is a valid MCPSource
 *
 * @example
 * ```typescript
 * const value: unknown = 'npm';
 * if (isMCPSource(value)) {
 *   // TypeScript knows value is MCPSource here
 *   console.log(`Valid source: ${value}`);
 * }
 * ```
 */
export declare function isMCPSource(value: unknown): value is MCPSource;
/**
 * Type guard to check if a value is a valid MCPMetadata object
 *
 * Validates that the value is an object with the correct structure.
 * All fields are optional, so an empty object is valid.
 *
 * @param {unknown} value - Value to check
 * @returns {value is MCPMetadata} True if value is a valid MCPMetadata
 *
 * @example
 * ```typescript
 * const data: unknown = JSON.parse(jsonString);
 * if (isMCPMetadata(data)) {
 *   // TypeScript knows data is MCPMetadata here
 *   console.log(`Author: ${data.author ?? 'Unknown'}`);
 * }
 * ```
 */
export declare function isMCPMetadata(value: unknown): value is MCPMetadata;
/**
 * Type guard to check if a value is a valid MCPSearchResult object
 *
 * Validates that the value has all required fields with correct types.
 * This is useful for validating data from external sources (APIs, files).
 *
 * @param {unknown} value - Value to check
 * @returns {value is MCPSearchResult} True if value is a valid MCPSearchResult
 *
 * @example
 * ```typescript
 * const apiResponse: unknown = await fetchMCPData();
 * if (isMCPSearchResult(apiResponse)) {
 *   // TypeScript knows apiResponse is MCPSearchResult here
 *   console.log(`Found MCP: ${apiResponse.name}`);
 * } else {
 *   console.error('Invalid MCP data received');
 * }
 * ```
 */
export declare function isMCPSearchResult(value: unknown): value is MCPSearchResult;
/**
 * Type guard to check if an array contains only valid MCPSearchResult objects
 *
 * @param {unknown} value - Value to check
 * @returns {value is MCPSearchResult[]} True if value is an array of MCPSearchResults
 *
 * @example
 * ```typescript
 * const searchResults: unknown = await performSearch('filesystem');
 * if (isMCPSearchResultArray(searchResults)) {
 *   // TypeScript knows searchResults is MCPSearchResult[] here
 *   searchResults.forEach(result => {
 *     console.log(result.name);
 *   });
 * }
 * ```
 */
export declare function isMCPSearchResultArray(value: unknown): value is MCPSearchResult[];
//# sourceMappingURL=mcp-search.d.ts.map