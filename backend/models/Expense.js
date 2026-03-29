const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true },
    category: {
      type: String,
      required: true,
      enum: ['cloud', 'saas', 'payroll', 'travel', 'marketing', 'operations', 'hardware', 'other'],
    },
    vendor: { type: String, required: true },
    date: { type: Date, required: true },
    description: { type: String, default: '' },
    source: { type: String, enum: ['manual', 'csv', 'api'], default: 'manual' },
    currency: { type: String, default: 'INR' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
