'use strict';

const { Op } = require('sequelize');
const { AuditLog, User } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const auditLogService = {
  /**
   * List audit log entries with optional filters.
   * Admin only — enforced at route level.
   * @param {object} query - { actorId, entityType, action, startDate, endDate, page, pageSize }
   */
  async listLogs(query) {
    const { limit, offset, page } = parsePagination(query);
    const where = {};

    if (query.actorId)    where.actorId    = parseInt(query.actorId, 10);
    if (query.entityType) where.entityType = query.entityType;
    if (query.action)     where.action     = query.action;

    if (query.startDate || query.endDate) {
      where.created_at = {};
      if (query.startDate) {
        where.created_at[Op.gte] = new Date(query.startDate);
      }
      if (query.endDate) {
        // Inclusive end — extend to 23:59:59.999 in local time
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        where.created_at[Op.lte] = end;
      }
    }

    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{
        model: User,
        as: 'actor',
        attributes: ['id', 'name', 'email'],
        required: false, // LEFT JOIN — actor may be null (system actions)
      }],
    });

    return {
      logs: rows.map((r) => r.toJSON()),
      pagination: buildPaginationMeta(count, page, limit),
    };
  },
};

module.exports = auditLogService;
