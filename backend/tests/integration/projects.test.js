'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { AuditLog } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

// TC-14: Manager creates project → 201, audit log entry created
test('TC-14: manager creates project and audit log is written', async () => {
  const token = await getToken('manager', app);

  const res = await request(app).post(api('/projects'))
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Audit Test Project', startDate: '2026-06-01' });

  expect(res.status).toBe(201);
  const projectId = res.body.data.project.id;

  const log = await AuditLog.findOne({
    where: { action: 'CREATE', entityType: 'Project', entityId: projectId },
  });
  expect(log).not.toBeNull();
  expect(log.actorId).toBeDefined();
});

// TC-15: Employee logs time on unassigned project → 422
test('TC-15: employee logs time on project they are not a member of returns 422', async () => {
  const { archivedProject, task } = getSeeded();
  const token = await getToken('employee', app);

  // Use a project employee is NOT a member of (archivedProject has no members)
  // Also create a fresh active project with no members
  const { Project } = require('../../src/models');
  const { getSeeded: s } = require('../helpers/setup');
  const mgr = getSeeded().manager;

  const unassignedProject = await Project.create({
    name: 'Unassigned', managerId: mgr.id, startDate: '2026-01-01', status: 'active',
  });

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: unassignedProject.id, taskId: task.id, date: yesterday, hours: 2 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/member/i);

  await unassignedProject.destroy();
});

// TC-16: Time entry on archived project → 422
test('TC-16: time entry on archived project returns 422', async () => {
  const { archivedProject, task } = getSeeded();
  const token = await getToken('employee', app);

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: archivedProject.id, taskId: task.id, date: yesterday, hours: 2 });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/archived/i);
});
