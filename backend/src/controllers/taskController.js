'use strict';

const taskService = require('../services/taskService');

const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

const taskController = {
  listForProject: async (req, res, next) => {
    try {
      const result = await taskService.listProjectTasks(
        parseInt(req.params.id, 10), req.query, req.user
      );
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },

  create: async (req, res, next) => {
    try {
      const task = await taskService.createTask(req.body, req.user, getIp(req));
      return res.status(201).json({ status: 'success', data: { task } });
    } catch (err) { return next(err); }
  },

  getOne: async (req, res, next) => {
    try {
      const task = await taskService.getTaskById(parseInt(req.params.id, 10), req.user);
      return res.status(200).json({ status: 'success', data: { task } });
    } catch (err) { return next(err); }
  },

  update: async (req, res, next) => {
    try {
      const task = await taskService.updateTask(
        parseInt(req.params.id, 10), req.body, req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { task } });
    } catch (err) { return next(err); }
  },

  remove: async (req, res, next) => {
    try {
      await taskService.deleteTask(parseInt(req.params.id, 10), req.user, getIp(req));
      return res.status(200).json({ status: 'success', data: { message: 'Task deleted' } });
    } catch (err) { return next(err); }
  },
};

module.exports = taskController;
