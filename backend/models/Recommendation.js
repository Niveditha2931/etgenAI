const mongoose = require('mongoose');

const recommendationSchema = new mongoose.Schema(
  {
    action           : { type: String, required: true },
    description      : { type: String, required: true },
    estimatedSavings : { type: Number, default: 0 },
    anomalyId        : { type: mongoose.Schema.Types.ObjectId, ref: 'Anomaly' },
    status           : {
      type    : String,
      enum    : ['pending', 'accepted', 'rejected', 'executed', 'failed'],
      default : 'pending',
    },
    priority         : { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    category         : { type: String, default: '' },
    vendor           : { type: String, default: '' },
    executedAt       : { type: Date },
    rejectedReason   : { type: String, default: '' },

    // ── PolicyAgent fields ────────────────────────────────────────────────
    policyDecision   : {
      type : String,
      enum : ['auto_executed', 'sent_for_approval', 'manual'],
    },
    policyReasoning  : { type: String, default: '' },

    // ── Execution tracking ────────────────────────────────────────────────
    retryCount       : { type: Number, default: 0 },
    outcome          : {
      type    : String,
      enum    : ['success', 'failed', 'pending'],
      default : 'pending',
    },

    // ── Smart Explanations (DecisionAgent) ────────────────────────────────
    explanation      : {
      whyItOccurred  : { type: String, default: '' },
      whatIfIgnored  : { type: String, default: '' },
      businessImpact : { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recommendation', recommendationSchema);
