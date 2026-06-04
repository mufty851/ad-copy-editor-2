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
app.use('/api/generate', require('./routes/generate'));
app.use('/api/rewrite', require('./routes/rewrite'));
app.use('/api/policy-check', require('./routes/policyCheck'));
app.use('/api/policy-exclusions', require('./routes/policyExclusions'));
app.use('/api/history', require('./routes/history'));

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

const PORT = process.env.SERVER_PORT || 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
