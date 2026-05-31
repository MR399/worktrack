'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const authenticate = require('../middleware/auth');
const { authRateLimiter } = require('../middleware/rateLimiter');
const authController = require('../controllers/authController');

const router = Router();

// ── Validation rules ──────────────────────────────────────────────────────────
const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const changePasswordValidation = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/[A-Z]/)
    .withMessage('New password must contain at least one uppercase letter')
    .matches(/\d/)
    .withMessage('New password must contain at least one digit'),
];

// ── Routes ────────────────────────────────────────────────────────────────────

// Rate limiter applied only to login to resist brute force
router.post('/login', authRateLimiter, loginValidation, authController.login);

// Token refresh — no auth required (the refresh token IS the credential)
router.post('/refresh', authController.refresh);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);
router.put('/password', authenticate, changePasswordValidation, authController.changePassword);

module.exports = router;
