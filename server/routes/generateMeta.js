const express = require('express');
const router = express.Router();
const https = require('https');
const http = require('http');

// ─── Landing page scraper ─────────────────────────────────────────────────────

function fetchUrl(url, redirectsLeft = 3) {
  return new Promise((resolve) => {
    try {
      const mod = url.startsWith('https') ? https : http;
      const req = mod.get(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AdCopyBot/1.0)' },
      }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          return resolve(fetchUrl(res.headers.location, redirectsLeft - 1));
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; if (body.length > 80000) res.destroy(); });
        res.on('end', () => resolve(body));
        res.on('error', () => resolve(''));
      });
      req.setTimeout(6000, () => { req.destroy(); resolve(''); });
      req.on('error', () => resolve(''));
    } catch {
      resolve('');
    }
  });
}

function extractText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<\/(p|div|h[1-6]|li|br|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, '')
    .replace(/[ \t]+/g, ' ')
    .split('\n').map(l => l.trim()).filter(l => l.length > 20).join('\n')
    .slice(0, 1800);
}

async function getLandingPageContext(url) {
  if (!url || !/^https?:\/\//i.test(url)) return '';
  try {
    const html = await fetchUrl(url);
    return extractText(html);
  } catch {
    return '';
  }
}

// ─── Output format builder ────────────────────────────────────────────────────

function buildOutputFormat(numVariants, adFormat, cta, cardsPerCarousel, startIndex) {
  const labels = Array.from({ length: numVariants }, (_, i) =>
    String.fromCharCode(65 + startIndex + i)
  );

  if (adFormat === 'META_CAROUSEL') {
    const cardBlock = Array.from({ length: cardsPerCarousel }, (_, i) =>
      `Card ${i + 1}:\nHeadline: [card headline, max 40 chars]\nDescription: [card description, max 20 chars]`
    ).join('\n\n');

    return labels
      .map(l => `Variant ${l}\n\nPrimary Text: [body copy, max 125 chars]\nCTA: ${cta}\n\n${cardBlock}`)
      .join('\n\n');
  }

  if (adFormat === 'META_STORY') {
    return labels
      .map(l => `Variant ${l}\n\nPrimary Text: [punchy overlay text, max 125 chars]\nHeadline: [bold bottom text, max 40 chars]\nCTA: ${cta}`)
      .join('\n\n');
  }

  // Default: Single Image / Video
  return labels
    .map(l => `Variant ${l}\n\nPrimary Text: [body copy, max 125 chars]\nHeadline: [headline, max 40 chars]\nDescription: [link description, max 30 chars]\nCTA: ${cta}`)
    .join('\n\n');
}

// ─── Prompt builders ──────────────────────────────────────────────────────────

function buildMetaPrompt({ businessFocus, campaignFocus, audience, objective, tone, cta, numVariants, adFormat, cardsPerCarousel = 3, existingGoogleCopy, landingPageContext, landingPage, startIndex = 0 }) {
  const resolvedCta = cta || 'Learn More';
  const formatLabel = adFormat === 'META_CAROUSEL' ? 'Carousel' : adFormat === 'META_STORY' ? 'Story / Reels' : 'Single Image / Video';
  const outputFormat = buildOutputFormat(numVariants, adFormat, resolvedCta, cardsPerCarousel, startIndex);

  const charLimits = adFormat === 'META_CAROUSEL'
    ? `- Primary Text: 125 characters MAX (shared above carousel)
- Card Headline: 40 characters MAX (per card)
- Card Description: 20 characters MAX (per card — keep very short)`
    : adFormat === 'META_STORY'
    ? `- Primary Text: 125 characters MAX (overlay text — aim for under 80 for legibility)
- Headline: 40 characters MAX (bold bottom text)`
    : `- Primary Text: 125 characters MAX (body copy above the image)
- Headline: 40 characters MAX (bold text below image)
- Description: 30 characters MAX (optional line below headline)`;

  const styleGuide = adFormat === 'META_CAROUSEL'
    ? `- Primary Text sets up the story — the cards each showcase a distinct product, feature, or step
- Cards should feel like a natural progression, not disconnected items
- Use Title Case for card headlines
- Use sentence case for Primary Text (not ALL CAPS, not Title Case)`
    : adFormat === 'META_STORY'
    ? `- Think "billboard at 60mph" — message must land in 1–2 seconds
- Short, punchy, high-energy; use strong verbs and emotional triggers
- Sentence case throughout
- Primary Text is a hook; Headline reinforces the action`
    : `- Open Primary Text with a hook: question, bold statement, or relatable problem
- Primary Text is conversational body copy — NOT headline-style
- Use sentence case for Primary Text, Title Case for Headline
- Vary the angle significantly between variants (emotional / logical / urgency / social proof)`;

  const adaptSection = existingGoogleCopy
    ? `\nREFERENCE GOOGLE AD COPY (adapt and rewrite for Meta — do NOT copy verbatim, use as inspiration for messaging angles):\n${existingGoogleCopy}\n`
    : '';

  return `You are an expert Meta (Facebook/Instagram) Ads copywriter. Generate exactly ${numVariants} variant${numVariants > 1 ? 's' : ''} of ${formatLabel} ad copy.

CHARACTER LIMITS — strictly enforced (count every character including spaces):
${charLimits}

WRITING STYLE:
${styleGuide}

GENERAL RULES:
- Each variant must be meaningfully different — different emotional angle, hook, or proof point
- Never repeat the same opening line across variants
- Match tone to the objective and audience
- CTA must be exactly: ${resolvedCta}
${existingGoogleCopy ? '- Adapt the Google copy into Meta conversational style — do NOT just paste Google headlines' : ''}

CAMPAIGN CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus / Offer: ${campaignFocus || 'Not specified'}
Target Audience: ${audience || 'General audience'}
Campaign Objective: ${objective || 'Traffic'}
Tone: ${tone || 'Professional'}
${landingPage ? `Landing Page URL: ${landingPage}` : ''}
${adaptSection}${landingPageContext ? `\nLANDING PAGE CONTENT (extract key messaging, value propositions, and phrases from this page to inspire authentic ad copy — do NOT copy verbatim):\n${landingPageContext}\n` : ''}
OUTPUT FORMAT — follow exactly, no extra text, headers, or explanation:

${outputFormat}`;
}

// ─── Parsers ──────────────────────────────────────────────────────────────────

function parseVariantChunks(rawText, numVariants, startIndex) {
  const labels = Array.from({ length: numVariants }, (_, i) =>
    String.fromCharCode(65 + startIndex + i)
  );
  const chunks = [];

  for (let i = 0; i < labels.length; i++) {
    const label = labels[i];
    const nextLabel = labels[i + 1];
    const startRe = new RegExp(`Variant\\s+${label}\\s*\\n`, 'i');
    const startMatch = rawText.match(startRe);
    if (!startMatch) continue;

    const from = startMatch.index + startMatch[0].length;
    let chunk;
    if (nextLabel) {
      const endRe = new RegExp(`Variant\\s+${nextLabel}\\s*\\n`, 'i');
      const endMatch = rawText.slice(from).match(endRe);
      chunk = endMatch ? rawText.slice(from, from + endMatch.index) : rawText.slice(from);
    } else {
      chunk = rawText.slice(from);
    }
    chunks.push({ label, chunk });
  }
  return chunks;
}

function parseLine(chunk, prefix) {
  const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.toLowerCase().startsWith(prefix.toLowerCase() + ':')) {
      return line.slice(prefix.length + 1).trim();
    }
  }
  return '';
}

