const express = require('express');
const { protect } = require('../middleware/auth');
const { scanRateLimiter } = require('../middleware/rateLimiter');
const {
  submitScan,
  getScanHistory,
  getScanById,
  downloadReport,
} = require('../controllers/scanController');

const router = express.Router();

// Protected routes
router.post('/scan', protect, scanRateLimiter, submitScan);
router.get('/scan/history', protect, getScanHistory);
router.get('/scan/:id', protect, getScanById);
router.get('/report/:scanId', downloadReport); // Accessible for PDF report viewing/downloading

module.exports = router;
