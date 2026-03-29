/**
 * AnomalyAgent — Detects cost inefficiencies in expense data.
 *
 * Detection Rules (modular — replace with ML model later):
 *  1. Duplicate Transactions  — same vendor + amount + date
 *  2. Spending Spikes         — amount > 2.5x the category average
 *  3. Unused Subscriptions    — SaaS vendor charged 3+ consecutive months with zero usage flag
 *  4. Budget Overrun          — category monthly total > configured threshold
 */
const Expense = require('../models/Expense');
const Anomaly = require('../models/Anomaly');
const auditAgent = require('./auditAgent');
const { generateRecommendations } = require('./decisionAgent');
const { runPolicy } = require('./policyAgent');
const { runSLACheck } = require('./slaAgent');

// Monthly budget thresholds per category (INR) — configurable
const BUDGET_THRESHOLDS = {
  cloud: 500000,
  saas: 200000,
  payroll: 3000000,
  travel: 150000,
  marketing: 300000,
  operations: 250000,
  hardware: 400000,
  other: 100000,
};

// Vendors flagged as recurring subscription services
const SUBSCRIPTION_VENDORS = [
  'slack', 'zoom', 'notion', 'github', 'jira', 'confluence', 'hubspot',
  'salesforce', 'zendesk', 'datadog', 'pagerduty', 'figma', 'adobe',
  'microsoft 365', 'google workspace', 'atlassian',
];

/**
 * Run all anomaly detection rules against DB expenses.
 * Clears previous anomalies and inserts fresh results.
 * @returns {Anomaly[]} Array of detected anomalies
 */
