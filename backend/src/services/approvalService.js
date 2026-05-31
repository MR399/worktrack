'use strict';

const { Op } = require('sequelize');
const {
  TimeEntry,
  ApprovalRequest,
  Project,
  Task,
  User,
  ProjectMember,
  Notification,
  sequelize,
} = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');

const approvalService = {
  /**
   * List pending time entries waiting for approval, scoped by role.
   * @param {object} query - { page, limit }
   * @param {object} actor
   * @returns {Promise<{ entries: object[], pagination: object }>}
   */
  async listPending(query, actor) {
    const { limit, offset, page } = parsePagination(query);

    // Find pending time entries
    const where = { status: 'pending' };

    if (actor.role === 'manager') {
      const managedProjects = await Project.findAll({
        where: { managerId: actor.id },
        attributes: ['id'],
        raw: true,
      });
      where.projectId = { [Op.in]: managedProjects.map((p) => p.id) };
    }

    const { count, rows } = await TimeEntry.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'ASC']],
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        { model: Project, as: 'project', attributes: ['id', 'name'] },
        { model: Task, as: 'task', attributes: ['id', 'title'] },
        { model: ApprovalRequest, as: 'approvalRequest', attributes: ['id', 'status'] },
      ],
    });

    return { entries: rows.map((r) => r.toJSON()), pagination: buildPaginationMeta(count, page, limit) };
  },

  /**
   * Approve a single time entry atomically.
   * @param {number} timeEntryId
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>} updated entry
   * @throws {AppError} 403, 404, 422
   */
  async approveEntry(timeEntryId, actor, ipAddress) {
    const entry = await TimeEntry.findByPk(timeEntryId, {
      include: [{ model: Project, as: 'project' }],
    });
    if (!entry) throw new AppError('Time entry not found', 404);
    if (entry.status !== 'pending') throw new AppError('Entry is not pending', 422);

    // Manager can only approve entries for their projects
    if (actor.role === 'manager' && entry.project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const t = await sequelize.transaction();
    try {
      await entry.update({ status: 'approved' }, { transaction: t });

      await ApprovalRequest.update(
        { status: 'approved', reviewerId: actor.id, reviewedAt: new Date() },
        { where: { timeEntryId }, transaction: t }
      );

      await Notification.create(
        {
          userId: entry.userId,
          type: 'approval',
          message: `Your time entry for ${entry.project.name} on ${entry.date} has been approved.`,
          relatedEntityType: 'TimeEntry',
          relatedEntityId: entry.id,
        },
        { transaction: t }
      );

      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }

    await writeAuditLog({
      actorId: actor.id,
      action: 'APPROVE',
      entityType: 'TimeEntry',
      entityId: entry.id,
      changes: { before: { status: 'pending' }, after: { status: 'approved' } },
      ipAddress,
    });

    return entry.toJSON();
  },

  /**
   * Reject a time entry with a reason.
   * @param {number} timeEntryId
   * @param {string} reason - min 10 chars
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<object>}
   */
  async rejectEntry(timeEntryId, reason, actor, ipAddress) {
    if (!reason || reason.trim().length < 10)
      throw new AppError('Rejection reason must be at least 10 characters', 422);

    const entry = await TimeEntry.findByPk(timeEntryId, {
      include: [{ model: Project, as: 'project' }],
    });
    if (!entry) throw new AppError('Time entry not found', 404);
    if (entry.status !== 'pending') throw new AppError('Entry is not pending', 422);

    if (actor.role === 'manager' && entry.project.managerId !== actor.id)
      throw new AppError('Access denied', 403);

    const t = await sequelize.transaction();
    try {
      await entry.update({ status: 'rejected' }, { transaction: t });

      await ApprovalRequest.update(
        {
          status: 'rejected',
          rejectionReason: reason,
          reviewerId: actor.id,
          reviewedAt: new Date(),
        },
        { where: { timeEntryId }, transaction: t }
      );

      await Notification.create(
        {
          userId: entry.userId,
          type: 'rejection',
          message: `Your time entry for ${entry.project.name} on ${entry.date} was rejected: ${reason}`,
          relatedEntityType: 'TimeEntry',
          relatedEntityId: entry.id,
        },
        { transaction: t }
      );

      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }

    await writeAuditLog({
      actorId: actor.id,
      action: 'REJECT',
      entityType: 'TimeEntry',
      entityId: entry.id,
      changes: { before: { status: 'pending' }, after: { status: 'rejected' }, reason },
      ipAddress,
    });

    return entry.toJSON();
  },

  /**
   * Bulk-approve up to 50 time entries.
   * Continues on individual failures — collects results.
   * @param {number[]} ids
   * @param {object} actor
   * @param {string} [ipAddress]
   * @returns {Promise<{ approved: number[], failed: Array<{ id: number, reason: string }> }>}
   */
  async bulkApprove(ids, actor, ipAddress) {
    if (!Array.isArray(ids) || ids.length === 0)
      throw new AppError('ids must be a non-empty array', 422);
    if (ids.length > 50) throw new AppError('Cannot bulk-approve more than 50 entries at a time', 422);

    const approved = [];
    const failed = [];

    for (const id of ids) {
      try {
        await approvalService.approveEntry(id, actor, ipAddress);
        approved.push(id);
      } catch (err) {
        failed.push({ id, reason: err.message });
      }
    }

    return { approved, failed };
  },
};

module.exports = approvalService;
