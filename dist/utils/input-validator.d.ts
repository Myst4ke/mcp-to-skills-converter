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
export declare function validateQuery(query: string, options?: QueryValidationOptions, logger?: ValidationLogger): ValidationResult;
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
export declare function validateSelection(input: string | number, maxSelection?: number, logger?: ValidationLogger): ValidationResult;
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
export declare function createLogger(prefix: string): ValidationLogger;
/**
 * Validation error class
 *
 * Thrown when validation fails and should halt execution
 */
export declare class ValidationError extends Error {
    readonly code: ValidationResult['code'];
    readonly context?: Record<string, unknown> | undefined;
    constructor(message: string, code: ValidationResult['code'], context?: Record<string, unknown> | undefined);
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
export declare function validateQueryStrict(query: string, options?: QueryValidationOptions, logger?: ValidationLogger): string;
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
export declare function validateSelectionStrict(input: string | number, maxSelection?: number, logger?: ValidationLogger): string;
/**
 * Default exports
 */
declare const _default: {
    validateQuery: typeof validateQuery;
    validateSelection: typeof validateSelection;
    validateQueryStrict: typeof validateQueryStrict;
    validateSelectionStrict: typeof validateSelectionStrict;
    createLogger: typeof createLogger;
    ValidationError: typeof ValidationError;
};
export default _default;
//# sourceMappingURL=input-validator.d.ts.map