const KnownThreat = require('../../models/KnownThreat');
const { callGroqAPI } = require('./groqClient');

/**
 * PROMPT DESIGN RATIONALE:
 * The Reputation Agent cross-references historical threat patterns, domain reputation flags, and known malicious indicators.
 * 1. Checks local threat intelligence DB for matching domains, keywords, or hashes.
 * 2. Prompts Groq for known brand misuse, scam campaigns, or high-risk domain patterns.
 * 3. Output Format: JSON containing `riskIndicators`, `score` (0-100), and `details`.
 */
const REPUTATION_AGENT_SYSTEM_PROMPT = `
You are the PhishGuard Reputation Security Agent, an intelligence engine cross-referencing known threat feeds, domain age indicators, and campaign histories.
Your task is to evaluate the threat reputation of the provided input.

CRITICAL INSTRUCTIONS:
- Evaluate whether this input matches known scam campaigns (e.g. USPS package tracking scam, Netflix payment failed campaign, Chase security alert scam, crypto wallet drainer).
- Output MUST be valid JSON with exact keys:
  {
    "riskIndicators": ["indicator 1", "indicator 2"],
    "score": <number 0 to 100>,
    "details": "<1-2 sentence threat intelligence summary>"
  }
`;

const analyzeReputation = async (input, inputType) => {
  const indicators = [];
  let dbScore = 0;

  // 1. Query local KnownThreat collection for fuzzy / domain match
  try {
    const cleanInput = input.trim().toLowerCase();
    const matches = await KnownThreat.find({
      $or: [
        { identifier: cleanInput },
        { identifier: { $regex: cleanInput.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), $options: 'i' } }
      ]
    }).limit(3);

    if (matches && matches.length > 0) {
      const match = matches[0];
      indicators.push(`Matched known threat intelligence record (${match.category}, reported ${match.confirmedCount} times)`);
      dbScore += 60;
    }
  } catch (err) {
    // Fallback silently if DB is in mock mode
  }

  // 2. Call AI Reputation Agent
  const userMessage = `Input Type: ${inputType}\nInput string: "${input}"`;
  const aiResult = await callGroqAPI(REPUTATION_AGENT_SYSTEM_PROMPT, userMessage);

  if (aiResult && typeof aiResult.score === 'number') {
    const combinedScore = Math.min(100, Math.max(aiResult.score, dbScore));
    const combinedIndicators = [
      ...indicators,
      ...(Array.isArray(aiResult.riskIndicators) ? aiResult.riskIndicators : [])
    ];
    return {
      riskIndicators: combinedIndicators.length > 0 ? combinedIndicators : ['No known bad reputation records'],
      score: combinedScore,
      details: aiResult.details || 'Threat intelligence reputation scan complete.',
    };
  }

  // Rule-based reputation fallback
  const lowerInput = input.toLowerCase();
  if (/(usps|dhl|fedex).*track/.test(lowerInput) && lowerInput.includes('http')) {
    indicators.push('Known active phishing campaign pattern: Fake Package Delivery');
    dbScore += 45;
  }
  if (/(apple|icloud).*account/.test(lowerInput) && /(verify|lock)/.test(lowerInput)) {
    indicators.push('Known active phishing campaign pattern: Apple ID Harvest');
    dbScore += 50;
  }
  if (/(crypto|wallet|metamask|trustwallet|seed phrase)/.test(lowerInput) && lowerInput.includes('http')) {
    indicators.push('Known active scam campaign: Web3 Wallet Drainer');
    dbScore += 55;
  }

  return {
    riskIndicators: indicators.length > 0 ? indicators : ['Clean reputation profile on initial threat database check'],
    score: Math.min(100, dbScore > 0 ? dbScore : 5),
    details: 'Reputation cross-reference check completed against local threat intelligence indices.',
  };
};

module.exports = { analyzeReputation };
