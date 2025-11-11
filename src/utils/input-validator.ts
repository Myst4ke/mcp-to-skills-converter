/**
 * Input Validator
 *
 * Provides input validation and sanitization for search queries and user inputs
 * to prevent injection attacks and ensure data integrity.
 *
 * Security features:
 * - Query length validation (1-100 characters)
 * - Special character sanitization
 * - Suspicious pattern detection
 * - Selection input validation (1-5 or 'c')
 * - Comprehensive error logging
 *
 * @module input-validator
 */

/**
 * Validation result
 */
export interface ValidationResult {
  /** Whether the input is valid */
  valid: boolean;
  /** Sanitized input (if valid) */
  sanitized?: string;
  /** Error message (if invalid) */
  error?: string;
  /** Validation failure reason code */
  code?: 'EMPTY' | 'TOO_SHORT' | 'TOO_LONG' | 'SUSPICIOUS' | 'INVALID_FORMAT' | 'INVALID_SELECTION';
}

/**
 * Validation options for queries
 */
export interface QueryValidationOptions {
  /** Minimum query length (default: 1) */
  minLength?: number;
  /** Maximum query length (default: 100) */
  maxLength?: number;
  /** Allow special characters (default: true) */
  allowSpecialChars?: boolean;
  /** Custom suspicious patterns to reject */
  customSuspiciousPatterns?: RegExp[];
  /** Enable strict mode (more restrictive) */
  strict?: boolean;
}

/**
 * Logger for validation failures
 */
export interface ValidationLogger {
  /** Log validation failure */
  warn: (message: string, context?: Record<string, unknown>) => void;
}

/**
 * Default logger (console-based)
 */
const defaultLogger: ValidationLogger = {
  warn: (message: string, context?: Record<string, unknown>) => {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` | Context: ${JSON.stringify(context)}` : '';
    console.warn(`[${timestamp}] VALIDATION WARNING: ${message}${contextStr}`);
  },
};

/**
 * Suspicious patterns that may indicate injection attempts
 *
 * These patterns are designed to catch common attack vectors:
 * - SQL injection: SELECT, DROP, DELETE, INSERT, UPDATE, etc.
 * - Command injection: shell operators, command chaining
 * - Path traversal: ../, ..\, absolute paths
 * - Script injection: <script>, javascript:, eval()
 * - NoSQL injection: $where, $regex
 */
