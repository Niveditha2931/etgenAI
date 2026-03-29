const express = require('express');
const router  = express.Router();
const { getSLAAlerts, runSLACheck } = require('../controllers/slaController');

router.get('/alerts', getSLAAlerts);
router.post('/check', runSLACheck);

module.exports = router;
