const express = require('express');
const router = express.Router();
const { getRawCredentials } = require('./credentials');

// V1: Original Prompt (fallback)
function buildAdPromptV1({ businessFocus, campaignFocus, ctas, landingPage, keywords, numVariants, existingAds, campaignType, includeHeadlines = [], includeDescriptions = [], websiteVerbageLevel = 50 }) {
  const sets = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i)).join(', ');

  // Campaign-specific rules and formats
  let campaignTypeStr = 'Google Search Ad';
  let headlineCount = 15;
  let descriptionCount = 4;
  let headlineMaxChars = 30;
  let descriptionMaxChars = 90;
  let outputFormat = '';

  if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
    campaignTypeStr = 'Performance Max Ad';
    headlineCount = 15;
    descriptionCount = 5;
    headlineMaxChars = 30;
    descriptionMaxChars = 90;
    outputFormat = `Set A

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
[description]|0

Set B

[continue same pattern for each set...]`;
  } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
    campaignTypeStr = 'Responsive Display Ad';
    headlineCount = 5;
    descriptionCount = 5;
    headlineMaxChars = 30;
    descriptionMaxChars = 90;
    outputFormat = `Set A

[headline]|0
[headline]|0
[headline]|0
[headline]|0
[headline]|0

[long headline]|0

[description]|0
[description]|0
[description]|0
[description]|0
[description]|0

Set B

[continue same pattern for each set...]`;
  } else {
    // Default to Search
    headlineCount = 15;
    descriptionCount = 4;
    outputFormat = `Set A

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
[headline]|0

[description]|0
[description]|0
[description]|0
[description]|0

Set B

[continue same pattern for each set...]`;
  }

  const baseRules = `You are an expert Google Ads copywriter. Generate exactly ${numVariants} complete set${numVariants > 1 ? 's' : ''} of ${campaignTypeStr} copy (${sets}).

STRICT RULES:
- All text MUST be Title Case (capitalize every major word)
- Headlines: ${headlineMaxChars} characters MAXIMUM each — count every character including spaces
- Descriptions: ${descriptionMaxChars} characters MAXIMUM each — count every character including spaces
- Each set must have EXACTLY ${headlineCount} headlines, EXACTLY ${descriptionCount} descriptions
${includeHeadlines && includeHeadlines.length > 0 ? `- ALL of these must-have headlines MUST appear in EVERY set: ${includeHeadlines.join(', ')}` : ''}
${includeDescriptions && includeDescriptions.length > 0 ? `- ALL of these must-have descriptions MUST appear in EVERY set: ${includeDescriptions.join(', ')}` : ''}`;

  const campaignSpecificRules = campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX'
    ? `- For Performance Max: Include 5 "long headlines" that are 90 characters max (these are separate from the 15 regular headlines)
- Long headlines should be more descriptive versions of key selling points`
    : campaignType === 'GOOGLE_CONNECT_DISPLAY'
    ? `- For Responsive Display: Include 1 "long headline" that is 90 characters max (separate from the 5 regular headlines)
- Use the long headline for the main marketing message`
    : `- Include relevant keywords naturally in headlines and descriptions
- Include website/online verbiage (e.g., "Visit Our Website", "Learn More Online") to improve Quality Score`;

  return `${baseRules}
${campaignSpecificRules}
- Use action-oriented CTAs
- Vary the copy meaningfully between sets — do not repeat headlines across sets
- Do NOT include headlines or descriptions that exceed the character limit

OUTPUT FORMAT — follow this exactly with no extra text, headers, or explanation:
${outputFormat}

CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus: ${campaignFocus || 'Not specified'}
CTAs: ${ctas || 'Not specified'}
Landing Page: ${landingPage || 'Not specified'}
Keywords: ${Array.isArray(keywords) ? keywords.join(', ') : (keywords || 'Not specified')}
${existingAds ? `\nReference Ads (existing copy — use as style/context guide, do NOT copy verbatim):\n${existingAds}` : ''}`;
}

// Helper function to generate output format for all N sets dynamically
function generateOutputFormat(numVariants, campaignType) {
  const setLabels = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i));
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

