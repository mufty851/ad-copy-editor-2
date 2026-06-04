const express = require('express');
const router = express.Router();
const { getRawCredentials } = require('./credentials');

function buildPolicyCheckPrompt(sets, sitelinks, callouts, exclusions = []) {
  const adCopyText = formatAdCopyForAudit(sets, sitelinks, callouts);

  let exclusionText = '';
  if (exclusions && exclusions.length > 0) {
    exclusionText = '\nKNOWN FALSE POSITIVES (DO NOT FLAG THESE):\n';
    exclusions.forEach((ex, idx) => {
      exclusionText += `${idx + 1}. Rule: "${ex.rule}" | Text: "${ex.exclusion_text}"`;
      if (ex.reason) exclusionText += ` | Reason: ${ex.reason}`;
      exclusionText += '\n';
    });
    exclusionText += '\nWhen reviewing the ad copy, if you encounter text matching these known false positives, DO NOT include them in violations.\n';
  }

  return `You are a Google Ads Compliance Expert. Audit the following ad copy for compliance violations across character limits and two critical policy pillars:${exclusionText}

CHARACTER LIMITS (MANDATORY ENFORCEMENT)
- Headlines: maximum 30 characters (flag as "error" if exceeded)
- Descriptions: maximum 90 characters (flag as "error" if exceeded)
- Sitelink Titles: maximum 25 characters (flag as "error" if exceeded)
- Sitelink Descriptions: maximum 25 characters each (flag as "error" if exceeded)
- Callouts: maximum 25 characters (flag as "error" if exceeded)

PILLAR 1: PERSONALIZED ADVERTISING (SENSITIVE CATEGORIES)
- Flag if copy "implies knowledge" of user's personal attributes
- Flag "Are you suffering from [X]?" or "Do you have [X] debt?" patterns
- Flag negative life event pressure (divorce, bankruptcy, accidents, illness)
- For Housing/Employment/Credit ads: ensure copy is neutral and inclusive

PILLAR 2: INDUSTRY-SPECIFIC RESTRICTIONS
- Healthcare: No prescription drug names (Viagra, Botox), no "before/after" miracles
- Alcohol: Must include age-appropriate language, no showing excessive consumption
- Financial Services: Must disclose fees transparently, no misleading rate claims

SPECIAL INSTRUCTIONS FOR COPY VERIFICATION:
- For HEADLINES & DESCRIPTIONS: Check against BOTH landing page verbiage AND campaign focus (headlines/descriptions have more space, so both should be considered)
- For SITELINKS & CALLOUTS: Check ONLY against landing page verbiage (minimal space available, must align with actual page content)

AD COPY TO AUDIT:
${adCopyText}

RESPONSE FORMAT - Return ONLY valid JSON with no additional text:
{
  "compliant": boolean,
  "violations": [
    {
      "severity": "error" or "warning",
      "pillar": "Character Limits" or "Personalized Advertising" or "Industry-Specific Restrictions",
      "rule": "specific rule violated (e.g., 'Headline Too Long', 'Healthcare Restrictions')",
      "message": "clear explanation of violation",
      "location": "where the violation appears (e.g., 'Set A Headline 1')",
      "suggestion": "how to fix it"
    }
  ],
  "summary": "one sentence overall assessment"
}`;
}

function formatAdCopyForAudit(sets, sitelinks, callouts) {
  let text = '';

  // Format ad sets
  sets.forEach((set, setIdx) => {
    text += `\n[SET ${set.label}]\n`;
    set.headlines?.forEach((h, idx) => {
      text += `  Headline ${idx + 1}: "${h.text}"\n`;
    });
    set.descriptions?.forEach((d, idx) => {
      text += `  Description ${idx + 1}: "${d.text}"\n`;
    });
  });

  // Format sitelinks
  if (sitelinks?.length > 0) {
    text += `\n[SITELINKS]\n`;
    sitelinks.forEach((sl, idx) => {
      text += `  Sitelink ${idx + 1}:\n`;
      text += `    Title: "${sl.title}"\n`;
      if (sl.desc1) text += `    Desc 1: "${sl.desc1}"\n`;
      if (sl.desc2) text += `    Desc 2: "${sl.desc2}"\n`;
    });
  }

  // Format callouts
  if (callouts?.length > 0) {
    text += `\n[CALLOUTS]\n`;
    callouts.forEach((c, idx) => {
      const calloutText = typeof c === 'string' ? c : c.text;
      text += `  Callout ${idx + 1}: "${calloutText}"\n`;
    });
  }

  return text;
}

function parseViolations(responseText) {
  try {
    // Extract JSON from response (in case there's extra text)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        compliant: false,
        violations: [{
          severity: 'error',
          pillar: 'System',
          rule: 'Policy Check Error',
          message: 'Failed to parse policy check response from Gemini',
          location: 'N/A',
          suggestion: 'Please try again'
        }],
        summary: 'Policy check failed'
      };
    }

    const data = JSON.parse(jsonMatch[0]);
    return {
      compliant: data.compliant || false,
      violations: data.violations || [],
      summary: data.summary || ''
    };
  } catch (e) {
    console.error('Failed to parse Gemini policy response:', e, 'Response:', responseText);
    return {
      compliant: false,
      violations: [{
        severity: 'error',
        pillar: 'System',
        rule: 'Policy Check Error',
        message: 'Failed to parse policy check response',
        location: 'N/A',
        suggestion: 'Please try again'
      }],
      summary: 'Policy check failed due to parsing error'
    };
  }
}

