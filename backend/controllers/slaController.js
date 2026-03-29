/**
 * SLAController — SLA monitoring endpoints.
 */
const slaAgent = require('../agents/slaAgent');

/**
 * GET /api/sla/alerts
 * Returns breached and at-risk anomalies.
 */
const getSLAAlerts = async (req, res) => {
  try {
    const alerts = await slaAgent.getAlerts();
    res.json({
      success : true,
      data    : alerts,
      summary : {
        breachedCount : alerts.breached.length,
        atRiskCount   : alerts.atRisk.length,
        totalAlerts   : alerts.breached.length + alerts.atRisk.length,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/sla/check
 * Trigger a full SLA scan and update all anomaly documents.
 */
const runSLACheck = async (req, res) => {
  try {
    const result = await slaAgent.runSLACheck();
    res.json({
      success : true,
      message : `SLA check complete — ${result.breached.length} breached, ${result.atRisk.length} at risk`,
      data    : {
        breached : result.breached.length,
        atRisk   : result.atRisk.length,
        ok       : result.ok.length,
        total    : result.total,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getSLAAlerts, runSLACheck };
