/**
 * SavingsController — ROI & cost intelligence endpoints.
 */
const savingsCalculator = require('../agents/savingsCalculator');

/**
 * GET /api/savings/summary
 */
const getSavingsSummary = async (req, res) => {
  try {
    const summary = await savingsCalculator.computeSummary();
    res.json({ success: true, data: summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/savings/roi-graph
 */
const getROIGraphData = async (req, res) => {
  try {
    const data = await savingsCalculator.getROIGraphData();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getSavingsSummary, getROIGraphData };
