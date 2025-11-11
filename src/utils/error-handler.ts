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
export class MCPFinderError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly recoverable: boolean = true,
    public readonly troubleshooting?: string[]
  ) {
    super(message);
    this.name = 'MCPFinderError';
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Get a user-friendly error message with troubleshooting guidance
   */
  getUserMessage(): string {
    let message = `Error: ${this.message}`;

    if (this.troubleshooting && this.troubleshooting.length > 0) {
      message += '\n\nTroubleshooting steps:';
      this.troubleshooting.forEach((step, index) => {
        message += `\n  ${index + 1}. ${step}`;
      });
    }

    return message;
  }
}

/**
 * Network-related errors (connectivity, timeouts, DNS failures)
 */
export class NetworkError extends MCPFinderError {
  constructor(
    message: string,
    public readonly source: 'npm' | 'github' | 'unknown',
    public readonly originalError?: Error
  ) {
    super(
      message,
      'NETWORK_ERROR',
      true,
      [
        'Check your internet connection',
        'Verify that you can access external websites',
        'Try again in a few moments',
        'If the problem persists, try using local search only',
      ]
    );
    this.name = 'NetworkError';
  }
}

/**
 * API rate limiting errors (429 responses)
 */
export class RateLimitError extends MCPFinderError {
  constructor(
    public readonly source: 'npm' | 'github',
    public readonly retryAfter?: number,
    public readonly originalError?: Error
  ) {
    const retryMessage = retryAfter
      ? ` Try again in ${Math.ceil(retryAfter / 60)} minutes.`
      : ' Try again later.';

    super(
      `Rate limit exceeded for ${source} API.${retryMessage}`,
      'RATE_LIMIT_ERROR',
      true,
      [
        `Wait before making more requests to ${source}`,
        source === 'github'
          ? 'Consider setting GITHUB_TOKEN environment variable for higher rate limits'
          : 'Use cached results or local search in the meantime',
        'Reduce the frequency of searches',
      ]
    );
    this.name = 'RateLimitError';
  }
}

/**
 * API timeout errors
 */
export class TimeoutError extends MCPFinderError {
  constructor(
    public readonly source: 'npm' | 'github',
    public readonly timeoutMs: number,
    public readonly originalError?: Error
  ) {
    super(
      `Request to ${source} timed out after ${timeoutMs}ms`,
      'TIMEOUT_ERROR',
      true,
      [
        'Check your internet connection speed',
        'The API may be experiencing high load - try again',
        'Consider increasing timeout in configuration',
        'Try using local search only if API is consistently slow',
      ]
    );
    this.name = 'TimeoutError';
  }
}

/**
 * Invalid API response errors
 */
export class APIResponseError extends MCPFinderError {
  constructor(
    public readonly source: 'npm' | 'github',
    public readonly statusCode?: number,
    public readonly originalError?: Error
  ) {
    const statusMessage = statusCode ? ` (HTTP ${statusCode})` : '';

    super(
      `Invalid or unexpected response from ${source} API${statusMessage}`,
      'API_RESPONSE_ERROR',
      true,
      [
        'The API may be temporarily unavailable',
        'Try again in a few moments',
        'Check if there are any known outages for the service',
        'Use local search as a fallback',
      ]
    );
    this.name = 'APIResponseError';
  }
}

/**
 * File system access errors (permissions, missing directories)
 */
export class FileSystemError extends MCPFinderError {
  constructor(
    message: string,
    public readonly path?: string,
    public readonly originalError?: Error
  ) {
    super(
      message,
      'FILESYSTEM_ERROR',
      false,
      [
        path ? `Check if the path exists: ${path}` : 'Check if the MCP directory exists',
        'Verify you have read permissions for the directory',
        'Ensure the directory is not corrupted',
        'Try running with elevated permissions if necessary',
      ]
    );
    this.name = 'FileSystemError';
  }
}

/**
 * Validation errors (invalid input, malformed queries)
 */
export class ValidationError extends MCPFinderError {
  constructor(
    message: string,
    public readonly field: string,
    public readonly value: unknown
  ) {
    super(
      message,
      'VALIDATION_ERROR',
      false,
      [
        'Check that your input meets the requirements',
        'Refer to the documentation for valid input formats',
        'Try simplifying your search query',
      ]
    );
    this.name = 'ValidationError';
  }
}

/**
 * All sources failed error
 */