const SUSPICIOUS_PATTERNS = [
  // SQL injection patterns
  /(\b(SELECT|DROP|DELETE|INSERT|UPDATE|UNION|ALTER|CREATE|EXEC|EXECUTE)\b)/gi,
  /(-{2}|\/\*|\*\/)/g, // SQL comments
  /([';])/g, // SQL statement terminators in certain contexts

  // Command injection patterns
  /([|&;`$()])/g, // Shell operators
  /(&&|\|\||>>|<<)/g, // Command chaining

  // Path traversal patterns
  /(\.\.\/|\.\.\\)/g, // Directory traversal
  /^(\/|\\|[a-zA-Z]:\\)/g, // Absolute paths

  // Script injection patterns
  /(<script|javascript:|onerror=|onload=|eval\(|onclick=)/gi,

  // NoSQL injection patterns
  /(\$where|\$regex|\$gt|\$lt|\$ne)/gi,

  // Null bytes and control characters
  /\0/g,
  // eslint-disable-next-line no-control-regex
  /[\x00-\x08\x0B\x0C\x0E-\x1F]/g,
];

/**
 * Validate and sanitize search query
 *
 * Performs comprehensive validation including:
 * - Length checks (min/max)
 * - Suspicious pattern detection
 * - Special character sanitization
 * - Whitespace normalization
 *
 * @param query - Query string to validate
 * @param options - Validation options
 * @param logger - Logger for validation failures
 * @returns Validation result with sanitized query or error
 *
 * @example
 * ```typescript
 * // Valid query
 * const result = validateQuery('filesystem');
 * if (result.valid) {
 *   console.log('Sanitized:', result.sanitized);
 * }
 *
 * // Invalid query (too long)
 * const result = validateQuery('a'.repeat(200));
 * console.log('Error:', result.error);
 *
 * // Suspicious query
 * const result = validateQuery('SELECT * FROM users');
 * console.log('Error:', result.error);
 * ```
 */
export function validateQuery(
  query: string,
  options: QueryValidationOptions = {},
  logger: ValidationLogger = defaultLogger
): ValidationResult {
  const {
    minLength = 1,
    maxLength = 100,
    allowSpecialChars = true,
    customSuspiciousPatterns = [],
    strict = false,
  } = options;

  // Check if query is empty or only whitespace
  if (!query || query.trim().length === 0) {
    logger.warn('Validation failed: Empty query', { query: query || '(empty)' });
    return {
      valid: false,
      error: 'Search query cannot be empty',
      code: 'EMPTY',
    };
  }

  // Normalize whitespace
  const normalized = query.trim().replace(/\s+/g, ' ');

  // Check minimum length
  if (normalized.length < minLength) {
    logger.warn('Validation failed: Query too short', {
      query: normalized,
      length: normalized.length,
      minLength,
    });
    return {
      valid: false,
      error: `Search query must be at least ${minLength} character${minLength > 1 ? 's' : ''}`,
      code: 'TOO_SHORT',
    };
  }

  // Check maximum length
  if (normalized.length > maxLength) {
    logger.warn('Validation failed: Query too long', {
      query: normalized.substring(0, 50) + '...',
      length: normalized.length,
      maxLength,
    });
    return {
      valid: false,
      error: `Search query must not exceed ${maxLength} characters (got ${normalized.length})`,
      code: 'TOO_LONG',
    };
  }

  // Check for suspicious patterns
  const allPatterns = [...SUSPICIOUS_PATTERNS, ...customSuspiciousPatterns];
  for (const pattern of allPatterns) {
    if (pattern.test(normalized)) {
      logger.warn('Validation failed: Suspicious pattern detected', {
        query: normalized,
        pattern: pattern.source,
      });
      return {
        valid: false,
        error: 'Search query contains suspicious patterns that are not allowed',
        code: 'SUSPICIOUS',
      };
    }
  }

  // Sanitize special characters if needed
  let sanitized = normalized;

  if (!allowSpecialChars) {
    // In strict mode, only allow alphanumeric, spaces, hyphens, and underscores
    sanitized = sanitized.replace(/[^a-zA-Z0-9\s\-_]/g, '');

    if (sanitized.length < minLength) {
      logger.warn('Validation failed: Query too short after sanitization', {
        original: normalized,
        sanitized,
        length: sanitized.length,
      });
      return {
        valid: false,
        error: 'Search query contains too many special characters',
        code: 'INVALID_FORMAT',
      };
    }
  } else if (strict) {
    // In strict mode with special chars allowed, still remove potentially dangerous chars
    // Keep: alphanumeric, spaces, common punctuation (. , - _ @ / # +)
    sanitized = sanitized.replace(/[^a-zA-Z0-9\s.,\-_@/#+ ]/g, '');
  }

  // Final whitespace normalization
  sanitized = sanitized.trim().replace(/\s+/g, ' ');

  return {
    valid: true,
    sanitized,
  };
}

/**
 * Validate selection input (1-5 or 'c')
 *
 * Validates user selection from search results. Accepts:
 * - Numbers 1-5 (as string or number)
 * - 'c' or 'C' for cancel
 *
 * @param input - Selection input to validate
 * @param maxSelection - Maximum valid selection number (default: 5)
 * @param logger - Logger for validation failures
 * @returns Validation result
 *
 * @example
 * ```typescript
 * // Valid selection
 * const result = validateSelection('1');
 * console.log(result.valid); // true
 * console.log(result.sanitized); // '1'
 *
 * // Valid cancel
 * const result = validateSelection('c');
 * console.log(result.valid); // true
 * console.log(result.sanitized); // 'c'
 *
 * // Invalid selection
 * const result = validateSelection('10');
 * console.log(result.valid); // false
 * console.log(result.error); // 'Please enter a number between 1 and 5, or "c" to cancel'
 * ```
 */
export function validateSelection(
  input: string | number,
  maxSelection: number = 5,
  logger: ValidationLogger = defaultLogger
): ValidationResult {
  // Convert to string and normalize
  const normalized = String(input).trim().toLowerCase();

  // Check if empty
  if (normalized.length === 0) {
    logger.warn('Validation failed: Empty selection', { input });
    return {
      valid: false,
      error: 'Selection cannot be empty',
      code: 'EMPTY',
    };
  }

  // Check for cancel command
  if (normalized === 'c' || normalized === 'cancel') {
    return {
      valid: true,
      sanitized: 'c',
    };
  }

  // Try to parse as number
  const num = parseInt(normalized, 10);

  // Check if valid number
  if (isNaN(num)) {
    logger.warn('Validation failed: Invalid selection format', {
      input,
      normalized,
    });
    return {
      valid: false,
      error: `Please enter a number between 1 and ${maxSelection}, or "c" to cancel`,
      code: 'INVALID_SELECTION',
    };
  }

  // Check if in valid range
  if (num < 1 || num > maxSelection) {
    logger.warn('Validation failed: Selection out of range', {
      input,
      number: num,
      maxSelection,
    });
    return {
      valid: false,
      error: `Please enter a number between 1 and ${maxSelection}, or "c" to cancel`,
      code: 'INVALID_SELECTION',
    };
  }

  return {
    valid: true,
    sanitized: String(num),
  };
}

/**
 * Create a validation logger with custom prefix
 *
 * @param prefix - Prefix for log messages
 * @returns Custom validation logger
 *
 * @example
 * ```typescript
 * const logger = createLogger('MCP-CLI');
 * validateQuery('test', {}, logger);
 * // Logs: [timestamp] MCP-CLI VALIDATION WARNING: ...
 * ```
 */
export function createLogger(prefix: string): ValidationLogger {
  return {
    warn: (message: string, context?: Record<string, unknown>) => {
      const timestamp = new Date().toISOString();
      const contextStr = context ? ` | Context: ${JSON.stringify(context)}` : '';
      console.warn(`[${timestamp}] ${prefix} VALIDATION WARNING: ${message}${contextStr}`);
    },
  };
}

/**
 * Validation error class
 *
 * Thrown when validation fails and should halt execution
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly code: ValidationResult['code'],
    public readonly context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Validate and sanitize query, throwing on failure
 *
 * Convenience function that validates and throws ValidationError if invalid.
 * Use this when you want to halt execution on validation failure.
 *
 * @param query - Query to validate
 * @param options - Validation options
 * @param logger - Validation logger
 * @returns Sanitized query string
 * @throws ValidationError if validation fails
 *
 * @example
 * ```typescript
 * try {
 *   const sanitized = validateQueryStrict('filesystem');
 *   console.log('Safe to use:', sanitized);
 * } catch (error) {
 *   if (error instanceof ValidationError) {
 *     console.error('Validation failed:', error.message);
 *     console.error('Error code:', error.code);
 *   }
 * }
 * ```
 */
export function validateQueryStrict(
  query: string,
  options: QueryValidationOptions = {},
  logger: ValidationLogger = defaultLogger
): string {
  const result = validateQuery(query, options, logger);

  if (!result.valid) {
    throw new ValidationError(
      result.error || 'Validation failed',
      result.code,
      { query }
    );
  }

  return result.sanitized!;
}

/**
 * Validate and sanitize selection, throwing on failure
 *
 * Convenience function that validates and throws ValidationError if invalid.
 *
 * @param input - Selection input to validate
 * @param maxSelection - Maximum valid selection number
 * @param logger - Validation logger
 * @returns Sanitized selection string
 * @throws ValidationError if validation fails
 *
 * @example
 * ```typescript
 * try {
 *   const selection = validateSelectionStrict('3', 5);
 *   console.log('Selected:', selection);
 * } catch (error) {
 *   if (error instanceof ValidationError) {
 *     console.error('Invalid selection:', error.message);
 *   }
 * }
 * ```
 */
export function validateSelectionStrict(
  input: string | number,
  maxSelection: number = 5,
  logger: ValidationLogger = defaultLogger
): string {
  const result = validateSelection(input, maxSelection, logger);

  if (!result.valid) {
    throw new ValidationError(
      result.error || 'Validation failed',
      result.code,
      { input }
    );
  }

  return result.sanitized!;
}

/**
 * Default exports
 */
export default {
  validateQuery,
  validateSelection,
  validateQueryStrict,
  validateSelectionStrict,
  createLogger,
  ValidationError,
};
