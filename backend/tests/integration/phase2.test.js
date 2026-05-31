'use strict';

const {
  app,
  request,
  setupTestDb,
  teardownTestDb,
  getTokens,
  getFixtures,
} = require('./setup');

const { TimeEntry, ApprovalRequest, ProjectMember, Project } = require('../../src/models');

beforeAll(async () => {
  await setupTestDb();
}, 30_000);

afterAll(async () => {
  await teardownTestDb();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

const api = (path) => `/api/v1${path}`;
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

// ─────────────────────────────────────────────────────────────────────────────
// TC-10: Employee GET /users → 403
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-10: Employee cannot list users', () => {
  test('GET /users as employee returns 403', async () => {
    const { employeeToken } = getTokens();
    const res = await request(app)
      .get(api('/users'))
      .set('Authorization', `Bearer ${employeeToken}`);
    expect(res.status).toBe(403);
    expect(res.body.status).toBe('error');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-12: Duplicate email POST /users → 409
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-12: Duplicate email → 409', () => {
  test('Creating user with existing email returns 409', async () => {
    const { adminToken } = getTokens();

    // First creation should succeed
    await request(app)
      .post(api('/users'))
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Dup User', email: 'dup@test.com', password: 'Password1', role: 'employee' });

    // Second creation with same email should 409
    const res = await request(app)
      .post(api('/users'))
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Dup User 2', email: 'dup@test.com', password: 'Password1', role: 'employee' });

    expect(res.status).toBe(409);
    expect(res.body.status).toBe('error');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-15: Employee logs time on unassigned project → 403/422
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-15: Time entry on project employee is not a member of', () => {
  test('Returns 422 with membership error message', async () => {
    const { employeeToken, managerToken } = getTokens();

    // Create a second project (no employee member)
    const projRes = await request(app)
      .post(api('/projects'))
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'Other Project', startDate: '2026-01-01', managerId: 99 });

    // Manager auto-uses own ID, get the created project
    const projId = projRes.body.data?.project?.id;

    // Create a task in that project (need admin or manager)
    const taskRes = await request(app)
      .post(api('/tasks'))
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ projectId: projId, title: 'Orphan Task', estimatedHours: 4 });
    const taskId = taskRes.body.data?.task?.id;

    const res = await request(app)
      .post(api('/time-entries'))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ projectId: projId, taskId, date: yesterday, hours: 2 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/not a member/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-16: Time entry on archived project → 422
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-16: Time entry on archived project → 422', () => {
  test('Returns 422 with archived project message', async () => {
    const { employeeToken, managerToken } = getTokens();
    const { testProject, testTask } = getFixtures();

    // Archive the test project
    await request(app)
      .post(api(`/projects/${testProject.id}/archive`))
      .set('Authorization', `Bearer ${managerToken}`);

    const res = await request(app)
      .post(api('/time-entries'))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ projectId: testProject.id, taskId: testTask.id, date: yesterday, hours: 2 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/archived/i);

    // Restore for other tests by creating a fresh active project + task is done via setup
    // Re-activate via direct model update
    await Project.update({ status: 'active' }, { where: { id: testProject.id } });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-17: Delete task with time entries → 409
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-17: Delete task with logged time entries → 409', () => {
  test('Returns 409 when task has time entries', async () => {
    const { managerToken, employeeToken } = getTokens();
    const { testProject, testTask } = getFixtures();

    // Log a time entry against the task
    await TimeEntry.create({
      userId: getFixtures().employeeUser.id,
      projectId: testProject.id,
      taskId: testTask.id,
      date: yesterday,
      hours: 1,
      status: 'pending',
    });

    const res = await request(app)
      .delete(api(`/tasks/${testTask.id}`))
      .set('Authorization', `Bearer ${managerToken}`);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/logged hours/i);

    // Clean up
    await TimeEntry.destroy({ where: { taskId: testTask.id } });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-18: Future date time entry → 422
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-18: Time entry with future date → 422', () => {
  test('Returns 422 with future date message', async () => {
    const { employeeToken } = getTokens();
    const { testProject, testTask } = getFixtures();

    const res = await request(app)
      .post(api('/time-entries'))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ projectId: testProject.id, taskId: testTask.id, date: tomorrow, hours: 2 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/future/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-19: Hours out of range → 422
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-19: Hours out of valid range → 422', () => {
  test('Returns 422 for hours = 0.3 (below min)', async () => {
    const { employeeToken } = getTokens();
    const { testProject, testTask } = getFixtures();

    const res = await request(app)
      .post(api('/time-entries'))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ projectId: testProject.id, taskId: testTask.id, date: yesterday, hours: 0.3 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/hours/i);
  });

  test('Returns 422 for hours = 25 (above max)', async () => {
    const { employeeToken } = getTokens();
    const { testProject, testTask } = getFixtures();

    const res = await request(app)
      .post(api('/time-entries'))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ projectId: testProject.id, taskId: testTask.id, date: yesterday, hours: 25 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/hours/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// TC-21: Edit approved time entry → 422
// ─────────────────────────────────────────────────────────────────────────────
describe('TC-21: Editing an approved time entry → 422', () => {
  test('Returns 422 when trying to edit an approved entry', async () => {
    const { employeeToken } = getTokens();
    const { testProject, testTask, employeeUser } = getFixtures();

    // Create an approved entry directly
    const entry = await TimeEntry.create({
      userId: employeeUser.id,
      projectId: testProject.id,
      taskId: testTask.id,
      date: yesterday,
      hours: 2,
      status: 'approved',
    });

    const res = await request(app)
      .put(api(`/time-entries/${entry.id}`))
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ hours: 3 });

    expect(res.status).toBe(422);
    expect(res.body.message).toMatch(/pending/i);

    // Clean up
    await entry.destroy();
  });
});
