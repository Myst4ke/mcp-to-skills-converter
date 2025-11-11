/**
 * API Configuration
 */
export interface ApiConfig {
    /** GitHub API token for authentication (optional) */
    githubToken?: string;
    /** npm registry base URL */
    npmRegistryUrl: string;
    /** GitHub API base URL */
    githubApiUrl: string;
    /** Request timeout in milliseconds */
    timeoutMs: number;
    /** Maximum number of retry attempts for failed requests */
    maxRetryAttempts: number;
    /** Base delay for exponential backoff in milliseconds */
    retryBaseDelayMs: number;
}
/**
 * Search Configuration
 */
export interface SearchConfig {
    /** Maximum number of search results to return */
    maxResults: number;
    /** Fuzzy search threshold (0-1, lower = stricter) */
    fuzzyThreshold: number;
    /** Enable parallel search across sources */
    parallelSearch: boolean;
    /** Maximum concurrent API requests */
    maxConcurrentRequests: number;
}
/**
 * Cache Configuration
 */
export interface CacheConfig {
    /** Enable result caching */
    enabled: boolean;
    /** Cache time-to-live in hours */
    ttlHours: number;
    /** Maximum number of cache entries */
    maxSize: number;
    /** Cache storage directory */
    directory: string;
}
/**
 * Local MCP Scanner Configuration
 */
export interface LocalScannerConfig {
    /** Directories to scan for local MCPs */
    directories: string[];
}
/**
 * Logging Configuration
 */
export interface LogConfig {
    /** Log level */
    level: 'debug' | 'info' | 'warn' | 'error';
    /** Enable detailed API call logging */
    debugApiCalls: boolean;
    /** Log file path */
    filePath: string;
}
/**
 * Complete MCP Finder Configuration
 */
export interface MCPFinderConfig {
    api: ApiConfig;
    search: SearchConfig;
    cache: CacheConfig;
    localScanner: LocalScannerConfig;
    log: LogConfig;
}
/**
 * Load and validate configuration from environment variables
 */
export declare function loadConfig(): MCPFinderConfig;
/**
 * Validate configuration and throw errors for invalid values
 */
export declare function validateConfig(config: MCPFinderConfig): void;
/**
 * Create and return validated configuration instance
 */
export declare function getConfig(): MCPFinderConfig;
/**
 * Export default configuration instance
 */
export declare const config: MCPFinderConfig;
/**
 * Export configuration for testing purposes
 */
export default config;
//# sourceMappingURL=search-config.d.ts.map