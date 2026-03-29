/**
 * Anomaly Controller — Handles anomaly queries and full analysis pipeline trigger.
 */
const Anomaly = require('../models/Anomaly');
const anomalyAgent = require('../agents/anomalyAgent');
const auditAgent = require('../agents/auditAgent');

/**
 * GET /api/anomalies
 * Returns all anomalies, optionally filtered by severity or status.
 */
const getAnomalies = async (req, res) => {
  try {
    const { severity, status = 'active' } = req.query;
    const filter = {};
    if (severity) filter.severity = severity;
    if (status !== 'all') filter.status = status;

    const anomalies = await Anomaly.find(filter)
      .sort({ detectedAt: -1 })
      .populate('relatedExpenseIds', 'amount vendor date category')
      .lean();

    const totalLoss = anomalies.reduce((s, a) => s + (a.estimatedLoss || 0), 0);
    res.json({ success: true, data: anomalies, totalLoss, count: anomalies.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/run-analysis
 * Triggers the full AI pipeline: AnomalyAgent → DecisionAgent.
 * Returns newly detected anomalies and generated recommendations.
 */
const runAnalysis = async (req, res) => {
  try {
    await auditAgent.log('System', 'Analysis Pipeline Started', {}, 'info');

    const result = await anomalyAgent.runFullPipeline();

    await auditAgent.log(
      'System',
      'Analysis Pipeline Complete',
      result,
      'success'
    );

    res.json({
      success: true,
      message: 'Analysis complete',
      data: {
        anomalies: result.anomaliesDetected,
        recommendations: result.recommendationsGenerated,
        totalEstimatedSavings: result.totalEstimatedSavings,
        policy: result.policy,
        sla: result.sla,
      },
    });
  } catch (err) {
    await auditAgent.log('System', 'Analysis Pipeline Failed', { error: err.message }, 'error');
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAnomalies, runAnalysis };
