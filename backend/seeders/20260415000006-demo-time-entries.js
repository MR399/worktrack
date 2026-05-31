'use strict';

/**
 * 90-day realistic time-entry seed.
 * Covers March, April, May 2026 — 5 employees, 2 projects.
 * Status mix: ~70% approved, ~20% pending, ~10% rejected.
 */

const REJECTION_REASONS = [
  'Hours entered do not match the task scope agreed',
  'Duplicate entry detected for this date and task',
  'Missing project reference in the description field',
  'Hours exceed the agreed estimate for this task',
  'Invalid task assignment for this project phase',
];

const workingDays = (year, month) => {
  const days = [];
  const d = new Date(year, month - 1, 1);
  while (d.getMonth() === month - 1) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) days.push(d.toISOString().split('T')[0]);
    d.setDate(d.getDate() + 1);
  }
  return days;
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const between = (min, max) => {
  const steps = Math.floor((max - min) / 0.5);
  return +(min + Math.floor(Math.random() * (steps + 1)) * 0.5).toFixed(1);
};

module.exports = {
  async up(queryInterface) {
    const Q = queryInterface.sequelize.QueryTypes.SELECT;

    const users = await queryInterface.sequelize.query(
      "SELECT id, email FROM users WHERE is_active = 1 ORDER BY id", { type: Q }
    );
    const projects = await queryInterface.sequelize.query(
      "SELECT id FROM projects WHERE status = 'active' ORDER BY id LIMIT 3", { type: Q }
    );
    const tasks = await queryInterface.sequelize.query(
      "SELECT id, project_id FROM tasks ORDER BY id", { type: Q }
    );
    const members = await queryInterface.sequelize.query(
      "SELECT user_id, project_id FROM project_members", { type: Q }
    );
    const adminUser = await queryInterface.sequelize.query(
      "SELECT id FROM users WHERE role = 'admin' LIMIT 1", { type: Q }
    );

    if (!users.length || !projects.length || !tasks.length) {
      console.warn('[seed] Missing prerequisite data — skipping time-entry seed');
      return;
    }

    const adminId = adminUser[0]?.id || 1;

    // membership map: userId → Set<projectId>
    const memberMap = {};
    members.forEach(({ user_id, project_id }) => {
      if (!memberMap[user_id]) memberMap[user_id] = [];
      memberMap[user_id].push(project_id);
    });

    // task map: projectId → [taskId]
    const taskMap = {};
    tasks.forEach(({ id, project_id }) => {
      if (!taskMap[project_id]) taskMap[project_id] = [];
      taskMap[project_id].push(id);
    });

    const employees = users.filter(u => !u.email.startsWith('admin'));
    const targetUsers = employees.length ? employees : users;

    const timeEntries = [];
    const approvalRequests = [];
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

    for (const { year, month } of [
      { year: 2026, month: 3 },
      { year: 2026, month: 4 },
      { year: 2026, month: 5 },
    ]) {
      const days = workingDays(year, month);

      for (const user of targetUsers) {
        const myProjects = memberMap[user.id]?.length
          ? memberMap[user.id]
          : projects.map(p => p.id);

        // Sample ~18 working days per month
        const sampled = days.filter((_, i) => i % 2 === 0 || Math.random() < 0.7).slice(0, 18);

        for (const day of sampled) {
          const entriesForDay = Math.random() < 0.3 ? 2 : 1;
          let dayTotal = 0;

          for (let e = 0; e < entriesForDay; e++) {
            const projectId = pick(myProjects);
            const projectTasks = taskMap[projectId];
            if (!projectTasks?.length) continue;
            const taskId = pick(projectTasks);

            const maxH = Math.min(8, 24 - dayTotal);
            if (maxH < 0.5) break;
            const hours = between(2, Math.min(6, maxH));
            dayTotal += hours;

            const r = Math.random();
            const status = r < 0.70 ? 'approved' : r < 0.90 ? 'pending' : 'rejected';

            timeEntries.push({
              user_id:      user.id,
              project_id:   projectId,
              task_id:      taskId,
              date:         day,
              hours,
              description:  `Task ${taskId} work — ${day}`,
              status,
              submitted_at: now,
              created_at:   now,
              updated_at:   now,
            });

            approvalRequests.push({
              status:           status === 'pending' ? 'pending' : status,
              rejection_reason: status === 'rejected' ? pick(REJECTION_REASONS) : null,
              reviewer_id:      status !== 'pending' ? adminId : null,
              reviewed_at:      status !== 'pending' ? now : null,
              created_at:       now,
              updated_at:       now,
            });
          }
        }
      }
    }

    if (!timeEntries.length) return;

    // Clear previous entries from earlier seed runs
    await queryInterface.sequelize.query('DELETE FROM approval_requests', {});
    await queryInterface.sequelize.query('DELETE FROM time_entries', {});

    const BATCH = 100;
    for (let i = 0; i < timeEntries.length; i += BATCH) {
      await queryInterface.bulkInsert('time_entries', timeEntries.slice(i, i + BATCH));
    }

    // Fetch inserted IDs in insertion order
    const inserted = await queryInterface.sequelize.query(
      `SELECT id FROM time_entries ORDER BY id ASC LIMIT ${timeEntries.length}`,
      { type: Q }
    );

    const linked = approvalRequests.map((ar, i) => ({
      ...ar,
      time_entry_id: inserted[i]?.id,
    })).filter(ar => ar.time_entry_id);

    for (let i = 0; i < linked.length; i += BATCH) {
      await queryInterface.bulkInsert('approval_requests', linked.slice(i, i + BATCH));
    }

    console.log(`[seed] ${timeEntries.length} time entries + ${linked.length} approval requests inserted`);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DELETE FROM approval_requests', {});
    await queryInterface.sequelize.query('DELETE FROM time_entries', {});
  },
};
