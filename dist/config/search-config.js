import * as path from 'path';
import * as os from 'os';
import { config as dotenvConfig } from 'dotenv';
// Load environment variables from .env file
dotenvConfig();
/**
 * Default configuration directory in user's home
 */
const DEFAULT_CONFIG_DIR = path.join(os.homedir(), '.mcp-finder');
/**
 * Default directories for local MCP scanning
 */
const DEFAULT_MCP_DIRS = [
    path.join(os.homedir(), '.claude', 'mcps'),
    path.join(os.homedir(), '.config', 'claude', 'mcps'),
];
/**
 * Parse comma-separated environment variable into array
 */
function parseArrayEnv(envVar, defaultValue) {
    if (!envVar || envVar.trim() === '') {
        return defaultValue;
    }
    return envVar.split(',').map(s => s.trim()).filter(s => s.length > 0);
}
/**
 * Parse boolean environment variable
 */
function parseBooleanEnv(envVar, defaultValue) {
    if (!envVar) {
        return defaultValue;
    }
    return envVar.toLowerCase() === 'true' || envVar === '1';
}
/**
 * Parse integer environment variable
 */
function parseIntEnv(envVar, defaultValue) {
    if (!envVar) {
        return defaultValue;
    }
    const parsed = parseInt(envVar, 10);
    return isNaN(parsed) ? defaultValue : parsed;
}
/**
 * Parse float environment variable
 */
function parseFloatEnv(envVar, defaultValue) {
    if (!envVar) {
        return defaultValue;
    }
    const parsed = parseFloat(envVar);
    return isNaN(parsed) ? defaultValue : parsed;
}
/**
 * Validate log level
 */
function parseLogLevel(envVar) {
    const level = envVar?.toLowerCase();
    if (level === 'debug' || level === 'info' || level === 'warn' || level === 'error') {
        return level;
    }
    return 'info';
}
/**
 * Load and validate configuration from environment variables
 */
export function loadConfig() {
    const config = {
        api: {
            githubToken: process.env.GITHUB_TOKEN,
            npmRegistryUrl: process.env.NPM_REGISTRY_URL || 'https://registry.npmjs.org',
            githubApiUrl: process.env.GITHUB_API_URL || 'https://api.github.com',
            timeoutMs: parseIntEnv(process.env.SEARCH_TIMEOUT_MS, 5000),
            maxRetryAttempts: parseIntEnv(process.env.MAX_RETRY_ATTEMPTS, 3),
            retryBaseDelayMs: parseIntEnv(process.env.RETRY_BASE_DELAY_MS, 1000),
        },
        search: {
            maxResults: parseIntEnv(process.env.MAX_SEARCH_RESULTS, 5),
            fuzzyThreshold: parseFloatEnv(process.env.FUZZY_SEARCH_THRESHOLD, 0.4),
            parallelSearch: parseBooleanEnv(process.env.PARALLEL_SEARCH, true),
            maxConcurrentRequests: parseIntEnv(process.env.MAX_CONCURRENT_REQUESTS, 3),
        },
        cache: {
            enabled: parseBooleanEnv(process.env.CACHE_ENABLED, true),
            ttlHours: parseIntEnv(process.env.CACHE_TTL_HOURS, 24),
            maxSize: parseIntEnv(process.env.CACHE_MAX_SIZE, 1000),
            directory: process.env.CACHE_DIR || path.join(DEFAULT_CONFIG_DIR, 'cache'),
        },
        localScanner: {
            directories: parseArrayEnv(process.env.LOCAL_MCP_DIRS, DEFAULT_MCP_DIRS),
        },
        log: {
            level: parseLogLevel(process.env.LOG_LEVEL),
            debugApiCalls: parseBooleanEnv(process.env.DEBUG_API_CALLS, false),
            filePath: process.env.LOG_FILE_PATH || path.join(DEFAULT_CONFIG_DIR, 'logs', 'mcp-finder.log'),
        },
    };
    return config;
}
/**
 * Validate configuration and throw errors for invalid values
 */
export function validateConfig(config) {
    // Validate search threshold
    if (config.search.fuzzyThreshold < 0 || config.search.fuzzyThreshold > 1) {
        throw new Error(`Invalid fuzzy search threshold: ${config.search.fuzzyThreshold}. Must be between 0 and 1.`);
    }
    // Validate max results
    if (config.search.maxResults < 1 || config.search.maxResults > 100) {
        throw new Error(`Invalid max search results: ${config.search.maxResults}. Must be between 1 and 100.`);
    }
    // Validate timeout
    if (config.api.timeoutMs < 1000 || config.api.timeoutMs > 60000) {
        throw new Error(`Invalid timeout: ${config.api.timeoutMs}ms. Must be between 1000 and 60000.`);
    }
    // Validate cache TTL
    if (config.cache.ttlHours < 1 || config.cache.ttlHours > 168) {
        throw new Error(`Invalid cache TTL: ${config.cache.ttlHours}h. Must be between 1 and 168 (1 week).`);
    }
    // Validate cache size
    if (config.cache.maxSize < 10 || config.cache.maxSize > 10000) {
        throw new Error(`Invalid cache size: ${config.cache.maxSize}. Must be between 10 and 10000.`);
    }
    // Validate retry attempts
    if (config.api.maxRetryAttempts < 0 || config.api.maxRetryAttempts > 10) {
        throw new Error(`Invalid retry attempts: ${config.api.maxRetryAttempts}. Must be between 0 and 10.`);
    }
    // Validate concurrent requests
    if (config.search.maxConcurrentRequests < 1 || config.search.maxConcurrentRequests > 10) {
        throw new Error(`Invalid max concurrent requests: ${config.search.maxConcurrentRequests}. Must be between 1 and 10.`);
    }
    // Validate local scanner directories exist or can be created
    if (config.localScanner.directories.length === 0) {
        throw new Error('At least one local MCP directory must be configured.');
    }
}
/**
 * Create and return validated configuration instance
 */
export function getConfig() {
    const config = loadConfig();
    validateConfig(config);
    return config;
}
/**
 * Export default configuration instance
 */
export const config = getConfig();
/**
 * Export configuration for testing purposes
 */
export default config;
//# sourceMappingURL=search-config.js.map