function parseSingleImage(rawText, numVariants, startIndex) {
  return parseVariantChunks(rawText, numVariants, startIndex).map(({ label, chunk }) => ({
    label,
    primaryText: parseLine(chunk, 'Primary Text'),
    headline: parseLine(chunk, 'Headline'),
    description: parseLine(chunk, 'Description'),
    cta: parseLine(chunk, 'CTA') || 'Learn More',
  }));
}

function parseStory(rawText, numVariants, startIndex) {
  return parseVariantChunks(rawText, numVariants, startIndex).map(({ label, chunk }) => ({
    label,
    primaryText: parseLine(chunk, 'Primary Text'),
    headline: parseLine(chunk, 'Headline'),
    cta: parseLine(chunk, 'CTA') || 'Learn More',
  }));
}

function parseCarousel(rawText, numVariants, cardsPerCarousel, startIndex) {
  return parseVariantChunks(rawText, numVariants, startIndex).map(({ label, chunk }) => {
    const variant = {
      label,
      primaryText: parseLine(chunk, 'Primary Text'),
      cta: parseLine(chunk, 'CTA') || 'Learn More',
      cards: [],
    };

    // Parse cards
    const cardBlocks = chunk.split(/Card\s+\d+:/i).slice(1);
    for (const block of cardBlocks.slice(0, cardsPerCarousel)) {
      variant.cards.push({
        headline: parseLine(block, 'Headline'),
        description: parseLine(block, 'Description'),
      });
    }

    return variant;
  });
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/generate/meta — initial generation
router.post('/', async (req, res) => {
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key || process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured. Go to Settings.' });
  }

  const {
    businessFocus, campaignFocus, audience, objective, tone, cta,
    numVariants = 1, adFormat = 'META_SINGLE_IMAGE', cardsPerCarousel = 3,
    existingGoogleCopy, landingPage,
  } = req.body;

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    // Fetch landing page content to ground the prompt in real page copy
    const landingPageContext = await getLandingPageContext(landingPage);

    const prompt = buildMetaPrompt({
      businessFocus, campaignFocus, audience, objective, tone, cta,
      numVariants, adFormat, cardsPerCarousel, existingGoogleCopy,
      landingPage, landingPageContext, startIndex: 0,
    });

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();

    let sets;
    if (adFormat === 'META_CAROUSEL') {
      sets = parseCarousel(rawText, numVariants, cardsPerCarousel, 0);
    } else if (adFormat === 'META_STORY') {
      sets = parseStory(rawText, numVariants, 0);
    } else {
      sets = parseSingleImage(rawText, numVariants, 0);
    }

    res.json({
      success: true,
      output: { platform: 'meta', adFormat, rawText, sets },
    });
  } catch (e) {
    console.error('Meta generation error:', e.message);
    res.status(500).json({ error: `Generation failed: ${e.message}` });
  }
});

