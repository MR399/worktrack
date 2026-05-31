'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');

const router = Router();

router.use(authenticate);

router.get('/',    requireRole('admin', 'manager', 'employee'), projectController.list);
router.post('/',   requireRole('admin', 'manager'),             projectController.create);

router.get('/:id',              requireRole('admin', 'manager', 'employee'), projectController.getOne);
router.put('/:id',              requireRole('admin', 'manager'),             projectController.update);
router.post('/:id/archive',     requireRole('admin', 'manager'),             projectController.archive);
router.post('/:id/members',     requireRole('admin', 'manager'),             projectController.addMember);
router.delete('/:id/members/:userId', requireRole('admin', 'manager'),       projectController.removeMember);

// Tasks scoped under a project
router.get('/:id/tasks', requireRole('admin', 'manager', 'employee'), taskController.listForProject);

module.exports = router;
