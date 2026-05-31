'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { AuditLog, ApprovalRequest, TimeEntry } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

// TC-29: POST /time-entries → audit log has action=CREATE, entityType=TimeEntry, correct actorId
test('TC-29: creating a time entry writes correct audit log entry', async () => {
  const { project, task, employee } = getSeeded();
  const token = await getToken('employee', app);

  const res = await request(app).post(api('/time-entries'))
    .set('Authorization', `Bearer ${token}`)
    .send({ projectId: project.id, taskId: task.id, date: yesterday, hours: 2 });

  expect(res.status).toBe(201);
  const entryId = res.body.data.entry.id;

  const log = await AuditLog.findOne({
    where: { action: 'CREATE', entityType: 'TimeEntry', entityId: entryId },
  });

  expect(log).not.toBeNull();
  expect(log.actorId).toBe(employee.id);
  expect(log.entityType).toBe('TimeEntry');
  expect(log.entityId).toBe(entryId);

  // Cleanup
  await ApprovalRequest.destroy({ where: { timeEntryId: entryId } });
  await TimeEntry.destroy({ where: { id: entryId } });
});
