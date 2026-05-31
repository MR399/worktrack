'use strict';

const { Model, DataTypes } = require('sequelize');

class Project extends Model {
  static associate(models) {
    Project.belongsTo(models.User, { foreignKey: 'managerId', as: 'manager' });

    Project.belongsToMany(models.User, {
      through: models.ProjectMember,
      foreignKey: 'projectId',
      otherKey: 'userId',
      as: 'members',
    });

    Project.hasMany(models.Task, { foreignKey: 'projectId', as: 'tasks' });
    Project.hasMany(models.TimeEntry, { foreignKey: 'projectId', as: 'timeEntries' });
  }
}

Project.initModel = (sequelize) => {
  Project.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: true, len: [1, 150] },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active',
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: 'start_date',
      },
      endDate: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: 'end_date',
      },
      managerId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        field: 'manager_id',
      },
    },
    {
      sequelize,
      modelName: 'Project',
      tableName: 'projects',
      underscored: false,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  return Project;
};

module.exports = Project;
