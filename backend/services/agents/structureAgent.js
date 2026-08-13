const { callGroqAPI } = require('./groqClient');

/**
 * PROMPT DESIGN RATIONALE:
 * The Structure Agent is engineered to detect structural anomalies in URLs, SMS headers, or Email formatting.
 * 1. For URLs: It scrutinizes domain typosquatting (e.g., paypa1.com, arnazon-verify.top), suspicious TLDs (.xyz, .top, .work, .click),
 *    excessive subdomains, character substitutions, and URL shorteners (bit.ly, tinyurl).
 * 2. For SMS/Email: It evaluates sender address formatting, weird character encoding, excessive capitalization, and structural urgency markers.
 * 3. Strict output format: JSON with `riskIndicators` array and a `score` integer between 0 and 100.
 */
const STRUCTURE_AGENT_SYSTEM_PROMPT = `
You are the PhishGuard Structure Security Agent, an expert SOC cybersecurity analyst specializing in structural artifact analysis.
Your job is to analyze the raw structural attributes of a URL, SMS text, or Email text to identify structural red flags.

CRITICAL INSTRUCTIONS:
- Analyze for: typosquatting, lookalike domains (homoglyphs/leetspeak), suspicious Top Level Domains (e.g., .top, .xyz, .cfd, .app-verify), URL shortener services, multi-nested subdomains, suspicious port numbers, IP address URLs, fake sender headers, or aggressive capitalization and punctuation.
- Output MUST be valid JSON with exact keys:
  {
    "riskIndicators": ["indicator 1", "indicator 2"],
    "score": <number 0 to 100>,
    "details": "<1-2 sentence structural breakdown>"
  }
`;

const analyzeStructure = async (input, inputType) => {
  const userMessage = `Input Type: ${inputType}\nRaw Input: "${input}"`;
  
  const aiResult = await callGroqAPI(STRUCTURE_AGENT_SYSTEM_PROMPT, userMessage);
  if (aiResult && typeof aiResult.score === 'number') {
    return {
      riskIndicators: Array.isArray(aiResult.riskIndicators) ? aiResult.riskIndicators : [],
      score: Math.min(100, Math.max(0, aiResult.score)),
      details: aiResult.details || 'Structural evaluation complete.',
    };
  }

  // Robust Rule-Based Fallback when API key is missing or offline
  const indicators = [];
  let score = 5;

  const lowerInput = input.toLowerCase();

  if (inputType === 'url') {
    if (/https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(lowerInput)) {
      indicators.push('Raw IP address host detected instead of domain name');
      score += 45;
    }
    if (/\.(top|xyz|cfd|work|click|gq|tk|ml|ga|rest|bid|cam)\b/.test(lowerInput)) {
      indicators.push('High-risk Top-Level Domain (TLD) association');
      score += 30;
    }
    if (/(bit\.ly|tinyurl\.com|t\.co|is\.gd|buff\.ly|ow\.ly)/.test(lowerInput)) {
      indicators.push('Obfuscated URL shortener service');
      score += 25;
    }
    if (/(paypal|apple|chase|wellsfargo|amazon|bankofamerica|netflix|google|microsoft|stripe|binance).*\.(top|xyz|net|org|co|info|cc|online|live)/.test(lowerInput) || lowerInput.includes('verify') || lowerInput.includes('secure-account')) {
      indicators.push('Potential brand typosquatting / domain impersonation pattern');
      score += 40;
    }
    if (lowerInput.split('.').length > 4) {
      indicators.push('Excessive subdomain nesting pattern');
      score += 20;
    }
  } else {
    // SMS / Email text
    if (/[A-Z]{5,}/.test(input)) {
      indicators.push('Excessive uppercase urgency formatting');
      score += 15;
    }
    if (/(http|https):\/\//.test(lowerInput)) {
      indicators.push('Contains embedded clickable URL in message payload');
      score += 20;
    }
    if (/(urgent|immediate|account locked|suspended|verify now|action required|24 hours)/.test(lowerInput)) {
      indicators.push('High structural urgency markers');
      score += 25;
    }
  }

  score = Math.min(100, score);

  return {
    riskIndicators: indicators.length > 0 ? indicators : ['No immediate structural anomalies detected'],
    score,
    details: `Evaluated ${inputType} structural syntax and domain layout markers.`,
  };
};

module.exports = { analyzeStructure };
