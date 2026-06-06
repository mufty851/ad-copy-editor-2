const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// DB lives in a directory so the WAL/SHM files persist alongside the main
// .db file. In Docker, DB_DIR points at a bind-mounted directory; natively,
// it defaults to <project>/data/.
const dbDir = process.env.DB_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(dbDir, { recursive: true });
const db = new Database(path.join(dbDir, 'adcopy.db'));
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS api_credentials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    roar_client_id TEXT,
    roar_username TEXT,
    roar_password TEXT,
    roar_environment TEXT DEFAULT 'production',
    roar_custom_endpoint TEXT,
    is_default INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS gemini_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    gemini_api_key TEXT,
    gemini_model TEXT DEFAULT 'gemini-2.5-flash',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    workflow_type TEXT NOT NULL,
    order_id TEXT,
    segment_name TEXT,
    business_focus TEXT,
    campaign_focus TEXT,
    ctas TEXT,
    landing_page TEXT,
    keywords TEXT,
    num_variants INTEGER,
    output_json TEXT,
    campaign_type TEXT DEFAULT 'GOOGLE_CONNECT_SEARCH',
    credential_id INTEGER DEFAULT 1
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS policy_exclusions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    rule TEXT NOT NULL,
    message TEXT,
    exclusion_text TEXT NOT NULL,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(rule, exclusion_text)
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL DEFAULT '#6366f1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS task_tags (
    task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (task_id, tag_id)
  );
`);

// Migration: Add brief_json column if it doesn't exist
try {
  const columns = db.prepare("PRAGMA table_info(tasks)").all();
  if (!columns.some(col => col.name === 'brief_json')) {
    db.exec("ALTER TABLE tasks ADD COLUMN brief_json TEXT");
    console.log('Migration: Added brief_json column to tasks table');
  }
  if (!columns.some(col => col.name === 'notes')) {
    db.exec("ALTER TABLE tasks ADD COLUMN notes TEXT");
    console.log('Migration: Added notes column to tasks table');
  }
  if (!columns.some(col => col.name === 'color')) {
    db.exec("ALTER TABLE tasks ADD COLUMN color TEXT");
    console.log('Migration: Added color column to tasks table');
  }
} catch (e) {
  console.error('Tasks migration error (non-fatal):', e.message);
}

// Migration: Move old credentials table to new schema if it exists
try {
  const tableCheck = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='credentials'").get();

  if (tableCheck) {
    try {
      const oldCreds = db.prepare("SELECT * FROM credentials WHERE id = 1").get();
      const newCount = db.prepare("SELECT COUNT(*) as count FROM api_credentials").get().count;

      if (oldCreds && newCount === 0) {
        db.prepare(`
          INSERT INTO api_credentials (name, description, roar_client_id, roar_username, roar_password, roar_environment, roar_custom_endpoint, gemini_api_key, gemini_model, is_default)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `).run(
          'Default',
          'Migrated from previous version',
          oldCreds.roar_client_id || null,
          oldCreds.roar_username || null,
          oldCreds.roar_password || null,
          oldCreds.roar_environment || 'production',
          oldCreds.roar_custom_endpoint || null,
          oldCreds.gemini_api_key || null,
          oldCreds.gemini_model || 'gemini-2.5-flash'
        );
      }
    } catch (migrationErr) {
      console.error('Migration error (non-fatal):', migrationErr.message);
    }

    // Drop old table
    try {
      db.exec("DROP TABLE credentials");
    } catch (_) { /* table might be in use */ }
  }
} catch (e) {
  console.error('Credential table check error (non-fatal):', e.message);
}

// Migration: Move gemini_api_key to global gemini_config table
try {
  const columnCheck = db.prepare("PRAGMA table_info(api_credentials)").all();
  const hasGeminiKey = columnCheck.some(col => col.name === 'gemini_api_key');

  if (hasGeminiKey) {
    // Check if there's a gemini key in api_credentials and gemini_config is empty
    const existingGeminiConfig = db.prepare("SELECT gemini_api_key FROM gemini_config WHERE id = 1").get();
    const apiCredWithKey = db.prepare("SELECT gemini_api_key, gemini_model FROM api_credentials WHERE gemini_api_key IS NOT NULL LIMIT 1").get();

    if (apiCredWithKey && !existingGeminiConfig) {
      // Migrate the key to gemini_config
      db.prepare("INSERT OR REPLACE INTO gemini_config (id, gemini_api_key, gemini_model) VALUES (1, ?, ?)").run(
        apiCredWithKey.gemini_api_key,
        apiCredWithKey.gemini_model || 'gemini-2.5-flash'
      );
      console.log('Migration: Moved gemini_api_key to global gemini_config table');
    }

    // Note: We don't drop the columns yet to maintain backward compatibility during transition
  }
} catch (e) {
  console.error('Gemini migration error (non-fatal):', e.message);
}

module.exports = db;
