import axios from 'axios'

const api = axios.create({
  baseURL : '/api',
  timeout : 30000,
  headers : { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => config, (error) => Promise.reject(error))
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message = err.response?.data?.message || err.message || 'Network error'
    return Promise.reject(new Error(message))
  }
)

// ── Expense / Upload ─────────────────────────────────────────────────────
export const uploadCSV    = (file) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
export const getExpenses  = (params = {}) => api.get('/expenses', { params })

// ── Anomalies ────────────────────────────────────────────────────────────
export const getAnomalies = (params = {}) => api.get('/anomalies', { params })
export const runAnalysis  = ()             => api.post('/anomalies/run-analysis')

// ── Recommendations ──────────────────────────────────────────────────────
export const getRecommendations = (params = {}) => api.get('/recommendations', { params })
export const executeAction = (recommendationId, action, reason = '') =>
  api.post('/recommendations/execute', { recommendationId, action, reason })

// ── Audit ────────────────────────────────────────────────────────────────
export const getAuditLogs = (params = {}) => api.get('/audit', { params })

// ── Policy (NEW) ─────────────────────────────────────────────────────────
export const runPolicy      = ()  => api.post('/policy/run')
export const getPolicyStatus = () => api.get('/policy/status')

// ── Savings / ROI (NEW) ──────────────────────────────────────────────────
export const getSavingsSummary = () => api.get('/savings/summary')
export const getROIGraph       = () => api.get('/savings/roi-graph')

// ── SLA (NEW) ────────────────────────────────────────────────────────────
export const getSLAAlerts = () => api.get('/sla/alerts')
export const runSLACheck  = () => api.post('/sla/check')

// ── Health ───────────────────────────────────────────────────────────────
export const healthCheck = () => api.get('/health')

export default api
