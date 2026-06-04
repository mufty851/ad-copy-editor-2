const express = require('express');
const router = express.Router();

// Import the output format generator from generate.js
function generateOutputFormat(numVariants, campaignType, startIndex = 0) {
  const setLabels = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + startIndex + i));
  let format = '';

  const generateSetPattern = () => {
    if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
      return `[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0

[long headline]|0
[long headline]|0
[long headline]|0
[long headline]|0
[long headline]|0

[description]|0
[description]|0
[description]|0
[description]|0
[description]|0`;
    } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
      return `[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0

[long headline]|0

[description]|0
[description]|0
[description]|0
[description]|0
[description]|0`;
    } else {
      return `[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0

[description]|0
[description]|0
[description]|0
[description]|0`;
    }
  };

  const setPattern = generateSetPattern();
  setLabels.forEach((label, idx) => {
    format += `Set ${label}\n\n${setPattern}`;
    if (idx < setLabels.length - 1) format += '\n\n';
  });

  return format;
}

// Build prompt for generating new complete sets
function buildGenerateMoreSetsPrompt(numNewVariants, existingSets, businessFocus, campaignFocus, landingPage, keywords, campaignType) {
  const startIndex = existingSets.length;
  const setLabels = Array.from({ length: numNewVariants }, (_, i) => String.fromCharCode(65 + startIndex + i));
  const setsStr = setLabels.join(', ');

  let campaignTypeStr = 'Google Search Ad';
  let headlineCount = 15;
  let descriptionCount = 4;
  if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
    campaignTypeStr = 'Performance Max Ad';
    headlineCount = 15;
    descriptionCount = 5;
  } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
    campaignTypeStr = 'Responsive Display Ad';
    headlineCount = 5;
    descriptionCount = 5;
  }

  const existingSample = existingSets.slice(0, 1).map((s, idx) =>
    `Set ${s.label}: ${s.headlines.slice(0, 2).map(h => `"${h.text}"`).join(', ')} | Desc: "${s.descriptions[0]?.text || 'N/A'}"`
  ).join('\n');

  return `You are an expert Google Ads copywriter. Generate ${numNewVariants} additional complete set${numNewVariants > 1 ? 's' : ''} of ${campaignTypeStr} copy (${setsStr}).

EXISTING SETS (FOR REFERENCE - USE DIFFERENT ANGLES):
${existingSample}

STRICT RULES:
- All text MUST be Title Case (capitalize every major word)
- Headlines: 30 characters MAXIMUM each
- Descriptions: 90 characters MAXIMUM each
- Each set must have EXACTLY ${headlineCount} headlines and ${descriptionCount} descriptions
- Each new set MUST be meaningfully different from existing ones
- Use different angles: Set A (benefits) → Set B (features) → Set C (urgency) etc.

OUTPUT FORMAT — follow this exactly with no extra text:
${generateOutputFormat(numNewVariants, campaignType, startIndex)}

CAMPAIGN CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus: ${campaignFocus || 'Not specified'}
Landing Page: ${landingPage || 'Not specified'}
Keywords: ${Array.isArray(keywords) ? keywords.join(', ') : (keywords || 'Not specified')}`;
}

// Parser functions - extract labels from actual text
function parseAdSets(rawText, numVariants) {
  const sets = [];
  const setMatches = rawText.matchAll(/Set\s([A-Z])\s*\n/gi);
  const setLabels = Array.from(setMatches, m => m[1]).slice(0, numVariants);

  for (let i = 0; i < setLabels.length; i++) {
    const label = setLabels[i];
    const nextLabel = setLabels[i + 1];
    let chunk;

    const startPattern = new RegExp(`Set ${label}\\s*\\n`, 'i');
    const startMatch = rawText.match(startPattern);
    if (!startMatch) continue;

    const startIdx = startMatch.index + startMatch[0].length;
    if (nextLabel) {
      const endPattern = new RegExp(`Set ${nextLabel}\\s*\\n`, 'i');
      const endMatch = rawText.slice(startIdx).match(endPattern);
      chunk = endMatch ? rawText.slice(startIdx, startIdx + endMatch.index) : rawText.slice(startIdx);
    } else {
      chunk = rawText.slice(startIdx);
    }

    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
    const headlines = [];
    const descriptions = [];

    for (const line of lines) {
      if (!line.includes('|')) continue;
      const pipeIdx = line.lastIndexOf('|');
      const text = line.slice(0, pipeIdx).trim();
      const pin = line.slice(pipeIdx + 1).trim();
      if (!text) continue;
      if (text.length <= 30) {
        headlines.push({ text, pin: pin || '0' });
      } else {
        descriptions.push({ text, pin: pin || '0' });
      }
    }

    sets.push({ label, headlines: headlines.slice(0, 15), descriptions: descriptions.slice(0, 4), isNew: true });
  }

  return sets;
}

