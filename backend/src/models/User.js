'use strict';

const { Model, DataTypes } = require('sequelize');

class User extends Model {
  static associate(models) {
    // Managed projects (as project manager)
    User.hasMany(models.Project, { foreignKey: 'managerId', as: 'managedProjects' });

    // Project membership (many-to-many)
    User.belongsToMany(models.Project, {
      through: models.ProjectMember,
      foreignKey: 'userId',
      otherKey: 'projectId',
      as: 'projects',
    });

    // Time entries logged by this user
    User.hasMany(models.TimeEntry, { foreignKey: 'userId', as: 'timeEntries' });

    // Notifications for this user
    User.hasMany(models.Notification, { foreignKey: 'userId', as: 'notifications' });

    // Approval reviews done by this user (as reviewer)
    User.hasMany(models.ApprovalRequest, { foreignKey: 'reviewerId', as: 'reviewedApprovals' });

    // Audit log entries by this user (as actor)
    User.hasMany(models.AuditLog, { foreignKey: 'actorId', as: 'auditLogs' });

    // Refresh tokens
    User.hasMany(models.RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });
  }
}

User.initModel = (sequelize) => {
  User.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 100] },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'password_hash',
      },
      role: {
        type: DataTypes.ENUM('admin', 'manager', 'employee'),
        allowNull: false,
        defaultValue: 'employee',
      },
      department: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: 'is_active',
      },
      failedLoginAttempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: 'failed_login_attempts',
      },
      lockedUntil: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'locked_until',
      },
      lastLoginAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'last_login_at',
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: 'updated_at',

      /**
       * defaultScope hides sensitive fields from all standard queries.
       * Use User.scope('withPassword') when you need the hash.
       */
      defaultScope: {
        attributes: {
          exclude: ['passwordHash', 'failedLoginAttempts', 'lockedUntil'],
        },
      },

      scopes: {
        /** Include sensitive fields for authentication operations */
        withPassword: {
          attributes: { include: ['passwordHash', 'failedLoginAttempts', 'lockedUntil'] },
        },
        /** Only active users */
        active: { where: { isActive: true } },
      },
    }
  );

  return User;
};

module.exports = User;
