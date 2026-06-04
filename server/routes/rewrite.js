const express = require('express');
const router = express.Router();

function buildRewriteSetPrompt({ headlines, descriptions, mustIncludeText, keywords }) {
  const headlineTexts = headlines.map(h => h.text || h).slice(0, 3).join('\n');
  const descriptionTexts = descriptions.map(d => d.text || d).slice(0, 2).join('\n');

  return `Rewrite these Google Ads headlines and description. Keep the copy fresh and different from the originals.

RULES:
- Headlines: max 30 characters each
- Description: max 90 characters
- Title Case
- Must include "${mustIncludeText}" somewhere

Original Headlines:
${headlineTexts}

Original Description:
${descriptionTexts}

IMPORTANT: Return ONLY 4 lines of text with NO labels, numbers, bullet points, or explanations. First 3 lines must be headlines. 4th line must be the description. Nothing else.

OUTPUT:`;
}

function buildRewriteSitelinkPrompt({ sitelinkTitle, sitelinkDesc1, sitelinkDesc2, keywords, mustIncludeText }) {
  return `Rewrite this sitelink. Keep it fresh and different.

RULES:
- Title: max 25 characters
- Desc Line 1: max 25 characters
- Desc Line 2: max 25 characters
- Title Case
- Must include "${mustIncludeText}"

Original Title: ${sitelinkTitle}
Original Desc 1: ${sitelinkDesc1}
Original Desc 2: ${sitelinkDesc2}

IMPORTANT: Return ONLY 3 lines of text with NO labels, numbers, bullet points, or explanations. Line 1 is title, line 2 is desc1, line 3 is desc2. Nothing else.

OUTPUT:`;
}

function buildRewriteCalloutPrompt({ calloutText, keywords, mustIncludeText }) {
  return `Rewrite this callout to be fresh and different: "${calloutText}"

RULES:
- Max 25 characters
- Title Case
- Must include "${mustIncludeText}"

IMPORTANT: Return ONLY one line of text with NO labels, explanations, or punctuation. Just the callout text itself.

OUTPUT:`;
}

router.post('/set', async (req, res) => {
  console.log('[/api/rewrite/set] Request received');
  const { headlines, descriptions, mustIncludeText, keywords } = req.body;

  // Get global Gemini configuration
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key;

  if (!geminiKey) {
    console.log('[/api/rewrite/set] ERROR: No API key found');
    return res.status(400).json({ error: 'Gemini API key not configured in Settings.' });
  }

  try {
    console.log('[/api/rewrite/set] Starting Gemini request');
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = buildRewriteSetPrompt({ headlines, descriptions, mustIncludeText, keywords });
    console.log('[/api/rewrite/set] Calling Gemini with prompt');
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    console.log('[/api/rewrite/set] Gemini response:', text);

    // Parse response: split by newlines and get content lines
    let lines = text.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.match(/^(here|output|result|headline|description|new |rewritten|numbered|1\.|2\.|3\.|4\.|•|-|note|these are|the new|---+|===+)/i));

    console.log('[/api/rewrite/set] Parsed lines count:', lines.length, 'Lines:', lines);

    // We need at least 4 lines (3 headlines + 1 description)
    if (lines.length < 4) {
      console.error('[/api/rewrite/set] Not enough content lines');
      return res.status(400).json({ error: `Failed to parse response. Expected at least 4 lines, got ${lines.length}. Raw: ${text.substring(0, 300)}` });
    }

    // Take exactly 4 lines
    lines = lines.slice(0, 4);

    // First 3 are headlines, 4th is description
    const newHeadlines = lines.slice(0, 3).map(text => ({ text, pin: '0' }));
    const newDescriptions = lines.slice(3, 4).map(text => ({ text, pin: '0' }));

    console.log('[/api/rewrite/set] Returning rewritten content');
    res.json({
      success: true,
      headlines: newHeadlines,
      descriptions: newDescriptions,
    });
  } catch (e) {
    console.error('[/api/rewrite/set] ERROR:', e.message);
    res.status(500).json({ error: `Rewrite failed: ${e.message}` });
  }
});

router.post('/sitelink', async (req, res) => {
  const { sitelinkTitle, sitelinkDesc1, sitelinkDesc2, keywords, mustIncludeText } = req.body;

  // Get global Gemini configuration
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured in Settings.' });
  }

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = buildRewriteSitelinkPrompt({
      sitelinkTitle,
      sitelinkDesc1,
      sitelinkDesc2,
      keywords,
      mustIncludeText,
    });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse response: get all non-empty lines and filter out labels
    let lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // Remove lines that are labels or metadata
    lines = lines.filter(l => {
      const lowerLine = l.toLowerCase();
      return !lowerLine.match(/^(here|output|result|title|desc|new |rewritten|1\.|2\.|3\.|•|-|note|these are|the new)/i);
    });

    // Take only the first 3 lines
    lines = lines.slice(0, 3);

    if (lines.length < 3) {
      console.error('[/api/rewrite/sitelink] Not enough lines parsed:', lines);
      return res.status(400).json({ error: `Failed to parse sitelink rewrite. Expected 3 lines, got ${lines.length}.` });
    }

    const title = lines[0];
    const desc1 = lines[1];
    const desc2 = lines[2];

    res.json({
      success: true,
      title,
      desc1,
      desc2,
    });
  } catch (e) {
    console.error('Rewrite sitelink error:', e.message);
    res.status(500).json({ error: `Rewrite failed: ${e.message}` });
  }
});

router.post('/callout', async (req, res) => {
  const { calloutText, keywords, mustIncludeText } = req.body;

  // Get global Gemini configuration
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured in Settings.' });
  }

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = buildRewriteCalloutPrompt({ calloutText, keywords, mustIncludeText });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    // Parse response: get all non-empty lines and filter out labels
    let lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    // Remove lines that are labels or metadata
    lines = lines.filter(l => {
      const lowerLine = l.toLowerCase();
      return !lowerLine.match(/^(here|output|result|callout|new |rewritten|note|this is|the new)/i);
    });

    // Take the first line
    const newText = lines[0];

    if (!newText || newText.length === 0) {
      console.error('[/api/rewrite/callout] No valid text found in response:', text);
      return res.status(400).json({ error: 'Failed to generate callout rewrite' });
    }

    res.json({
      success: true,
      text: newText,
    });
  } catch (e) {
    console.error('Rewrite callout error:', e.message);
    res.status(500).json({ error: `Rewrite failed: ${e.message}` });
  }
});

module.exports = router;
