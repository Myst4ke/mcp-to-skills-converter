/**
 * HTTP Client Utility
 *
 * Provides a reusable HTTP client with timeout support, retry logic with exponential backoff,
 * and proper error handling for external API requests.
 *
 * @module http-client
 */
import axios from 'axios';
/**
 * HTTP client error with additional context
 */
export class HttpClientError extends Error {
    statusCode;
    isTimeout;
    isRateLimit;
    isNetworkError;
    originalError;
    constructor(message, statusCode, isTimeout = false, isRateLimit = false, isNetworkError = false, originalError) {
        super(message);
        this.statusCode = statusCode;
        this.isTimeout = isTimeout;
        this.isRateLimit = isRateLimit;
        this.isNetworkError = isNetworkError;
        this.originalError = originalError;
        this.name = 'HttpClientError';
        Object.setPrototypeOf(this, HttpClientError.prototype);
    }
}
/**
 * Determine if an error is retryable
 */
function isRetryableError(error) {
    // Retry on network errors
    if (!error.response) {
        return true;
    }
    // Retry on rate limit (429), server errors (5xx), and timeout (408)
    const status = error.response.status;
    return status === 429 || status === 408 || status >= 500;
}
/**
 * Calculate delay for exponential backoff
 */
function calculateBackoffDelay(attempt, baseDelayMs, isRateLimit) {
    if (isRateLimit) {
        // For rate limits, use longer delays
        return baseDelayMs * Math.pow(2, attempt) * 2;
    }
    // Standard exponential backoff with jitter
    const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
    const jitter = Math.random() * 0.3 * exponentialDelay; // Add up to 30% jitter
    return exponentialDelay + jitter;
}
/**
 * Sleep for specified milliseconds
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
/**
 * Create an HTTP client with timeout and retry capabilities
 */
export function createHttpClient(config) {
    const axiosInstance = axios.create({
        timeout: config.timeoutMs,
        headers: {
            'User-Agent': 'mcp-to-skills-converter/0.1.0',
            ...config.headers,
        },
        validateStatus: (status) => status < 500, // Don't throw on 4xx errors
    });
    // Add request interceptor for retry logic
    axiosInstance.interceptors.response.use((response) => response, async (error) => {
        const requestConfig = error.config;
        // Initialize retry count
        if (requestConfig._retryCount === undefined) {
            requestConfig._retryCount = 0;
        }
        // Check if we should retry
        if (requestConfig._retryCount < config.maxRetryAttempts &&
            isRetryableError(error)) {
            requestConfig._retryCount++;
            const isRateLimit = error.response?.status === 429;
            const delay = calculateBackoffDelay(requestConfig._retryCount, config.retryBaseDelayMs, isRateLimit);
            // Wait before retrying
            await sleep(delay);
            // Retry the request
            return axiosInstance.request(requestConfig);
        }
        // Transform error into HttpClientError
        throw transformError(error);
    });
    return axiosInstance;
}
/**
 * Transform Axios error into HttpClientError with context
 */
function transformError(error) {
    // Network error (no response received)
    if (!error.response) {
        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            return new HttpClientError(`Request timeout: ${error.message}`, undefined, true, false, false, error);
        }
        return new HttpClientError(`Network error: ${error.message}`, undefined, false, false, true, error);
    }
    // HTTP error with response
    const status = error.response.status;
    const isRateLimit = status === 429;
    const isTimeout = status === 408;
    let message = `HTTP ${status}`;
    if (error.response.statusText) {
        message += `: ${error.response.statusText}`;
    }
    // Add specific context for common errors
    if (isRateLimit) {
        message = 'Rate limit exceeded. Please try again later.';
    }
    else if (status === 404) {
        message = 'Resource not found';
    }
    else if (status >= 500) {
        message = `Server error (${status}). The service may be temporarily unavailable.`;
    }
    return new HttpClientError(message, status, isTimeout, isRateLimit, false, error);
}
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
export async function get(client, url, config) {
    try {
        const response = await client.get(url, config);
        return {
            data: response.data,
            status: response.status,
            headers: response.headers,
        };
    }
    catch (error) {
        if (error instanceof HttpClientError) {
            throw error;
        }
        throw new HttpClientError(`Unexpected error: ${error instanceof Error ? error.message : String(error)}`, undefined, false, false, false, error instanceof Error ? error : undefined);
    }
}
/**
 * Create a default HTTP client with standard settings
 */
export function createDefaultHttpClient(timeoutMs = 5000) {
    return createHttpClient({
        timeoutMs,
        maxRetryAttempts: 3,
        retryBaseDelayMs: 1000,
    });
}
//# sourceMappingURL=http-client.js.map