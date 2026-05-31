'use strict';

const request = require('supertest');

const CREDENTIALS = {
  admin:     { email: 'admin@test.com',     password: 'Password1' },
  manager:   { email: 'manager@test.com',   password: 'Password1' },
  employee:  { email: 'employee@test.com',  password: 'Password1' },
  employee2: { email: 'employee2@test.com', password: 'Password1' },
};

const tokenCache = {};

/**
 * Returns a valid access token for the given role.
 * Caches per test run to avoid repeated login calls.
 * @param {string} role - 'admin' | 'manager' | 'employee' | 'employee2'
 * @param {import('express').Application} app
 * @returns {Promise<string>}
 */
const getToken = async (role, app) => {
  if (tokenCache[role]) return tokenCache[role];
  const creds = CREDENTIALS[role];
  if (!creds) throw new Error(`Unknown role: ${role}`);

  const res = await request(app)
    .post('/api/v1/auth/login')
    .send(creds);

  if (!res.body.data?.accessToken) {
    throw new Error(`Login failed for ${role}: ${JSON.stringify(res.body)}`);
  }

  tokenCache[role] = res.body.data.accessToken;
  return tokenCache[role];
};

/** Clear cache between test files if needed */
const clearTokenCache = () => { Object.keys(tokenCache).forEach(k => delete tokenCache[k]); };

module.exports = { getToken, clearTokenCache };
