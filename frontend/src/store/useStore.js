import { create } from 'zustand'

const useStore = create((set, get) => ({
  // ── Core Data ──────────────────────────────────────────────────────────
  expenses        : [],
  anomalies       : [],
  recommendations : [],
  auditLogs       : [],

  // ── Dashboard Stats ───────────────────────────────────────────────────
  dashboardStats  : {
    totalSpend       : 0,
    potentialSavings : 0,
    activeAnomalies  : 0,
    executedActions  : 0,
  },

  // ── NEW: ROI & Savings ────────────────────────────────────────────────
  savingsSummary  : {
    totalDetectedWaste   : 0,
    totalRecovered       : 0,
    savedToday           : 0,
    savedThisMonth       : 0,
    monthlyProjection    : 0,
    automationRate       : 0,
    autoExecutedCount    : 0,
    totalRecommendations : 0,
    executedCount        : 0,
    costReductionPercent : 0,
    topLeakageSources    : [],
  },
  roiGraphData    : [],

  // ── NEW: SLA Alerts ───────────────────────────────────────────────────
  slaAlerts       : { breached: [], atRisk: [] },

  // ── NEW: Policy Status ────────────────────────────────────────────────
  policyStatus    : {
    autoExecuted    : 0,
    sentForApproval : 0,
    total           : 0,
    automationRate  : 0,
  },

  // ── Loading Flags ─────────────────────────────────────────────────────
  loading : {
    expenses        : false,
    anomalies       : false,
    recommendations : false,
    audit           : false,
    analysis        : false,
    upload          : false,
    savings         : false,
    sla             : false,
    policy          : false,
  },

  // ── Setters ────────────────────────────────────────────────────────────
  setExpenses: (expenses) => {
    const totalSpend = expenses.reduce((s, e) => s + (e.amount || 0), 0)
    set((state) => ({ expenses, dashboardStats: { ...state.dashboardStats, totalSpend } }))
  },

  setAnomalies: (anomalies) => {
    const activeAnomalies  = anomalies.filter((a) => a.status === 'active').length
    const potentialSavings = anomalies.reduce((s, a) => s + (a.estimatedLoss || 0), 0)
    set((state) => ({ anomalies, dashboardStats: { ...state.dashboardStats, activeAnomalies, potentialSavings } }))
  },

  setRecommendations: (recommendations) => {
    const executedActions = recommendations.filter((r) => r.status === 'executed').length
    set((state) => ({ recommendations, dashboardStats: { ...state.dashboardStats, executedActions } }))
  },

  setAuditLogs       : (auditLogs)      => set({ auditLogs }),
  setSavingsSummary  : (savingsSummary) => set({ savingsSummary }),
  setROIGraphData    : (roiGraphData)   => set({ roiGraphData }),
  setSLAAlerts       : (slaAlerts)      => set({ slaAlerts }),
  setPolicyStatus    : (policyStatus)   => set({ policyStatus }),

  setLoading: (key, val) => set((state) => ({
    loading: { ...state.loading, [key]: val },
  })),

  updateRecommendation: (id, updates) =>
    set((state) => ({
      recommendations: state.recommendations.map((r) =>
        r._id === id ? { ...r, ...updates } : r
      ),
    })),
}))

export default useStore
