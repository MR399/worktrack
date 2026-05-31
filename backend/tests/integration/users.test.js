'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;

// TC-12: Duplicate email → 409
test('TC-12: duplicate email on create user returns 409', async () => {
  const token = await getToken('admin', app);

  await request(app).post(api('/users')).set('Authorization', `Bearer ${token}`)
    .send({ name: 'Dup', email: 'dup@test.com', password: 'Password1', role: 'employee' });

  const res = await request(app).post(api('/users')).set('Authorization', `Bearer ${token}`)
    .send({ name: 'Dup2', email: 'dup@test.com', password: 'Password1', role: 'employee' });

  expect(res.status).toBe(409);
});

// TC-13: Deactivate user → subsequent login → 403
test('TC-13: deactivated user cannot log in', async () => {
  const token = await getToken('admin', app);

  // Create a fresh user
  const createRes = await request(app).post(api('/users'))
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'ToDeactivate', email: 'todeac@test.com', password: 'Password1', role: 'employee' });
  const userId = createRes.body.data.user.id;

  // Deactivate
  const deacRes = await request(app).delete(api(`/users/${userId}`))
    .set('Authorization', `Bearer ${token}`);
  expect(deacRes.status).toBe(200);

  // Try to log in
  const loginRes = await request(app).post(api('/auth/login'))
    .send({ email: 'todeac@test.com', password: 'Password1' });
  expect(loginRes.status).toBe(403);
});
