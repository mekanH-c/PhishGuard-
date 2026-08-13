const { callGroqAPI } = require('./groqClient');

/**
 * PROMPT DESIGN RATIONALE:
 * The Content Agent focuses on the semantic, psycholinguistic, and social engineering context of the submission.
 * 1. Social Engineering Hooks: Artificial panic/urgency ("account will be terminated in 1 hour"), prize/refund bait ("You won $1000", "Tax refund ready"), credential harvesting ("Enter SSN/Password to unlock").
 * 2. Impersonation: Fraudulent representation of trusted financial institutions, tax authorities (IRS, HMRC), or tech giants (Apple, Google, Microsoft).
 * 3. Output Format: Structured JSON returning `riskIndicators`, `score` (0-100), and `details`.
 */
const CONTENT_AGENT_SYSTEM_PROMPT = `
You are the PhishGuard Content Security Agent, an expert in social engineering tactics, NLP threat analysis, and deception detection.
Your job is to analyze text messages, email text, or URL context strings for psychological deception tactics.

CRITICAL INSTRUCTIONS:
- Look for:
  - Psychological pressure & artificial panic (e.g., immediate account suspension, legal action).
  - Financial bait & rewards (lottery, unexpected refund, free crypto, package delivery issues).
  - Credential harvesting requests (prompting to re-verify password, PIN, SSN, or billing info).
  - Authority impersonation (pretending to be Bank of America, Amazon Support, IRS, FedEx, USPS).
- Output MUST be valid JSON with exact keys:
  {
    "riskIndicators": ["indicator 1", "indicator 2"],
    "score": <number 0 to 100>,
    "details": "<1-2 sentence semantic threat summary>"
  }
`;

const analyzeContent = async (input, inputType) => {
  const userMessage = `Input Type: ${inputType}\nContent Payload: "${input}"`;

  const aiResult = await callGroqAPI(CONTENT_AGENT_SYSTEM_PROMPT, userMessage);
  if (aiResult && typeof aiResult.score === 'number') {
    return {
      riskIndicators: Array.isArray(aiResult.riskIndicators) ? aiResult.riskIndicators : [],
      score: Math.min(100, Math.max(0, aiResult.score)),
      details: aiResult.details || 'Content semantic evaluation complete.',
    };
  }

  // Rule-based heuristic fallback
  const indicators = [];
  let score = 10;
  const lowerInput = input.toLowerCase();

  if (/(suspend|lock|freeze|disable|deactivate|terminate|block)/.test(lowerInput)) {
    indicators.push('Account coercion & panic tactic detected');
    score += 30;
  }
  if (/(refund|won|prize|claim|\$|gift card|bonus|reward|payout)/.test(lowerInput)) {
    indicators.push('Financial reward / bait vector detected');
    score += 35;
  }
  if (/(ssn|social security|pin|passcode|credit card|cvv|billing details)/.test(lowerInput)) {
    indicators.push('Direct credential or PII harvesting request');
    score += 40;
  }
  if (/(chase|wells fargo|usps|fedex|dhl|irs|netflix|apple id|paypal|amazon support)/.test(lowerInput)) {
    indicators.push('Institutional brand impersonation marker');
    score += 25;
  }
  if (/(click here|verify immediately|login now|update now|resolve issue)/.test(lowerInput)) {
    indicators.push('Call-to-action urging immediate unsafe user click');
    score += 20;
  }

  score = Math.min(100, score);

  return {
    riskIndicators: indicators.length > 0 ? indicators : ['No social engineering flags detected in message body'],
    score,
    details: `Evaluated semantic content for social engineering, brand bait, and panic tactics.`,
  };
};

module.exports = { analyzeContent };
