'use strict';

const { JsonWebTokenError, TokenExpiredError } = require('jsonwebtoken');
const { ValidationError: SequelizeValidationError, UniqueConstraintError } = require('sequelize');
const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Central Express error handler. Must be registered last (after all routes).
 * Never leaks stack traces or internal error details to clients.
 */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  // ── express-validator errors (called via validationResult middleware) ────────
  if (err.type === 'express-validator') {
    return res.status(422).json({
      status: 'error',
      message: 'Validation failed',
      errors: err.errors,
    });
  }

  // ── Sequelize unique constraint ──────────────────────────────────────────────
  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({
      status: 'error',
      message: 'Resource already exists',
      errors: [],
    });
  }

  // ── Sequelize validation error ───────────────────────────────────────────────
  if (err instanceof SequelizeValidationError) {
    const errors = err.errors.map((e) => ({ field: e.path, message: e.message }));
    return res.status(422).json({
      status: 'error',
      message: 'Validation failed',
      errors,
    });
  }

  // ── JWT errors ───────────────────────────────────────────────────────────────
  if (err instanceof TokenExpiredError) {
    return res.status(401).json({ status: 'error', message: 'Token expired', errors: [] });
  }
  if (err instanceof JsonWebTokenError) {
    return res.status(401).json({ status: 'error', message: 'Invalid token', errors: [] });
  }

  // ── Known application errors ─────────────────────────────────────────────────
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      errors: err.errors || [],
    });
  }

  // ── Unknown / internal errors ────────────────────────────────────────────────
  // Log full error internally but never expose it
  console.error('[ErrorHandler]', err);
  return res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    errors: [],
  });
};
