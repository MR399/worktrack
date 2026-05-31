'use strict';

const approvalService = require('../services/approvalService');

const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

const approvalController = {
  listPending: async (req, res, next) => {
    try {
      const result = await approvalService.listPending(req.query, req.user);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },

  approve: async (req, res, next) => {
    try {
      const entry = await approvalService.approveEntry(
        parseInt(req.params.id, 10), req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { entry } });
    } catch (err) { return next(err); }
  },

  reject: async (req, res, next) => {
    try {
      const entry = await approvalService.rejectEntry(
        parseInt(req.params.id, 10), req.body.reason, req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { entry } });
    } catch (err) { return next(err); }
  },

  bulkApprove: async (req, res, next) => {
    try {
      const result = await approvalService.bulkApprove(
        req.body.ids, req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },
};

module.exports = approvalController;
