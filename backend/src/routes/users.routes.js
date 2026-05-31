'use strict';

const { Router } = require('express');
const authenticate = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const userController = require('../controllers/userController');

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/',        userController.list);
router.post('/',       userController.create);
router.get('/:id',     userController.getOne);
router.put('/:id',     userController.update);
router.delete('/:id',  userController.deactivate);

module.exports = router;
