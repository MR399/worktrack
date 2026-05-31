'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const taskController = require('../controllers/taskController');

const router = Router();

router.use(authenticate);

router.post('/',      requireRole('admin', 'manager'),             taskController.create);
router.get('/:id',    requireRole('admin', 'manager', 'employee'), taskController.getOne);
router.put('/:id',    requireRole('admin', 'manager', 'employee'), taskController.update);
router.delete('/:id', requireRole('admin', 'manager'),             taskController.remove);

module.exports = router;
