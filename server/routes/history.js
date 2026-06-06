const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT id, created_at, workflow_type, order_id, segment_name, campaign_type,
           num_variants, notes, color
    FROM tasks ORDER BY created_at DESC
  `).all();
  const getTagsForTask = db.prepare(`
    SELECT t.* FROM tags t JOIN task_tags tt ON t.id = tt.tag_id WHERE tt.task_id = ?
  `);
  const formattedRows = rows.map(row => ({
    ...row,
    created_at: row.created_at ? new Date(row.created_at + 'Z').toISOString() : row.created_at,
    tags: getTagsForTask.all(row.id),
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
    notes: row.notes || '',
    color: row.color || null,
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

router.patch('/:id/notes', (req, res) => {
  const { notes } = req.body;
  db.prepare('UPDATE tasks SET notes = ? WHERE id = ?').run(notes ?? null, req.params.id);
  res.json({ success: true });
});

router.patch('/:id/name', (req, res) => {
  const { name } = req.body;
  db.prepare('UPDATE tasks SET segment_name = ? WHERE id = ?').run(name ?? null, req.params.id);
  res.json({ success: true });
});

router.patch('/:id/color', (req, res) => {
  const { color } = req.body;
  db.prepare('UPDATE tasks SET color = ? WHERE id = ?').run(color ?? null, req.params.id);
  res.json({ success: true });
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
