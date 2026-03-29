/**
 * Recommendation Controller — Handles recommendation queries and execution/rejection.
 */
const Recommendation = require('../models/Recommendation');
const executionAgent = require('../agents/executionAgent');

/**
 * GET /api/recommendations
 * Returns recommendations, optionally filtered by status.
 */
const getRecommendations = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const recommendations = await Recommendation.find(filter)
      .sort({ createdAt: -1 })
      .populate('anomalyId', 'type description severity')
      .lean();

    const totalSavings = recommendations
      .filter((r) => r.status !== 'rejected')
      .reduce((s, r) => s + (r.estimatedSavings || 0), 0);

    res.json({ success: true, data: recommendations, totalSavings, count: recommendations.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/execute
 * Execute or reject a recommendation by ID.
 * Body: { recommendationId, action: 'execute' | 'reject', reason? }
 */
const executeAction = async (req, res) => {
  try {
    const { recommendationId, action, reason } = req.body;
    if (!recommendationId) return res.status(400).json({ success: false, message: 'recommendationId is required' });
    if (!['execute', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be "execute" or "reject"' });
    }

    let result;
    if (action === 'execute') {
      result = await executionAgent.executeRecommendation(recommendationId);
    } else {
      result = await executionAgent.rejectRecommendation(recommendationId, reason || '');
    }

    res.json({ success: true, message: `Recommendation ${action}d successfully`, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getRecommendations, executeAction };