export class AllSourcesFailedError extends MCPFinderError {
  constructor(
    public readonly failedSources: Array<{
      source: string;
      error: string;
    }>
  ) {
    super(
      'All search sources failed to return results',
      'ALL_SOURCES_FAILED',
      false,
      [
        'Check your internet connection for online sources',
        'Verify that local MCP directories exist and are accessible',
        'Review the specific errors for each source below',
        'Try searching again after resolving connectivity issues',
      ]
    );
    this.name = 'AllSourcesFailedError';

    // Add failed sources to message
    const sourceDetails = failedSources
      .map((s) => `  - ${s.source}: ${s.error}`)
      .join('\n');
    this.message += `\n\nFailed sources:\n${sourceDetails}`;
  }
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
export const defaultErrorLogger: ErrorLogger = {
  error: (message: string, error?: Error) => {
    console.error(`[MCP Finder Error] ${message}`);
    if (error) {
      console.error('  Details:', error.message);
      if (process.env.DEBUG) {
        console.error('  Stack:', error.stack);
      }
    }
  },
  warn: (message: string) => {
    console.warn(`[MCP Finder Warning] ${message}`);
  },
  info: (message: string) => {
    console.log(`[MCP Finder Info] ${message}`);
  },
};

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
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {},
  logger: ErrorLogger = defaultErrorLogger
): Promise<T> {
  const {
    maxAttempts = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffMultiplier = 2,
    shouldRetry = (error: Error) => {
      // Retry on network errors, timeouts, and rate limits
      return (
        error instanceof NetworkError ||
        error instanceof TimeoutError ||
        error instanceof RateLimitError
      );
    },
  } = config;

  let lastError: Error | undefined;
  let delay = initialDelay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry if this is the last attempt
      if (attempt === maxAttempts) {
        break;
      }

      // Don't retry if error is not recoverable
      if (!shouldRetry(lastError)) {
        logger.info(
          `Error is not recoverable, skipping retry (attempt ${attempt}/${maxAttempts})`
        );
        break;
      }

      // Log retry attempt
      logger.warn(
        `Attempt ${attempt}/${maxAttempts} failed: ${lastError.message}. Retrying in ${delay}ms...`
      );

      // Special handling for rate limit errors with retry-after header
      if (lastError instanceof RateLimitError && lastError.retryAfter) {
        delay = Math.min(lastError.retryAfter * 1000, maxDelay);
      }

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, delay));

      // Exponential backoff
      delay = Math.min(delay * backoffMultiplier, maxDelay);
    }
  }

  // All attempts failed
  throw lastError;
}

/**
 * Wrap an error with additional context
 *
 * @param error - Original error
 * @param source - Source of the error (npm, github, local)
 * @param context - Additional context
 * @returns Wrapped error with context
 */
export function wrapError(
  error: unknown,
  source: 'npm' | 'github' | 'local' | 'unknown',
  context?: string
): MCPFinderError {
  // If already a MCPFinderError, return as is
  if (error instanceof MCPFinderError) {
    return error;
  }

  const originalError = error instanceof Error ? error : undefined;
  const message = originalError?.message || String(error);
  const fullMessage = context ? `${context}: ${message}` : message;

  // Detect error type from message/error properties
  if (
    message.includes('ENOTFOUND') ||
    message.includes('ETIMEDOUT') ||
    message.includes('ECONNREFUSED') ||
    message.includes('network')
  ) {
    return new NetworkError(fullMessage, source as 'npm' | 'github' | 'unknown', originalError);
  }

  if (message.includes('timeout') || message.includes('timed out')) {
    return new TimeoutError(source as 'npm' | 'github', 5000, originalError);
  }

  if (message.includes('429') || message.includes('rate limit')) {
    return new RateLimitError(source as 'npm' | 'github', undefined, originalError);
  }

  if (
    message.includes('ENOENT') ||
    message.includes('EACCES') ||
    message.includes('permission')
  ) {
    return new FileSystemError(fullMessage, undefined, originalError);
  }

  // Generic error
  return new MCPFinderError(
    fullMessage,
    'UNKNOWN_ERROR',
    true,
    ['Check the error details above', 'Try again', 'Contact support if the issue persists']
  );
}

/**
 * Handle and log an error with appropriate user messaging
 *
 * @param error - Error to handle
 * @param logger - Error logger
 * @param verbose - Whether to display verbose error details
 */
export function handleError(
  error: unknown,
  logger: ErrorLogger = defaultErrorLogger,
  verbose: boolean = false
): void {
  if (error instanceof MCPFinderError) {
    if (verbose) {
      logger.error(error.getUserMessage());
    } else {
      logger.error(error.message);
    }
  } else if (error instanceof Error) {
    logger.error(error.message, error);
  } else {
    logger.error(String(error));
  }
}
