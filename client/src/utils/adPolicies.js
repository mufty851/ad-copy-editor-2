const PROHIBITED_KEYWORDS = ['counterfeit', 'fake', 'knockoff', 'pirated', 'replica'];

// Healthcare keywords that are ONLY prohibited when making specific claims
// These are actual prohibited medical claims per Google Ads Healthcare Policy
const PROHIBITED_HEALTHCARE_CLAIMS = [
  'cure', 'cures', 'treat', 'treats', 'treatment', 'prescription', 'prescribed',
  'medication', 'drug', 'antibiotic', 'insulin', 'vaccine',
  'clinical trial', 'diagnosis', 'diagnose',
  'remedy', 'remedies', 'pain relief', 'weight loss'
];

// These are used to identify healthcare context but aren't inherently prohibited
const HEALTHCARE_CONTEXT = [
  'therapy', 'supplement', 'vitamin', 'herbal', 'wellness', 'health', 'medical'
];
const FINANCIAL_KEYWORDS = [
  'loan', 'crypto', 'cryptocurrency', 'debt', 'investment', 'forex', 'trading', 'bitcoin',
  'stock', 'options', 'futures', 'credit card', 'mortgage', 'payday loan', 'mlm',
  'pyramid scheme', 'get rich quick', 'financial freedom'
];
const ALCOHOL_GAMBLING_KEYWORDS = [
  'alcohol', 'beer', 'wine', 'spirits', 'liquor', 'vodka', 'whiskey', 'rum', 'tequila',
  'drinking', 'drunk', 'intoxicated', 'happy hour', 'bar crawl',
  'gambling', 'casino', 'betting', 'poker', 'blackjack', 'slot machine', 'roulette',
  'sports betting', 'online gaming', 'lottery'
];
const CLICKBAIT_KEYWORDS = ['guaranteed', 'cure', 'only way', 'must see', 'shocking', 'exposed'];
const COMMON_MISSPELLINGS = {
  'recieve': 'receive',
  'occured': 'occurred',
  'seperate': 'separate',
  'wich': 'which',
  'untill': 'until',
  'neccessary': 'necessary',
  'wiht': 'with',
  'teh': 'the',
};

function createViolation(rule, message, severity = 'warning', locations = []) {
  return { rule, message, severity, locations };
}

