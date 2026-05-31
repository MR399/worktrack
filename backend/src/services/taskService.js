'use strict';

const { Task, Project, User, ProjectMember, TimeEntry } = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');

const taskService = {
  /**
   * List tasks for a project, optionally filtered by status/assigneeId.
   * @param {number} projectId
   * @param {object} query - { status, assigneeId, page, limit }
   * @param {object} actor
   * @returns {Promise<{ tasks: object[], pagination: object }>}
   */
  async listProjectTasks(projectId, query, actor) {
    const project = await Project.findByPk(projectId);
    if (!project) throw new AppError('Project not found', 404);

    // Employee RBAC
    if (actor.role === 'employee') {
      const membership = await ProjectMember.findOne({ where: { projectId, userId: actor.id } });
      if (!membership) throw new AppError('Access denied', 403);
    } else if (actor.role === 'manager' && project.managerId !== actor.id) {
      throw new AppError('Access denied', 403);
    }

    const { limit, offset, page } = parsePagination(query);
    const where = { projectId };
    if (query.status) where.status = query.status;
    if (query.assigneeId) where.assigneeId = query.assigneeId;

    const { count, rows } = await Task.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ model: User, as: 'assignee', attributes: ['id', 'name'] }],
    });

    const enriched = await Promise.all(
      rows.map(async (task) => {
        const loggedHours =
          parseFloat(
            await TimeEntry.sum('hours', { where: { taskId: task.id, status: 'approved' } })
          ) || 0;
        const estimated = parseFloat(task.estimatedHours) || 0;
        const completionPct =
          estimated > 0 ? Math.min(100, Math.round((loggedHours / estimated) * 100)) : 0;
        return { ...task.toJSON(), loggedHours, completionPct };
      })
    );

    return { tasks: enriched, pagination: buildPaginationMeta(count, page, limit) };
  },

  /**
   * Create a task.
   * @param {object} data - { projectId, title, description, estimatedHours, assigneeId, dueDate }
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   * @throws {AppError} 403, 404, 422
   */
  async createTask(data, actor, ipAddress) {
    const { projectId, title, description, estimatedHours, assigneeId, dueDate } = data;

    if (!projectId || !title || !estimatedHours)
      throw new AppError('projectId, title, and estimatedHours are required', 422);

    const project = await Project.findByPk(projectId);
    if (!project) throw new AppError('Project not found', 404);

    // RBAC: admin or the project's manager
    if (actor.role === 'manager' && project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    // Validate assigneeId is a project member
    if (assigneeId) {
      const membership = await ProjectMember.findOne({ where: { projectId, userId: assigneeId } });
      if (!membership) throw new AppError('Assignee is not a member of this project', 422);
    }

    const task = await Task.create({
      projectId,
      title,
      description: description || null,
      estimatedHours,
      assigneeId: assigneeId || null,
      dueDate: dueDate || null,
      status: 'open',
    });

    await writeAuditLog({
      actorId: actor.id,
      action: 'CREATE',
      entityType: 'Task',
      entityId: task.id,
      changes: { after: { title, projectId, estimatedHours, assigneeId } },
      ipAddress,
    });

    return task.toJSON();
  },

  /**
   * Get a single task by ID.
   * @param {number} id
   * @param {object} actor
   * @returns {Promise<object>}
   */
  async getTaskById(id, actor) {
    const task = await Task.findByPk(id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name'] },
        { model: Project, as: 'project', attributes: ['id', 'name', 'managerId'] },
      ],
    });
    if (!task) throw new AppError('Task not found', 404);

    if (actor.role === 'employee') {
      const membership = await ProjectMember.findOne({
        where: { projectId: task.projectId, userId: actor.id },
      });
      if (!membership) throw new AppError('Access denied', 403);
    }

    const loggedHours =
      parseFloat(await TimeEntry.sum('hours', { where: { taskId: id, status: 'approved' } })) || 0;

    return { ...task.toJSON(), loggedHours };
  },

  /**
   * Update a task. Role rules apply.
   * @param {number} id
   * @param {object} data
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   */
  async updateTask(id, data, actor, ipAddress) {
    const task = await Task.findByPk(id, {
      include: [{ model: Project, as: 'project' }],
    });
    if (!task) throw new AppError('Task not found', 404);

    const isAdminOrManager =
      actor.role === 'admin' ||
      (actor.role === 'manager' && task.project.managerId === actor.id);
    const isAssignee = task.assigneeId === actor.id;

    if (!isAdminOrManager && !isAssignee) throw new AppError('Access denied', 403);

    const { title, description, status, estimatedHours, assigneeId, dueDate } = data;
    const before = { title: task.title, status: task.status, estimatedHours: task.estimatedHours };

    // Only assignee (or admin/manager) can update status
    if (status !== undefined) task.status = status;

    // Only admin/manager can update certain fields
    if (isAdminOrManager) {
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (estimatedHours !== undefined) task.estimatedHours = estimatedHours;
      if (dueDate !== undefined) task.dueDate = dueDate;
      if (assigneeId !== undefined) {
        if (assigneeId !== null) {
          const membership = await ProjectMember.findOne({
            where: { projectId: task.projectId, userId: assigneeId },
          });
          if (!membership) throw new AppError('Assignee is not a project member', 422);
        }
        task.assigneeId = assigneeId;
      }
    }

    await task.save();

    await writeAuditLog({
      actorId: actor.id,
      action: 'UPDATE',
      entityType: 'Task',
      entityId: task.id,
      changes: { before, after: { title: task.title, status: task.status } },
      ipAddress,
    });

    return task.toJSON();
  },

  /**
   * Delete a task (blocked if any time entries reference it).
   * @param {number} id
   * @param {object} actor
   * @param {string} [ipAddress]
   */
  async deleteTask(id, actor, ipAddress) {
    const task = await Task.findByPk(id, {
      include: [{ model: Project, as: 'project' }],
    });
    if (!task) throw new AppError('Task not found', 404);

    if (actor.role === 'manager' && task.project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const entryCount = await TimeEntry.count({ where: { taskId: id } });
    if (entryCount > 0) throw new AppError('Task has logged hours; cannot delete', 409);

    await task.destroy();

    await writeAuditLog({
      actorId: actor.id,
      action: 'DELETE',
      entityType: 'Task',
      entityId: id,
      changes: { before: { title: task.title } },
      ipAddress,
    });
  },
};

module.exports = taskService;
