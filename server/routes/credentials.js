const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all credentials (list view for settings)
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT id, name, description, roar_environment, is_default, created_at, updated_at,
             roar_client_id, roar_username
      FROM api_credentials
      ORDER BY is_default DESC, name ASC
    `).all();

    const masked = rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description || '',
      roar_client_id: row.roar_client_id || '',
      roar_username: row.roar_username || '',
      roar_environment: row.roar_environment || 'production',
      is_default: !!row.is_default,
      created_at: row.created_at,
      updated_at: row.updated_at,
      roar_password_set: true,
    }));

    res.json(masked);
  } catch (e) {
    console.error('GET /api/credentials error:', e);
    res.status(500).json({ error: `Failed to load credentials: ${e.message}` });
  }
});

// GET single credential by ID (for editing)
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT id, name, description, roar_client_id, roar_username, roar_password, roar_environment, roar_custom_endpoint, is_default FROM api_credentials WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Credential not found' });

  res.json({
    id: row.id,
    name: row.name,
    description: row.description || '',
    roar_client_id: row.roar_client_id || '',
    roar_username: row.roar_username || '',
    roar_password: row.roar_password ? '••••••••' : '',
    roar_password_set: !!row.roar_password,
    roar_environment: row.roar_environment || 'production',
    roar_custom_endpoint: row.roar_custom_endpoint || '',
    is_default: !!row.is_default,
  });
});

// POST create new credential
router.post('/', (req, res) => {
  try {
    const {
      name, description, roar_client_id, roar_username, roar_password,
      roar_environment, roar_custom_endpoint,
    } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Credential name is required' });
    }

    const result = db.prepare(`
      INSERT INTO api_credentials (
        name, description, roar_client_id, roar_username, roar_password,
        roar_environment, roar_custom_endpoint
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      name.trim(),
      description ? description.trim() : null,
      roar_client_id ? roar_client_id.trim() : null,
      roar_username ? roar_username.trim() : null,
      roar_password ? roar_password.trim() : null,
      roar_environment || 'production',
      roar_custom_endpoint ? roar_custom_endpoint.trim() : null
    );

    res.json({ success: true, id: result.lastInsertRowid });
  } catch (e) {
    console.error('POST /api/credentials error:', e);
    if (e.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Credential with this name already exists' });
    }
    res.status(500).json({ error: `Failed to create credential: ${e.message}` });
  }
});

// PUT update credential by ID
router.put('/:id', (req, res) => {
  const {
    name, description, roar_client_id, roar_username, roar_password,
    roar_environment, roar_custom_endpoint,
  } = req.body;

  try {
    const updates = [];
    const values = [];

    if (name) { updates.push('name = ?'); values.push(name); }
    if (description !== undefined) { updates.push('description = ?'); values.push(description || null); }
    if (roar_client_id) { updates.push('roar_client_id = ?'); values.push(roar_client_id); }
    if (roar_username) { updates.push('roar_username = ?'); values.push(roar_username); }
    if (roar_password && roar_password !== '••••••••') { updates.push('roar_password = ?'); values.push(roar_password); }
    if (roar_environment) { updates.push('roar_environment = ?'); values.push(roar_environment); }
    if (roar_custom_endpoint !== undefined) { updates.push('roar_custom_endpoint = ?'); values.push(roar_custom_endpoint || null); }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(req.params.id);

    db.prepare(`UPDATE api_credentials SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    res.json({ success: true });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'A credential with this name already exists' });
    }
    res.status(500).json({ error: e.message });
  }
});

// DELETE credential by ID
router.delete('/:id', (req, res) => {
  const cred = db.prepare('SELECT * FROM api_credentials WHERE id = ?').get(req.params.id);
  if (!cred) return res.status(404).json({ error: 'Credential not found' });

  // Prevent deletion of default credential
  if (cred.is_default) {
    return res.status(400).json({ error: 'Cannot delete the default credential. Set another as default first.' });
  }

  // Check if credential is in use in tasks
  const usageCount = db.prepare('SELECT COUNT(*) as count FROM tasks WHERE credential_id = ?').get(req.params.id).count;
  if (usageCount > 0) {
    return res.status(400).json({ error: `This credential is used in ${usageCount} task(s). Cannot delete.` });
  }

  db.prepare('DELETE FROM api_credentials WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// POST set credential as default
router.post('/:id/set-default', (req, res) => {
  const cred = db.prepare('SELECT * FROM api_credentials WHERE id = ?').get(req.params.id);
  if (!cred) return res.status(404).json({ error: 'Credential not found' });

  db.prepare('UPDATE api_credentials SET is_default = 0').run();
  db.prepare('UPDATE api_credentials SET is_default = 1 WHERE id = ?').run(req.params.id);

  res.json({ success: true });
});

// Return raw credentials for internal server use (not exposed to frontend)
// If credentialId is provided, use that; otherwise use the default
function getRawCredentials(credentialId = null) {
  let cred;
  if (credentialId) {
    cred = db.prepare('SELECT * FROM api_credentials WHERE id = ?').get(credentialId);
  } else {
    cred = db.prepare('SELECT * FROM api_credentials WHERE is_default = 1 LIMIT 1').get();
  }
  return cred || {};
}

module.exports = router;
module.exports.getRawCredentials = getRawCredentials;
