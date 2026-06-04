const express = require('express');
const router = express.Router();
const db = require('../db');

// GET current gemini configuration
router.get('/config', (req, res) => {
  try {
    const config = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get();

    res.json({
      gemini_api_key_set: !!config?.gemini_api_key,
      gemini_model: config?.gemini_model || 'gemini-2.5-flash'
    });
  } catch (e) {
    console.error('GET gemini config error:', e);
    res.status(500).json({ error: e.message });
  }
});

// POST update gemini configuration
router.post('/config', (req, res) => {
  try {
    const { gemini_api_key, gemini_model } = req.body;

    if (!gemini_api_key) {
      return res.status(400).json({ error: 'Gemini API key is required' });
    }

    db.prepare(`
      INSERT OR REPLACE INTO gemini_config (id, gemini_api_key, gemini_model, updated_at)
      VALUES (1, ?, ?, CURRENT_TIMESTAMP)
    `).run(gemini_api_key.trim(), gemini_model || 'gemini-2.5-flash');

    res.json({ success: true });
  } catch (e) {
    console.error('POST gemini config error:', e);
    res.status(500).json({ error: e.message });
  }
});

// POST test gemini connection
router.post('/test', async (req, res) => {
  try {
    const config = db.prepare('SELECT gemini_api_key FROM gemini_config WHERE id = 1').get();

    if (!config?.gemini_api_key) {
      return res.status(400).json({ error: 'Gemini API key not configured' });
    }

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(config.gemini_api_key);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const result = await model.generateContent('Test');
    const text = result.response.text();

    if (text) {
      res.json({ success: true, message: 'Connected successfully to Gemini API' });
    } else {
      res.status(400).json({ error: 'Unexpected response from Gemini API' });
    }
  } catch (e) {
    console.error('Gemini test error:', e.message);
    res.status(400).json({ error: `Connection failed: ${e.message}` });
  }
});

// Export function to get global gemini config
function getGeminiConfig() {
  return db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
}

module.exports = router;
module.exports.getGeminiConfig = getGeminiConfig;
