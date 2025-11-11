/**
 * Error Handler - Comprehensive error handling and fallback mechanisms
 *
 * Provides custom error classes, user-friendly error messages, troubleshooting
 * guidance, and error logging for the MCP Finder system.
 *
 * @module error-handler
 */
/**
 * Base error class for MCP Finder errors
 */
export declare class MCPFinderError extends Error {
    readonly code: string;
    readonly recoverable: boolean;
    readonly troubleshooting?: string[] | undefined;
    constructor(message: string, code: string, recoverable?: boolean, troubleshooting?: string[] | undefined);
    /**
     * Get a user-friendly error message with troubleshooting guidance
     */
    getUserMessage(): string;
}
/**
 * Network-related errors (connectivity, timeouts, DNS failures)
 */
export declare class NetworkError extends MCPFinderError {
    readonly source: 'npm' | 'github' | 'unknown';
    readonly originalError?: Error | undefined;
    constructor(message: string, source: 'npm' | 'github' | 'unknown', originalError?: Error | undefined);
}
/**
 * API rate limiting errors (429 responses)
 */
export declare class RateLimitError extends MCPFinderError {
    readonly source: 'npm' | 'github';
    readonly retryAfter?: number | undefined;
    readonly originalError?: Error | undefined;
    constructor(source: 'npm' | 'github', retryAfter?: number | undefined, originalError?: Error | undefined);
}
/**
 * API timeout errors
 */
export declare class TimeoutError extends MCPFinderError {
    readonly source: 'npm' | 'github';
    readonly timeoutMs: number;
    readonly originalError?: Error | undefined;
    constructor(source: 'npm' | 'github', timeoutMs: number, originalError?: Error | undefined);
}
/**
 * Invalid API response errors
 */
export declare class APIResponseError extends MCPFinderError {
    readonly source: 'npm' | 'github';
    readonly statusCode?: number | undefined;
    readonly originalError?: Error | undefined;
    constructor(source: 'npm' | 'github', statusCode?: number | undefined, originalError?: Error | undefined);
}
/**
 * File system access errors (permissions, missing directories)
 */
export declare class FileSystemError extends MCPFinderError {
    readonly path?: string | undefined;
    readonly originalError?: Error | undefined;
    constructor(message: string, path?: string | undefined, originalError?: Error | undefined);
}
/**
 * Validation errors (invalid input, malformed queries)
 */
export declare class ValidationError extends MCPFinderError {
    readonly field: string;
    readonly value: unknown;
    constructor(message: string, field: string, value: unknown);
}
/**
 * All sources failed error
 */
export declare class AllSourcesFailedError extends MCPFinderError {
    readonly failedSources: Array<{
        source: string;
        error: string;
    }>;
    constructor(failedSources: Array<{
        source: string;
        error: string;
    }>);
}
/**
 * Error logger interface
 */
export interface ErrorLogger {
    error(message: string, error?: Error): void;
    warn(message: string): void;
    info(message: string): void;
}
/**
 * Default console-based error logger
 */
export declare const defaultErrorLogger: ErrorLogger;
/**
 * Retry configuration
 */
export interface RetryConfig {
    /** Maximum number of retry attempts (default: 3) */
    maxAttempts?: number;
    /** Initial delay in ms (default: 1000) */
    initialDelay?: number;
    /** Maximum delay in ms (default: 10000) */
    maxDelay?: number;
    /** Backoff multiplier (default: 2) */
    backoffMultiplier?: number;
    /** Whether to retry on this error type */
    shouldRetry?: (error: Error) => boolean;
}
/**
 * Execute a function with exponential backoff retry logic
 *
 * @param fn - Async function to execute
 * @param config - Retry configuration
 * @param logger - Error logger
 * @returns Promise resolving to the function result
 *
 * @example
 * ```typescript
 * const result = await withRetry(
 *   () => fetchFromAPI(url),
 *   { maxAttempts: 3, initialDelay: 1000 },
 *   logger
 * );
 * ```
 */
export declare function withRetry<T>(fn: () => Promise<T>, config?: RetryConfig, logger?: ErrorLogger): Promise<T>;
/**
 * Wrap an error with additional context
 *
 * @param error - Original error
 * @param source - Source of the error (npm, github, local)
 * @param context - Additional context
 * @returns Wrapped error with context
 */
export declare function wrapError(error: unknown, source: 'npm' | 'github' | 'local' | 'unknown', context?: string): MCPFinderError;
/**
 * Handle and log an error with appropriate user messaging
 *
 * @param error - Error to handle
 * @param logger - Error logger
 * @param verbose - Whether to display verbose error details
 */
export declare function handleError(error: unknown, logger?: ErrorLogger, verbose?: boolean): void;
//# sourceMappingURL=error-handler.d.ts.map