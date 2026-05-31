'use strict';

const { Router } = require('express');
const authRoutes          = require('./auth.routes');
const userRoutes          = require('./users.routes');
const projectRoutes       = require('./projects.routes');
const taskRoutes          = require('./tasks.routes');
const timeEntryRoutes     = require('./time-entries.routes');
const approvalRoutes      = require('./approvals.routes');
const reportRoutes        = require('./reports.routes');
const notificationRoutes  = require('./notifications.routes');
const auditLogRoutes      = require('./audit-logs.routes');

const router = Router();

router.use('/auth',          authRoutes);
router.use('/users',         userRoutes);
router.use('/projects',      projectRoutes);
router.use('/tasks',         taskRoutes);
router.use('/time-entries',  timeEntryRoutes);
router.use('/approvals',     approvalRoutes);
router.use('/reports',       reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/audit-logs',    auditLogRoutes);

router.get('/health', (req, res) =>
  res.json({ status: 'success', data: { message: 'WorkTrack API is running' } })
);

module.exports = router;
