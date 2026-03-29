/**
 * Expense Controller — Handles CSV upload and expense queries.
 */
const multer = require('multer');
const path = require('path');
const Expense = require('../models/Expense');
const dataAgent = require('../agents/dataAgent');

// Multer config — store uploads in /uploads directory
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../uploads'),
  filename: (req, file, cb) => cb(null, `expenses-${Date.now()}.csv`),
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

/**
 * POST /api/upload
 * Upload a CSV file; DataAgent parses and stores expenses.
 */
const uploadCSV = [
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
      const result = await dataAgent.processCSV(req.file.path);
      res.json({ success: true, message: 'CSV processed successfully', data: result });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
];

/**
 * GET /api/expenses
 * Retrieve all expenses with optional filters.
 */
const getExpenses = async (req, res) => {
  try {
    const { category, vendor, limit = 100 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (vendor) filter.vendor = new RegExp(vendor, 'i');

    const expenses = await Expense.find(filter)
      .sort({ date: -1 })
      .limit(parseInt(limit))
      .lean();

    const total = expenses.reduce((s, e) => s + e.amount, 0);
    res.json({ success: true, data: expenses, total, count: expenses.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { uploadCSV, getExpenses };
