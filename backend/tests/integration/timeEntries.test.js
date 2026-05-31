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
const tomorrow  = new Date(Date.now() + 86400000).toISOString().split('T')[0];

// TC-18: Future date → 422
test('TC-18: future date returns 422', async () => {
  const { project, task } = getSeeded();
  const token = await getToken('employee', app);

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: project.id, taskId: task.id, date: tomorrow, hours: 2 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/future/i);
});

// TC-19: Hours = 0 → 422
test('TC-19: hours = 0 returns 422', async () => {
  const { project, task } = getSeeded();
  const token = await getToken('employee', app);

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: project.id, taskId: task.id, date: yesterday, hours: 0 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/hours/i);
});

// TC-20: Daily 24h cap exceeded → 422
test('TC-20: exceeding 24h daily cap returns 422', async () => {
  const { project, task, employee } = getSeeded();
  const token = await getToken('employee', app);

  // Pre-seed 22h for this date
  const existing = await TimeEntry.create({
    userId: employee.id, projectId: project.id, taskId: task.id,
    date: yesterday, hours: 22, status: 'pending',
  });
  await ApprovalRequest.create({ timeEntryId: existing.id, status: 'pending' });

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: project.id, taskId: task.id, date: yesterday, hours: 4 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/24|exceed/i);

  await ApprovalRequest.destroy({ where: { timeEntryId: existing.id } });
  await existing.destroy();
});

// TC-21: Edit approved entry → 422
test('TC-21: editing an approved entry returns 422', async () => {
  const { project, task, employee } = getSeeded();
  const token = await getToken('employee', app);

  const entry = await TimeEntry.create({
    userId: employee.id, projectId: project.id, taskId: task.id,
    date: yesterday, hours: 2, status: 'approved',
  });

  const res = await request(app).put(api(`/time-entries/${entry.id}`))
    .set('Authorization', `Bearer ${token}`)
    .send({ hours: 3 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/pending/i);

  await entry.destroy();
});
