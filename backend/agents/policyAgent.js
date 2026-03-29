/**
 * PolicyAgent — Autonomous Decision Engine.
 *
 * Evaluates every PENDING recommendation and decides:
 *   - AUTO-EXECUTE  : low financial risk (estimatedSavings < THRESHOLD or priority === 'low')
 *   - SEND_FOR_APPROVAL : high risk (estimatedSavings >= THRESHOLD and priority === 'high')
 *
 * All decisions are logged with full reasoning in AuditAgent.
 */
const Recommendation = require('../models/Recommendation');
const executionAgent = require('./executionAgent');
const auditAgent    = require('./auditAgent');

// ── Policy Configuration ──────────────────────────────────────────────────
const AUTO_EXECUTE_THRESHOLD = 20000;

/**
 * Evaluate a single recommendation against policy rules.
 * @returns {{ decision: 'auto_execute'|'send_for_approval', reasoning: string }}
 */
const evaluate = (rec) => {
  const savings  = rec.estimatedSavings || 0;
  const priority = rec.priority || 'low';

  if (savings < AUTO_EXECUTE_THRESHOLD || priority === 'low') {
    return {
      decision : 'auto_execute',
      reasoning: `Auto-executed because low financial risk: estimated savings ₹${savings.toLocaleString('en-IN')} is below ₹${AUTO_EXECUTE_THRESHOLD.toLocaleString('en-IN')} OR priority is '${priority}'.`,
    };
  }

  if (savings >= AUTO_EXECUTE_THRESHOLD && priority === 'high') {
    return {
      decision : 'send_for_approval',
      reasoning: `Sent for approval because estimated savings ₹${savings.toLocaleString('en-IN')} is >= ₹${AUTO_EXECUTE_THRESHOLD.toLocaleString('en-IN')} and priority is '${priority}'.`,
    };
  }

  // Default to auto execution to maximize autonomy unless it matches escalation criteria.
  return {
    decision : 'auto_execute',
    reasoning: `Auto-executed by default policy: recommendation does not meet mandatory escalation conditions.`,
  };
};

/**
 * Run policy engine on ALL pending recommendations.
 * @returns {{ autoExecuted: Recommendation[], sentForApproval: Recommendation[], errors: string[] }}
 */
const runPolicy = async () => {
  const pending = await Recommendation.find({ status: 'pending' }).lean();
  const autoExecuted    = [];
  const sentForApproval = [];
  const errors          = [];

  await auditAgent.log('PolicyAgent', 'Policy Engine Started', { pendingCount: pending.length }, 'info');

  for (const rec of pending) {
    try {
      const { decision, reasoning } = evaluate(rec);

      // Persist policy decision + reasoning
      await Recommendation.findByIdAndUpdate(rec._id, {
        policyDecision  : decision === 'auto_execute' ? 'auto_executed' : 'sent_for_approval',
        policyReasoning : reasoning,
      });

      if (decision === 'auto_execute') {
        // Autonomous execution
        const result = await executionAgent.executeRecommendation(rec._id.toString());
        autoExecuted.push(result.recommendation);

        await auditAgent.log(
          'PolicyAgent',
          `Auto-Executed: ${rec.action}`,
            { recommendationId: rec._id, estimatedSavings: rec.estimatedSavings },
          'success',
            { id: rec._id, type: 'Recommendation' },
            {},
            {},
            reasoning
        );
      } else {
        // Mark as needing approval (keep status: 'pending', just flag policyDecision)
        sentForApproval.push({ ...rec, policyDecision: 'sent_for_approval', policyReasoning: reasoning });

        await auditAgent.log(
          'PolicyAgent',
          `Escalated for Approval: ${rec.action}`,
          { recommendationId: rec._id, estimatedSavings: rec.estimatedSavings },
          'warning',
          { id: rec._id, type: 'Recommendation' },
          {},
          {},
          reasoning
        );
      }
    } catch (err) {
      errors.push(`[${rec._id}] ${err.message}`);
      await auditAgent.log('PolicyAgent', `Policy Execution Failed: ${rec.action}`, { error: err.message }, 'error');
    }
  }

  await auditAgent.log(
    'PolicyAgent',
    'Policy Engine Complete',
    {
      total           : pending.length,
      autoExecuted    : autoExecuted.length,
      sentForApproval : sentForApproval.length,
      errors          : errors.length,
    },
    'success'
  );

  return { autoExecuted, sentForApproval, errors };
};

/**
 * Get policy execution statistics.
 */
const getPolicyStatus = async () => {
  const [autoCount, approvalCount, totalCount] = await Promise.all([
    Recommendation.countDocuments({ policyDecision: 'auto_executed' }),
    Recommendation.countDocuments({ policyDecision: 'sent_for_approval' }),
    Recommendation.countDocuments({}),
  ]);

  const automationRate = totalCount > 0 ? Math.round((autoCount / totalCount) * 100) : 0;

  return {
    autoExecuted    : autoCount,
    sentForApproval : approvalCount,
    total           : totalCount,
    automationRate,
    threshold       : AUTO_EXECUTE_THRESHOLD,
  };
};

module.exports = { runPolicy, getPolicyStatus, evaluate };
