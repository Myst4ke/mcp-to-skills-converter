/**
 * HTTP Client Utility
 *
 * Provides a reusable HTTP client with timeout support, retry logic with exponential backoff,
 * and proper error handling for external API requests.
 *
 * @module http-client
 */
import { AxiosInstance, AxiosRequestConfig } from 'axios';
/**
 * HTTP client configuration options
 */
export interface HttpClientConfig {
    /** Request timeout in milliseconds */
    timeoutMs: number;
    /** Maximum number of retry attempts for failed requests */
    maxRetryAttempts: number;
    /** Base delay for exponential backoff in milliseconds */
    retryBaseDelayMs: number;
    /** Custom headers to include in all requests */
    headers?: Record<string, string>;
}
/**
 * HTTP client error with additional context
 */
export declare class HttpClientError extends Error {
    readonly statusCode?: number | undefined;
    readonly isTimeout: boolean;
    readonly isRateLimit: boolean;
    readonly isNetworkError: boolean;
    readonly originalError?: Error | undefined;
    constructor(message: string, statusCode?: number | undefined, isTimeout?: boolean, isRateLimit?: boolean, isNetworkError?: boolean, originalError?: Error | undefined);
}
/**
 * Create an HTTP client with timeout and retry capabilities
 */
export declare function createHttpClient(config: HttpClientConfig): AxiosInstance;
/**
 * Make a GET request with retry support
 *
 * @example
 * ```typescript
 * const client = createHttpClient({ timeoutMs: 5000, maxRetryAttempts: 3, retryBaseDelayMs: 1000 });
 * try {
 *   const response = await get(client, 'https://api.example.com/data');
 *   console.log(response.data);
 * } catch (error) {
 *   if (error instanceof HttpClientError) {
 *     if (error.isRateLimit) {
 *       console.log('Rate limited, try again later');
 *     } else if (error.isTimeout) {
 *       console.log('Request timed out');
 *     }
 *   }
 * }
 * ```
 */
export declare function get<T = any>(client: AxiosInstance, url: string, config?: AxiosRequestConfig): Promise<{
    data: T;
    status: number;
    headers: Record<string, string>;
}>;
/**
 * Create a default HTTP client with standard settings
 */
export declare function createDefaultHttpClient(timeoutMs?: number): AxiosInstance;
//# sourceMappingURL=http-client.d.ts.map