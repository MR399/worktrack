'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const approvalController = require('../controllers/approvalController');

const router = Router();

router.use(authenticate, requireRole('admin', 'manager'));

router.get('/pending',         approvalController.listPending);
router.post('/bulk-approve',   approvalController.bulkApprove);
router.post('/:id/approve',    approvalController.approve);
router.post('/:id/reject',     approvalController.reject);

module.exports = router;
