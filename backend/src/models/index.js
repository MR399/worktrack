'use strict';

const { sequelize } = require('../config/database');
const User = require('./User');
const Project = require('./Project');
const {
  ProjectMember,
  Task,
  TimeEntry,
  ApprovalRequest,
  Notification,
  AuditLog,
  RefreshToken,
} = require('./_entities');

// Initialize all models
User.initModel(sequelize);
Project.initModel(sequelize);
ProjectMember.initModel(sequelize);
Task.initModel(sequelize);
TimeEntry.initModel(sequelize);
ApprovalRequest.initModel(sequelize);
Notification.initModel(sequelize);
AuditLog.initModel(sequelize);
RefreshToken.initModel(sequelize);

const models = {
  User,
  Project,
  ProjectMember,
  Task,
  TimeEntry,
  ApprovalRequest,
  Notification,
  AuditLog,
  RefreshToken,
};

// Run association callbacks (each model defines its own)
Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') {
    model.associate(models);
  }
});

module.exports = { ...models, sequelize };
