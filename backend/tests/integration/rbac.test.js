'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { TimeEntry, ApprovalRequest, Project } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

// TC-10: Employee GET /users → 403
test('TC-10: employee cannot list users (403)', async () => {
  const token = await getToken('employee', app);
  const res = await request(app).get(api('/users'))
    .set('Authorization', `Bearer ${token}`);
  expect(res.status).toBe(403);
  expect(res.body.message).toMatch(/permission/i);
});

// TC-11: Manager only sees own project entries in /approvals/pending
test('TC-11: manager only sees own project entries in approval queue', async () => {
  const { manager, employee, project, task } = getSeeded();

  // Create a second manager + project NOT managed by our test manager
  const { User, Project: Proj } = require('../../src/models');
  const bcrypt = require('bcryptjs');
  const otherManager = await User.create({
    name: 'Other Manager', email: 'othermgr@test.com',
    passwordHash: bcrypt.hashSync('Password1', 4),
    role: 'manager', isActive: true,
  });
  const otherProject = await Proj.create({
    name: 'Other Project', managerId: otherManager.id,
    startDate: '2026-01-01', status: 'active',
  });

  // Seed a pending entry for the OTHER project
  const otherEntry = await TimeEntry.create({
    userId: employee.id, projectId: otherProject.id,
    taskId: task.id, date: yesterday, hours: 2, status: 'pending',
  });
  await ApprovalRequest.create({ timeEntryId: otherEntry.id, status: 'pending' });

  const token = await getToken('manager', app);
  const res = await request(app).get(api('/approvals/pending'))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);
  const ids = res.body.data.entries.map(e => e.projectId);
  expect(ids).not.toContain(otherProject.id);

  // Cleanup
  await ApprovalRequest.destroy({ where: { timeEntryId: otherEntry.id } });
  await otherEntry.destroy();
  await otherProject.destroy();
  await otherManager.destroy();
});
