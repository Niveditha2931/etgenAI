const express = require('express');
const router = express.Router();
const { uploadCSV, getExpenses } = require('../controllers/expenseController');

router.post('/', uploadCSV);
router.get('/', getExpenses);

module.exports = router;
