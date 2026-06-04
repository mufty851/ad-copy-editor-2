const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all policy exclusions
router.get('/', (req, res) => {
  try {
    const exclusions = db.prepare('SELECT * FROM policy_exclusions ORDER BY created_at DESC').all();
    res.json(exclusions);
  } catch (e) {
    console.error('Error fetching exclusions:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// Add a policy exclusion
router.post('/', (req, res) => {
  const { rule, message, exclusionText, reason } = req.body;

  if (!rule || !exclusionText) {
    return res.status(400).json({ error: 'rule and exclusionText are required' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO policy_exclusions (rule, message, exclusion_text, reason)
      VALUES (?, ?, ?, ?)
    `).run(rule, message || null, exclusionText, reason || null);

    res.json({
      success: true,
      id: result.lastInsertRowid,
      rule,
      message,
      exclusionText,
      reason
    });
  } catch (e) {
    if (e.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'This exclusion already exists' });
    }
    console.error('Error adding exclusion:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// Delete a policy exclusion
router.delete('/:id', (req, res) => {
  const { id } = req.params;

  try {
    db.prepare('DELETE FROM policy_exclusions WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (e) {
    console.error('Error deleting exclusion:', e.message);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
