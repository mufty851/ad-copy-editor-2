const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all tags
router.get('/', (req, res) => {
  const tags = db.prepare('SELECT * FROM tags ORDER BY name ASC').all();
  res.json(tags);
});

// POST create tag
router.post('/', (req, res) => {
  const { name, color } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Tag name is required' });
  try {
    const result = db.prepare(
      'INSERT INTO tags (name, color) VALUES (?, ?)'
    ).run(name.trim(), color || '#6366f1');
    res.json({ id: result.lastInsertRowid, name: name.trim(), color: color || '#6366f1' });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ error: 'Tag already exists' });
    res.status(500).json({ error: e.message });
  }
});

// DELETE tag
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET tags for a task
router.get('/task/:taskId', (req, res) => {
  const tags = db.prepare(`
    SELECT t.* FROM tags t
    JOIN task_tags tt ON t.id = tt.tag_id
    WHERE tt.task_id = ?
    ORDER BY t.name ASC
  `).all(req.params.taskId);
  res.json(tags);
});

// PUT set tags for a task (replaces all existing)
router.put('/task/:taskId', (req, res) => {
  const { tagIds } = req.body;
  const taskId = req.params.taskId;
  db.prepare('DELETE FROM task_tags WHERE task_id = ?').run(taskId);
  if (Array.isArray(tagIds) && tagIds.length > 0) {
    const insert = db.prepare('INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)');
    const insertMany = db.transaction(ids => {
      for (const id of ids) insert.run(taskId, id);
    });
    insertMany(tagIds);
  }
  res.json({ success: true });
});

module.exports = router;
