const KnownThreat = require('../../models/KnownThreat');
const Scan = require('../../models/Scan');
const { analyzeStructure } = require('./structureAgent');
const { analyzeContent } = require('./contentAgent');
const { analyzeReputation } = require('./reputationAgent');
const { synthesizeVerdict } = require('./verdictAgent');

// Fallback in-memory cache if DB is offline
const memoryKnownThreats = new Map();

/**
 * Normalizes input string to extract a clean identifier for threat caching.
 */
const getIdentifier = (input) => {
  try {
    let text = input.trim().toLowerCase();
    if (text.startsWith('http://') || text.startsWith('https://')) {
      const urlObj = new URL(text);
      return urlObj.hostname;
    }
    return text.slice(0, 150);
  } catch (e) {
    return input.trim().toLowerCase().slice(0, 150);
  }
};

const executeScanPipeline = async (userId, input, inputType) => {
  const identifier = getIdentifier(input);

  // Step 1: Check KnownThreat Collection for Cache Hit
  let cachedThreat = null;
  try {
    cachedThreat = await KnownThreat.findOne({ identifier });
  } catch (err) {
    cachedThreat = memoryKnownThreats.get(identifier);
  }

  if (cachedThreat) {
    console.log(`[Scan Pipeline] CACHE HIT for identifier: "${identifier}". Bypassing AI pipeline.`);

    const cachedVerdict = cachedThreat.category === 'suspicious' ? 'suspicious' : (inputType === 'sms' ? 'smishing' : 'phishing');
    const cachedRiskScore = 90;

    const agentResults = {
      structure: {
        riskIndicators: ['Identifier previously indexed in KnownThreat intelligence DB'],
        score: 90,
        details: 'Cache hit from Threat Intelligence Registry.',
      },
      content: {
        riskIndicators: ['High probability threat matched historical campaign database'],
        score: 90,
        details: 'Cached malicious content pattern match.',
      },
      reputation: {
        riskIndicators: [`Confirmed malicious count: ${cachedThreat.confirmedCount}`],
        score: 95,
        details: `Reported ${cachedThreat.confirmedCount} times since ${new Date(cachedThreat.firstSeen).toLocaleDateString()}.`,
      },
    };

    const explanation = `Cached Threat Hit: This ${inputType.toUpperCase()} matches a known malicious entity (${cachedThreat.category}) previously flagged and validated in our global threat database.`;

    // Create Scan document
    let scanDoc = null;
    try {
      scanDoc = await Scan.create({
        userId,
        input,
        inputType,
        agentResults,
        riskScore: cachedRiskScore,
        verdict: cachedVerdict,
        explanation,
      });
    } catch (saveErr) {
      scanDoc = {
        _id: 'scan_' + Date.now(),
        userId,
        input,
        inputType,
        agentResults,
        riskScore: cachedRiskScore,
        verdict: cachedVerdict,
        explanation,
        createdAt: new Date(),
      };
    }

    // Update lastSeen and confirmedCount
    try {
      await KnownThreat.updateOne(
        { identifier },
        { $inc: { confirmedCount: 1 }, $set: { lastSeen: new Date() } }
      );
    } catch (e) {
      cachedThreat.confirmedCount += 1;
      cachedThreat.lastSeen = new Date();
    }

    return {
      cached: true,
      scan: scanDoc,
    };
  }

  // Step 2: Cache Miss — Run 3 Agents IN PARALLEL using Promise.all
  console.log(`[Scan Pipeline] CACHE MISS for identifier: "${identifier}". Launching 3 Agents in parallel...`);

  const [structureRes, contentRes, reputationRes] = await Promise.all([
    analyzeStructure(input, inputType),
    analyzeContent(input, inputType),
    analyzeReputation(input, inputType),
  ]);

  // Step 3: Run 4th Verdict Agent to Synthesize Outputs
  console.log(`[Scan Pipeline] Synthesizing final verdict with Verdict Agent...`);
  const verdictRes = await synthesizeVerdict(
    input,
    inputType,
    structureRes,
    contentRes,
    reputationRes
  );

  const agentResults = {
    structure: structureRes,
    content: contentRes,
    reputation: reputationRes,
  };

  // Step 4: Save Scan Document
  let newScan = null;
  try {
    newScan = await Scan.create({
      userId,
      input,
      inputType,
      agentResults,
      riskScore: verdictRes.riskScore,
      verdict: verdictRes.verdict,
      explanation: verdictRes.explanation,
    });
  } catch (err) {
    newScan = {
      _id: 'scan_' + Date.now(),
      userId,
      input,
      inputType,
      agentResults,
      riskScore: verdictRes.riskScore,
      verdict: verdictRes.verdict,
      explanation: verdictRes.explanation,
      createdAt: new Date(),
    };
  }

  // Step 5: Upsert into KnownThreat if riskScore > 70
  if (verdictRes.riskScore > 70) {
    const category = verdictRes.verdict === 'suspicious' ? 'suspicious' : (inputType === 'sms' ? 'smishing' : 'phishing');

    try {
      await KnownThreat.findOneAndUpdate(
        { identifier },
        {
          $inc: { confirmedCount: 1 },
          $set: {
            category,
            lastSeen: new Date(),
            sampleExplanation: verdictRes.explanation,
          },
          $setOnInsert: { firstSeen: new Date() },
        },
        { upsert: true, new: true }
      );
      console.log(`[Scan Pipeline] High risk scan (${verdictRes.riskScore}) upserted into KnownThreat DB.`);
    } catch (upsertErr) {
      memoryKnownThreats.set(identifier, {
        identifier,
        category,
        confirmedCount: 1,
        firstSeen: new Date(),
        lastSeen: new Date(),
        sampleExplanation: verdictRes.explanation,
      });
    }
  }

  return {
    cached: false,
    scan: newScan,
  };
};

module.exports = { executeScanPipeline, getIdentifier };
