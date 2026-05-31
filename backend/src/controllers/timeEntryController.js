'use strict';

const timeEntryService = require('../services/timeEntryService');

const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

const timeEntryController = {
  list: async (req, res, next) => {
    try {
      const result = await timeEntryService.listEntries(req.query, req.user);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },

  create: async (req, res, next) => {
    try {
      const entry = await timeEntryService.createEntry(req.body, req.user, getIp(req));
      return res.status(201).json({ status: 'success', data: { entry } });
    } catch (err) { return next(err); }
  },

  getOne: async (req, res, next) => {
    try {
      const entry = await timeEntryService.getEntryById(parseInt(req.params.id, 10), req.user);
      return res.status(200).json({ status: 'success', data: { entry } });
    } catch (err) { return next(err); }
  },

  update: async (req, res, next) => {
    try {
      const entry = await timeEntryService.updateEntry(
        parseInt(req.params.id, 10), req.body, req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { entry } });
    } catch (err) { return next(err); }
  },

  remove: async (req, res, next) => {
    try {
      await timeEntryService.deleteEntry(parseInt(req.params.id, 10), req.user, getIp(req));
      return res.status(200).json({ status: 'success', data: { message: 'Time entry deleted' } });
    } catch (err) { return next(err); }
  },
};

module.exports = timeEntryController;
