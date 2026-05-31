'use strict';

const AppError = require('../utils/AppError');

/**
 * Role-based access control middleware factory.
 * Must be used AFTER the authenticate middleware (req.user must be set).
 *
 * @param {...string} roles - Allowed roles (e.g. 'admin', 'manager')
 * @returns {Function} Express middleware
 *
 * @example
 * router.get('/admin-only', authenticate, requireRole('admin'), handler)
 * router.get('/managers',   authenticate, requireRole('admin', 'manager'), handler)
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Not authenticated', 401));
  }

  if (!roles.includes(req.user.role)) {
    return next(new AppError('Insufficient permissions', 403));
  }

  return next();
};

module.exports = requireRole;
