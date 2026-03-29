/**
 * SavingsCalculator — Real-Time ROI & Cost Intelligence Engine.
 *
 * Computes:
 *   - totalDetectedWaste   : sum of estimatedLoss across all anomalies
 *   - totalRecovered       : sum of estimatedSavings for executed recommendations
 *   - monthlyProjection    : annualised savings rate
 *   - automationRate       : % of recommendations handled autonomously
 *   - roiMultiple          : recovered / (cost of running system, estimated)
 *   - roiGraphData         : monthly time-series of detected vs recovered (for chart)
 *   - topLeakageSources    : top 5 vendors/categories by estimated loss
 */
const Anomaly          = require('../models/Anomaly');
const Recommendation   = require('../models/Recommendation');
const Expense          = require('../models/Expense');

/**
 * Compute the full ROI summary.
 * @returns {object} Full savings/ROI breakdown
 */
const computeSummary = async () => {
  const [anomalies, recommendations, expenses] = await Promise.all([
    Anomaly.find().lean(),
    Recommendation.find().lean(),
    Expense.find().sort({ date: -1 }).limit(1000).lean(),
  ]);

  // ── Core Metrics ────────────────────────────────────────────────────────
  const totalDetectedWaste = anomalies.reduce((s, a) => s + (a.estimatedLoss || 0), 0);

  const executed     = recommendations.filter(r => r.status === 'executed');
  const totalRecovered  = executed.reduce((s, r) => s + (r.estimatedSavings || 0), 0);

  const autoExecuted = recommendations.filter(r => r.policyDecision === 'auto_executed');
  const totalRecs    = recommendations.length;
  const automationRate = totalRecs > 0 ? Math.round((autoExecuted.length / totalRecs) * 100) : 0;

  // ── Monthly Projection ───────────────────────────────────────────────────
  // Find the earliest executed recommendation date to determine active period
  const execDates = executed
    .map(r => new Date(r.executedAt || r.updatedAt))
    .filter(d => !isNaN(d));
  const earliestExec = execDates.length > 0 ? Math.min(...execDates.map(d => d.getTime())) : Date.now();
  const monthsActive = Math.max(1, Math.ceil((Date.now() - earliestExec) / (30 * 24 * 60 * 60 * 1000)));
  const monthlyProjection = Math.round((totalRecovered / monthsActive) * 12);

  // ── Total Spend ─────────────────────────────────────────────────────────
  const totalSpend = expenses.reduce((s, e) => s + (e.amount || 0), 0);
  const costReductionPercent = totalSpend > 0 ? parseFloat(((totalRecovered / totalSpend) * 100).toFixed(1)) : 0;

  // ── Today's Savings (executed today) ───────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const savedToday = executed
    .filter(r => new Date(r.executedAt || r.updatedAt) >= today)
    .reduce((s, r) => s + (r.estimatedSavings || 0), 0);

  // ── This Month's Savings ────────────────────────────────────────────────
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const savedThisMonth = executed
    .filter(r => new Date(r.executedAt || r.updatedAt) >= monthStart)
    .reduce((s, r) => s + (r.estimatedSavings || 0), 0);

  // ── Top Leakage Sources ─────────────────────────────────────────────────
  const vendorLoss = {};
  for (const a of anomalies) {
    const vendor = a.vendor || 'Unknown Vendor';
    const category = a.category || 'other';
    const key = `${vendor}||${category}`;

    if (!vendorLoss[key]) {
      vendorLoss[key] = { vendor, category, amount: 0 };
    }
    vendorLoss[key].amount += (a.estimatedLoss || 0);
  }
  const topLeakageSources = Object.values(vendorLoss)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((entry) => ({
      ...entry,
      name: `${entry.vendor} (${entry.category})`,
      loss: entry.amount,
    }));

  return {
    totalDetectedWaste,
    totalRecovered,
    savedToday,
    savedThisMonth,
    monthlyProjection,
    automationRate,
    autoExecutedCount : autoExecuted.length,
    totalRecommendations : totalRecs,
    executedCount     : executed.length,
    costReductionPercent,
    topLeakageSources,
  };
};

/**
 * Build monthly ROI graph data (detected waste vs recovered savings).
 * @returns {Array<{ month, detectedWaste, recovered }>}
 */
const getROIGraphData = async () => {
  const [anomalies, executed] = await Promise.all([
    Anomaly.find({}, 'estimatedLoss detectedAt createdAt').lean(),
    Recommendation.find({ status: 'executed' }, 'estimatedSavings executedAt updatedAt').lean(),
  ]);

  const monthMap = {};

  const getMonthKey = (dateStr) => {
    const d = new Date(dateStr);
    if (isNaN(d)) return null;
    const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
    return { sortKey, label };
  };

  // Add detected waste per month
  for (const a of anomalies) {
    const key = getMonthKey(a.detectedAt || a.createdAt);
    if (!key) continue;
    if (!monthMap[key.sortKey]) monthMap[key.sortKey] = { month: key.label, detectedWaste: 0, recovered: 0 };
    monthMap[key.sortKey].detectedWaste += a.estimatedLoss || 0;
  }

  // Add recovered savings per month
  for (const r of executed) {
    const key = getMonthKey(r.executedAt || r.updatedAt);
    if (!key) continue;
    if (!monthMap[key.sortKey]) monthMap[key.sortKey] = { month: key.label, detectedWaste: 0, recovered: 0 };
    monthMap[key.sortKey].recovered += r.estimatedSavings || 0;
  }

  // Sort by date and return last 6 months
  return Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, value]) => value)
    .slice(-6);
};

module.exports = { computeSummary, getROIGraphData };
