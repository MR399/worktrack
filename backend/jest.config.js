'use strict';

module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/integration/**/*.test.js'],
  testTimeout: 60000,
  // Serial execution prevents DB conflicts between test files
  runInBand: true,
  // Don't run Phase 2 legacy test file alongside new organised suite
  testPathIgnorePatterns: ['/node_modules/', '/tests/integration/phase2.test.js'],
};
