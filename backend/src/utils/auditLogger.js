'use strict';

/**
 * Records an immutable audit log entry.
 * Fire-and-forget by design — never throws, so audit failures don't break business operations.
 *
 * NOTE: require('../models') is intentionally inside the function body to avoid
 * circular dependency issues at module load time (models → services → auditLogger → models).
 *
 * @param {object} params
 * @param {number|null} params.actorId     - ID of the user performing the action
 * @param {string}      params.action      - One of CREATE|UPDATE|DELETE|APPROVE|REJECT|LOGIN|LOGOUT
 * @param {string}      params.entityType  - Model name (e.g. 'User', 'TimeEntry')
 * @param {number}      params.entityId    - PK of the affected record
 * @param {object}      [params.changes]   - Optional { before: {}, after: {} } diff
 * @param {string}      [params.ipAddress] - Request IP
 */
const writeAuditLog = async ({ actorId, action, entityType, entityId, changes, ipAddress }) => {
  try {
    const { AuditLog } = require('../models');
    await AuditLog.create({
      actorId: actorId || null,
      action,
      entityType,
      entityId,
      changes: changes || null,
      ipAddress: ipAddress || null,
    });
  } catch (err) {
    console.error('[AuditLogger] Failed to write audit log:', err.message);
  }
};

module.exports = { writeAuditLog };
