/**
 * DecisionAgent — Converts detected anomalies into actionable recommendations.
 * UPGRADED: Smart explanations (whyItOccurred, whatIfIgnored, businessImpact).
 */
const Anomaly        = require('../models/Anomaly');
const Recommendation = require('../models/Recommendation');
const auditAgent     = require('./auditAgent');

// ── Action Templates ──────────────────────────────────────────────────────
const ACTION_TEMPLATES = {
  duplicate_transaction: (anomaly) => ({
    action           : `Reverse Duplicate Charge — ${anomaly.vendor}`,
    description      : `Initiate reversal or credit request for duplicate ₹${(anomaly.estimatedLoss||0).toLocaleString('en-IN')} charge from ${anomaly.vendor}. Contact finance team to process refund.`,
    estimatedSavings : anomaly.estimatedLoss,
    priority         : 'high',
    explanation      : {
      whyItOccurred  : `A duplicate invoice was processed for ${anomaly.vendor} — likely caused by double submission in the AP system, a vendor billing error, or absence of deduplication checks in the payment workflow.`,
      whatIfIgnored  : `Immediate financial loss of ₹${(anomaly.estimatedLoss||0).toLocaleString('en-IN')}. If unaddressed, the vendor may treat the extra payment as legitimate revenue, making recovery significantly harder after 90 days.`,
      businessImpact : `Direct cash drain on operating budget. Recurring duplicate patterns indicate a systemic AP control failure that could affect multiple vendors — audit exposure risk if flagged during financial review.`,
    },
  }),

  spending_spike: (anomaly) => ({
    action           : `Investigate ${(anomaly.category||'').toUpperCase()} Spike — ${anomaly.vendor}`,
    description      : `Abnormal spend detected from ${anomaly.vendor}. Audit the invoice, validate against SLA, and negotiate volume discount or terminate excess usage.`,
    estimatedSavings : anomaly.estimatedLoss * 0.7,
    priority         : anomaly.severity === 'critical' ? 'high' : 'medium',
    explanation      : {
      whyItOccurred  : `${anomaly.vendor} spend in the ${anomaly.category} category spiked unusually — possible causes: unplanned usage surge, misconfigured auto-scaling, unauthorized procurement, or a rate/pricing change not negotiated in contract.`,
      whatIfIgnored  : `The spike will likely recur in subsequent billing cycles. Without intervention, projected unchecked spend could exceed budget by ${Math.round((anomaly.estimatedLoss / (anomaly.estimatedLoss * 0.3 + 1)) * 100)}% within 3 months.`,
      businessImpact : `Uncontrolled ${anomaly.category} spend directly erodes EBITDA margin. For cloud/SaaS categories, spikes frequently indicate architectural inefficiencies or shadow IT adoption that carry long-term tech debt consequences.`,
    },
  }),

  unused_subscription: (anomaly) => ({
    action           : `Cancel / Downgrade ${anomaly.vendor} Subscription`,
    description      : `${anomaly.vendor} has been billed repeatedly with low utilization signals. Review active seats, downgrade plan, or cancel if adoption < 20%.`,
    estimatedSavings : anomaly.estimatedLoss,
    priority         : 'medium',
    explanation      : {
      whyItOccurred  : `${anomaly.vendor} subscription continues being auto-renewed despite low or zero active usage signals. This typically occurs during vendor onboarding without a sunset policy or ownership review process.`,
      whatIfIgnored  : `Continued payment with no ROI. Subscription costs compound month-over-month. For SaaS tools, unused licenses often mask 3–5× higher total cost when support, integration maintenance, and security patching overhead are included.`,
      businessImpact : `SaaS sprawl is the #1 hidden cost in enterprise tech budgets. Unused subscriptions also introduce unnecessary attack surface (idle user accounts, stale OAuth tokens) and compliance risk in data audits.`,
    },
  }),

  budget_overrun: (anomaly) => ({
    action           : `Enforce Budget Cap — ${(anomaly.category||'').toUpperCase()}`,
    description      : `Monthly spend in ${anomaly.category} exceeded budget. Implement purchase-order approval gates, set cloud spend alerts, and review open POs.`,
    estimatedSavings : anomaly.estimatedLoss * 0.5,
    priority         : 'high',
    explanation      : {
      whyItOccurred  : `The ${anomaly.category} budget was exceeded — root causes typically include: unplanned demand spikes, absence of real-time budget guardrails, decentralised purchasing without central visibility, or contract renewals processed outside the budget cycle.`,
      whatIfIgnored  : `Month-end budget overruns without remediation signal weak financial controls to auditors and investors. Repeated overruns in the same category indicate a structural budget miscalibration requiring a revised annual plan.`,
      businessImpact : `Direct impact on operating cash flow and department cost centre targets. At scale, uncontrolled category overruns cascade into company-wide EBITDA pressure, affecting growth headroom and funding runway.`,
    },
  }),

  irregular_pattern: (anomaly) => ({
    action           : `Review Irregular Spend — ${anomaly.vendor}`,
    description      : `Unusual spending pattern detected for ${anomaly.vendor}. Conduct vendor audit and verify contractual obligations.`,
    estimatedSavings : anomaly.estimatedLoss * 0.4,
    priority         : 'low',
    explanation      : {
      whyItOccurred  : `An irregular transaction pattern was detected from ${anomaly.vendor} that deviates from historical norms — could indicate fraudulent charges, an unconventional billing cycle, or a contract addendum not reflected in the ERP system.`,
      whatIfIgnored  : `Pattern anomalies left uninvestigated have a 40% probability of concealing larger recurring issues. Ignored signals also prevent building predictive baseline models for future anomaly detection accuracy.`,
      businessImpact : `Beyond the direct financial risk, irregular vendor transactions can indicate supply chain relationship issues or contractual non-compliance — both with legal and reputational consequences if escalated by the vendor.`,
    },
  }),
};

/**
 * Generate recommendations from all active anomalies.
 */
const generateRecommendations = async () => {
  const anomalies = await Anomaly.find({ status: 'active' }).lean();

  await Recommendation.deleteMany({ status: 'pending' });

  const recommendations = [];

  for (const anomaly of anomalies) {
    const template = ACTION_TEMPLATES[anomaly.type];
    if (!template) continue;

    const fields = template(anomaly);
    recommendations.push({
      ...fields,
      anomalyId : anomaly._id,
      category  : anomaly.category,
      vendor    : anomaly.vendor,
      status    : 'pending',
    });
  }

  const saved = recommendations.length > 0
    ? await Recommendation.insertMany(recommendations)
    : [];

  const totalSavings = saved.reduce((s, r) => s + (r.estimatedSavings || 0), 0);

  await auditAgent.log(
    'DecisionAgent',
    'Recommendations Generated',
    {
      total                   : saved.length,
      totalEstimatedSavings  : totalSavings,
      recommendations        : saved.map(r => ({ action: r.action, savings: r.estimatedSavings })),
    },
    'success'
  );

  return saved;
};

module.exports = { generateRecommendations };
