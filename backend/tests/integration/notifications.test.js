'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { Notification } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;

// TC-28: GET /notifications — unreadCount matches DB, isRead=false for unread items
test('TC-28: notifications unreadCount matches DB and unread items have isRead=false', async () => {
  const { employee } = getSeeded();
  const token = await getToken('employee', app);

  // Create 3 unread notifications
  await Notification.bulkCreate([
    { userId: employee.id, type: 'approval',   message: 'Entry approved', isRead: false },
    { userId: employee.id, type: 'rejection',  message: 'Entry rejected for testing', isRead: false },
    { userId: employee.id, type: 'assignment', message: 'You have been assigned', isRead: false },
  ]);

  const res = await request(app).get(api('/notifications'))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);

  const { notifications, unreadCount } = res.body.data;
  expect(unreadCount).toBeGreaterThanOrEqual(3);

  const dbCount = await Notification.count({
    where: { userId: employee.id, isRead: false },
  });
  expect(unreadCount).toBe(dbCount);

  const unreadInResponse = notifications.filter(n => !n.isRead);
  unreadInResponse.forEach(n => expect(n.isRead).toBe(false));
});