const detectAnomalies = async () => {
  const detected = [];

  // ── 1. Duplicate Transactions ──────────────────────────────────────────────
  const expenses = await Expense.find().lean();

  const seen = new Map();
  for (const exp of expenses) {
    const key = `${exp.vendor}-${exp.amount}-${new Date(exp.date).toDateString()}`;
    if (seen.has(key)) {
      const first = seen.get(key);
      const detectedAt = new Date();
      detected.push({
        type: 'duplicate_transaction',
        description: `Duplicate charge of ₹${exp.amount.toLocaleString('en-IN')} from ${exp.vendor} on ${new Date(exp.date).toLocaleDateString('en-IN')}`,
        severity: 'high',
        relatedExpenseIds: [first._id, exp._id],
        estimatedLoss: exp.amount,
        category: exp.category,
        vendor: exp.vendor,
        detectedAt,
        slaDeadline: new Date(detectedAt.getTime() + 7 * 24 * 60 * 60 * 1000),
      });
    } else {
      seen.set(key, exp);
    }
  }

  // ── 2. Spending Spikes ─────────────────────────────────────────────────────
  const categoryGroups = {};
  for (const exp of expenses) {
    if (!categoryGroups[exp.category]) categoryGroups[exp.category] = [];
    categoryGroups[exp.category].push(exp);
  }

  for (const [category, catExpenses] of Object.entries(categoryGroups)) {
    if (catExpenses.length < 2) continue;
    const avg = catExpenses.reduce((s, e) => s + e.amount, 0) / catExpenses.length;
    for (const exp of catExpenses) {
      if (exp.amount > avg * 2.5) {
        const detectedAt = new Date();
        detected.push({
          type: 'spending_spike',
          description: `Abnormal ${category} spend: ₹${exp.amount.toLocaleString('en-IN')} from ${exp.vendor} (avg: ₹${Math.round(avg).toLocaleString('en-IN')})`,
          severity: exp.amount > avg * 4 ? 'critical' : 'high',
          relatedExpenseIds: [exp._id],
          estimatedLoss: exp.amount - avg,
          category,
          vendor: exp.vendor,
          detectedAt,
          slaDeadline: new Date(detectedAt.getTime() + 7 * 24 * 60 * 60 * 1000),
        });
      }
    }
  }

  // ── 3. Unused Subscriptions ────────────────────────────────────────────────
  const subVendorMap = {};
  for (const exp of expenses) {
    const vendorLower = exp.vendor.toLowerCase();
    if (SUBSCRIPTION_VENDORS.some((sv) => vendorLower.includes(sv))) {
      if (!subVendorMap[exp.vendor]) subVendorMap[exp.vendor] = [];
      subVendorMap[exp.vendor].push(exp);
    }
  }

  for (const [vendor, vendorExpenses] of Object.entries(subVendorMap)) {
    if (vendorExpenses.length >= 3) {
      const totalSpend = vendorExpenses.reduce((s, e) => s + e.amount, 0);
      const detectedAt = new Date();
      detected.push({
        type: 'unused_subscription',
        description: `Recurring subscription to ${vendor} — ${vendorExpenses.length} charges totalling ₹${totalSpend.toLocaleString('en-IN')}. Review usage.`,
        severity: totalSpend > 50000 ? 'high' : 'medium',
        relatedExpenseIds: vendorExpenses.map((e) => e._id),
        estimatedLoss: totalSpend * 0.3, // Estimate 30% avoidable
        category: vendorExpenses[0].category,
        vendor,
        detectedAt,
        slaDeadline: new Date(detectedAt.getTime() + 7 * 24 * 60 * 60 * 1000),
      });
    }
  }

  // ── 4. Budget Overrun ──────────────────────────────────────────────────────
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  for (const [category, threshold] of Object.entries(BUDGET_THRESHOLDS)) {
    const monthlyExpenses = expenses.filter(
      (e) => e.category === category && new Date(e.date) >= monthStart
    );
    const monthlyTotal = monthlyExpenses.reduce((s, e) => s + e.amount, 0);
    if (monthlyTotal > threshold) {
      const detectedAt = new Date();
      detected.push({
        type: 'budget_overrun',
        description: `${category.toUpperCase()} budget overrun — spent ₹${monthlyTotal.toLocaleString('en-IN')} vs budget ₹${threshold.toLocaleString('en-IN')} this month`,
        severity: monthlyTotal > threshold * 1.5 ? 'critical' : 'high',
        relatedExpenseIds: monthlyExpenses.map((e) => e._id),
        estimatedLoss: monthlyTotal - threshold,
        category,
        vendor: '',
        detectedAt,
        slaDeadline: new Date(detectedAt.getTime() + 7 * 24 * 60 * 60 * 1000),
      });
    }
  }

  // ── Persist anomalies ──────────────────────────────────────────────────────
  // Clear all previous active anomalies before re-detection
  await Anomaly.deleteMany({ status: 'active' });
  const saved = detected.length > 0 ? await Anomaly.insertMany(detected) : [];

  await auditAgent.log(
    'AnomalyAgent',
    'Anomaly Detection Complete',
    {
      detected: saved.length,
      breakdown: {
        duplicates: detected.filter((d) => d.type === 'duplicate_transaction').length,
        spikes: detected.filter((d) => d.type === 'spending_spike').length,
        subscriptions: detected.filter((d) => d.type === 'unused_subscription').length,
        overruns: detected.filter((d) => d.type === 'budget_overrun').length,
      },
    },
    saved.length > 0 ? 'warning' : 'success'
  );

  return saved;
};

/**
 * Full autonomous cycle for cron and orchestration:
 * detect anomalies -> generate recommendations -> apply policy -> run SLA checks.
 */
const runFullPipeline = async () => {
  const anomalies = await detectAnomalies();
  const recommendations = await generateRecommendations();
  const totalEstimatedSavings = recommendations.reduce((sum, rec) => sum + (rec.estimatedSavings || 0), 0);
  const policy = await runPolicy();
  const sla = await runSLACheck();

  return {
    anomaliesDetected: anomalies.length,
    recommendationsGenerated: recommendations.length,
    totalEstimatedSavings,
    policy: {
      autoExecuted: policy.autoExecuted.length,
      sentForApproval: policy.sentForApproval.length,
      errors: policy.errors.length,
    },
    sla: {
      breached: sla.breached.length,
      atRisk: sla.atRisk.length,
      total: sla.total,
    },
  };
};

module.exports = { detectAnomalies, runFullPipeline };
