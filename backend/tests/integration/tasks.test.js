'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { TimeEntry, ApprovalRequest } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

// TC-17: Delete task with time entries → 409
test('TC-17: deleting a task with logged time entries returns 409', async () => {
  const { task, project, employee } = getSeeded();
  const token = await getToken('manager', app);

  const entry = await TimeEntry.create({
    userId: employee.id, projectId: project.id, taskId: task.id,
    date: yesterday, hours: 2, status: 'pending',
  });
  await ApprovalRequest.create({ timeEntryId: entry.id, status: 'pending' });

  const res = await request(app).delete(api(`/tasks/${task.id}`))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(409);
  expect(res.body.message).toMatch(/logged hours/i);

  // Cleanup
  await ApprovalRequest.destroy({ where: { timeEntryId: entry.id } });
  await entry.destroy();
});
