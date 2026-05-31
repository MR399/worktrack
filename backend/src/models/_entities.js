'use strict';

const { Model, DataTypes } = require('sequelize');

// ─── ProjectMember (join table) ───────────────────────────────────────────────
class ProjectMember extends Model {}

ProjectMember.initModel = (sequelize) => {
  ProjectMember.init(
    {
      projectId: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        field: 'project_id',
      },
      userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        field: 'user_id',
      },
      joinedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'joined_at',
      },
    },
    {
      sequelize,
      modelName: 'ProjectMember',
      tableName: 'project_members',
      timestamps: false,
    }
  );
  return ProjectMember;
};

// ─── Task ─────────────────────────────────────────────────────────────────────
class Task extends Model {
  static associate(models) {
    Task.belongsTo(models.Project, { foreignKey: 'projectId', as: 'project' });
    Task.belongsTo(models.User, { foreignKey: 'assigneeId', as: 'assignee' });
    Task.hasMany(models.TimeEntry, { foreignKey: 'taskId', as: 'timeEntries' });
  }
}

Task.initModel = (sequelize) => {
  Task.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      projectId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'project_id',
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 200] },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('open', 'in_progress', 'completed'),
        allowNull: false,
        defaultValue: 'open',
      },
      estimatedHours: {
        type: DataTypes.DECIMAL(5, 1),
        allowNull: false,
        field: 'estimated_hours',
        validate: { min: 0.5 },
      },
      assigneeId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        field: 'assignee_id',
      },
      dueDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: 'due_date',
      },
    },
    {
      sequelize,
      modelName: 'Task',
      tableName: 'tasks',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );
  return Task;
};

// ─── TimeEntry ────────────────────────────────────────────────────────────────
class TimeEntry extends Model {
  static associate(models) {
    TimeEntry.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    TimeEntry.belongsTo(models.Project, { foreignKey: 'projectId', as: 'project' });
    TimeEntry.belongsTo(models.Task, { foreignKey: 'taskId', as: 'task' });
    TimeEntry.hasOne(models.ApprovalRequest, { foreignKey: 'timeEntryId', as: 'approvalRequest' });
  }
}

TimeEntry.initModel = (sequelize) => {
  TimeEntry.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
      projectId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'project_id' },
      taskId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'task_id' },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: {
          isDate: true,
          isNotFuture(value) {
            if (new Date(value) > new Date()) {
              throw new Error('Time entry date cannot be in the future');
            }
          },
        },
      },
      hours: {
        type: DataTypes.DECIMAL(4, 1),
        allowNull: false,
        validate: { min: 0.5, max: 24.0 },
      },
      description: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      // submittedAt: {
      //   type: DataTypes.DATE,
      //   allowNull: false,
      //   defaultValue: DataTypes.NOW,
      //   field: 'submitted_at',
      // },
    },
    {
      sequelize,
      modelName: 'TimeEntry',
      tableName: 'time_entries',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );
  return TimeEntry;
};

// ─── ApprovalRequest ──────────────────────────────────────────────────────────
class ApprovalRequest extends Model {
  static associate(models) {
    ApprovalRequest.belongsTo(models.TimeEntry, { foreignKey: 'timeEntryId', as: 'timeEntry' });
    ApprovalRequest.belongsTo(models.User, { foreignKey: 'reviewerId', as: 'reviewer' });
  }
}

ApprovalRequest.initModel = (sequelize) => {
  ApprovalRequest.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      timeEntryId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        field: 'time_entry_id',
      },
      reviewerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        field: 'reviewer_id',
      },
      status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        allowNull: false,
        defaultValue: 'pending',
      },
      rejectionReason: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'rejection_reason',
      },
      reviewedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'reviewed_at',
      },
    },
    {
      sequelize,
      modelName: 'ApprovalRequest',
      tableName: 'approval_requests',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );
  return ApprovalRequest;
};

// ─── Notification ─────────────────────────────────────────────────────────────
class Notification extends Model {
  static associate(models) {
    Notification.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }
}

Notification.initModel = (sequelize) => {
  Notification.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
      type: {
        type: DataTypes.ENUM('approval', 'rejection', 'assignment', 'system'),
        allowNull: false,
      },
      message: { type: DataTypes.STRING(500), allowNull: false },
      isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_read' },
      relatedEntityType: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: 'related_entity_type',
      },
      relatedEntityId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        field: 'related_entity_id',
      },
    },
    {
      sequelize,
      modelName: 'Notification',
      tableName: 'notifications',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: false,
    }
  );
  return Notification;
};

// ─── AuditLog ─────────────────────────────────────────────────────────────────
class AuditLog extends Model {
  static associate(models) {
    AuditLog.belongsTo(models.User, { foreignKey: 'actorId', as: 'actor' });
  }
}

AuditLog.initModel = (sequelize) => {
  AuditLog.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      actorId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: 'actor_id' },
      action: {
        type: DataTypes.ENUM('CREATE', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'LOGIN', 'LOGOUT'),
        allowNull: false,
      },
      entityType: { type: DataTypes.STRING(50), allowNull: false, field: 'entity_type' },
      entityId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'entity_id' },
      changes: { type: DataTypes.JSON, allowNull: true },
      ipAddress: { type: DataTypes.STRING(45), allowNull: true, field: 'ip_address' },
    },
    {
      sequelize,
      modelName: 'AuditLog',
      tableName: 'audit_logs',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: false,
    }
  );
  return AuditLog;
};

// ─── RefreshToken ─────────────────────────────────────────────────────────────
class RefreshToken extends Model {
  static associate(models) {
    RefreshToken.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }
}

RefreshToken.initModel = (sequelize) => {
  RefreshToken.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'user_id' },
      tokenHash: { type: DataTypes.STRING(255), allowNull: false, unique: true, field: 'token_hash' },
      expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    },
    {
      sequelize,
      modelName: 'RefreshToken',
      tableName: 'refresh_tokens',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: false,
    }
  );
  return RefreshToken;
};

module.exports = { ProjectMember, Task, TimeEntry, ApprovalRequest, Notification, AuditLog, RefreshToken };
