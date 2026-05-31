'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Test1234!', 12);
    const now = new Date();

    const managers = [
      { name: 'Karim Benali', email: 'manager1@ocp.ma', department: 'DSI' },
      { name: 'Fatima Zahra Idrissi', email: 'manager2@ocp.ma', department: 'Infrastructure' },
      { name: 'Youssef Ait Hassan', email: 'manager3@ocp.ma', department: 'Développement' },
    ].map((m) => ({
      ...m,
      password_hash: passwordHash,
      role: 'manager',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: null,
      created_at: now,
      updated_at: now,
    }));

    const employees = [
      { name: 'Mehdi Bouchaara', email: 'employee1@ocp.ma', department: 'DSI' },
      { name: 'Salma Ouali', email: 'employee2@ocp.ma', department: 'DSI' },
      { name: 'Omar Tazi', email: 'employee3@ocp.ma', department: 'Infrastructure' },
      { name: 'Nadia Cherkaoui', email: 'employee4@ocp.ma', department: 'Infrastructure' },
      { name: 'Hamza El Mansouri', email: 'employee5@ocp.ma', department: 'Développement' },
    ].map((e) => ({
      ...e,
      password_hash: passwordHash,
      role: 'employee',
      is_active: true,
      failed_login_attempts: 0,
      locked_until: null,
      last_login_at: null,
      created_at: now,
      updated_at: now,
    }));

    await queryInterface.bulkInsert('users', [...managers, ...employees]);
  },

  async down(queryInterface) {
    const emails = [
      'manager1@ocp.ma', 'manager2@ocp.ma', 'manager3@ocp.ma',
      'employee1@ocp.ma', 'employee2@ocp.ma', 'employee3@ocp.ma',
      'employee4@ocp.ma', 'employee5@ocp.ma',
    ];
    await queryInterface.bulkDelete('users', { email: emails });
  },
};
