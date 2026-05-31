'use strict';

const { Router } = require('express');
const { query, validationResult } = require('express-validator');
const authenticate = require('../middleware/auth');
const requireRole  = require('../middleware/rbac');
const reportController = require('../controllers/reportController');

const router = Router();
router.use(authenticate);

// ── Validation rules ──────────────────────────────────────────────────────────

const dateRangeRules = [
  query('startDate')
    .notEmpty().withMessage('startDate is required')
    .isISO8601().withMessage('startDate must be a valid ISO 8601 date (YYYY-MM-DD)'),
  query('endDate')
    .notEmpty().withMessage('endDate is required')
    .isISO8601().withMessage('endDate must be a valid ISO 8601 date (YYYY-MM-DD)')
    .custom((endDate, { req }) => {
      if (endDate < req.query.startDate)
        throw new Error('endDate must be on or after startDate');
      // Max range 365 days
      const ms = new Date(endDate) - new Date(req.query.startDate);
      if (ms > 365 * 24 * 60 * 60 * 1000)
        throw new Error('Date range cannot exceed 365 days');
      return true;
    }),
  query('projectId')
    .optional()
    .isInt({ min: 1 }).withMessage('projectId must be a positive integer').toInt(),
  query('employeeId')
    .optional()
    .isInt({ min: 1 }).withMessage('employeeId must be a positive integer').toInt(),
];

const granularityRule = query('granularity')
  .optional()
  .isIn(['day', 'week', 'month']).withMessage("granularity must be 'day', 'week', or 'month'");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.param, message: e.msg })),
    });
  }
  return next();
};

// ── Routes ────────────────────────────────────────────────────────────────────

router.get(
  '/summary',
  requireRole('admin', 'manager', 'employee'),
  dateRangeRules,
  validate,
  reportController.summary
);

router.get(
  '/by-project',
  requireRole('admin', 'manager', 'employee'),
  dateRangeRules,
  validate,
  reportController.byProject
);

router.get(
  '/by-employee',
  requireRole('admin', 'manager', 'employee'),
  dateRangeRules,
  validate,
  reportController.byEmployee
);

router.get(
  '/by-period',
  requireRole('admin', 'manager', 'employee'),
  [...dateRangeRules, granularityRule],
  validate,
  reportController.byPeriod
);

router.get(
  '/export/csv',
  requireRole('admin', 'manager', 'employee'),
  dateRangeRules,
  validate,
  reportController.exportCsv
);

router.get(
  '/export/pdf',
  requireRole('admin', 'manager', 'employee'),
  dateRangeRules,
  validate,
  reportController.exportPdf
);

module.exports = router;
