/**
 * app.js — Express application entry point.
 * UPGRADED: New agent routes (policy, savings, SLA) + node-cron continuous monitoring.
 */
const express  = require('express');
const cors     = require('cors');
const mongoose = require('mongoose');
const path     = require('path');
const cron     = require('node-cron');
require('dotenv').config();

const app        = express();
const PORT       = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cost_intelligence';

// ── Middleware ─────────────────────────────────────────────────────────────
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/upload',          require('./routes/upload'));
app.use('/api/expenses',        require('./routes/upload'));
app.use('/api/anomalies',       require('./routes/anomalies'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.use('/api/audit',           require('./routes/audit'));

// ── New: Enterprise AI Routes ──────────────────────────────────────────────
app.use('/api/policy',  require('./routes/policy'));
app.use('/api/savings', require('./routes/savings'));
app.use('/api/sla',     require('./routes/sla'));

// Health check
app.get('/api/health', (req, res) =>
  res.json({
    status    : 'ok',
    timestamp : new Date(),
    service   : 'Cost Intelligence API — Enterprise Edition',
    features  : ['PolicyAgent', 'FailureAgent', 'SLAAgent', 'SavingsCalculator', 'ContinuousMonitoring'],
  })
);

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

// ── Continuous Monitoring (Cron) ───────────────────────────────────────────
const startContinuousMonitoring = () => {
  const { runFullPipeline } = require('./agents/anomalyAgent');
  const auditAgent = require('./agents/auditAgent');

  // Run every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    console.log('⏰ [Cron] Running continuous monitoring pipeline...');
    try {
      const result = await runFullPipeline();
      await auditAgent.log(
        'System',
        'Continuous Monitoring Cycle Complete',
        { ...result, timestamp: new Date() },
        'info'
      );
      console.log(`✅ [Cron] Cycle done — ${result.anomaliesDetected} anomalies detected`);
    } catch (err) {
      console.error('❌ [Cron] Monitoring cycle failed:', err.message);
    }
  });

  console.log('📡 Continuous monitoring scheduled — every 30 minutes');
};

// ── Database + Start Server ────────────────────────────────────────────────
mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log(`✅ MongoDB connected: ${MONGODB_URI}`);
    app.listen(PORT, () => {
      console.log(`🚀 Cost Intelligence API (Enterprise) running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      startContinuousMonitoring();
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;
