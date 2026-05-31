'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./env');
const routes = require('../routes');
const errorHandler = require('../middleware/errorHandler');

/**
 * Creates and configures the Express application.
 * Separated from server.js so it can be imported cleanly in integration tests.
 *
 * @returns {import('express').Application}
 */
const createApp = () => {
  const app = express();

  // ── Security headers ──────────────────────────────────────────────────────
  app.use(helmet());

  // ── CORS ──────────────────────────────────────────────────────────────────
  app.use(
    cors({
      origin: config.cors.origin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    })
  );

  // ── Body parsers ──────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // ── Trust proxy (for rate limiting IP detection behind reverse proxy) ─────
  if (config.env === 'production') {
    app.set('trust proxy', 1);
  }

  // ── API routes ────────────────────────────────────────────────────────────
  app.use('/api/v1', routes);

  // ── 404 handler ───────────────────────────────────────────────────────────
  app.use((req, res) => {
    res.status(404).json({ status: 'error', message: 'Route not found', errors: [] });
  });

  // ── Global error handler (must be last) ───────────────────────────────────
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
