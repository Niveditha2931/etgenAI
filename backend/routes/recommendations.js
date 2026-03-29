const express = require('express');
const router = express.Router();
const { getRecommendations, executeAction } = require('../controllers/recommendationController');

router.get('/', getRecommendations);
router.post('/execute', executeAction);

module.exports = router;
