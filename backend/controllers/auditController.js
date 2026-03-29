/**
 * Audit Controller — Provides queryable access to the full audit trail.
 */
const AuditLog = require('../models/AuditLog');

/**
 * GET /api/audit
 * Returns audit logs in reverse chronological order.
 * Supports filtering by agent, severity, and pagination.
 */
const getAuditLogs = async (req, res) => {
  try {
    const { agent, severity, limit = 100, page = 1 } = req.query;
    const filter = {};
    if (agent) filter.agent = agent;
    if (severity) filter.severity = severity;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: logs,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAuditLogs };
