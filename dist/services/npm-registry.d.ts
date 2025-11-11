/**
 * npm Registry Search Service
 *
 * Implements service to query npm registry API for MCP packages,
 * parse responses into MCPSearchResult format, and handle errors gracefully.
 * Includes rate limiting respect, timeout handling, and response caching.
 *
 * @module npm-registry
 */
import { MCPSearchResult } from '../types/mcp-search.js';
/**
 * npm Registry configuration
 */
export interface NpmRegistryConfig {
    /** npm registry base URL */
    registryUrl: string;
    /** Request timeout in milliseconds */
    timeoutMs: number;
    /** Maximum number of retry attempts */
    maxRetryAttempts: number;
    /** Base delay for exponential backoff in milliseconds */
    retryBaseDelayMs: number;
    /** Cache TTL in hours */
    cacheTtlHours: number;
}
/**
 * npm Registry Search Service
 */
export declare class NpmRegistryService {
    private httpClient;
    private cache;
    private config;
    constructor(config: NpmRegistryConfig);
    /**
     * Search npm registry for MCP packages
     *
     * @param query - Search query string
     * @returns Array of MCPSearchResult objects
     *
     * @example
     * ```typescript
     * const service = new NpmRegistryService(config);
     * const results = await service.search('filesystem');
     * console.log(`Found ${results.length} packages`);
     * ```
     */
    search(query: string): Promise<MCPSearchResult[]>;
    /**
     * Build npm registry search URL with MCP-specific filters
     */
    private buildSearchUrl;
    /**
     * Parse npm API response into MCPSearchResult format
     */
    private parseResponse;
    /**
     * Clear the search cache
     */
    clearCache(): void;
    /**
     * Get cache statistics
     */
    getCacheStats(): {
        size: number;
        maxSize: number;
    };
}
/**
 * Create npm registry service with default configuration
 */
export declare function createNpmRegistryService(config?: Partial<NpmRegistryConfig>): NpmRegistryService;
//# sourceMappingURL=npm-registry.d.ts.map