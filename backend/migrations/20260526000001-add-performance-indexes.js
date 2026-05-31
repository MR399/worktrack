'use strict';

const addIndexSafe = async (queryInterface, table, fields, options) => {
  try {
    await queryInterface.addIndex(table, fields, options);
  } catch (err) {
    if (err.original?.code === 'ER_DUP_KEYNAME' || err.message?.includes('Duplicate key name')) {
      console.log(`[migrate] Index ${options.name} already exists — skipping.`);
    } else {
      throw err;
    }
  }
};

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await addIndexSafe(queryInterface, 'time_entries', ['date'],                     { name: 'idx_te_date' });
    await addIndexSafe(queryInterface, 'time_entries', ['project_id', 'status'],     { name: 'idx_te_project_status' });
    await addIndexSafe(queryInterface, 'time_entries', ['user_id', 'status'],        { name: 'idx_te_user_status' });
    await addIndexSafe(queryInterface, 'time_entries', ['user_id', 'date'],          { name: 'idx_te_user_date' });
    await addIndexSafe(queryInterface, 'audit_logs',   ['created_at'],               { name: 'idx_al_created_at' });
    await addIndexSafe(queryInterface, 'audit_logs',   ['entity_type', 'entity_id'], { name: 'idx_al_entity' });
    await addIndexSafe(queryInterface, 'notifications',['user_id', 'is_read'],       { name: 'idx_notif_user_read' });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('time_entries',   'idx_te_date');
    await queryInterface.removeIndex('time_entries',   'idx_te_project_status');
    await queryInterface.removeIndex('time_entries',   'idx_te_user_status');
    await queryInterface.removeIndex('time_entries',   'idx_te_user_date');
    await queryInterface.removeIndex('audit_logs',     'idx_al_created_at');
    await queryInterface.removeIndex('audit_logs',     'idx_al_entity');
    await queryInterface.removeIndex('notifications',  'idx_notif_user_read');
  },
};
