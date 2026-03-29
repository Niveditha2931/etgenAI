/**
 * PolicyController — Autonomous decision engine endpoints.
 */
const policyAgent = require('../agents/policyAgent');
const auditAgent  = require('../agents/auditAgent');

/**
 * POST /api/policy/run
 * Triggers PolicyAgent on all pending recommendations.
 */
const runPolicy = async (req, res) => {
  try {
    await auditAgent.log('PolicyAgent', 'Manual Policy Run Triggered', {}, 'info');
    const result = await policyAgent.runPolicy();
    res.json({
      success : true,
      message : `Policy engine complete — ${result.autoExecuted.length} auto-executed, ${result.sentForApproval.length} sent for approval`,
      data    : {
        autoExecuted    : result.autoExecuted.length,
        sentForApproval : result.sentForApproval.length,
        errors          : result.errors,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/policy/status
 * Returns automation statistics.
 */
const getPolicyStatus = async (req, res) => {
  try {
    const status = await policyAgent.getPolicyStatus();
    res.json({ success: true, data: status });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { runPolicy, getPolicyStatus };