// V2: Enhanced Prompt with stricter character limits and stronger constraints
function buildAdPromptV2({ businessFocus, campaignFocus, ctas, landingPage, keywords, numVariants, existingAds, campaignType, includeHeadlines = [], includeDescriptions = [], websiteVerbageLevel = 50 }) {
  const sets = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i)).join(', ');

  let campaignTypeStr = 'Google Search Ad';
  let headlineCount = 15;
  let descriptionCount = 4;
  let headlineMaxChars = 30;
  let descriptionMaxChars = 90;

  if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
    campaignTypeStr = 'Performance Max Ad';
    headlineCount = 15;
    descriptionCount = 5;
    headlineMaxChars = 30;
    descriptionMaxChars = 90;
  } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
    campaignTypeStr = 'Responsive Display Ad';
    headlineCount = 5;
    descriptionCount = 5;
    headlineMaxChars = 30;
    descriptionMaxChars = 90;
  } else {
    headlineCount = 15;
    descriptionCount = 4;
  }

  const outputFormat = generateOutputFormat(numVariants, campaignType);

  const websiteVerbageGuidance = websiteVerbageLevel < 33
    ? `MINIMAL WEBSITE VERBIAGE (${websiteVerbageLevel}%): Avoid "Visit Our Website", "Learn More Online", "Check Us Out" language. Focus on product benefits, features, and CTAs instead. Keep copy focused on the actual offering, not where to find information.`
    : websiteVerbageLevel < 67
    ? `MODERATE WEBSITE VERBIAGE (${websiteVerbageLevel}%): Include natural website/online language like "Visit Our Website", "Learn More Online", "Browse Online" 2-3 times across all copy. Use it to support the main product message, not replace it.`
    : `HEAVY WEBSITE VERBIAGE (${websiteVerbageLevel}%): Heavily use website/online language. Include phrases like "Explore Our Site", "Discover Online", "Visit Us", "Check Us Out", "Browse Online", "Shop Now" frequently throughout headlines and descriptions.`;

  const baseRules = `You are an expert Google Ads copywriter. Generate exactly ${numVariants} complete set${numVariants > 1 ? 's' : ''} of ${campaignTypeStr} copy (${sets}).

CRITICAL CHARACTER LIMIT RULES (V2 ENHANCED):
- Headlines: MAXIMUM ${headlineMaxChars} characters (count every character including spaces and punctuation)
- Descriptions: MAXIMUM ${descriptionMaxChars} characters (count every character including spaces and punctuation)
- VERIFY CHARACTER COUNT before output — do NOT generate text exceeding these limits
- Example CORRECT headline: "Fresh Tacos Daily"|0 (17 chars) ✓
- Example INCORRECT headline: "This Title Is Way Too Long"|0 (26 chars) ✗

MANDATORY REQUIREMENTS:
- All text MUST be Title Case (capitalize every major word)
- Each set must have EXACTLY ${headlineCount} headlines and EXACTLY ${descriptionCount} descriptions
${includeHeadlines && includeHeadlines.length > 0 ? `- FORCE-INCLUDE these headlines in EVERY set: ${includeHeadlines.join(', ')}` : ''}
${includeDescriptions && includeDescriptions.length > 0 ? `- FORCE-INCLUDE these descriptions in EVERY set: ${includeDescriptions.join(', ')}` : ''}
- Use action-oriented CTAs aligned with campaign goals`;

  const campaignSpecificRules = campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX'
    ? `- For Performance Max: Include 5 "long headlines" that are 90 characters max (separate from the 15 regular headlines)
- Long headlines should be more descriptive versions of key selling points`
    : campaignType === 'GOOGLE_CONNECT_DISPLAY'
    ? `- For Responsive Display: Include 1 "long headline" that is 90 characters max (separate from the 5 regular headlines)
- Use the long headline for the main marketing message`
    : `- Include relevant keywords naturally in headlines and descriptions`;

  const varietyRules = `HEADLINE VARIETY (CRITICAL FOR MULTIPLE SETS):
- Each set MUST be meaningfully different from other sets — do NOT repeat similar messages
- Use different angles: Set A (benefits) → Set B (features/social proof) → Set C (urgency/exclusivity)
- Every headline should be unique; avoid similar wording across sets
- Vary the structure and messaging angle in each set`;

  const prohibitedContent = `PROHIBITED CONTENT (V2 ENFORCEMENT):
- NEVER include: healthcare claims (prescription, drug, clinical, cure, treat, medical condition, therapy, disease, etc.)
- NEVER include: alcohol/spirits (alcohol, beer, wine, spirits, liquor, drinking, drunk, bar, etc.)
- NEVER include: gambling (gambling, casino, betting, poker, slots, lottery, sports betting, etc.)
- NEVER include: counterfeit language (counterfeit, fake, knockoff, replica, pirated)
- NEVER include: misleading/clickbait phrases (guaranteed results, only way, shocking, exposed, cure-all)
- If any of these appear in your output, PolicyChecker will flag them as ERRORS`;

  return `${baseRules}

${campaignSpecificRules}

${varietyRules}

${prohibitedContent}

WEBSITE VERBIAGE INTENSITY:
${websiteVerbageGuidance}

OUTPUT FORMAT — follow this exactly with no extra text, headers, or explanation:
${outputFormat}

CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus: ${campaignFocus || 'Not specified'}
CTAs: ${ctas || 'Not specified'}
Landing Page: ${landingPage || 'Not specified'}
Keywords: ${Array.isArray(keywords) ? keywords.join(', ') : (keywords || 'Not specified')}
${existingAds ? `\nReference Ads (existing copy — use as style/context guide, do NOT copy verbatim):\n${existingAds}` : ''}`;
}

