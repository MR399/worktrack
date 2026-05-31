'use strict';

/**
 * Shared test setup: creates app instance, provides login helpers and seed data.
 * Uses process.env.NODE_ENV=test pointing at worktrack_test DB.
 */

const request = require('supertest');
const bcrypt   = require('bcrypt');
const createApp = require('../../src/config/app');

const {
  User,
  Project,
  ProjectMember,
  Task,
  TimeEntry,
  ApprovalRequest,
  sequelize,
} = require('../../src/models');

const app = createApp();

/* ── Seed credentials ─────────────────────────────────────────────────── */
const ADMIN_EMAIL    = 'admin@test.com';
const MANAGER_EMAIL  = 'manager@test.com';
const EMPLOYEE_EMAIL = 'employee@test.com';
const PASSWORD       = 'Password1';

let adminToken    = '';
let managerToken  = '';
let employeeToken = '';

let adminUser;
let managerUser;
let employeeUser;
let testProject;
let testTask;

/**
 * Run once before all tests: migrate + seed minimal data.
 */
const setupTestDb = async () => {
  // Sync in test mode — rely on migrations having been run manually or
  // force: false so existing schema is preserved.
  await sequelize.authenticate();

  const hash = await bcrypt.hash(PASSWORD, 4); // low rounds for speed

  // Create users (truncate first for idempotency)
  await User.destroy({ where: {}, force: true, truncate: true });

  [adminUser, managerUser, employeeUser] = await Promise.all([
    User.create({ name: 'Admin User',    email: ADMIN_EMAIL,    passwordHash: hash, role: 'admin',    isActive: true }),
    User.create({ name: 'Manager User',  email: MANAGER_EMAIL,  passwordHash: hash, role: 'manager',  isActive: true }),
    User.create({ name: 'Employee User', email: EMPLOYEE_EMAIL, passwordHash: hash, role: 'employee', isActive: true }),
  ]);

  // Login each user
  const loginAs = async (email) => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD });
    return res.body.data?.accessToken || '';
  };

  [adminToken, managerToken, employeeToken] = await Promise.all([
    loginAs(ADMIN_EMAIL),
    loginAs(MANAGER_EMAIL),
    loginAs(EMPLOYEE_EMAIL),
  ]);

  // Project managed by managerUser
  await Project.destroy({ where: {}, force: true });
  testProject = await Project.create({
    name: 'Test Project',
    managerId: managerUser.id,
    startDate: '2026-01-01',
    status: 'active',
  });

  // Add employee as project member
  await ProjectMember.destroy({ where: {}, force: true });
  await ProjectMember.create({ projectId: testProject.id, userId: employeeUser.id });

  // Task
  await Task.destroy({ where: {}, force: true });
  testTask = await Task.create({
    projectId: testProject.id,
    title: 'Test Task',
    estimatedHours: 8,
    assigneeId: employeeUser.id,
    status: 'open',
  });
};

/**
 * Clean up transient records after each test file.
 */
const teardownTestDb = async () => {
  await ApprovalRequest.destroy({ where: {} });
  await TimeEntry.destroy({ where: {} });
  await Task.destroy({ where: {} });
  await ProjectMember.destroy({ where: {} });
  await Project.destroy({ where: {} });
  await User.destroy({ where: {} });
  await sequelize.close();
};

module.exports = {
  app,
  request,
  setupTestDb,
  teardownTestDb,
  getTokens: () => ({ adminToken, managerToken, employeeToken }),
  getFixtures: () => ({ adminUser, managerUser, employeeUser, testProject, testTask }),
};
