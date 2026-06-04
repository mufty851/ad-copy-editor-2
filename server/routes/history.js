const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, created_at, workflow_type, order_id, segment_name, num_variants
    FROM tasks ORDER BY created_at DESC
  `).all();
  // Convert created_at to ISO format with Z (UTC indicator)
  const formattedRows = rows.map(row => ({
    ...row,
    created_at: row.created_at ? new Date(row.created_at + 'Z').toISOString() : row.created_at,
  }));
  res.json(formattedRows);
});

router.delete('/clear-all', (req, res) => {
  db.prepare('DELETE FROM tasks').run();
  res.json({ success: true });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Task not found' });
  res.json({
    ...row,
    created_at: row.created_at ? new Date(row.created_at + 'Z').toISOString() : row.created_at,
    keywords: row.keywords ? JSON.parse(row.keywords) : [],
    output: row.output_json ? JSON.parse(row.output_json) : null,
  });
});

router.post('/', (req, res) => {
  const {
    workflow_type, order_id, segment_name, campaign_type, business_focus, campaign_focus,
    ctas, landing_page, keywords, num_variants, output,
  } = req.body;

  const brief = {
    business_focus,
    campaign_focus,
    ctas,
    landing_page,
    keywords
  };

  const result = db.prepare(`
    INSERT INTO tasks (workflow_type, order_id, segment_name, campaign_type, business_focus, campaign_focus, ctas, landing_page, keywords, num_variants, output_json, brief_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    workflow_type, order_id, segment_name, campaign_type || 'GOOGLE_CONNECT_SEARCH',
    business_focus, campaign_focus,
    ctas, landing_page,
    keywords ? JSON.stringify(keywords) : null,
    num_variants,
    output ? JSON.stringify(output) : null,
    JSON.stringify(brief)
  );

  res.json({ id: result.lastInsertRowid });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
