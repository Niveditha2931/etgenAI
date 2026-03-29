const express = require('express');
const router  = express.Router();
const { runPolicy, getPolicyStatus } = require('../controllers/policyController');

router.post('/run',    runPolicy);
router.get('/status',  getPolicyStatus);

module.exports = router;
