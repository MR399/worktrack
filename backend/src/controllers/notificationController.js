'use strict';

const notificationService = require('../services/notificationService');

const notificationController = {
  list: async (req, res, next) => {
    try {
      const data = await notificationService.listForUser(req.user.id, req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },

  markAsRead: async (req, res, next) => {
    try {
      const notification = await notificationService.markAsRead(
        parseInt(req.params.id, 10), req.user.id
      );
      return res.json({ status: 'success', data: { notification } });
    } catch (err) { return next(err); }
  },

  markAllAsRead: async (req, res, next) => {
    try {
      const { count } = await notificationService.markAllAsRead(req.user.id);
      return res.json({
        status: 'success',
        data: { message: 'All notifications marked as read', count },
      });
    } catch (err) { return next(err); }
  },
};

module.exports = notificationController;
