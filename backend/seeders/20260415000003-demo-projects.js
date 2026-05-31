'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // manager1@ocp.ma is the 2nd user inserted (admin is id=1, manager1 is id=2)
    const [manager] = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE email = 'manager1@ocp.ma' LIMIT 1`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (!manager) throw new Error('manager1@ocp.ma not found — run seeder 2 first');

    await queryInterface.bulkInsert('projects', [
      {
        name: 'Transformation Digitale Safi',
        description:
          'Projet de modernisation des systèmes d\'information et de digitalisation des processus métiers de la Direction de Safi.',
        status: 'active',
        start_date: '2026-01-15',
        end_date: '2026-12-31',
        manager_id: manager.id,
        created_at: now,
        updated_at: now,
      },
      {
        name: 'Maintenance Infrastructure SI',
        description:
          'Maintenance préventive et corrective de l\'infrastructure réseau et serveurs de l\'unité de Safi.',
        status: 'active',
        start_date: '2026-02-01',
        end_date: null,
        manager_id: manager.id,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('projects', {
      name: ['Transformation Digitale Safi', 'Maintenance Infrastructure SI'],
    });
  },
};
