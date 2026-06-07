require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/credentials', require('./routes/credentials'));
app.use('/api/roar', require('./routes/roar'));
app.use('/api/gemini', require('./routes/gemini'));
app.use('/api/generate/variations', require('./routes/generateVariations'));
app.use('/api/generate/meta', require('./routes/generateMeta'));
app.use('/api/generate', require('./routes/generate'));
app.use('/api/rewrite', require('./routes/rewrite'));
app.use('/api/policy-check', require('./routes/policyCheck'));
app.use('/api/policy-exclusions', require('./routes/policyExclusions'));
app.use('/api/history', require('./routes/history'));
app.use('/api/tags', require('./routes/tags'));
app.use('/api/data', require('./routes/dataTransfer'));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Serve built React frontend (production mode in Docker)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  // Catch-all: send index.html for client-side routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const PORT = process.env.PORT || process.env.SERVER_PORT || 3001;
const server = app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

// Graceful shutdown so SQLite checkpoints the WAL into the main .db file
// before the container is destroyed. Without this, recent writes are lost.
const db = require('./db');
function shutdown(signal) {
  console.log(`Received ${signal}, closing DB and exiting...`);
  server.close(() => {
    try { db.close(); } catch (e) { console.error('DB close error:', e); }
    process.exit(0);
  });
  // Docker's default stop grace period is 10s; bail at 8s as a safety net.
  setTimeout(() => process.exit(1), 8000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
