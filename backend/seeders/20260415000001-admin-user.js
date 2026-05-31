'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('Admin1234!', 12);
    const now = new Date();

    await queryInterface.bulkInsert('users', [
      {
        name: 'Admin OCP',
        email: 'admin@ocp.ma',
        password_hash: passwordHash,
        role: 'admin',
        department: 'DSI',
        is_active: true,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@ocp.ma' });
  },
};
