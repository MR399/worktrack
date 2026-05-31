'use strict';

const { Op } = require('sequelize');
const { TimeEntry, ApprovalRequest, Project, Task, ProjectMember, User } = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');

/**
 * Validate a time entry's business rules.
 * Returns an error message string, or null if valid.
 */
const validateEntry = async ({ userId, projectId, taskId, date, hours, excludeId = null }) => {
  // 1. Date must not be future
  const entryDate = new Date(date);
  entryDate.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (entryDate > today) return 'Time entry date cannot be in the future';

  // 2. Hours: 0.5–24 in 0.5 increments
  const h = parseFloat(hours);
  if (isNaN(h) || h < 0.5 || h > 24) return 'Hours must be between 0.5 and 24';
  if ((h * 2) % 1 !== 0) return 'Hours must be in increments of 0.5';

  // 3. Employee must be project member
  const membership = await ProjectMember.findOne({ where: { projectId, userId } });
  if (!membership) return 'You are not a member of this project';

  // 4. Project must be active (non-archived)
  const project = await Project.findByPk(projectId);
  if (!project) return 'Project not found';
  if (project.status === 'archived') return 'Cannot log time on an archived project';

  // 5. Task must belong to project
  const task = await Task.findByPk(taskId);
  if (!task || task.projectId !== parseInt(projectId, 10)) return 'Task does not belong to this project';

  // 6. Total hours for this date (excluding this entry) must not exceed 24
  const whereTotal = { userId, date };
  if (excludeId) whereTotal.id = { [Op.ne]: excludeId };
  const totalOther = parseFloat(await TimeEntry.sum('hours', { where: whereTotal })) || 0;
  if (totalOther + h > 24) return `Total hours for ${date} would exceed 24 (already have ${totalOther}h)`;

  return null;
};

const timeEntryService = {
  /**
   * List time entries scoped by role.
   * @param {object} query - { startDate, endDate, status, projectId, page, limit }
   * @param {object} actor
   * @returns {Promise<{ entries: object[], pagination: object }>}
   */
  async listEntries(query, actor) {
    const { limit, offset, page } = parsePagination(query);
    const where = {};

    // Role scoping
    if (actor.role === 'employee') {
      where.userId = actor.id;
    } else if (actor.role === 'manager') {
      // entries for projects managed by this manager
      const { Project: Proj } = require('../models');
      const managedProjects = await Proj.findAll({
        where: { managerId: actor.id },
        attributes: ['id'],
        raw: true,
      });
      where.projectId = { [Op.in]: managedProjects.map((p) => p.id) };
    }

    if (query.startDate) where.date = { ...(where.date || {}), [Op.gte]: query.startDate };
    if (query.endDate) where.date = { ...(where.date || {}), [Op.lte]: query.endDate };
    if (query.status) where.status = query.status;
    if (query.projectId) where.projectId = query.projectId;

    const { count, rows } = await TimeEntry.findAndCountAll({
      where,
      limit,
      offset,
      order: [['date', 'DESC'], ['submitted_at', 'DESC']],
      include: [
        { model: User, as: 'user', attributes: ['id', 'name'] },
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: Task, as: 'task', attributes: ['id', 'title'] },
      ],
    });

    return { entries: rows.map((r) => r.toJSON()), pagination: buildPaginationMeta(count, page, limit) };
  },

  /**
   * Create a new time entry and corresponding approval request.
   * @param {object} data - { projectId, taskId, date, hours, description }
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   * @throws {AppError} 422 on validation failure
   */
  async createEntry(data, actor, ipAddress) {
    const { projectId, taskId, date, hours, description } = data;

    const validationError = await validateEntry({
      userId: actor.id,
      projectId: parseInt(projectId, 10),
      taskId: parseInt(taskId, 10),
      date,
      hours,
    });
    if (validationError) throw new AppError(validationError, 422);

    const entry = await TimeEntry.create({
      userId: actor.id,
      projectId: parseInt(projectId, 10),
      taskId: parseInt(taskId, 10),
      date,
      hours: parseFloat(hours),
      description: description || null,
      status: 'pending',
    });

    await ApprovalRequest.create({
      timeEntryId: entry.id,
      status: 'pending',
    });

    await writeAuditLog({
      actorId: actor.id,
      action: 'CREATE',
      entityType: 'TimeEntry',
      entityId: entry.id,
      changes: { after: { projectId, taskId, date, hours } },
      ipAddress,
    });

    return entry.toJSON();
  },

  /**
   * Get a single time entry.
   * Employee can only access own entries.
   * @param {number} id
   * @param {object} actor
   * @returns {Promise<object>}
   */
  async getEntryById(id, actor) {
    const entry = await TimeEntry.findByPk(id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'name'] },
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: Task, as: 'task', attributes: ['id', 'title'] },
      ],
    });
    if (!entry) throw new AppError('Time entry not found', 404);

    if (actor.role === 'employee' && entry.userId !== actor.id)
      throw new AppError('Access denied', 403);

    return entry.toJSON();
  },

  /**
   * Update a pending time entry.
   * Employee only, must own the entry, must be pending.
   * @param {number} id
   * @param {object} data - { date, hours, description }
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   */
  async updateEntry(id, data, actor, ipAddress) {
    const entry = await TimeEntry.findByPk(id);
    if (!entry) throw new AppError('Time entry not found', 404);

    if (entry.userId !== actor.id) throw new AppError('Access denied', 403);
    if (entry.status !== 'pending') throw new AppError('Only pending entries can be modified', 422);

    const { date, hours, description } = data;
    const newDate = date || entry.date;
    const newHours = hours !== undefined ? hours : entry.hours;

    const validationError = await validateEntry({
      userId: actor.id,
      projectId: entry.projectId,
      taskId: entry.taskId,
      date: newDate,
      hours: newHours,
      excludeId: id,
    });
    if (validationError) throw new AppError(validationError, 422);

    const before = { date: entry.date, hours: entry.hours, description: entry.description };

    if (date !== undefined) entry.date = date;
    if (hours !== undefined) entry.hours = parseFloat(hours);
    if (description !== undefined) entry.description = description;

    await entry.save();

    await writeAuditLog({
      actorId: actor.id,
      action: 'UPDATE',
      entityType: 'TimeEntry',
      entityId: entry.id,
      changes: {
        before,
        after: { date: entry.date, hours: entry.hours, description: entry.description },
      },
      ipAddress,
    });

    return entry.toJSON();
  },

  /**
   * Delete a pending time entry and its approval request.
   * Employee only, must own, must be pending.
   * @param {number} id
   * @param {object} actor
   * @param {string} [ipAddress]
   */
  async deleteEntry(id, actor, ipAddress) {
    const entry = await TimeEntry.findByPk(id);
    if (!entry) throw new AppError('Time entry not found', 404);

    if (entry.userId !== actor.id) throw new AppError('Access denied', 403);
    if (entry.status !== 'pending') throw new AppError('Only pending entries can be deleted', 422);

    // Delete approval request first (FK constraint)
    await ApprovalRequest.destroy({ where: { timeEntryId: id } });
    await entry.destroy();

    await writeAuditLog({
      actorId: actor.id,
      action: 'DELETE',
      entityType: 'TimeEntry',
      entityId: id,
      changes: { before: { date: entry.date, hours: entry.hours } },
      ipAddress,
    });
  },
};

module.exports = timeEntryService;
