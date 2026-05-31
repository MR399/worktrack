'use strict';

const { Notification } = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const notificationService = {
  /**
   * List notifications for the authenticated user.
   * Returns 20 most recent + total unreadCount.
   * @param {number} userId
   * @param {object} query - optional { page, pageSize }
   */
  async listForUser(userId, query = {}) {
    const { limit, offset, page } = parsePagination({ pageSize: 20, ...query });

    const [notifications, unreadCount] = await Promise.all([
      Notification.findAll({
        where: { userId },
        order: [['created_at', 'DESC']],
        limit,
        offset,
        attributes: [
          'id', 'type', 'message', 'isRead',
          'relatedEntityType', 'relatedEntityId', 'created_at',
        ],
      }),
      Notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      notifications: notifications.map((n) => n.toJSON()),
      unreadCount,
    };
  },

  /**
   * Mark a single notification as read. User must own it.
   * @param {number} id
   * @param {number} userId
   */
  async markAsRead(id, userId) {
    const notification = await Notification.findByPk(id);
    if (!notification) throw new AppError('Notification not found', 404);
    if (notification.userId !== userId) throw new AppError('Access denied', 403);
    if (!notification.isRead) await notification.update({ isRead: true });
    return notification.toJSON();
  },

  /**
   * Mark all notifications as read for a user.
   * @param {number} userId
   * @returns {{ count: number }}
   */
  async markAllAsRead(userId) {
    const [count] = await Notification.update(
      { isRead: true },
      { where: { userId, isRead: false } }
    );
    return { count };
  },
};

module.exports = notificationService;