function buildSitelinkPrompt({ businessFocus, campaignFocus, landingPage, count }) {
  return `You are an expert Google Ads copywriter. Generate ${count} sitelink assets for a Google Ads campaign.

STRICT RULES:
- All text MUST be Title Case
- Sitelink Title: 25 characters MAXIMUM
- Description Line 1: 24 characters MAXIMUM (25 minus the period we add)
- Description Line 2: 25 characters MAXIMUM
- Add a full stop (period) after Description Line 1, as Line 1 and Line 2 together form a complete sentence
- URL should be the landing page with a relevant path suffix (e.g., /contact, /services)
- Make each sitelink distinct and relevant

OUTPUT FORMAT — follow this exactly for each sitelink, separated by a blank line:
[Title]
[Description Line 1].
[Description Line 2]
[Full URL]

CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus: ${campaignFocus || 'Not specified'}
Landing Page: ${landingPage || 'https://example.com'}`;
}

function buildCalloutPrompt({ businessFocus, campaignFocus, count }) {
  return `Generate ${count} Google Ads callout assets.

STRICT RULES:
- All text MUST be Title Case
- Maximum 25 characters each
- Each callout on its own line
- Make them distinct selling points or features

OUTPUT: One callout per line, no numbering or extra formatting.

CONTEXT:
Business Focus: ${businessFocus || 'Not specified'}
Campaign Focus: ${campaignFocus || 'Not specified'}`;
}

