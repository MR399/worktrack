'use strict';

process.env.NODE_ENV = 'test';

const bcrypt = require('bcryptjs');

// Pull models after NODE_ENV is set so config/database.js picks test DB
const {
  User, Project, ProjectMember, Task,
  TimeEntry, ApprovalRequest, Notification, AuditLog, sequelize,
} = require('../../src/models');

const createApp = require('../../src/config/app');

const HASH = bcrypt.hashSync('Password1', 4);

let seeded = {};

const setupTestDb = async () => {
  await sequelize.authenticate();

  // Truncate in dependency order
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const model of [
    AuditLog, Notification, ApprovalRequest, TimeEntry,
    Task, ProjectMember, Project, User,
  ]) {
    await model.destroy({ where: {}, force: true, truncate: true });
  }
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');

  const [admin, manager, employee, employee2] = await Promise.all([
    User.create({ name: 'Admin',     email: 'admin@test.com',     passwordHash: HASH, role: 'admin',    isActive: true }),
    User.create({ name: 'Manager',   email: 'manager@test.com',   passwordHash: HASH, role: 'manager',  isActive: true }),
    User.create({ name: 'Employee',  email: 'employee@test.com',  passwordHash: HASH, role: 'employee', isActive: true }),
    User.create({ name: 'Employee2', email: 'employee2@test.com', passwordHash: HASH, role: 'employee', isActive: true }),
  ]);

  const project = await Project.create({
    name: 'Test Project', managerId: manager.id,
    startDate: '2026-01-01', status: 'active',
  });
  const archivedProject = await Project.create({
    name: 'Archived Project', managerId: manager.id,
    startDate: '2026-01-01', status: 'archived',
  });

  await ProjectMember.create({ projectId: project.id, userId: employee.id });

  const task = await Task.create({
    projectId: project.id, title: 'Test Task',
    estimatedHours: 8, assigneeId: employee.id, status: 'open',
  });
  const task2 = await Task.create({
    projectId: project.id, title: 'Task 2',
    estimatedHours: 4, status: 'open',
  });

  seeded = { admin, manager, employee, employee2, project, archivedProject, task, task2 };
  return seeded;
};

const teardownTestDb = async () => {
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const model of [
    AuditLog, Notification, ApprovalRequest, TimeEntry,
    Task, ProjectMember, Project, User,
  ]) {
    await model.destroy({ where: {}, force: true, truncate: true });
  }
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
  await sequelize.close();
};

const getSeeded = () => seeded;
const getApp   = () => createApp();

module.exports = { setupTestDb, teardownTestDb, getSeeded, getApp, sequelize };
