'use strict';

require('dotenv').config();

/**
 * Sequelize configuration. Exported as an object so sequelize-cli can read it.
 * Also exports a Sequelize instance for use by the models/index.js.
 */
const { Sequelize } = require('sequelize');

const env = process.env.NODE_ENV || 'development';

const configs = {
  development: {
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || null,
    database: process.env.DB_NAME || 'worktrack_dev',
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    dialectModule: require('mysql2'),
    logging: false,
    pool: { min: 2, max: 10, acquire: 30000, idle: 10000 },
    define: { underscored: false, timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' },
  },
  test: {
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || null,
    database: process.env.DB_NAME || 'worktrack_test',
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    dialectModule: require('mysql2'),
    logging: false,
    pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
    define: { underscored: false, timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' },
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    dialect: 'mysql',
    dialectModule: require('mysql2'),
    logging: false,
    pool: { max: 20, min: 2, acquire: 30000, idle: 10000 },
    define: { underscored: false, timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' },
  },
};

// Export sequelize-cli compatible config
module.exports = configs;

// Export a connected Sequelize instance for the application
const activeConfig = configs[env];
const sequelize = new Sequelize(
  activeConfig.database,
  activeConfig.username,
  activeConfig.password,
  activeConfig
);

module.exports.sequelize = sequelize;
module.exports.Sequelize = Sequelize;
