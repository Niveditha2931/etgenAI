/**
 * DataAgent — Handles CSV parsing and expense persistence.
 * Receives a file path, parses rows, validates fields, and saves to MongoDB.
 * Extensible: swap CSV parsing with API/webhook ingestion later.
 */
const fs = require('fs');
const csv = require('csv-parser');
const Expense = require('../models/Expense');
const auditAgent = require('./auditAgent');

const VALID_CATEGORIES = ['cloud', 'saas', 'payroll', 'travel', 'marketing', 'operations', 'hardware', 'other'];

/**
 * Parse and persist expenses from a CSV file.
 * Expected columns: amount, category, vendor, date, description
 * @param {string} filePath - Absolute path to uploaded CSV
 * @returns {object} { inserted, skipped, errors }
 */
const processCSV = async (filePath) => {
  return new Promise((resolve, reject) => {
    const rows = [];
    const errors = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('error', reject)
      .on('end', async () => {
        let inserted = 0;
        let skipped = 0;

        for (const row of rows) {
          try {
            const amount = parseFloat(row.amount);
            if (isNaN(amount) || amount <= 0) {
              errors.push(`Skipped row — invalid amount: ${JSON.stringify(row)}`);
              skipped++;
              continue;
            }

            const category = (row.category || '').toLowerCase().trim();
            const resolvedCategory = VALID_CATEGORIES.includes(category) ? category : 'other';

            await Expense.create({
              amount,
              category: resolvedCategory,
              vendor: (row.vendor || 'Unknown').trim(),
              date: row.date ? new Date(row.date) : new Date(),
              description: (row.description || '').trim(),
              source: 'csv',
            });
            inserted++;
          } catch (err) {
            errors.push(err.message);
            skipped++;
          }
        }

        // Log data ingestion to audit trail
        await auditAgent.log(
          'DataAgent',
          'CSV Processed',
          { file: filePath, totalRows: rows.length, inserted, skipped, errors },
          inserted > 0 ? 'success' : 'warning'
        );

        // Clean up uploaded file
        try { fs.unlinkSync(filePath); } catch (_) {}

        resolve({ inserted, skipped, errors });
      });
  });
};

/**
 * Insert expenses from a raw array (for programmatic use / API ingestion).
 */
const insertExpenses = async (expenseArray) => {
  const docs = await Expense.insertMany(expenseArray, { ordered: false });
  await auditAgent.log('DataAgent', 'Expenses Inserted via API', { count: docs.length }, 'success');
  return docs;
};

module.exports = { processCSV, insertExpenses };
