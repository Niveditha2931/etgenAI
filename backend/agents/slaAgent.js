/**
 * SLAAgent — SLA Monitoring & Breach Prediction.
 *
 * Scans all active anomalies and:
 *   - Computes daysOpen for each anomaly
 *   - Flags slaBreached = true if daysOpen > SLA_BREACH_DAYS
 *   - Returns at-risk items with escalation messages
 *
 * SLA Rules:
 *   daysOpen > 3 : warning (at risk)
 *   daysOpen > 7 : breached
 */
const Anomaly    = require('../models/Anomaly');
const auditAgent = require('./auditAgent');

const WARNING_DAYS = 3;
const BREACH_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Run SLA check on all active anomalies.
 * Updates Anomaly documents with daysOpen and slaBreached.
 * @returns {{ breached: Anomaly[], atRisk: Anomaly[], ok: Anomaly[] }}
 */
const runSLACheck = async () => {
  const anomalies = await Anomaly.find({ status: 'active' }).lean();
  const now       = new Date();

  const breached = [];
  const atRisk   = [];
  const ok       = [];

  for (const anomaly of anomalies) {
    const detectedAt = new Date(anomaly.detectedAt || anomaly.createdAt);
    const daysOpen   = Math.floor((now - detectedAt) / MS_PER_DAY);
    const slaBreached = daysOpen > BREACH_DAYS;
    const slaDeadline = new Date(detectedAt.getTime() + BREACH_DAYS * MS_PER_DAY);
    const daysUntilBreach = Math.max(0, BREACH_DAYS - daysOpen);

    // Persist updated SLA fields
    await Anomaly.findByIdAndUpdate(anomaly._id, { daysOpen, slaBreached, slaDeadline });

    const enriched = {
      ...anomaly,
      daysOpen,
      slaBreached,
      slaDeadline,
      slaDays: BREACH_DAYS,
      daysUntilBreach,
      escalationMessage: slaBreached
        ? `SLA BREACHED: ${anomaly.description.substring(0, 80)}... unresolved for ${daysOpen} days (SLA: ${BREACH_DAYS} days).`
        : daysOpen > WARNING_DAYS
          ? `⚠️ SLA AT RISK: ${daysUntilBreach} day(s) remaining to resolve — ${anomaly.category?.toUpperCase()} anomaly`
          : null,
    };

    if (slaBreached) {
      breached.push(enriched);
    } else if (daysOpen > WARNING_DAYS) {
      atRisk.push(enriched);
    } else {
      ok.push(enriched);
    }
  }

  // Log breach summary
  if (breached.length > 0 || atRisk.length > 0) {
    await auditAgent.log(
      'SLAAgent',
      `SLA Check — ${breached.length} breached, ${atRisk.length} at risk`,
      {
        breachedIds : breached.map(a => a._id),
        atRiskIds   : atRisk.map(a => a._id),
        rules       : { warningDays: WARNING_DAYS, breachDays: BREACH_DAYS },
      },
      breached.length > 0 ? 'error' : 'warning'
    );
  } else {
    await auditAgent.log('SLAAgent', 'SLA Check — All anomalies within SLA', { total: anomalies.length }, 'success');
  }

  return { breached, atRisk, ok, total: anomalies.length };
};

/**
 * Get SLA alerts (breached + at-risk) without running a full update.
 */
const getAlerts = async () => {
  await runSLACheck();

  const [breached, atRisk] = await Promise.all([
    Anomaly.find({ status: 'active', slaBreached: true }).lean(),
    Anomaly.find({ status: 'active', slaBreached: false, daysOpen: { $gt: WARNING_DAYS } }).lean(),
  ]);

  return {
    breached: breached.map(a => ({
      ...a,
      escalationMessage: `SLA BREACHED: unresolved for ${a.daysOpen || 0} days`,
    })),
    atRisk: atRisk.map(a => ({
      ...a,
      escalationMessage: `SLA AT RISK: open for ${a.daysOpen || 0} days`,
    })),
  };
};

module.exports = { runSLACheck, getAlerts, WARNING_DAYS, BREACH_DAYS };
