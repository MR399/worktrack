'use strict';

const projectService = require('../services/projectService');

const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

const projectController = {
  list: async (req, res, next) => {
    try {
      const result = await projectService.listProjects(req.query, req.user);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },

  create: async (req, res, next) => {
    try {
      const project = await projectService.createProject(req.body, req.user, getIp(req));
      return res.status(201).json({ status: 'success', data: { project } });
    } catch (err) { return next(err); }
  },

  getOne: async (req, res, next) => {
    try {
      const result = await projectService.getProjectById(parseInt(req.params.id, 10), req.user);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) { return next(err); }
  },

  update: async (req, res, next) => {
    try {
      const project = await projectService.updateProject(
        parseInt(req.params.id, 10), req.body, req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { project } });
    } catch (err) { return next(err); }
  },

  archive: async (req, res, next) => {
    try {
      const project = await projectService.archiveProject(
        parseInt(req.params.id, 10), req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { project } });
    } catch (err) { return next(err); }
  },

  addMember: async (req, res, next) => {
    try {
      const member = await projectService.addMember(
        parseInt(req.params.id, 10), req.body.userId, req.user, getIp(req)
      );
      return res.status(201).json({ status: 'success', data: { member } });
    } catch (err) { return next(err); }
  },

  removeMember: async (req, res, next) => {
    try {
      await projectService.removeMember(
        parseInt(req.params.id, 10), parseInt(req.params.userId, 10), req.user, getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { message: 'Member removed' } });
    } catch (err) { return next(err); }
  },
};

module.exports = projectController;
