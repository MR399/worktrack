'use strict';

const userService = require('../services/userService');
const AppError = require('../utils/AppError');

const getIp = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';

const userController = {
  /** GET /users */
  list: async (req, res, next) => {
    try {
      const result = await userService.listUsers(req.query);
      return res.status(200).json({ status: 'success', data: result });
    } catch (err) {
      return next(err);
    }
  },

  /** POST /users */
  create: async (req, res, next) => {
    try {
      const user = await userService.createUser(req.body, req.user.id, getIp(req));
      return res.status(201).json({ status: 'success', data: { user } });
    } catch (err) {
      return next(err);
    }
  },

  /** GET /users/:id */
  getOne: async (req, res, next) => {
    try {
      const user = await userService.getUserById(parseInt(req.params.id, 10));
      return res.status(200).json({ status: 'success', data: { user } });
    } catch (err) {
      return next(err);
    }
  },

  /** PUT /users/:id */
  update: async (req, res, next) => {
    try {
      const user = await userService.updateUser(
        parseInt(req.params.id, 10),
        req.body,
        req.user.id,
        getIp(req)
      );
      return res.status(200).json({ status: 'success', data: { user } });
    } catch (err) {
      return next(err);
    }
  },

  /** DELETE /users/:id */
  deactivate: async (req, res, next) => {
    try {
      await userService.deactivateUser(parseInt(req.params.id, 10), req.user.id, getIp(req));
      return res.status(200).json({ status: 'success', data: { message: 'User deactivated' } });
    } catch (err) {
      return next(err);
    }
  },
};

module.exports = userController;
