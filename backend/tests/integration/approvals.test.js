'use strict';

const request = require('supertest');
const { setupTestDb, teardownTestDb, getSeeded, getApp } = require('../helpers/setup');
const { getToken, clearTokenCache } = require('../helpers/auth.helper');
const { TimeEntry, ApprovalRequest, Notification, AuditLog } = require('../../src/models');

let app;

beforeAll(async () => {
  await setupTestDb();
  app = getApp();
  clearTokenCache();
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;

const mkEntry = async (overrides = {}) => {
  const { project, task, employee } = getSeeded();
  const date = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const entry = await TimeEntry.create({
    userId: employee.id, projectId: project.id, taskId: task.id,
    date, hours: 2, status: 'pending', ...overrides,
  });
  await ApprovalRequest.create({ timeEntryId: entry.id, status: 'pending' });
  return entry;
};

// TC-22: Approve → status=approved, notification created, audit log created
test('TC-22: approve entry creates notification and audit log', async () => {
  const entry = await mkEntry();
  const token = await getToken('manager', app);

  const res = await request(app).post(api(`/approvals/${entry.id}/approve`))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);

  await entry.reload();
  expect(entry.status).toBe('approved');

  const notif = await Notification.findOne({
    where: { userId: entry.userId, type: 'approval' },
  });
  expect(notif).not.toBeNull();

  const log = await AuditLog.findOne({
    where: { action: 'APPROVE', entityType: 'TimeEntry', entityId: entry.id },
  });
  expect(log).not.toBeNull();
});

// TC-23: Reject without reason → 422
test('TC-23: reject without reason returns 422', async () => {
  const entry = await mkEntry();
  const token = await getToken('manager', app);

  const res = await request(app).post(api(`/approvals/${entry.id}/reject`))
    .set('Authorization', `Bearer ${token}`)
    .send({ reason: 'short' });

  expect(res.status).toBe(422);
  expect(res.body.message).toMatch(/reason|10/i);
});

// TC-24: Bulk approve 3 entries → all approved, 3 notifications
test('TC-24: bulk approve 3 entries creates 3 notifications', async () => {
  const [e1, e2, e3] = await Promise.all([mkEntry(), mkEntry(), mkEntry()]);
  const token = await getToken('manager', app);

  // Use distinct dates to avoid 24h cap conflicts
  const dates = [
    new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    new Date(Date.now() - 3 * 86400000).toISOString().split('T')[0],
    new Date(Date.now() - 4 * 86400000).toISOString().split('T')[0],
  ];
  await e1.update({ date: dates[0] });
  await e2.update({ date: dates[1] });
  await e3.update({ date: dates[2] });

  const res = await request(app).post(api('/approvals/bulk-approve'))
    .set('Authorization', `Bearer ${token}`)
    .send({ ids: [e1.id, e2.id, e3.id] });

  expect(res.status).toBe(200);
  expect(res.body.data.approved).toHaveLength(3);
  expect(res.body.data.failed).toHaveLength(0);

  const notifCount = await Notification.count({
    where: { userId: getSeeded().employee.id, type: 'approval' },
  });
  expect(notifCount).toBeGreaterThanOrEqual(3);
});
