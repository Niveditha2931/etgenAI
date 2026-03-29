const express = require('express');
const router  = express.Router();
const { getSavingsSummary, getROIGraphData } = require('../controllers/savingsController');

router.get('/summary',   getSavingsSummary);
router.get('/roi-graph', getROIGraphData);

module.exports = router;
