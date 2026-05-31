'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const timeEntryController = require('../controllers/timeEntryController');

const router = Router();

router.use(authenticate);

router.get('/',       requireRole('admin', 'manager', 'employee'), timeEntryController.list);
router.post('/',      requireRole('employee'),                      timeEntryController.create);
router.get('/:id',    requireRole('admin', 'manager', 'employee'), timeEntryController.getOne);
router.put('/:id',    requireRole('employee'),                      timeEntryController.update);
router.delete('/:id', requireRole('employee'),                      timeEntryController.remove);

module.exports = router;
