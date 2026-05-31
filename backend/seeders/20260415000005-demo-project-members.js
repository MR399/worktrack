'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const projects = await queryInterface.sequelize.query(
      `SELECT id FROM projects ORDER BY id ASC LIMIT 2`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    const employees = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'employee' ORDER BY id ASC`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (projects.length < 2 || employees.length < 5) {
      throw new Error('Run seeders 2 and 3 first');
    }

    const [p1, p2] = projects;
    const [e1, e2, e3, e4, e5] = employees;

    // Project 1: employee1, employee2, employee3
    // Project 2: employee3, employee4, employee5
    await queryInterface.bulkInsert('project_members', [
      { project_id: p1.id, user_id: e1.id, joined_at: now },
      { project_id: p1.id, user_id: e2.id, joined_at: now },
      { project_id: p1.id, user_id: e3.id, joined_at: now },
      { project_id: p2.id, user_id: e3.id, joined_at: now },
      { project_id: p2.id, user_id: e4.id, joined_at: now },
      { project_id: p2.id, user_id: e5.id, joined_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('project_members', null);
  },
};
