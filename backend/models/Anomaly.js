const mongoose = require('mongoose');

const anomalySchema = new mongoose.Schema(
  {
    type : {
      type     : String,
      required : true,
      enum     : ['duplicate_transaction', 'spending_spike', 'unused_subscription', 'budget_overrun', 'irregular_pattern'],
    },
    description        : { type: String, required: true },
    severity           : {
      type    : String,
      required: true,
      enum    : ['low', 'medium', 'high', 'critical'],
      default : 'medium',
    },
    relatedExpenseIds  : [{ type: mongoose.Schema.Types.ObjectId, ref: 'Expense' }],
    detectedAt         : { type: Date, default: Date.now },
    status             : { type: String, enum: ['active', 'resolved', 'ignored'], default: 'active' },
    estimatedLoss      : { type: Number, default: 0 },
    category           : { type: String, default: '' },
    vendor             : { type: String, default: '' },

    // ── SLA Monitoring fields ─────────────────────────────────────────────
    slaDeadline        : { type: Date },
    slaBreached        : { type: Boolean, default: false },
    daysOpen           : { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Anomaly', anomalySchema);
