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

  // Seed one approved entry so reports have data
  const { project, task, employee } = getSeeded();
  const d = '2026-05-15';
  const entry = await TimeEntry.create({
    userId: employee.id, projectId: project.id, taskId: task.id,
    date: d, hours: 4, status: 'approved',
  });
  await ApprovalRequest.create({
    timeEntryId: entry.id, status: 'approved',
    reviewerId: getSeeded().admin.id, reviewedAt: new Date(),
  });
}, 30_000);

afterAll(async () => { await teardownTestDb(); });

const api = (p) => `/api/v1${p}`;
const params = 'startDate=2026-05-01&endDate=2026-05-31';

// TC-25: CSV export → correct content-type and headers
test('TC-25: CSV export returns text/csv with correct column headers', async () => {
  const token = await getToken('admin', app);
  const res = await request(app)
    .get(api(`/reports/export/csv?${params}`))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);
  expect(res.headers['content-type']).toMatch(/text\/csv/i);

  const firstLine = res.text.split('\n')[0];
  expect(firstLine).toMatch(/Employee Name/i);
  expect(firstLine).toMatch(/Project/i);
  expect(firstLine).toMatch(/Hours/i);
  expect(firstLine).toMatch(/Status/i);
});

// TC-26: PDF export → application/pdf, valid PDF bytes
test('TC-26: PDF export returns application/pdf with valid PDF header', async () => {
  const token = await getToken('admin', app);
  const res = await request(app)
    .get(api(`/reports/export/pdf?${params}`))
    .set('Authorization', `Bearer ${token}`)
    .buffer(true)
    .parse((res, callback) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => callback(null, Buffer.concat(chunks)));
    });

  expect(res.status).toBe(200);
  expect(res.headers['content-type']).toMatch(/application\/pdf/i);
  // All PDFs start with %PDF-
  expect(res.body.slice(0, 5).toString()).toBe('%PDF-');
});

// TC-27: Employee GET /reports/summary → only own data
test('TC-27: employee report summary only returns their own hours', async () => {
  const token = await getToken('employee', app);
  const res = await request(app)
    .get(api(`/reports/summary?${params}`))
    .set('Authorization', `Bearer ${token}`);

  expect(res.status).toBe(200);
  const { byEmployee } = res.body.data;

  // Should only contain the seeded employee's data
  if (byEmployee.length > 0) {
    const { employee } = getSeeded();
    byEmployee.forEach(row => {
      expect(row.userId).toBe(employee.id);
    });
  }
});
