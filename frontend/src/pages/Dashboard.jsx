import React, { useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  DollarSign, AlertTriangle, TrendingDown, CheckCircle2,
  Play, RefreshCw, Bot, Zap, PiggyBank, BarChart3,
} from 'lucide-react'
import KPICard           from '../components/KPICard'
import SpendingChart     from '../components/SpendingChart'
import CategoryChart     from '../components/CategoryChart'
import ROIChart          from '../components/ROIChart'
import AutomationWidget  from '../components/AutomationWidget'
import SLAAlertPanel     from '../components/SLAAlertPanel'
import LoadingSpinner    from '../components/LoadingSpinner'
import useStore          from '../store/useStore'
import {
  getExpenses, getAnomalies, getRecommendations,
  runAnalysis, getSavingsSummary, getROIGraph,
  getSLAAlerts, getPolicyStatus,
} from '../api'

const fmt   = (n) => `₹${(n || 0).toLocaleString('en-IN')}`
const fmtPct = (n) => `${(n || 0).toFixed(1)}%`

function buildChartData(expenses, anomalies) {
  const monthMap = {}
  expenses.forEach((exp) => {
    const d   = new Date(exp.date)
    const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' })
    if (!monthMap[key]) monthMap[key] = { month: key, totalSpend: 0, anomalyLoss: 0 }
    monthMap[key].totalSpend += exp.amount
  })
  anomalies.forEach((a) => {
    const d   = new Date(a.detectedAt || a.createdAt)
    const key = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' })
    if (monthMap[key]) monthMap[key].anomalyLoss += a.estimatedLoss || 0
  })
  return Object.values(monthMap).slice(-6)
}

function buildCategoryData(expenses) {
  const catMap = {}
  expenses.forEach((e) => {
    if (!catMap[e.category]) catMap[e.category] = 0
    catMap[e.category] += e.amount
  })
  return Object.entries(catMap)
    .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
    .sort((a, b) => b.value - a.value)
}

