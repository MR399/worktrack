'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const notificationController = require('../controllers/notificationController');

const router = Router();
router.use(authenticate);

router.get('/',          notificationController.list);
// IMPORTANT: /read-all MUST come before /:id/read
// otherwise Express matches "read-all" as the :id parameter
router.put('/read-all',  notificationController.markAllAsRead);
router.put('/:id/read',  notificationController.markAsRead);

module.exports = router;
