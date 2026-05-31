'use strict';

const { Op, fn, col, literal } = require('sequelize');
const { TimeEntry, Project, User, ProjectMember, sequelize } = require('../models');
const AppError = require('../utils/AppError');

// ─── Role-scoping helper ──────────────────────────────────────────────────────
/**
 * Builds the base WHERE clause for time_entries based on actor role.
 * Also resolves optional projectId / employeeId filters.
 *
 * @param {object} actor  - req.user
 * @param {object} params - { startDate, endDate, projectId?, employeeId? }
 * @returns {Promise<object>} Sequelize where clause
 */
const buildScope = async (actor, { startDate, endDate, projectId, employeeId }) => {
  const where = {
    status: 'approved',
    date: { [Op.between]: [startDate, endDate] },
  };

  if (actor.role === 'employee') {
    where.userId = actor.id;
  } else if (actor.role === 'manager') {
    const managed = await Project.findAll({
      where: { managerId: actor.id },
      attributes: ['id'],
      raw: true,
    });
    const ids = managed.map((p) => p.id);
    where.projectId = { [Op.in]: ids.length ? ids : [-1] };
    if (employeeId) where.userId = employeeId;
  } else {
    // admin
    if (employeeId) where.userId = employeeId;
  }

  if (projectId) where.projectId = projectId;

  return where;
};

// ─── buildScopeAllStatuses: for summary (counts all statuses) ─────────────────
const buildScopeAll = async (actor, { startDate, endDate, projectId, employeeId }) => {
  const base = await buildScope(actor, { startDate, endDate, projectId, employeeId });
  // Remove status filter to count pending/rejected too
  delete base.status;
  return base;
};