export default function Dashboard() {
  const navigate = useNavigate()
  const {
    expenses, anomalies, recommendations, dashboardStats, loading,
    savingsSummary, roiGraphData, slaAlerts, policyStatus,
    setExpenses, setAnomalies, setRecommendations, setLoading,
    setSavingsSummary, setROIGraphData, setSLAAlerts, setPolicyStatus,
  } = useStore()

  const fetchAll = useCallback(async () => {
    setLoading('expenses', true)
    try {
      const [expRes, anoRes, recRes] = await Promise.all([
        getExpenses({ limit: 500 }),
        getAnomalies({ status: 'all' }),
        getRecommendations(),
      ])
      setExpenses(expRes.data || [])
      setAnomalies(anoRes.data || [])
      setRecommendations(recRes.data || [])
    } catch (e) { toast.error(e.message) }
    finally { setLoading('expenses', false) }
  }, [])

  const fetchEnterpriseData = useCallback(async () => {
    try {
      const [savRes, roiRes, slaRes, polRes] = await Promise.all([
        getSavingsSummary(),
        getROIGraph(),
        getSLAAlerts(),
        getPolicyStatus(),
      ])
      setSavingsSummary(savRes.data || {})
      setROIGraphData(roiRes.data || [])
      setSLAAlerts(slaRes.data || { breached: [], atRisk: [] })
      setPolicyStatus(polRes.data || {})
    } catch (e) { console.warn('Enterprise data fetch:', e.message) }
  }, [])

  useEffect(() => {
    fetchAll()
    fetchEnterpriseData()
  }, [fetchAll, fetchEnterpriseData])

  const handleRunAnalysis = async () => {
    setLoading('analysis', true)
    const toastId = toast.loading('🤖 Running full AI pipeline...')
    try {
      const res = await runAnalysis()
      toast.success(
        `✅ Found ${res.data.anomalies} anomalies — ₹${(res.data.totalEstimatedSavings || 0).toLocaleString('en-IN')} savings detected!`,
        { id: toastId, duration: 4000 }
      )

      if (res.data.policy) {
        toast.success(
          `🤖 PolicyAgent: ${res.data.policy.autoExecuted} auto-executed, ${res.data.policy.sentForApproval} sent for approval`,
          { duration: 3500 }
        )
      }

      await fetchAll()
      await fetchEnterpriseData()
    } catch (e) {
      toast.error(e.message, { id: toastId })
    } finally {
      setLoading('analysis', false)
    }
  }

  const chartData    = buildChartData(expenses, anomalies)
  const categoryData = buildCategoryData(expenses)

  return (
    <div className="p-8 space-y-8">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>
            AI CFO Dashboard
          </h1>
          <p className="text-slate-400 mt-1 text-sm">
            Autonomous cost intelligence — real-time monitoring, self-healing workflows
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchAll} className="btn-primary" style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button onClick={handleRunAnalysis} disabled={loading.analysis} className="btn-primary">
            {loading.analysis ? <LoadingSpinner size="sm" /> : <Play size={15} />}
            {loading.analysis ? 'Analysing...' : 'Run AI Analysis'}
          </button>
        </div>
      </div>

      {/* ── KPI Row 1: Core Financials ────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KPICard icon={DollarSign}   label="Total Spend"         color="indigo"
          value={fmt(dashboardStats.totalSpend)}
          subtitle={`${expenses.length} transactions`} />
        <KPICard icon={TrendingDown} label="Detected Waste"      color="red"
          value={fmt(savingsSummary.totalDetectedWaste)}
          subtitle="Identified anomalies" />
        <KPICard icon={PiggyBank}    label="Total Recovered"     color="emerald"
          value={fmt(savingsSummary.totalRecovered)}
          subtitle={`${savingsSummary.costReductionPercent || 0}% cost reduction`} />
        <KPICard icon={CheckCircle2} label="Actions Executed"    color="amber"
          value={savingsSummary.executedCount || 0}
          subtitle={`${savingsSummary.autoExecutedCount || 0} by PolicyAgent`} />
      </div>

      {/* ── KPI Row 2: AI Intelligence Stats ─────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KPICard icon={Bot}          label="AI Auto-Actions"     color="indigo"
          value={savingsSummary.autoExecutedCount || 0}
          subtitle="Taken autonomously" />
        <KPICard icon={Zap}          label="Saved This Month"    color="emerald"
          value={fmt(savingsSummary.savedThisMonth)}
          subtitle={`₹${(savingsSummary.savedToday || 0).toLocaleString('en-IN')} today`} />
        <KPICard icon={BarChart3}    label="Automation Rate"     color="purple"
          value={fmtPct(policyStatus.automationRate || savingsSummary.automationRate || 0)}
          subtitle={`${policyStatus.sentForApproval || 0} awaiting approval`} />
        <KPICard icon={AlertTriangle} label="Top Leakage Source"  color="red"
          value={savingsSummary.topLeakageSources?.[0]?.vendor || 'N/A'}
          subtitle={savingsSummary.topLeakageSources?.[0] ? fmt(savingsSummary.topLeakageSources[0].amount || savingsSummary.topLeakageSources[0].loss) : 'Run analysis'} />
      </div>

      {/* ── Charts Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-300 mb-5 flex items-center gap-2">
            <TrendingDown size={16} className="text-indigo-400" />
            Spending Trend (Last 6 Months)
          </h2>
          {loading.expenses ? <LoadingSpinner text="Loading chart..." /> : <SpendingChart data={chartData} />}
        </div>
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold text-slate-300 mb-5 flex items-center gap-2">
            <DollarSign size={16} className="text-purple-400" />
            Category Breakdown
          </h2>
          {loading.expenses ? <LoadingSpinner text="Loading chart..." /> : <CategoryChart data={categoryData} />}
        </div>
      </div>

      {/* ── ROI + Automation Row ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-300 mb-5 flex items-center gap-2">
            <BarChart3 size={16} className="text-emerald-400" />
            ROI: Detected Waste vs Recovered Savings
          </h2>
          <ROIChart data={roiGraphData} />
        </div>
        <AutomationWidget status={policyStatus} />
      </div>

      {/* ── SLA + Top Leakage Row ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SLAAlertPanel slaAlerts={slaAlerts} />

        {/* Top Cost Leakage Sources */}
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-4">
            <AlertTriangle size={16} className="text-red-400" />
            Top Cost Leakage Sources
          </h2>
          {savingsSummary.topLeakageSources?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-white/10">
                    <th className="text-left py-2">Vendor</th>
                    <th className="text-left py-2">Category</th>
                    <th className="text-right py-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {savingsSummary.topLeakageSources.map((src) => (
                    <tr key={src.name} className="border-b border-white/5">
                      <td className="py-2 text-slate-300 font-medium">{src.vendor}</td>
                      <td className="py-2 text-slate-400 capitalize">{src.category}</td>
                      <td className="py-2 text-right text-red-400 font-semibold">{fmt(src.amount || src.loss)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500 text-sm">
              Run AI Analysis to detect top leakage sources
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Anomalies Preview ─────────────────────────── */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-400" />
            Recent Anomalies
          </h2>
          <button onClick={() => navigate('/anomalies')} className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
            View all →
          </button>
        </div>
        {loading.expenses ? (
          <LoadingSpinner text="Loading..." />
        ) : anomalies.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">
            No anomalies detected yet. Upload data and run analysis.
          </div>
        ) : (
          <div className="space-y-3">
            {anomalies.slice(0, 5).map((a) => (
              <div key={a._id} className="flex items-start gap-4 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <span className={`badge-${a.severity} inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold`}>
                  {a.severity}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-300 truncate">{a.description}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Est. loss: <span className="text-red-400 font-semibold">{fmt(a.estimatedLoss)}</span>
                    {a.slaBreached && (
                      <span className="ml-3 text-red-400 font-semibold">⚠️ SLA Breached</span>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
