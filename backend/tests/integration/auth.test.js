'use strict';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { clearTokenCache } = require('../helpers/auth.helper');
const { User, RefreshToken } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (path) => `/api/v1${path}`;

// TC-01: Valid login returns accessToken + refreshToken + user.role
test('TC-01: valid login returns tokens and user role', async () => {
  const res = await request(app).post(api('/auth/login'))
    .send({ email: 'admin@test.com', password: 'Password1' });
  expect(res.status).toBe(200);
  expect(res.body.data).toMatchObject({
    accessToken:  expect.any(String),
    refreshToken: expect.any(String),
    user: expect.objectContaining({ role: 'admin' }),
  });
});

// TC-02: Wrong password → 401, generic message
test('TC-02: wrong password returns 401', async () => {
  const res = await request(app).post(api('/auth/login'))
    .send({ email: 'admin@test.com', password: 'WrongPass99' });
  expect(res.status).toBe(401);
  expect(res.body.status).toBe('error');
});

// TC-03: Unknown email → 401, same generic message (no user enumeration)
test('TC-03: unknown email returns 401 (same message as wrong password)', async () => {
  const resUnknown = await request(app).post(api('/auth/login'))
    .send({ email: 'nobody@test.com', password: 'Password1' });
  const resWrong = await request(app).post(api('/auth/login'))
    .send({ email: 'admin@test.com', password: 'WrongPass99' });

  expect(resUnknown.status).toBe(401);
  expect(resUnknown.body.message).toBe(resWrong.body.message);
});

// TC-04: Deactivated user login → 403
test('TC-04: deactivated user login returns 403', async () => {
  const { employee2 } = getSeeded();
  await User.update({ isActive: false }, { where: { id: employee2.id } });

  const res = await request(app).post(api('/auth/login'))
    .send({ email: 'employee2@test.com', password: 'Password1' });
  expect(res.status).toBe(403);
  expect(res.body.message).toMatch(/deactivated/i);

  // Restore
  await User.update({ isActive: true }, { where: { id: employee2.id } });
});

// TC-05: Protected route without token → 401
test('TC-05: no token on protected route returns 401', async () => {
  const res = await request(app).get(api('/users'));
  expect(res.status).toBe(401);
});

// TC-06: Expired token → 401 "Token expired"
test('TC-06: expired token returns 401', async () => {
  const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_in_prod';
  const expiredToken = jwt.sign({ id: 1, role: 'admin' }, secret, { expiresIn: -1 });
  const res = await request(app).get(api('/users'))
    .set('Authorization', `Bearer ${expiredToken}`);
  expect(res.status).toBe(401);
  expect(res.body.message).toMatch(/expired/i);
});

// TC-07: Token refresh rotates refresh token (new != old)
test('TC-07: token refresh rotates refresh token', async () => {
  const loginRes = await request(app).post(api('/auth/login'))
    .send({ email: 'manager@test.com', password: 'Password1' });
  const oldRefreshToken = loginRes.body.data.refreshToken;

  const refreshRes = await request(app).post(api('/auth/refresh'))
    .send({ refreshToken: oldRefreshToken });
  expect(refreshRes.status).toBe(200);
  expect(refreshRes.body.data.refreshToken).toBeDefined();
  expect(refreshRes.body.data.refreshToken).not.toBe(oldRefreshToken);
});

// TC-08: Logout then re-use old refresh token → 401
test('TC-08: refresh token invalid after logout', async () => {
  const loginRes = await request(app).post(api('/auth/login'))
    .send({ email: 'employee@test.com', password: 'Password1' });
  const { accessToken, refreshToken } = loginRes.body.data;

  await request(app).post(api('/auth/logout'))
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ refreshToken });

  const reuse = await request(app).post(api('/auth/refresh'))
    .send({ refreshToken });
  expect(reuse.status).toBe(401);
});

// TC-09: Password change with wrong current password → 401
test('TC-09: password change with wrong current password returns 401', async () => {
  const loginRes = await request(app).post(api('/auth/login'))
    .send({ email: 'employee@test.com', password: 'Password1' });
  const token = loginRes.body.data.accessToken;

  const res = await request(app).put(api('/auth/password'))
    .set('Authorization', `Bearer ${token}`)
    .send({ currentPassword: 'WrongCurrent1', newPassword: 'NewPass99!' });
  expect(res.status).toBe(401);

  // Verify password unchanged
  const loginAgain = await request(app).post(api('/auth/login'))
    .send({ email: 'employee@test.com', password: 'Password1' });
  expect(loginAgain.status).toBe(200);
});