// POST /api/generate/meta/more — generate additional variants for an existing task
router.post('/more', async (req, res) => {
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key || process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured. Go to Settings.' });
  }

  const {
    taskId, numMore = 1,
  } = req.body;

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const brief = task.brief_json ? JSON.parse(task.brief_json) : {};
  const existingOutput = task.output_json ? JSON.parse(task.output_json) : {};
  const existingCount = (existingOutput.sets || []).length;
  const adFormat = task.campaign_type || 'META_SINGLE_IMAGE';
  const cardsPerCarousel = brief.cardsPerCarousel || 3;

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    // Re-fetch landing page for fresh context (non-blocking failure is fine)
    const landingPageContext = await getLandingPageContext(brief.landingPage);

    const prompt = buildMetaPrompt({
      businessFocus: brief.businessFocus || brief.business_focus,
      campaignFocus: brief.campaignFocus || brief.campaign_focus,
      audience: brief.audience,
      objective: brief.objective,
      tone: brief.tone,
      cta: brief.cta,
      numVariants: numMore,
      adFormat,
      cardsPerCarousel,
      landingPage: brief.landingPage,
      landingPageContext,
      startIndex: existingCount,
    });

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();

    let newSets;
    if (adFormat === 'META_CAROUSEL') {
      newSets = parseCarousel(rawText, numMore, cardsPerCarousel, existingCount);
    } else if (adFormat === 'META_STORY') {
      newSets = parseStory(rawText, numMore, existingCount);
    } else {
      newSets = parseSingleImage(rawText, numMore, existingCount);
    }

    // Mark new sets
    newSets = newSets.map(s => ({ ...s, isNew: true }));

    // Merge into existing output
    const mergedSets = [...(existingOutput.sets || []), ...newSets];
    const mergedOutput = { ...existingOutput, sets: mergedSets, rawText: (existingOutput.rawText || '') + '\n\n' + rawText };

    db.prepare('UPDATE tasks SET output_json = ? WHERE id = ?').run(JSON.stringify(mergedOutput), taskId);

    res.json({ success: true, newSets, allSets: mergedSets });
  } catch (e) {
    console.error('Meta more-generation error:', e.message);
    res.status(500).json({ error: `Generation failed: ${e.message}` });
  }
});

module.exports = router;
