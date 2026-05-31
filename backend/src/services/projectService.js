'use strict';

const { Op } = require('sequelize');
const { Project, User, ProjectMember, Task, TimeEntry, Notification, sequelize } = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');

const projectService = {
  /**
   * List projects scoped by role with pagination/filter.
   * @param {object} query - req.query (status, page, limit)
   * @param {object} actor - req.user { id, role }
   * @returns {Promise<{ projects: object[], pagination: object }>}
   */
  async listProjects(query, actor) {
    const { limit, offset, page } = parsePagination(query);
    const where = {};
    if (query.status) where.status = query.status;

    // Role scoping
    if (actor.role === 'manager') {
      where.managerId = actor.id;
    } else if (actor.role === 'employee') {
      // Only projects where user is a member — use subquery via include
      const memberProjectIds = await ProjectMember.findAll({
        where: { userId: actor.id },
        attributes: ['projectId'],
        raw: true,
      });
      where.id = { [Op.in]: memberProjectIds.map((m) => m.projectId) };
    }

    const { count, rows } = await Project.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ model: User, as: 'manager', attributes: ['id', 'name'] }],
    });

    // Enrich each row with taskCount, memberCount, totalHours
    const enriched = await Promise.all(
      rows.map(async (project) => {
        const [taskCount, memberCount, totalHoursResult] = await Promise.all([
          Task.count({ where: { projectId: project.id } }),
          ProjectMember.count({ where: { projectId: project.id } }),
          TimeEntry.sum('hours', {
            where: { projectId: project.id, status: 'approved' },
          }),
        ]);
        return {
          ...project.toJSON(),
          taskCount,
          memberCount,
          totalHours: parseFloat(totalHoursResult) || 0,
        };
      })
    );

    return { projects: enriched, pagination: buildPaginationMeta(count, page, limit) };
  },

  /**
   * Get project detail with members and stats.
   * @param {number} id
   * @param {object} actor
   * @returns {Promise<object>}
   * @throws {AppError} 404 or 403
   */
  async getProjectById(id, actor) {
    const project = await Project.findByPk(id, {
      include: [{ model: User, as: 'manager', attributes: ['id', 'name'] }],
    });
    if (!project) throw new AppError('Project not found', 404);

    // Employee RBAC: must be a member
    if (actor.role === 'employee') {
      const membership = await ProjectMember.findOne({
        where: { projectId: id, userId: actor.id },
      });
      if (!membership) throw new AppError('Access denied', 403);
    } else if (actor.role === 'manager' && project.managerId !== actor.id) {
      throw new AppError('Access denied', 403);
    }

    const [members, taskCount, totalApprovedHours] = await Promise.all([
      User.findAll({
        include: [{ model: Project, as: 'projects', where: { id }, through: { attributes: ['joinedAt'] } }],
        attributes: ['id', 'name', 'email', 'department', 'role'],
      }),
      Task.count({ where: { projectId: id } }),
      TimeEntry.sum('hours', { where: { projectId: id, status: 'approved' } }),
    ]);

    return {
      project: project.toJSON(),
      members,
      taskCount,
      totalApprovedHours: parseFloat(totalApprovedHours) || 0,
    };
  },

  /**
   * Create a new project.
   * @param {object} data - { name, description, startDate, endDate, managerId }
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   * @throws {AppError} 422 on date validation
   */
  async createProject(data, actor, ipAddress) {
    const { name, description, startDate, endDate, managerId } = data;

    if (!name || !startDate) throw new AppError('name and startDate are required', 422);

    if (endDate && new Date(endDate) <= new Date(startDate))
      throw new AppError('endDate must be after startDate', 422);

    // Manager role: override managerId to themselves
    const resolvedManagerId = actor.role === 'manager' ? actor.id : managerId;
    if (!resolvedManagerId) throw new AppError('managerId is required', 422);

    const project = await Project.create({
      name,
      description: description || null,
      startDate,
      endDate: endDate || null,
      managerId: resolvedManagerId,
      status: 'active',
    });

    await writeAuditLog({
      actorId: actor.id,
      action: 'CREATE',
      entityType: 'Project',
      entityId: project.id,
      changes: { after: { name, startDate, endDate, managerId: resolvedManagerId } },
      ipAddress,
    });

    return project.toJSON();
  },

  /**
   * Update project fields (not archive — use archiveProject).
   * @param {number} id
   * @param {object} data
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   * @throws {AppError} 403, 404, 422
   */
  async updateProject(id, data, actor, ipAddress) {
    const project = await Project.findByPk(id);
    if (!project) throw new AppError('Project not found', 404);

    // RBAC: only admin or assigned manager
    if (actor.role === 'manager' && project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const { name, description, startDate, endDate, status } = data;

    // Cannot un-archive via this endpoint
    if (status === 'active' && project.status === 'archived')
      throw new AppError('Cannot un-archive a project via this endpoint', 422);

    const before = { name: project.name, status: project.status, startDate: project.startDate };

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (startDate !== undefined) project.startDate = startDate;
    if (endDate !== undefined) project.endDate = endDate;
    if (status !== undefined) project.status = status;

    if (project.endDate && new Date(project.endDate) <= new Date(project.startDate))
      throw new AppError('endDate must be after startDate', 422);

    await project.save();

    await writeAuditLog({
      actorId: actor.id,
      action: 'UPDATE',
      entityType: 'Project',
      entityId: project.id,
      changes: { before, after: { name: project.name, status: project.status } },
      ipAddress,
    });

    return project.toJSON();
  },

  /**
   * Archive a project (sets status = 'archived').
   * @param {number} id
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   */
  async archiveProject(id, actor, ipAddress) {
    const project = await Project.findByPk(id);
    if (!project) throw new AppError('Project not found', 404);

    if (actor.role === 'manager' && project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    if (project.status === 'archived') throw new AppError('Project is already archived', 400);

    await project.update({ status: 'archived' });

    await writeAuditLog({
      actorId: actor.id,
      action: 'UPDATE',
      entityType: 'Project',
      entityId: project.id,
      changes: { before: { status: 'active' }, after: { status: 'archived' } },
      ipAddress,
    });

    return project.toJSON();
  },

  /**
   * Add a member to a project.
   * @param {number} projectId
   * @param {number} userId
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>} created membership
   * @throws {AppError} 403, 404, 409
   */
  async addMember(projectId, userId, actor, ipAddress) {
    const project = await Project.findByPk(projectId);
    if (!project) throw new AppError('Project not found', 404);

    if (actor.role === 'manager' && project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const user = await User.findByPk(userId);
    if (!user) throw new AppError('User not found', 404);
    if (user.role !== 'employee') throw new AppError('Only employees can be added as project members', 422);

    const existing = await ProjectMember.findOne({ where: { projectId, userId } });
    if (existing) throw new AppError('User is already a project member', 409);

    const member = await ProjectMember.create({ projectId, userId });

    // Notification
    await Notification.create({
      userId,
      type: 'assignment',
      message: `You have been assigned to project: ${project.name}`,
      relatedEntityType: 'Project',
      relatedEntityId: projectId,
    });

    await writeAuditLog({
      actorId: actor.id,
      action: 'CREATE',
      entityType: 'ProjectMember',
      entityId: projectId,
      changes: { after: { projectId, userId } },
      ipAddress,
    });

    return member.toJSON();
  },

  /**
   * Remove a member from a project.
   * @param {number} projectId
   * @param {number} userId
   * @param {object} actor
   * @param {string} [ipAddress]
   */
  async removeMember(projectId, userId, actor, ipAddress) {
    const project = await Project.findByPk(projectId);
    if (!project) throw new AppError('Project not found', 404);

    if (actor.role === 'manager' && project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const member = await ProjectMember.findOne({ where: { projectId, userId } });
    if (!member) throw new AppError('User is not a project member', 404);

    await member.destroy();

    await writeAuditLog({
      actorId: actor.id,
      action: 'DELETE',
      entityType: 'ProjectMember',
      entityId: projectId,
      changes: { before: { projectId, userId } },
      ipAddress,
    });
  },
};

module.exports = projectService;
