/**
 * Data model for MCP search functionality
 *
 * This module defines the core types and interfaces for the MCP Finder system,
 * including search results, metadata, and source information.
 *
 * @module mcp-search
 */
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
export function isMCPSource(value) {
    return (typeof value === 'string' &&
        (value === 'npm' || value === 'github' || value === 'local'));
}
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
export function isMCPMetadata(value) {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const metadata = value;
    // All fields are optional, so we check only if they exist
    if (metadata.author !== undefined && typeof metadata.author !== 'string') {
        return false;
    }
    if (metadata.license !== undefined && typeof metadata.license !== 'string') {
        return false;
    }
    if (metadata.homepage !== undefined && typeof metadata.homepage !== 'string') {
        return false;
    }
    if (metadata.keywords !== undefined) {
        if (!Array.isArray(metadata.keywords)) {
            return false;
        }
        if (!metadata.keywords.every((k) => typeof k === 'string')) {
            return false;
        }
    }
    if (metadata.repository !== undefined && typeof metadata.repository !== 'string') {
        return false;
    }
    if (metadata.lastUpdated !== undefined) {
        if (!(metadata.lastUpdated instanceof Date)) {
            return false;
        }
    }
    if (metadata.downloads !== undefined && typeof metadata.downloads !== 'number') {
        return false;
    }
    if (metadata.stars !== undefined && typeof metadata.stars !== 'number') {
        return false;
    }
    return true;
}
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
export function isMCPSearchResult(value) {
    if (typeof value !== 'object' || value === null) {
        return false;
    }
    const result = value;
    // Check required fields
    if (typeof result.name !== 'string' || result.name.length === 0) {
        return false;
    }
    if (typeof result.description !== 'string') {
        return false;
    }
    if (typeof result.version !== 'string' || result.version.length === 0) {
        return false;
    }
    if (!isMCPSource(result.source)) {
        return false;
    }
    if (typeof result.installed !== 'boolean') {
        return false;
    }
    // Check optional fields if they exist
    if (result.installPath !== undefined && typeof result.installPath !== 'string') {
        return false;
    }
    if (result.similarityScore !== undefined) {
        if (typeof result.similarityScore !== 'number') {
            return false;
        }
        // Similarity score should be between 0 and 1
        if (result.similarityScore < 0 || result.similarityScore > 1) {
            return false;
        }
    }
    if (result.metadata !== undefined && !isMCPMetadata(result.metadata)) {
        return false;
    }
    return true;
}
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
export function isMCPSearchResultArray(value) {
    return Array.isArray(value) && value.every(isMCPSearchResult);
}
//# sourceMappingURL=mcp-search.js.map