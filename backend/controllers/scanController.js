const Scan = require('../models/Scan');
const { executeScanPipeline } = require('../services/agents/orchestrator');
const { generateScanPDF } = require('../services/pdfService');

// Fallback in-memory scan store
const mockScans = new Map();

const submitScan = async (req, res) => {
  try {
    const { input, inputType } = req.body;
    const userId = req.user.id;

    if (!input || !inputType) {
      return res.status(400).json({ error: 'Input and inputType (url | sms | email) are required' });
    }

    if (!['url', 'sms', 'email'].includes(inputType)) {
      return res.status(400).json({ error: 'Invalid inputType. Must be url, sms, or email.' });
    }

    const pipelineResult = await executeScanPipeline(userId, input, inputType);

    // Save in mock store if DB is absent
    if (pipelineResult.scan && pipelineResult.scan._id) {
      mockScans.set(String(pipelineResult.scan._id), pipelineResult.scan);
    }

    return res.status(200).json({
      message: pipelineResult.cached ? 'Cache hit returned instantly' : 'Scan pipeline executed successfully',
      cached: pipelineResult.cached,
      scan: pipelineResult.scan,
    });
  } catch (error) {
    console.error('Submit scan error:', error);
    return res.status(500).json({ error: 'Failed to process scan request' });
  }
};

const getScanHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let scans = [];
    let total = 0;

    try {
      scans = await Scan.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
      total = await Scan.countDocuments({ userId });
    } catch (dbErr) {
      const allUserScans = Array.from(mockScans.values())
        .filter(s => String(s.userId) === String(userId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      total = allUserScans.length;
      scans = allUserScans.slice(skip, skip + limit);
    }

    return res.status(200).json({
      scans,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    console.error('Get scan history error:', error);
    return res.status(500).json({ error: 'Failed to fetch scan history' });
  }
};

const getScanById = async (req, res) => {
  try {
    const { id } = req.params;
    let scan = null;

    try {
      scan = await Scan.findById(id);
    } catch (dbErr) {
      scan = mockScans.get(id);
    }

    if (!scan) {
      return res.status(404).json({ error: 'Scan record not found' });
    }

    return res.status(200).json({ scan });
  } catch (error) {
    console.error('Get scan detail error:', error);
    return res.status(500).json({ error: 'Failed to retrieve scan details' });
  }
};

const downloadReport = async (req, res) => {
  try {
    const { scanId } = req.params;
    let scan = null;

    try {
      scan = await Scan.findById(scanId);
    } catch (dbErr) {
      scan = mockScans.get(scanId);
    }

    if (!scan) {
      return res.status(404).json({ error: 'Scan record not found for PDF report generation' });
    }

    const pdfBuffer = await generateScanPDF(scan);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=PhishGuard_Report_${scanId}.pdf`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Generate PDF report error:', error);
    return res.status(500).json({ error: 'Failed to generate PDF security report' });
  }
};

module.exports = {
  submitScan,
  getScanHistory,
  getScanById,
  downloadReport,
};
