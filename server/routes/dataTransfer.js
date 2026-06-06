const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/data/export — full library dump as JSON
router.get('/export', (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY created_at ASC').all().map(row => ({
    ...row,
    keywords: row.keywords ? JSON.parse(row.keywords) : [],
    output: row.output_json ? JSON.parse(row.output_json) : null,
    brief: row.brief_json ? JSON.parse(row.brief_json) : null,
  }));

  const tags = db.prepare('SELECT * FROM tags ORDER BY name ASC').all();

  const taskTags = db.prepare('SELECT * FROM task_tags').all();

  const exclusions = db.prepare('SELECT * FROM policy_exclusions ORDER BY created_at ASC').all();

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="ad-copy-library-export.json"`);
  res.json({
    version: 1,
    exported_at: new Date().toISOString(),
    tasks,
    tags,
    task_tags: taskTags,
    policy_exclusions: exclusions,
  });
});

// POST /api/data/import — merge an export file into the local DB
router.post('/import', (req, res) => {
  const { tasks = [], tags = [], task_tags = [], policy_exclusions = [] } = req.body;

  try {
    db.transaction(() => {
      // 1. Upsert tags (by name — name is the stable identifier across machines)
      const tagIdMap = {}; // old id → new id
      const upsertTag = db.prepare(`
        INSERT INTO tags (name, color) VALUES (?, ?)
        ON CONFLICT(name) DO UPDATE SET color = excluded.color
        RETURNING id
      `);
      for (const tag of tags) {
        const row = upsertTag.get(tag.name, tag.color || '#6366f1');
        tagIdMap[tag.id] = row.id;
      }

      // 2. Upsert tasks (by id — skip if already exists to avoid duplicates)
      const insertTask = db.prepare(`
        INSERT OR IGNORE INTO tasks
          (id, created_at, workflow_type, order_id, segment_name, business_focus,
           campaign_focus, ctas, landing_page, keywords, num_variants, output_json,
           campaign_type, credential_id, brief_json, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of tasks) {
        insertTask.run(
          t.id, t.created_at, t.workflow_type, t.order_id || null,
          t.segment_name || null, t.business_focus || null, t.campaign_focus || null,
          t.ctas || null, t.landing_page || null,
          t.keywords ? JSON.stringify(t.keywords) : null,
          t.num_variants || null,
          t.output ? JSON.stringify(t.output) : (t.output_json || null),
          t.campaign_type || 'GOOGLE_CONNECT_SEARCH',
          t.credential_id || 1,
          t.brief ? JSON.stringify(t.brief) : (t.brief_json || null),
          t.notes || null
        );
      }

      // 3. Re-map and insert task_tags
      const insertTaskTag = db.prepare(`
        INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)
      `);
      for (const tt of task_tags) {
        const newTagId = tagIdMap[tt.tag_id];
        if (newTagId) insertTaskTag.run(tt.task_id, newTagId);
      }

      // 4. Upsert policy exclusions (unique on rule + exclusion_text)
      const upsertExclusion = db.prepare(`
        INSERT OR IGNORE INTO policy_exclusions (rule, message, exclusion_text, reason, created_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      for (const ex of policy_exclusions) {
        upsertExclusion.run(ex.rule, ex.message || null, ex.exclusion_text, ex.reason || null, ex.created_at);
      }
    })();

    res.json({ success: true });
  } catch (e) {
    console.error('Import error:', e.message);
    res.status(500).json({ error: `Import failed: ${e.message}` });
  }
});

module.exports = router;