router.post('/', async (req, res) => {
  const { credentialId } = req.body;
  const creds = getRawCredentials(credentialId);

  // Get global Gemini configuration
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key || process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    return res.status(400).json({ error: 'Gemini API key not configured. Go to Settings.' });
  }

  const {
    businessFocus, campaignFocus, ctas, landingPage, keywords,
    numVariants = 1, existingAds, includeSitelinks, includeCallouts,
    sitelinkCount = 4, calloutCount = 6, campaignType = 'GOOGLE_CONNECT_SEARCH',
    includeHeadlines = [], includeDescriptions = [], websiteVerbageLevel = 50,
  } = req.body;

  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    // Select prompt version based on credential setting
    const promptVersion = creds.gemini_prompt_version || 'v2';
    const buildAdPromptFn = promptVersion === 'v1' ? buildAdPromptV1 : buildAdPromptV2;

    // Generate ad copy with campaign-type awareness
    const adPrompt = buildAdPromptFn({ businessFocus, campaignFocus, ctas, landingPage, keywords, numVariants, existingAds, campaignType, includeHeadlines, includeDescriptions, websiteVerbageLevel });
    const adResult = await model.generateContent(adPrompt);
    const adText = adResult.response.text();

    // Use appropriate parser based on campaign type
    let parsedSets;
    if (campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX') {
      parsedSets = parseAdSetsPMax(adText, numVariants);
    } else if (campaignType === 'GOOGLE_CONNECT_DISPLAY') {
      parsedSets = parseAdSetsDisplay(adText, numVariants);
    } else {
      // Default to Search parser
      parsedSets = parseAdSets(adText, numVariants);
    }

    // Validate that all sets were parsed with descriptions
    const expectedMinDescriptions = campaignType === 'GOOGLE_CONNECT_DISPLAY' || campaignType === 'GOOGLE_CONNECT_PERFORMANCE_MAX' ? 5 : 4;
    const generatedCount = parsedSets.length;
    const hasIncompleteDescriptions = parsedSets.some(set => set.descriptions.length < expectedMinDescriptions);

    if (generatedCount < numVariants || hasIncompleteDescriptions) {
      console.warn(`[/api/generate] Incomplete generation: requested ${numVariants} sets, got ${generatedCount}. Some descriptions may be missing.`);
    }

    const output = { adCopyRaw: adText, sets: parsedSets };

    // Generate sitelinks if requested
    if (includeSitelinks) {
      const slPrompt = buildSitelinkPrompt({ businessFocus, campaignFocus, landingPage, count: sitelinkCount });
      const slResult = await model.generateContent(slPrompt);
      output.sitelinksRaw = slResult.response.text();
      output.sitelinks = parseSitelinks(slResult.response.text());
    }

    // Generate callouts if requested
    if (includeCallouts) {
      const coPrompt = buildCalloutPrompt({ businessFocus, campaignFocus, count: calloutCount });
      const coResult = await model.generateContent(coPrompt);
      output.calloutsRaw = coResult.response.text();
      output.callouts = parseCallouts(coResult.response.text());
    }

    res.json({ success: true, output });
  } catch (e) {
    console.error('Gemini error:', e.message);
    res.status(500).json({ error: `Generation failed: ${e.message}` });
  }
});

function parseAdSets(rawText, numVariants) {
  const sets = [];
  const setLabels = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i));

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

    sets.push({ label, headlines: headlines.slice(0, 15), descriptions: descriptions.slice(0, 4) });
  }

  return sets;
}

function parseSitelinks(rawText) {
  const sitelinks = [];
  const blocks = rawText.trim().split(/\n\s*\n/);
  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length >= 3) {
      sitelinks.push({
        title: lines[0],
        desc1: lines[1],
        desc2: lines[2],
        url: lines[3] || '',
      });
    }
  }
  return sitelinks;
}

function parseCallouts(rawText) {
  return rawText.split('\n').map(l => l.trim()).filter(l => l && !l.match(/^\d+\./));
}

// Performance Max parser: 15 headlines + 5 long headlines + 5 descriptions
function parseAdSetsPMax(rawText, numVariants) {
  const sets = [];
  const setLabels = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i));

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

      if (text.length <= 30) {
        headlines.push({ text, pin: pin || '0' });
      } else if (text.length <= 90) {
        // Could be long headline (labeled as such) or description
        // For PMax: treat 31-90 char text as long headlines first, then descriptions
        if (longHeadlines.length < 5) {
          longHeadlines.push({ text, pin: pin || '0' });
        } else {
          descriptions.push({ text, pin: pin || '0' });
        }
      }
    }

    sets.push({
      label,
      headlines: headlines.slice(0, 15),
      longHeadlines: longHeadlines.slice(0, 5),
      descriptions: descriptions.slice(0, 5),
    });
  }

  return sets;
}

// Responsive Display Ads parser: 5 headlines + 1 long headline + 5 descriptions
function parseAdSetsDisplay(rawText, numVariants) {
  const sets = [];
  const setLabels = Array.from({ length: numVariants }, (_, i) => String.fromCharCode(65 + i));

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

      if (text.length <= 30) {
        headlines.push({ text, pin: pin || '0' });
      } else if (text.length <= 90) {
        // 31-90 chars: prioritize as long headline first, then descriptions
        if (longHeadlines.length < 1) {
          longHeadlines.push({ text, pin: pin || '0' });
        } else {
          descriptions.push({ text, pin: pin || '0' });
        }
      }
    }

    sets.push({
      label,
      headlines: headlines.slice(0, 5),
      longHeadlines: longHeadlines.slice(0, 1),
      descriptions: descriptions.slice(0, 5),
    });
  }

  return sets;
}

module.exports = router;
