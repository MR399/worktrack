'use strict';

/**
 * Custom application error with an HTTP status code.
 * Throw this in services; the global error handler maps it to the correct response.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message (safe to expose to clients)
   * @param {number} statusCode - HTTP status code (4xx / 5xx)
   * @param {Array}  [errors]   - Optional field-level validation errors
   */
  constructor(message, statusCode, errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
