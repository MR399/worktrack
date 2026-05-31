'use strict';

const rateLimit = require('express-rate-limit');
const config = require('../config/env');

/**
 * Strict rate limiter for authentication endpoints.
 * 100 requests per 15 minutes per IP (configurable via env).
 */
const authRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,  // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false,   // Disable the `X-RateLimit-*` headers

  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      message: 'Too many requests. Please try again later.',
      errors: [],
    });
  },
});

module.exports = { authRateLimiter };
