const express = require('express');
const router = express.Router();
const { getAnomalies, runAnalysis } = require('../controllers/anomalyController');

router.get('/', getAnomalies);
router.post('/run-analysis', runAnalysis);

module.exports = router;
