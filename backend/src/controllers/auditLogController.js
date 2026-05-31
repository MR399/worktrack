'use strict';

const auditLogService = require('../services/auditLogService');

const auditLogController = {
  list: async (req, res, next) => {
    try {
      const data = await auditLogService.listLogs(req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },
};

module.exports = auditLogController;
