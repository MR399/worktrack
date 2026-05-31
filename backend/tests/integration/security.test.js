'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { TimeEntry, ApprovalRequest, Project, ProjectMember } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 60_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;

// TC-30: Rate limiter returns 429 after 100 auth attempts
test('TC-30: 101st login attempt from same IP returns 429', async () => {
  // Send 100 requests — they may succeed or fail but should not 429 yet
  for (let i = 0; i < 100; i++) {
    await request(app).post(api('/auth/login'))
      .send({ email: `attempt${i}@test.com`, password: 'WrongPass' });
  }

  // 101st should be rate limited
  const res = await request(app).post(api('/auth/login'))
    .send({ email: 'rate@test.com', password: 'WrongPass' });

  expect(res.status).toBe(429);
}, 60_000);

// TC-31: Report summary with 1000+ entries responds within 2000 ms
test('TC-31: report summary with large dataset responds within 2000ms', async () => {
  const { project, task, employee } = getSeeded();

  // Bulk-insert 1000 approved entries across different dates
  const entries = [];
  const base = new Date('2026-01-01');
  for (let i = 0; i < 1000; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + (i % 200)); // spread over 200 days
    entries.push({
      user_id: employee.id,
      project_id: project.id,
      task_id: task.id,
      date: d.toISOString().split('T')[0],
      hours: 4,
      status: 'approved',
      submitted_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    });
  }

  // Insert in batches
  for (let i = 0; i < entries.length; i += 100) {
    await TimeEntry.bulkCreate(entries.slice(i, i + 100));
  }

  const token = await getToken('admin', app);
  const start = Date.now();
  const res = await request(app)
    .get(api('/reports/summary?startDate=2026-01-01&endDate=2026-12-31'))
    .set('Authorization', `Bearer ${token}`);
  const elapsed = Date.now() - start;

  expect(res.status).toBe(200);
  expect(elapsed).toBeLessThan(2000);

  // Cleanup bulk entries
  await TimeEntry.destroy({ where: { description: null } });
}, 30_000);