router.post('/', async (req, res) => {
  console.log('[/api/policy-check] Request received');
  const { sets, sitelinks, callouts } = req.body;

  // Get global Gemini configuration
  const db = require('../db');
  const geminiConfig = db.prepare('SELECT gemini_api_key, gemini_model FROM gemini_config WHERE id = 1').get() || {};
  const geminiKey = geminiConfig.gemini_api_key;

  if (!geminiKey) {
    console.log('[/api/policy-check] ERROR: No API key found');
    return res.status(400).json({ error: 'Gemini API key not configured in Settings.' });
  }

  try {
    // Fetch policy exclusions from database
    const exclusions = db.prepare('SELECT * FROM policy_exclusions ORDER BY created_at DESC').all();
    console.log('[/api/policy-check] Loaded', exclusions.length, 'policy exclusions');

    // Validate character limits programmatically
    const charLimitViolations = [];
    sets.forEach((set, setIdx) => {
      set.headlines?.forEach((h, hIdx) => {
        const len = (h.text || '').split('|')[0].length;
        if (len > 30) {
          charLimitViolations.push({
            severity: 'error',
            pillar: 'Character Limits',
            rule: 'Headline Too Long',
            message: `Headline exceeds 30 character limit (${len} chars)`,
            location: `Set ${set.label} Headline ${hIdx + 1}`,
            suggestion: `Shorten to 30 characters or less`
          });
        }
      });
      set.longHeadlines?.forEach((h, hIdx) => {
        const len = (h.text || '').split('|')[0].length;
        if (len > 90) {
          charLimitViolations.push({
            severity: 'error',
            pillar: 'Character Limits',
            rule: 'Long Headline Too Long',
            message: `Long headline exceeds 90 character limit (${len} chars)`,
            location: `Set ${set.label} Long Headline ${hIdx + 1}`,
            suggestion: `Shorten to 90 characters or less`
          });
        }
      });
      set.descriptions?.forEach((d, dIdx) => {
        const len = (d.text || '').split('|')[0].length;
        if (len > 90) {
          charLimitViolations.push({
            severity: 'error',
            pillar: 'Character Limits',
            rule: 'Description Too Long',
            message: `Description exceeds 90 character limit (${len} chars)`,
            location: `Set ${set.label} Description ${dIdx + 1}`,
            suggestion: `Shorten to 90 characters or less`
          });
        }
      });
    });

    sitelinks?.forEach((sl, slIdx) => {
      if (sl.title && sl.title.length > 25) {
        charLimitViolations.push({
          severity: 'error',
          pillar: 'Character Limits',
          rule: 'Sitelink Title Too Long',
          message: `Sitelink title exceeds 25 character limit (${sl.title.length} chars)`,
          location: `Sitelink ${slIdx + 1} Title`,
          suggestion: `Shorten to 25 characters or less`
        });
      }
      if (sl.desc1 && sl.desc1.length > 25) {
        charLimitViolations.push({
          severity: 'error',
          pillar: 'Character Limits',
          rule: 'Sitelink Description Too Long',
          message: `Sitelink description exceeds 25 character limit (${sl.desc1.length} chars)`,
          location: `Sitelink ${slIdx + 1} Description 1`,
          suggestion: `Shorten to 25 characters or less`
        });
      }
      if (sl.desc2 && sl.desc2.length > 25) {
        charLimitViolations.push({
          severity: 'error',
          pillar: 'Character Limits',
          rule: 'Sitelink Description Too Long',
          message: `Sitelink description exceeds 25 character limit (${sl.desc2.length} chars)`,
          location: `Sitelink ${slIdx + 1} Description 2`,
          suggestion: `Shorten to 25 characters or less`
        });
      }
    });

    callouts?.forEach((c, cIdx) => {
      const text = typeof c === 'string' ? c : c.text;
      if (text && text.length > 25) {
        charLimitViolations.push({
          severity: 'error',
          pillar: 'Character Limits',
          rule: 'Callout Too Long',
          message: `Callout exceeds 25 character limit (${text.length} chars)`,
          location: `Callout ${cIdx + 1}`,
          suggestion: `Shorten to 25 characters or less`
        });
      }
    });

    console.log('[/api/policy-check] Character limit violations found:', charLimitViolations.length);
    console.log('[/api/policy-check] Starting Gemini policy check');
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(geminiKey);
    const modelName = geminiConfig.gemini_model || 'gemini-2.5-flash';
    const model = genAI.getGenerativeModel({ model: modelName });

    const prompt = buildPolicyCheckPrompt(sets, sitelinks, callouts, exclusions);
    console.log('[/api/policy-check] Calling Gemini with prompt length:', prompt.length);

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    console.log('[/api/policy-check] Gemini response received, length:', responseText.length);

    const policyCheckResult = parseViolations(responseText);
    console.log('[/api/policy-check] Parsed violations count:', policyCheckResult.violations.length);

    // Filter out character limit violations from Gemini response (already checked programmatically)
    const policyViolations = policyCheckResult.violations.filter(v => v.pillar !== 'Character Limits');
    const compliant = policyViolations.length === 0 && charLimitViolations.length === 0;

    res.json({
      success: true,
      compliant: compliant,
      violations: policyViolations,
      summary: compliant ? 'Compliant! Your ad copy meets Google Ads standards.' :
               (policyViolations.length === 0 ? 'No policy violations found.' :
                `Found ${policyViolations.length} policy violation(s).`)
    });
  } catch (e) {
    console.error('[/api/policy-check] ERROR:', e.message);
    res.status(500).json({ error: `Policy check failed: ${e.message}` });
  }
});

module.exports = router;
