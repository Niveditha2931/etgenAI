/**
 * ExecutionAgent — Simulates and logs corrective actions.
 * UPGRADED: Retry logic (3 attempts, exponential backoff) + FailureAgent escalation.
 * Captures beforeState / afterState for enterprise audit trail.
 */
const Recommendation = require('../models/Recommendation');
const Anomaly        = require('../models/Anomaly');
const auditAgent     = require('./auditAgent');
const failureAgent   = require('./failureAgent');

// ── Retry Helper ─────────────────────────────────────────────────────────
const withRetry = async (fn, maxAttempts = 3, label = 'operation') => {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn();
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      console.warn(`[ExecutionAgent] ⚠️  ${label} attempt ${attempt}/${maxAttempts} failed: ${err.message}`);
      if (attempt < maxAttempts) {
        // Exponential backoff: 500ms, 1000ms, 2000ms
        await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, attempt - 1)));
      }
    }
  }
  throw lastError;
};

// ── Mock Notification Stubs ────────────────────────────────────────────────
const mockSendEmail = async (to, subject, body) => {
  console.log(`[ExecutionAgent] 📧 Mock Email → ${to}`);
  return { messageId: `mock-${Date.now()}`, status: 'sent' };
};

const mockTriggerWebhook = async (url, payload) => {
  console.log(`[ExecutionAgent] 🔗 Mock Webhook → ${url}`);
  return { webhookId: `wh-${Date.now()}`, status: 'triggered' };
};

const mockCreateJiraTicket = async (title, description) => {
  const ticketId = `COST-${Math.floor(Math.random() * 9000) + 1000}`;
  console.log(`[ExecutionAgent] 🎟️  Mock Jira Ticket: ${ticketId}`);
  return { ticketId, status: 'created', url: `https://jira.company.com/browse/${ticketId}` };
};

// ── Core Execution Logic ───────────────────────────────────────────────────

/**
 * Execute an accepted recommendation with retry logic.
 * @param {string} recommendationId
 */
const executeRecommendation = async (recommendationId) => {
  const rec = await Recommendation.findById(recommendationId).populate('anomalyId');
  if (!rec) throw new Error(`Recommendation ${recommendationId} not found`);
  if (rec.status === 'executed') throw new Error('Recommendation already executed');
  if (rec.status === 'rejected') throw new Error('Cannot execute a rejected recommendation');

  // Capture BEFORE state
  const beforeState = {
    recommendationStatus : rec.status,
    anomalyStatus        : rec.anomalyId?.status || 'unknown',
    retryCount           : rec.retryCount || 0,
  };

  const executionResults = {};
  let maxAttemptsUsed = 1;

  try {
    // Email with retry
    const emailRun = await withRetry(
      () => mockSendEmail(
        'finance-team@company.com',
        `[Cost Intelligence] Action Required: ${rec.action}`,
        `Action: ${rec.action}\nSavings: ₹${(rec.estimatedSavings || 0).toLocaleString('en-IN')}`
      ),
      3,
      'Email'
    );
    executionResults.email = emailRun.result;
    maxAttemptsUsed = Math.max(maxAttemptsUsed, emailRun.attempts);

    // Slack webhook with retry
    const webhookRun = await withRetry(
      () => mockTriggerWebhook('https://hooks.slack.com/services/mock/cost-intelligence', {
        text: `🤖 *Cost Intelligence Action Executed*\n*${rec.action}*\n💰 Savings: ₹${(rec.estimatedSavings || 0).toLocaleString('en-IN')}`,
      }),
      3,
      'Slack Webhook'
    );
    executionResults.webhook = webhookRun.result;
    maxAttemptsUsed = Math.max(maxAttemptsUsed, webhookRun.attempts);

    // Jira for high-priority only
    if (rec.priority === 'high' || rec.priority === 'critical') {
      const jiraRun = await withRetry(
        () => mockCreateJiraTicket(rec.action, rec.description),
        3,
        'Jira'
      );
      executionResults.jira = jiraRun.result;
      maxAttemptsUsed = Math.max(maxAttemptsUsed, jiraRun.attempts);
    }

    // Mark as executed
    rec.status = 'executed';
    rec.executedAt = new Date();
    rec.outcome = 'success';
    rec.retryCount = maxAttemptsUsed - 1;
    await rec.save();

    // Resolve linked anomaly
    if (rec.anomalyId) {
      await Anomaly.findByIdAndUpdate(rec.anomalyId._id || rec.anomalyId, { status: 'resolved' });
    }

    // Capture AFTER state
    const afterState = {
      recommendationStatus : 'executed',
      anomalyStatus        : rec.anomalyId ? 'resolved' : beforeState.anomalyStatus,
      retryCount           : rec.retryCount,
      executionResults     : Object.keys(executionResults),
    };

    await auditAgent.log(
      'ExecutionAgent',
      `Action Executed: ${rec.action}`,
      {
        recommendationId : rec._id,
        action           : rec.action,
        estimatedSavings : rec.estimatedSavings,
        executionResults,
      },
      'success',
      { id: rec._id, type: 'Recommendation' },
      beforeState,
      afterState
    );

    return { recommendation: rec, executionResults };

  } catch (err) {
    // All retries exhausted — escalate to FailureAgent
    console.error(`[ExecutionAgent] ❌ All retries exhausted for ${recommendationId}: ${err.message}`);

    const anomalyType = rec.anomalyId?.type || 'default';
    await failureAgent.handleFailure(recommendationId, err.message, anomalyType, 3);

    throw new Error(`Execution failed after 3 retries: ${err.message}`);
  }
};

/**
 * Reject a recommendation.
 */
const rejectRecommendation = async (recommendationId, reason = '') => {
  const rec = await Recommendation.findById(recommendationId);
  if (!rec) throw new Error(`Recommendation ${recommendationId} not found`);

  const beforeState = { recommendationStatus: rec.status };

  rec.status         = 'rejected';
  rec.rejectedReason = reason;
  rec.outcome        = 'failed';
  await rec.save();

  const afterState = { recommendationStatus: 'rejected', reason };

  await auditAgent.log(
    'ExecutionAgent',
    `Recommendation Rejected: ${rec.action}`,
    { recommendationId: rec._id, reason },
    'warning',
    { id: rec._id, type: 'Recommendation' },
    beforeState,
    afterState
  );

  return rec;
};

module.exports = { executeRecommendation, rejectRecommendation };
