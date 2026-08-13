const express = require('express');
const { getPublicStats } = require('../controllers/statsController');

const router = express.Router();

// Public endpoint (no auth needed)
router.get('/stats/public', getPublicStats);

module.exports = router;
