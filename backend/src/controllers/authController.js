'use strict';

const { validationResult } = require('express-validator');
const authService = require('../services/authService');
const AppError = require('../utils/AppError');

/**
 * Extracts the client's real IP address.
 * Respects X-Forwarded-For when behind a proxy/load balancer.
 *
 * @param {import('express').Request} req
 * @returns {string}
 */
const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

/**
 * Handles validation errors from express-validator.
 * Throws an AppError with 422 if any validations failed.
 *
 * @param {import('express').Request} req
 */
const assertValid = (req) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    throw new AppError('Validation failed', 422, result.array());
  }
};

const authController = {
  /**
   * POST /auth/login
   */
  login: async (req, res, next) => {
    try {
      assertValid(req);
      const { email, password } = req.body;
      const result = await authService.login(email, password, getIp(req));
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * POST /auth/refresh
   */
  refresh: async (req, res, next) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) throw new AppError('Refresh token is required', 400);
      const result = await authService.refreshTokens(refreshToken);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * POST /auth/logout  [requires auth middleware]
   */
  logout: async (req, res, next) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) throw new AppError('Refresh token is required', 400);
      await authService.logout(req.user.id, refreshToken, getIp(req));
      return res.status(200).json({ status: 'success', data: { message: 'Logged out successfully' } });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * GET /auth/me  [requires auth middleware]
   */
  me: async (req, res, next) => {
    try {
      const user = await authService.getMe(req.user.id);
      return res.status(200).json({ status: 'success', data: { user } });
    } catch (err) {
      return next(err);
    }
  },

  /**
   * PUT /auth/password  [requires auth middleware]
   */
  changePassword: async (req, res, next) => {
    try {
      assertValid(req);
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user.id, currentPassword, newPassword);
      return res.status(200).json({
        status: 'success',
        data: { message: 'Password updated successfully' },
      });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = authController;