export function checkHeadlineLength(text, location) {
  if (text.length > 30) {
    return [createViolation('Character Limit', `Headline exceeds 30 characters (${text.length} chars)`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkDescriptionLength(text, location) {
  if (text.length > 90) {
    return [createViolation('Character Limit', `Description exceeds 90 characters (${text.length} chars)`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkSitelinkLength(text, location) {
  if (text.length > 25) {
    return [createViolation('Character Limit', `Sitelink text exceeds 25 characters (${text.length} chars)`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkCalloutLength(text, location) {
  if (text.length > 25) {
    return [createViolation('Character Limit', `Callout exceeds 25 characters (${text.length} chars)`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkExcessivePunctuation(text, location) {
  const violations = [];

  if (/[!?]{2,}/.test(text)) {
    violations.push(createViolation('Excessive Punctuation', 'Multiple exclamation marks or question marks in sequence', 'error', [{ text, location }]));
  }

  return violations;
}

export function checkAllCaps(text, location) {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const allCapsWords = words.filter(w => /^[A-Z]+$/.test(w.replace(/[^A-Z]/g, '')));
  const allCapsRatio = words.length > 0 ? allCapsWords.length / words.length : 0;

  if (allCapsRatio > 0.5 && text.length > 5) {
    return [createViolation('All Caps', 'Headline uses excessive capitalization (>50% all-caps words)', 'warning', [{ text, location }])];
  }
  return [];
}

export function checkRepetition(text, location) {
  const words = text.toLowerCase().split(/\s+/);
  const wordCounts = {};

  for (const word of words) {
    const cleaned = word.replace(/[^a-z0-9]/g, '');
    if (cleaned.length > 2) {
      wordCounts[cleaned] = (wordCounts[cleaned] || 0) + 1;
    }
  }

  const repeated = Object.entries(wordCounts).find(([_, count]) => count >= 3);
  if (repeated) {
    return [createViolation('Word Repetition', `Word "${repeated[0]}" appears ${repeated[1]} times in single headline`, 'warning', [{ text, location }])];
  }
  return [];
}

export function checkPhoneNumbers(text, type, location) {
  const phoneRegex = /(?:\+?1[-.]?)?\(?([0-9]{3})\)?[-.]?([0-9]{3})[-.]?([0-9]{4})/;

  if (type === 'headline' || type === 'description' || type === 'longHeadline') {
    if (phoneRegex.test(text)) {
      return [createViolation('Phone Number Placement', 'Phone numbers not allowed in headlines/descriptions (use callouts only)', 'error', [{ text, location }])];
    }
  }
  return [];
}

export function checkProhibitedKeywords(text, location) {
  const lowerText = text.toLowerCase();
  const found = PROHIBITED_KEYWORDS.find(kw => lowerText.includes(kw));

  if (found) {
    return [createViolation('Prohibited Content', `Contains prohibited keyword: "${found}"`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkHealthcareTerms(text, location) {
  const lowerText = text.toLowerCase();

  // Check for prohibited medical claims
  const prohibitedClaim = PROHIBITED_HEALTHCARE_CLAIMS.find(kw => lowerText.includes(kw));
  if (prohibitedClaim) {
    return [createViolation(
      'Healthcare Policy Violation',
      `Medical claim "${prohibitedClaim}" violates Google Ads Healthcare Advertising Policy`,
      'error',
      [{ text, location }]
    )];
  }

  // No violation if no prohibited claims found
  return [];
}

export function checkFinancialTerms(text, location) {
  const lowerText = text.toLowerCase();
  const found = FINANCIAL_KEYWORDS.find(kw => lowerText.includes(kw));

  if (found) {
    return [createViolation('Restricted Content', `Financial product/service "${found}" requires special approval`, 'warning', [{ text, location }])];
  }
  return [];
}

export function checkAlcoholGambling(text, location) {
  const lowerText = text.toLowerCase();
  const found = ALCOHOL_GAMBLING_KEYWORDS.find(kw => lowerText.includes(kw));

  if (found) {
    return [createViolation('Prohibited Content', `Alcohol/gambling term "${found}" is prohibited`, 'error', [{ text, location }])];
  }
  return [];
}

export function checkClickbaitPatterns(text, location) {
  const lowerText = text.toLowerCase();
  const found = CLICKBAIT_KEYWORDS.find(kw => lowerText.includes(kw));

  if (found) {
    return [createViolation('Misrepresentation', `Potential clickbait pattern: "${found}"`, 'warning', [{ text, location }])];
  }
  return [];
}

export function checkGrammarSpelling(text, location) {
  const lowerText = text.toLowerCase();
  const violations = [];

  for (const [misspelling, correct] of Object.entries(COMMON_MISSPELLINGS)) {
    if (lowerText.includes(misspelling)) {
      violations.push(createViolation('Spelling', `"${misspelling}" → "${correct}"`, 'warning', [{ text, location }]));
    }
  }

  return violations;
}

function runChecks(text, type, location) {
  const allViolations = [];

  if (type === 'headline') {
    allViolations.push(...checkHeadlineLength(text, location));
    allViolations.push(...checkExcessivePunctuation(text, location));
    allViolations.push(...checkAllCaps(text, location));
    allViolations.push(...checkRepetition(text, location));
    allViolations.push(...checkPhoneNumbers(text, type, location));
    allViolations.push(...checkProhibitedKeywords(text, location));
    allViolations.push(...checkHealthcareTerms(text, location));
    allViolations.push(...checkFinancialTerms(text, location));
    allViolations.push(...checkAlcoholGambling(text, location));
    allViolations.push(...checkClickbaitPatterns(text, location));
    allViolations.push(...checkGrammarSpelling(text, location));
  } else if (type === 'longHeadline') {
    allViolations.push(...checkHeadlineLength(text, location));
    allViolations.push(...checkExcessivePunctuation(text, location));
    allViolations.push(...checkAllCaps(text, location));
    allViolations.push(...checkRepetition(text, location));
    allViolations.push(...checkProhibitedKeywords(text, location));
    allViolations.push(...checkHealthcareTerms(text, location));
    allViolations.push(...checkFinancialTerms(text, location));
    allViolations.push(...checkAlcoholGambling(text, location));
    allViolations.push(...checkClickbaitPatterns(text, location));
    allViolations.push(...checkGrammarSpelling(text, location));
  } else if (type === 'description') {
    allViolations.push(...checkDescriptionLength(text, location));
    allViolations.push(...checkExcessivePunctuation(text, location));
    allViolations.push(...checkPhoneNumbers(text, type, location));
    allViolations.push(...checkProhibitedKeywords(text, location));
    allViolations.push(...checkHealthcareTerms(text, location));
    allViolations.push(...checkFinancialTerms(text, location));
    allViolations.push(...checkAlcoholGambling(text, location));
    allViolations.push(...checkClickbaitPatterns(text, location));
    allViolations.push(...checkGrammarSpelling(text, location));
  } else if (type === 'sitelinkTitle' || type === 'sitelinkDesc' || type === 'callout') {
    allViolations.push(...checkSitelinkLength(text, location));
    allViolations.push(...checkExcessivePunctuation(text, location));
    allViolations.push(...checkPhoneNumbers(text, type, location));
  }

  return allViolations;
}

export function runPolicyCheck(sets, sitelinks = [], callouts = []) {
  const allViolations = [];

  sets.forEach((set, setIdx) => {
    set.headlines?.forEach((h, idx) => {
      const violations = runChecks(h.text, 'headline', { setIdx, itemIdx: idx, type: 'headline' });
      allViolations.push(...violations);
    });

    set.descriptions?.forEach((d, idx) => {
      const violations = runChecks(d.text, 'description', { setIdx, itemIdx: idx, type: 'description' });
      allViolations.push(...violations);
    });

    set.longHeadlines?.forEach((lh, idx) => {
      const violations = runChecks(lh.text, 'longHeadline', { setIdx, itemIdx: idx, type: 'longHeadline' });
      allViolations.push(...violations);
    });
  });

  sitelinks?.forEach((sl, idx) => {
    if (sl.title) {
      const violations = runChecks(sl.title, 'sitelinkTitle', { slIdx: idx, type: 'sitelinkTitle' });
      allViolations.push(...violations);
    }
    if (sl.desc1) {
      const violations = runChecks(sl.desc1, 'sitelinkDesc', { slIdx: idx, type: 'sitelinkDesc' });
      allViolations.push(...violations);
    }
    if (sl.desc2) {
      const violations = runChecks(sl.desc2, 'sitelinkDesc', { slIdx: idx, type: 'sitelinkDesc' });
      allViolations.push(...violations);
    }
  });

  callouts?.forEach((c, idx) => {
    if (c) {
      const violations = runChecks(c, 'callout', { coIdx: idx, type: 'callout' });
      allViolations.push(...violations);
    }
  });

  return {
    errors: allViolations.filter(v => v.severity === 'error'),
    warnings: allViolations.filter(v => v.severity === 'warning'),
    total: allViolations.length,
  };
}