const reportService = {
  /**
   * Summary KPIs: total approved/pending/rejected hours, entry count, projects, team members.
   */
  async getSummary(actor, params) {
    const { startDate, endDate, projectId, employeeId } = params;

    // Approved hours
    const approvedWhere = await buildScope(actor, params);
    const pendingWhere = { ...approvedWhere, status: 'pending' };
    const rejectedWhere = { ...approvedWhere, status: 'rejected' };

    const [approvedResult, pendingResult, rejectedResult, totalResult] = await Promise.all([
      TimeEntry.findOne({
        where: approvedWhere,
        attributes: [[fn('SUM', col('hours')), 'total'], [fn('COUNT', col('id')), 'count']],
        raw: true,
      }),
      TimeEntry.findOne({
        where: pendingWhere,
        attributes: [[fn('SUM', col('hours')), 'total']],
        raw: true,
      }),
      TimeEntry.findOne({
        where: rejectedWhere,
        attributes: [[fn('SUM', col('hours')), 'total']],
        raw: true,
      }),
      // All statuses for entry count
      TimeEntry.count({ where: await buildScopeAll(actor, params) }),
    ]);

    // Active projects in range
    const allWhere = await buildScopeAll(actor, params);
    const projectRows = await TimeEntry.findAll({
      where: allWhere,
      attributes: [[fn('COUNT', fn('DISTINCT', col('project_id'))), 'cnt']],
      raw: true,
    });

    // Team members
    const memberRows = await TimeEntry.findAll({
      where: allWhere,
      attributes: [[fn('COUNT', fn('DISTINCT', col('user_id'))), 'cnt']],
      raw: true,
    });

    // By-project breakdown (approved only)
    const byProject = await TimeEntry.findAll({
      where: approvedWhere,
      attributes: [
        'projectId',
        [fn('SUM', col('TimeEntry.hours')), 'hours'],
        [fn('COUNT', col('TimeEntry.id')), 'entryCount'],
      ],
      include: [{ model: Project, as: 'project', attributes: ['name'] }],
      group: ['TimeEntry.project_id', 'project.id', 'project.name'],
      order: [[literal('hours'), 'DESC']],
      raw: true,
      nest: true,
    });

    // By-employee breakdown (approved only)
    const byEmployee = await TimeEntry.findAll({
      where: approvedWhere,
      attributes: [
        'userId',
        [fn('SUM', col('TimeEntry.hours')), 'hours'],
        [fn('COUNT', col('TimeEntry.id')), 'entryCount'],
      ],
      include: [{ model: User, as: 'user', attributes: ['name'] }],
      group: ['TimeEntry.user_id', 'user.id', 'user.name'],
      order: [[literal('hours'), 'DESC']],
      raw: true,
      nest: true,
    });

    return {
      summary: {
        totalApprovedHours: parseFloat(approvedResult?.total) || 0,
        totalPendingHours: parseFloat(pendingResult?.total) || 0,
        totalRejectedHours: parseFloat(rejectedResult?.total) || 0,
        totalEntries: totalResult || 0,
        activeProjects: parseInt(projectRows[0]?.cnt, 10) || 0,
        teamMembersCount: parseInt(memberRows[0]?.cnt, 10) || 0,
      },
      byProject: byProject.map((r) => ({
        projectId: r.projectId,
        projectName: r.project?.name || '—',
        hours: parseFloat(r.hours) || 0,
        entryCount: parseInt(r.entryCount, 10) || 0,
      })),
      byEmployee: byEmployee.map((r) => ({
        userId: r.userId,
        userName: r.user?.name || '—',
        hours: parseFloat(r.hours) || 0,
        entryCount: parseInt(r.entryCount, 10) || 0,
      })),
    };
  },

  /**
   * Report by project: each project with hours + contributing employees.
   */
  async getByProject(actor, params) {
    const where = await buildScope(actor, params);
    if (params.employeeId) where.userId = params.employeeId;

    const rows = await TimeEntry.findAll({
      where,
      attributes: [
        'projectId',
        'userId',
        [fn('SUM', col('TimeEntry.hours')), 'hours'],
        [fn('COUNT', col('TimeEntry.id')), 'entryCount'],
      ],
      include: [
        { model: Project, as: 'project', attributes: ['id', 'name', 'status'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'department'] },
      ],
      group: ['TimeEntry.project_id', 'TimeEntry.user_id', 'project.id', 'project.name', 'project.status', 'user.id', 'user.name', 'user.department'],
      order: [['projectId', 'ASC']],
      raw: true,
      nest: true,
    });

    // Group by project
    const projectMap = new Map();
    for (const row of rows) {
      const pid = row.projectId;
      if (!projectMap.has(pid)) {
        projectMap.set(pid, {
          projectId: pid,
          projectName: row.project?.name || '—',
          status: row.project?.status || '—',
          hours: 0,
          entryCount: 0,
          employees: [],
        });
      }
      const proj = projectMap.get(pid);
      const h = parseFloat(row.hours) || 0;
      proj.hours += h;
      proj.entryCount += parseInt(row.entryCount, 10) || 0;
      proj.employees.push({
        userId: row.userId,
        userName: row.user?.name || '—',
        department: row.user?.department || '—',
        hours: h,
      });
    }

    return { projects: Array.from(projectMap.values()) };
  },

  /**
   * Report by employee: each employee with hours + projects contributed to.
   */
  async getByEmployee(actor, params) {
    const where = await buildScope(actor, params);
    if (params.projectId) where.projectId = params.projectId;

    const rows = await TimeEntry.findAll({
      where,
      attributes: [
        'userId',
        'projectId',
        [fn('SUM', col('TimeEntry.hours')), 'hours'],
        [fn('COUNT', col('TimeEntry.id')), 'entryCount'],
      ],
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'department'] },
        { model: Project, as: 'project', attributes: ['id', 'name'] },
      ],
      group: ['TimeEntry.user_id', 'TimeEntry.project_id', 'user.id', 'user.name', 'user.department', 'project.id', 'project.name'],
      order: [['userId', 'ASC']],
      raw: true,
      nest: true,
    });

    const empMap = new Map();
    for (const row of rows) {
      const uid = row.userId;
      if (!empMap.has(uid)) {
        empMap.set(uid, {
          userId: uid,
          userName: row.user?.name || '—',
          department: row.user?.department || '—',
          hours: 0,
          entryCount: 0,
          projects: [],
        });
      }
      const emp = empMap.get(uid);
      const h = parseFloat(row.hours) || 0;
      emp.hours += h;
      emp.entryCount += parseInt(row.entryCount, 10) || 0;
      emp.projects.push({
        projectId: row.projectId,
        projectName: row.project?.name || '—',
        hours: h,
      });
    }

    // Sort by total hours desc
    const result = Array.from(empMap.values()).sort((a, b) => b.hours - a.hours);
    return { employees: result };
  },

  /**
   * Report by period (time series). Uses DATE_FORMAT for week/month granularity.
   * Only approved entries.
   */
  async getByPeriod(actor, params) {
    const { granularity = 'day' } = params;
    const where = await buildScope(actor, params);
    if (params.projectId) where.projectId = params.projectId;
    if (params.employeeId && actor.role !== 'employee') where.userId = params.employeeId;

    let periodExpr;
    if (granularity === 'week') {
      periodExpr = fn('DATE_FORMAT', col('date'), '%x-W%v');
    } else if (granularity === 'month') {
      periodExpr = fn('DATE_FORMAT', col('date'), '%Y-%m');
    } else {
      // day
      periodExpr = fn('DATE_FORMAT', col('date'), '%Y-%m-%d');
    }

    const rows = await TimeEntry.findAll({
      where,
      attributes: [
        [periodExpr, 'period'],
        [fn('SUM', col('hours')), 'hours'],
        [fn('COUNT', col('id')), 'entryCount'],
      ],
      group: [literal('period')],
      order: [[literal('period'), 'ASC']],
      raw: true,
    });

    return {
      periods: rows.map((r) => ({
        period: r.period,
        hours: parseFloat(r.hours) || 0,
        entryCount: parseInt(r.entryCount, 10) || 0,
      })),
    };
  },

  /**
   * Fetch raw rows for CSV/PDF export. Returns an async-friendly array.
   * Uses selective attributes — no SELECT *.
   */
  async getExportRows(actor, params) {
    const { Task } = require('../models');
    const where = await buildScope(actor, params);
    // For exports, include all statuses unless status filter given
    if (!params.statusFilter) delete where.status;
    if (params.projectId) where.projectId = params.projectId;
    if (params.employeeId && actor.role !== 'employee') where.userId = params.employeeId;

    return TimeEntry.findAll({
      where,
      attributes: ['id', 'date', 'hours', 'status', 'description'],
      include: [
        { model: User, as: 'user', attributes: ['name', 'department'] },
        { model: Project, as: 'project', attributes: ['name'] },
        { model: Task, as: 'task', attributes: ['title'] },
      ],
      order: [['date', 'ASC']],
      limit: 10000, // safety cap
    });
  },
};

module.exports = reportService;
