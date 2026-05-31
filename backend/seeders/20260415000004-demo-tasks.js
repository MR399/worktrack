'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    const projects = await queryInterface.sequelize.query(
      `SELECT id, name FROM projects ORDER BY id ASC LIMIT 2`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    if (projects.length < 2) throw new Error('Expected 2 projects from seeder 3');

    const employees = await queryInterface.sequelize.query(
      `SELECT id, email FROM users WHERE role = 'employee' ORDER BY id ASC`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    if (employees.length < 5) throw new Error('Expected 5 employees from seeder 2');

    const [p1, p2] = projects;
    const [e1, e2, e3, e4, e5] = employees;

    const tasks = [
      // Project 1 — Transformation Digitale
      {
        project_id: p1.id,
        title: 'Analyse des besoins fonctionnels',
        description: 'Recueil et analyse des besoins auprès des différentes directions métiers.',
        status: 'completed',
        estimated_hours: 40.0,
        assignee_id: e1.id,
        due_date: '2026-02-28',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p1.id,
        title: 'Développement du portail RH',
        description: 'Développement du module de gestion des ressources humaines en ligne.',
        status: 'in_progress',
        estimated_hours: 120.0,
        assignee_id: e2.id,
        due_date: '2026-07-31',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p1.id,
        title: 'Intégration SAP ERP',
        description: 'Connexion et synchronisation avec le système SAP existant via API.',
        status: 'in_progress',
        estimated_hours: 80.0,
        assignee_id: e1.id,
        due_date: '2026-09-30',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p1.id,
        title: 'Formation utilisateurs finaux',
        description: 'Préparation et animation des sessions de formation pour les utilisateurs.',
        status: 'open',
        estimated_hours: 24.0,
        assignee_id: e3.id,
        due_date: '2026-11-30',
        created_at: now,
        updated_at: now,
      },
      // Project 2 — Maintenance Infrastructure
      {
        project_id: p2.id,
        title: 'Audit réseau et sécurité',
        description: 'Audit complet du réseau LAN/WAN et des politiques de sécurité en place.',
        status: 'completed',
        estimated_hours: 32.0,
        assignee_id: e3.id,
        due_date: '2026-03-15',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p2.id,
        title: 'Mise à niveau serveurs Windows',
        description: 'Migration des serveurs Windows Server 2016 vers Windows Server 2022.',
        status: 'in_progress',
        estimated_hours: 56.0,
        assignee_id: e4.id,
        due_date: '2026-06-30',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p2.id,
        title: 'Déploiement système de backup',
        description: 'Installation et configuration du système de sauvegarde centralisé Veeam.',
        status: 'in_progress',
        estimated_hours: 40.0,
        assignee_id: e5.id,
        due_date: '2026-05-31',
        created_at: now,
        updated_at: now,
      },
      {
        project_id: p2.id,
        title: 'Documentation infrastructure',
        description: 'Mise à jour de la documentation technique et des schémas réseau.',
        status: 'open',
        estimated_hours: 16.0,
        assignee_id: e3.id,
        due_date: '2026-08-31',
        created_at: now,
        updated_at: now,
      },
    ];

    await queryInterface.bulkInsert('tasks', tasks);
  },

  async down(queryInterface) {
    // Remove tasks linked to our demo projects
    await queryInterface.sequelize.query(
      `DELETE t FROM tasks t
       INNER JOIN projects p ON t.project_id = p.id
       WHERE p.name IN ('Transformation Digitale Safi', 'Maintenance Infrastructure SI')`
    );
  },
};
