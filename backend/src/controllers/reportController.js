'use strict';

const { parse: json2csvParse } = require('json2csv');
const PDFDocument = require('pdfkit');
const reportService = require('../services/reportService');

const fmt = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
const todayStr = () => new Date().toISOString().split('T')[0];

const reportController = {
  /** GET /reports/summary */
  summary: async (req, res, next) => {
    try {
      const data = await reportService.getSummary(req.user, req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },

  /** GET /reports/by-project */
  byProject: async (req, res, next) => {
    try {
      const data = await reportService.getByProject(req.user, req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },

  /** GET /reports/by-employee */
  byEmployee: async (req, res, next) => {
    try {
      const data = await reportService.getByEmployee(req.user, req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },

  /** GET /reports/by-period */
  byPeriod: async (req, res, next) => {
    try {
      const data = await reportService.getByPeriod(req.user, req.query);
      return res.json({ status: 'success', data });
    } catch (err) { return next(err); }
  },

  /** GET /reports/export/csv */
  exportCsv: async (req, res, next) => {
    try {
      const rows = await reportService.getExportRows(req.user, req.query);

      const fields = [
        { label: 'Employee Name',  value: (r) => r.user?.name || '' },
        { label: 'Department',     value: (r) => r.user?.department || '' },
        { label: 'Project',        value: (r) => r.project?.name || '' },
        { label: 'Task',           value: (r) => r.task?.title || '' },
        { label: 'Date',           value: (r) => r.date || '' },
        { label: 'Hours',          value: (r) => r.hours },
        { label: 'Status',         value: (r) => r.status || '' },
        { label: 'Description',    value: (r) => r.description || '' },
      ];

      const plain = rows.map((r) => r.toJSON ? r.toJSON() : r);
      const csv = json2csvParse(plain, { fields });

      const filename = `worktrack-report-${todayStr()}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send('\uFEFF' + csv); // BOM for Excel UTF-8 compatibility
    } catch (err) { return next(err); }
  },

  /** GET /reports/export/pdf */
  exportPdf: async (req, res, next) => {
    try {
      const rows = await reportService.getExportRows(req.user, req.query);
      const { startDate, endDate } = req.query;

      const filename = `worktrack-report-${todayStr()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      const doc = new PDFDocument({ margin: 45, size: 'A4', bufferPages: true });
      doc.pipe(res);

      const W = doc.page.width - 90; // usable width
      const BLUE = '#005EB8';
      const LIGHT = '#f5f6fa';
      const DARK  = '#1a1a2e';

      // ── Page header (repeated per page via pageAdded event) ──────────────
      const drawHeader = () => {
        doc.rect(45, 35, W, 44).fill(BLUE);
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(14)
          .text('WorkTrack', 55, 45);
        doc.font('Helvetica').fontSize(8)
          .text('OCP S.A. — Direction des Systèmes d\'Information, Safi', 55, 62);
        doc.fillColor(DARK).font('Helvetica').fontSize(8)
          .text(`Généré le ${fmt(new Date())}`, 45, 45, { align: 'right', width: W });
        doc.moveDown(3);
      };

      drawHeader();

      // ── Subtitle & filters ───────────────────────────────────────────────
      doc.fillColor(DARK).font('Helvetica-Bold').fontSize(13)
        .text('Rapport d\'Heures de Travail', 45, 90);
      doc.font('Helvetica').fontSize(9).fillColor('#555')
        .text(`Période : ${startDate || '—'} → ${endDate || '—'}   |   Entrées : ${rows.length}`, 45, 107);

      doc.moveTo(45, 120).lineTo(45 + W, 120).strokeColor('#dee2e6').stroke();

      // ── KPI row ──────────────────────────────────────────────────────────
      const totalHours = rows.reduce((s, r) => s + (parseFloat(r.hours) || 0), 0);
      const kpis = [
        ['Total Heures', totalHours.toFixed(1)],
        ['Entrées',      rows.length],
        ['Période',      `${startDate || '?'} – ${endDate || '?'}`],
      ];
      let kpiX = 45;
      doc.y = 128;
      kpis.forEach(([label, value]) => {
        doc.rect(kpiX, 128, W / 3 - 6, 36).fill('#eef3fc');
        doc.fillColor(BLUE).font('Helvetica-Bold').fontSize(14)
          .text(String(value), kpiX + 5, 132, { width: W / 3 - 12 });
        doc.fillColor('#888').font('Helvetica').fontSize(7.5)
          .text(label, kpiX + 5, 148, { width: W / 3 - 12 });
        kpiX += W / 3 + 3;
      });

      doc.y = 175;

      // ── Table ────────────────────────────────────────────────────────────
      const COLS = [
        { label: 'Employé',     width: 100 },
        { label: 'Projet',      width: 100 },
        { label: 'Tâche',       width: 90  },
        { label: 'Date',        width: 60  },
        { label: 'Heures',      width: 42  },
        { label: 'Statut',      width: 55  },
        { label: 'Description', width: null }, // remainder
      ];

      // Calculate remaining width for description
      const fixedW = COLS.slice(0, -1).reduce((s, c) => s + c.width, 0);
      COLS[COLS.length - 1].width = W - fixedW;

      const ROW_H = 18;
      const HEADER_H = 20;

      const drawTableHeader = (y) => {
        doc.rect(45, y, W, HEADER_H).fill(BLUE);
        let x = 45;
        COLS.forEach((col) => {
          doc.fillColor('#fff').font('Helvetica-Bold').fontSize(7.5)
            .text(col.label, x + 3, y + 6, { width: col.width - 5, ellipsis: true });
          x += col.width;
        });
        return y + HEADER_H;
      };

      let tableY = drawTableHeader(doc.y);
      const PAGE_BOTTOM = doc.page.height - 55;

      rows.forEach((row, i) => {
        // Page break check
        if (tableY + ROW_H > PAGE_BOTTOM) {
          doc.addPage();
          drawHeader();
          tableY = drawTableHeader(105);
        }

        const bg = i % 2 === 0 ? '#ffffff' : LIGHT;
        doc.rect(45, tableY, W, ROW_H).fill(bg);

        const cells = [
          row.user?.name || '',
          row.project?.name || '',
          row.task?.title || '',
          row.date || '',
          String(row.hours || 0),
          row.status || '',
          row.description || '',
        ];

        let cx = 45;
        COLS.forEach((col, ci) => {
          doc.fillColor(DARK).font('Helvetica').fontSize(7)
            .text(cells[ci], cx + 3, tableY + 5, {
              width: col.width - 6,
              ellipsis: true,
              lineBreak: false,
            });
          cx += col.width;
        });

        tableY += ROW_H;
      });

      // ── Footer on all pages ──────────────────────────────────────────────
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(pages.start + i);
        doc.fillColor('#aaa').font('Helvetica').fontSize(7)
          .text(
            `Généré par WorkTrack v1.0 — Confidentiel  |  Page ${i + 1} / ${pages.count}`,
            45,
            doc.page.height - 30,
            { align: 'center', width: W }
          );
      }

      doc.end();
    } catch (err) { return next(err); }
  },
};

module.exports = reportController;
