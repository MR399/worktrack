'use strict';

const { Router } = require('express');
const authenticate       = require('../middleware/auth');
const requireRole        = require('../middleware/rbac');
const auditLogController = require('../controllers/auditLogController');

const router = Router();
router.use(authenticate, requireRole('admin'));

router.get('/', auditLogController.list);

module.exports = router;
