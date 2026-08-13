const { callGroqAPI } = require('./groqClient');

/**
 * PROMPT DESIGN RATIONALE:
 * The Verdict Agent acts as the Chief Security Officer (CSO) or Master Orchestrator in the multi-agent pipeline.
 * 1. Takes input from Structure Agent, Content Agent, and Reputation Agent.
 * 2. Weighs findings holistically to synthesize a unified risk score (0-100), appropriate verdict classification,
 *    and a concise 2-3 sentence plain-English summary explaining the decision to non-technical users.
 * 3. Verdict Categories:
 *    - 'safe' (score < 25)
 *    - 'suspicious' (score 25-59)
 *    - 'phishing' (score >= 60 on URL or Email)
 *    - 'smishing' (score >= 60 on SMS)
 * 4. Enforces JSON output schema.
 */
const VERDICT_AGENT_SYSTEM_PROMPT = `
You are the PhishGuard Verdict Agent, the lead AI Chief Information Security Officer synthesizing multi-agent security telemetry.
You will receive findings from three specialized agents: Structure Agent, Content Agent, and Reputation Agent.

CRITICAL INSTRUCTIONS:
- Analyze all agent scores and indicators.
- Produce a single final risk score (0 to 100).
- Categorize the verdict into EXACTLY ONE of: "safe", "suspicious", "phishing", "smishing".
  * If inputType is "sms" and risk score >= 60, verdict MUST be "smishing".
  * If inputType is "url" or "email" and risk score >= 60, verdict MUST be "phishing".
  * If risk score is 25 to 59, verdict MUST be "suspicious".
  * If risk score < 25, verdict MUST be "safe".
- Provide a clear, non-technical plain-English explanation (2 to 3 sentences max) summarizing why this verdict was issued and what action the user should take.
- Output MUST be valid JSON with exact keys:
  {
    "riskScore": <number 0 to 100>,
    "verdict": "<safe | suspicious | phishing | smishing>",
    "explanation": "<2-3 sentence summary>"
  }
`;

const synthesizeVerdict = async (input, inputType, structureRes, contentRes, reputationRes) => {
  const payload = {
    inputType,
    input,
    agents: {
      structure: structureRes,
      content: contentRes,
      reputation: reputationRes,
    },
  };

  const userMessage = `Telemetry Data for Synthesis:\n${JSON.stringify(payload, null, 2)}`;

  const aiResult = await callGroqAPI(VERDICT_AGENT_SYSTEM_PROMPT, userMessage);

  if (aiResult && typeof aiResult.riskScore === 'number' && aiResult.verdict && aiResult.explanation) {
    const validVerdicts = ['safe', 'suspicious', 'phishing', 'smishing'];
    let verdict = aiResult.verdict.toLowerCase();
    if (!validVerdicts.includes(verdict)) {
      verdict = inputType === 'sms' ? 'smishing' : 'phishing';
    }

    return {
      riskScore: Math.min(100, Math.max(0, aiResult.riskScore)),
      verdict,
      explanation: aiResult.explanation,
    };
  }

  // Fallback Synthesis Math & Logic
  // Weighted Average: Structure 35%, Content 40%, Reputation 25%
  const calcScore = Math.round(
    structureRes.score * 0.35 +
    contentRes.score * 0.40 +
    reputationRes.score * 0.25
  );

  const finalScore = Math.min(100, Math.max(0, calcScore));

  let finalVerdict = 'safe';
  if (finalScore >= 60) {
    finalVerdict = inputType === 'sms' ? 'smishing' : 'phishing';
  } else if (finalScore >= 25) {
    finalVerdict = 'suspicious';
  }

  let explanation = '';
  if (finalVerdict === 'phishing' || finalVerdict === 'smishing') {
    explanation = `High risk threat detected! This ${inputType.toUpperCase()} exhibits multiple malicious patterns including deceptive structure, suspicious messaging, and unsafe indicators. Do not click any links or share sensitive information.`;
  } else if (finalVerdict === 'suspicious') {
    explanation = `Caution advised. This ${inputType.toUpperCase()} contains minor anomalies such as urgency phrasing or non-standard formatting. Exercise caution before proceeding.`;
  } else {
    explanation = `This ${inputType.toUpperCase()} appears legitimate with low risk markers across all security checks. Standard security awareness is still recommended.`;
  }

  return {
    riskScore: finalScore,
    verdict: finalVerdict,
    explanation,
  };
};

module.exports = { synthesizeVerdict };