function parseAdSetsPMax(rawText, numVariants) {
  const sets = [];
  const setMatches = rawText.matchAll(/Set\s([A-Z])\s*\n/gi);
  const setLabels = Array.from(setMatches, m => m[1]).slice(0, numVariants);

  for (let i = 0; i < setLabels.length; i++) {
    const label = setLabels[i];
    const nextLabel = setLabels[i + 1];
    let chunk;

    const startPattern = new RegExp(`Set ${label}\\s*\\n`, 'i');
    const startMatch = rawText.match(startPattern);
    if (!startMatch) continue;

    const startIdx = startMatch.index + startMatch[0].length;
    if (nextLabel) {
      const endPattern = new RegExp(`Set ${nextLabel}\\s*\\n`, 'i');
      const endMatch = rawText.slice(startIdx).match(endPattern);
      chunk = endMatch ? rawText.slice(startIdx, startIdx + endMatch.index) : rawText.slice(startIdx);
    } else {
      chunk = rawText.slice(startIdx);
    }

    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
    const headlines = [];
    const longHeadlines = [];
    const descriptions = [];
    let inLongHeadlines = false;

    for (const line of lines) {
      if (!line.includes('|')) continue;
      const pipeIdx = line.lastIndexOf('|');
      const text = line.slice(0, pipeIdx).trim();
      const pin = line.slice(pipeIdx + 1).trim();
      if (!text) continue;

      if (text.length <= 30 && headlines.length < 15) {
        headlines.push({ text, pin: pin || '0' });
      } else if (text.length <= 90 && longHeadlines.length < 5) {
        longHeadlines.push({ text, pin: pin || '0' });
      } else {
        descriptions.push({ text, pin: pin || '0' });
      }
    }

    sets.push({ label, headlines: headlines.slice(0, 15), longHeadlines: longHeadlines.slice(0, 5), descriptions: descriptions.slice(0, 5), isNew: true });
  }

  return sets;
}

function parseAdSetsDisplay(rawText, numVariants) {
  const sets = [];
  const setMatches = rawText.matchAll(/Set\s([A-Z])\s*\n/gi);
  const setLabels = Array.from(setMatches, m => m[1]).slice(0, numVariants);

  for (let i = 0; i < setLabels.length; i++) {
    const label = setLabels[i];
    const nextLabel = setLabels[i + 1];
    let chunk;

    const startPattern = new RegExp(`Set ${label}\\s*\\n`, 'i');
    const startMatch = rawText.match(startPattern);
    if (!startMatch) continue;

    const startIdx = startMatch.index + startMatch[0].length;
    if (nextLabel) {
      const endPattern = new RegExp(`Set ${nextLabel}\\s*\\n`, 'i');
      const endMatch = rawText.slice(startIdx).match(endPattern);
      chunk = endMatch ? rawText.slice(startIdx, startIdx + endMatch.index) : rawText.slice(startIdx);
    } else {
      chunk = rawText.slice(startIdx);
    }

    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
    const headlines = [];
    const longHeadlines = [];
    const descriptions = [];

    for (const line of lines) {
      if (!line.includes('|')) continue;
      const pipeIdx = line.lastIndexOf('|');
      const text = line.slice(0, pipeIdx).trim();
      const pin = line.slice(pipeIdx + 1).trim();
      if (!text) continue;

      if (text.length <= 30 && headlines.length < 5) {
        headlines.push({ text, pin: pin || '0' });
      } else if (text.length <= 90 && longHeadlines.length < 1) {
        longHeadlines.push({ text, pin: pin || '0' });
      } else {
        descriptions.push({ text, pin: pin || '0' });
      }
    }

    sets.push({ label, headlines: headlines.slice(0, 5), longHeadlines: longHeadlines.slice(0, 1), descriptions: descriptions.slice(0, 5), isNew: true });
  }

  return sets;
}

router.post('/', async (req, res) => {
  const { taskId, numNewVariants = 1 } = req.body;

  if (!taskId) {
    return res.status(400).json({ error: 'Missing taskId' });
  }

  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured in Settings.' });
  }

  try {
    const task = db.prepare('SELECT output_json, brief_json, campaign_type FROM tasks WHERE id = ?').get(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    let output, brief;
    try {
      output = JSON.parse(task.output_json);
      brief = task.brief_json ? JSON.parse(task.brief_json) : {};
    } catch (e) {
      return res.status(400).json({ error: 'Invalid task data' });
    }

    const businessFocus = brief.business_focus || '';
    const campaignFocus = brief.campaign_focus || '';
    const landingPage = brief.landing_page || '';
    const keywords = brief.keywords || [];
    const campaignType = task.campaign_type || 'GOOGLE_CONNECT_SEARCH';

    // Build prompt for generating new complete sets
    const prompt = buildGenerateMoreSetsPrompt(
      numNewVariants,
      output.sets,
      businessFocus,
      campaignFocus,
      landingPage,
      keywords,
      campaignType
    );

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Parse new sets
    let newSets;
    if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
      newSets = parseAdSetsPMax(responseText, numNewVariants);
    } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
      newSets = parseAdSetsDisplay(responseText, numNewVariants);
    } else {
      newSets = parseAdSets(responseText, numNewVariants);
    }

    // Append to existing sets
    output.sets = [...output.sets, ...newSets];

    // Save updated output back to database
    db.prepare('UPDATE tasks SET output_json = ? WHERE id = ?').run(JSON.stringify(output), taskId);

    console.log(`[/api/generate/variations] Generated ${numNewVariants} new set(s)`);

    res.json({
      success: true,
      newSets: newSets,
      allSets: output.sets
    });
  } catch (e) {
    console.error('[/api/generate/variations] ERROR:', e.message);
    res.status(500).json({ error: `Generation failed: ${e.message}` });
  }
});

module.exports = router;
