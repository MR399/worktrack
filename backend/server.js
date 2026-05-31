'use strict';

require('dotenv').config();

// ── Process-level crash guards (must be registered before anything else) ──────
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException] Unhandled exception — shutting down:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection] Unhandled promise rejection — shutting down:', reason);
  process.exit(1);
});

const createApp = require('./src/config/app');
const { sequelize } = require('./src/models');
const config = require('./src/config/env');

const app = createApp();

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('[DB] MySQL connection established successfully.');

    app.listen(config.port, () => {
      console.log(`[Server] WorkTrack API running on port ${config.port} (${config.env})`);
    });
  } catch (err) {
    console.error('[Server] Failed to start:', err.message);
    process.exit(1);
  }
};

start();
