const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    agent : {
      type     : String,
      required : true,
      enum     : ['DataAgent', 'AnomalyAgent', 'DecisionAgent', 'ExecutionAgent', 'AuditAgent', 'PolicyAgent', 'FailureAgent', 'SLAAgent', 'System'],
    },
    action      : { type: String, required: true },
    timestamp   : { type: Date, default: Date.now },
    details     : { type: mongoose.Schema.Types.Mixed, default: {} },
    severity    : {
      type    : String,
      enum    : ['info', 'warning', 'error', 'success'],
      default : 'info',
    },
    entityId    : { type: mongoose.Schema.Types.ObjectId },
    entityType  : { type: String, default: '' },

    // ── Enterprise Audit Upgrade ─────────────────────────────────────────
    reasoning   : { type: String, default: '' },
    beforeState : { type: mongoose.Schema.Types.Mixed, default: {} },
    afterState  : { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: false }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
