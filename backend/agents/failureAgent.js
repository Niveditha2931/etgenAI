/**
 * FailureAgent — Self-Healing / Failure Handler.
 *
 * Detects recommendations that have failed execution (status: 'failed')
 * and generates an alternative corrective action suggestion.
 * Also used by ExecutionAgent after max retries are exhausted.
 */
const Recommendation = require('../models/Recommendation');
const auditAgent     = require('./auditAgent');

// Alternative action templates per anomaly/action type
const ALTERNATIVES = {
  duplicate_transaction : (action) => `ESCALATED: ${action} — Automatically contact AP team to verify and reverse via bank dispute portal`,
  spending_spike        : (action) => `ESCALATED: ${action} — Schedule emergency vendor review meeting; freeze further POs for this vendor`,
  unused_subscription   : (action) => `ESCALATED: ${action} — Send usage audit request to department head; suspend auto-renewal immediately`,
  budget_overrun        : (action) => `ESCALATED: ${action} — Trigger budget freeze for this category; notify CFO via SMS alert`,
  default               : (action) => `ESCALATED: ${action} — Manual intervention required; route to finance operations team`,
};

/**
 * Handle a failed recommendation — generate alternative action.
 * @param {string} recommendationId
 * @param {string} originalError
 * @param {object} anomalyType  — type of linked anomaly
 * @param {number} retryCount
 */
const handleFailure = async (recommendationId, originalError, anomalyType = 'default', retryCount = 3) => {
  const rec = await Recommendation.findById(recommendationId);
  if (!rec) throw new Error(`Recommendation ${recommendationId} not found`);

  const altTemplate = ALTERNATIVES[anomalyType] || ALTERNATIVES.default;
  const alternativeAction = altTemplate(rec.action);

  // Update recommendation with failure metadata
  rec.status = 'failed';
  rec.outcome = 'failed';
  rec.retryCount = retryCount;
  await rec.save();

  await auditAgent.log(
    'FailureAgent',
    `Execution Failed — Alternative Suggested: ${rec.action}`,
    {
      recommendationId,
      originalError,
      alternativeAction,
      retryCount : rec.retryCount,
      anomalyType,
    },
    'error',
    { id: rec._id, type: 'Recommendation' }
  );

  return { recommendation: rec, alternativeAction };
};

/**
 * Scan all failed recommendations and generate a summary report.
 */
const scanFailures = async () => {
  const failed = await Recommendation.find({ status: 'failed' })
    .populate('anomalyId', 'type')
    .lean();

  const report = failed.map((rec) => {
    const anomalyType = rec.anomalyId?.type || 'default';
    const altTemplate = ALTERNATIVES[anomalyType] || ALTERNATIVES.default;
    return {
      id              : rec._id,
      action          : rec.action,
      retryCount      : rec.retryCount || 0,
      alternativeAction: altTemplate(rec.action),
      estimatedSavings: rec.estimatedSavings,
    };
  });

  if (report.length > 0) {
    await auditAgent.log(
      'FailureAgent',
      `Failure Scan Complete — ${report.length} failed action(s) found`,
      { failedCount: report.length, items: report.map(r => r.action) },
      'warning'
    );
  }

  return report;
};

module.exports = { handleFailure, scanFailures };
