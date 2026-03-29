import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Lightbulb, CheckCircle2, XCircle, TrendingDown, ChevronDown, Bot, Users, Brain } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import useStore from '../store/useStore'
import { getRecommendations, executeAction } from '../api'

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

const PRIORITY_COLORS = { high: 'text-red-400', medium: 'text-yellow-400', low: 'text-green-400' }

const POLICY_BADGE = {
  auto_executed    : { label: '🤖 Auto-Executed by AI',    cls: 'text-emerald-400', bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.25)' },
  sent_for_approval: { label: '👤 Awaiting Human Approval', cls: 'text-amber-400',   bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)' },
  manual           : { label: '✏️ Manual Review',           cls: 'text-slate-400',   bg: 'rgba(100,116,139,0.1)', border: 'rgba(100,116,139,0.25)' },
}

function ExplanationAccordion({ explanation }) {
  const [open, setOpen] = useState(false)
  if (!explanation?.whyItOccurred) return null

  return (
    <div className="mt-3">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
      >
        <Brain size={12} />
        AI Explanation
        <ChevronDown size={12} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>
      {open && (
        <div className="mt-3 space-y-3 rounded-xl p-4 text-xs" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <div>
            <p className="font-semibold text-indigo-300 mb-1">🔍 Why It Occurred</p>
            <p className="text-slate-400 leading-relaxed">{explanation.whyItOccurred}</p>
          </div>
          <div>
            <p className="font-semibold text-amber-300 mb-1">⚠️ What If Ignored</p>
            <p className="text-slate-400 leading-relaxed">{explanation.whatIfIgnored}</p>
          </div>
          <div>
            <p className="font-semibold text-red-300 mb-1">💼 Business Impact</p>
            <p className="text-slate-400 leading-relaxed">{explanation.businessImpact}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function RecommendationsPage() {
  const { recommendations, setRecommendations, updateRecommendation, loading, setLoading } = useStore()
  const [filter, setFilter] = useState('all')
  const [actionLoading, setActionLoading] = useState({})

  useEffect(() => {
    const fetch = async () => {
      setLoading('recommendations', true)
      try {
        const res = await getRecommendations()
        setRecommendations(res.data || [])
      } catch (e) { toast.error(e.message) }
      finally { setLoading('recommendations', false) }
    }
    fetch()
  }, [])

  const handleAction = async (id, action) => {
    setActionLoading((prev) => ({ ...prev, [id]: action }))
    try {
      await executeAction(id, action)
      updateRecommendation(id, { status: action === 'execute' ? 'executed' : 'rejected' })
      toast.success(action === 'execute' ? '✅ Executed! Email + Slack notified.' : '❌ Recommendation rejected.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setActionLoading((prev) => ({ ...prev, [id]: null }))
    }
  }

  const filters = ['all', 'pending', 'executed', 'rejected', 'failed']
  const displayed    = filter === 'all' ? recommendations : recommendations.filter((r) => r.status === filter)
  const totalSavings = recommendations.filter((r) => r.status === 'pending').reduce((s, r) => s + (r.estimatedSavings || 0), 0)
  const autoCount    = recommendations.filter(r => r.policyDecision === 'auto_executed').length

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>AI Recommendations</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Pending savings: <span className="text-emerald-400 font-semibold">{fmt(totalSavings)}</span>
            <span className="ml-4 text-indigo-400">🤖 {autoCount} auto-executed by PolicyAgent</span>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {filters.map((v) => (
            <button key={v} onClick={() => setFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${filter === v ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              style={filter !== v ? { background: 'rgba(255,255,255,0.05)' } : {}}>
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading.recommendations ? (
        <div className="glass-card p-16 flex justify-center"><LoadingSpinner text="Fetching recommendations..." /></div>
      ) : displayed.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Lightbulb size={40} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No recommendations found. Run AI analysis from the dashboard first.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {displayed.map((rec, i) => {
            const policyBadge = POLICY_BADGE[rec.policyDecision]
            return (
              <div key={rec._id} className="glass-card glass-card-hover p-6 flex flex-col gap-4" style={{ animationDelay: `${i * 0.04}s` }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Lightbulb size={16} className="text-yellow-400 flex-shrink-0" />
                      <SeverityBadge variant={rec.status} />
                      {rec.priority && (
                        <span className={`text-xs font-semibold capitalize ${PRIORITY_COLORS[rec.priority] || ''}`}>
                          {rec.priority} priority
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100 leading-snug">{rec.action}</h3>
                  </div>
                </div>

                {/* Policy Decision Badge */}
                {policyBadge && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold"
                    style={{ background: policyBadge.bg, border: `1px solid ${policyBadge.border}` }}>
                    <span className={policyBadge.cls}>{policyBadge.label}</span>
                  </div>
                )}

                <p className="text-sm text-slate-400 leading-relaxed">{rec.description}</p>

                <div className="flex items-center gap-4 py-3 px-4 rounded-xl"
                  style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                  <TrendingDown size={16} className="text-emerald-400" />
                  <div>
                    <p className="text-xs text-slate-500">Estimated Savings</p>
                    <p className="text-lg font-bold text-emerald-400">{fmt(rec.estimatedSavings)}</p>
                  </div>
                  {rec.vendor && (
                    <div className="ml-auto text-right">
                      <p className="text-xs text-slate-500">Vendor</p>
                      <p className="text-sm font-semibold text-slate-300">{rec.vendor}</p>
                    </div>
                  )}
                </div>

                {/* Smart AI Explanation accordion */}
                <ExplanationAccordion explanation={rec.explanation} />

                {rec.anomalyId && (
                  <p className="text-xs text-slate-600">
                    Linked anomaly: <span className="text-slate-500 capitalize">{rec.anomalyId.type?.replace(/_/g, ' ')}</span>
                  </p>
                )}

                {rec.policyReasoning && (
                  <p className="text-xs text-slate-600 italic">
                    <span className="text-indigo-500 font-semibold">Policy: </span>{rec.policyReasoning.substring(0, 120)}...
                  </p>
                )}

                {rec.status === 'pending' && (
                  <div className="flex gap-3 mt-auto">
                    <button onClick={() => handleAction(rec._id, 'execute')} disabled={!!actionLoading[rec._id]}
                      className="btn-success flex-1 flex items-center justify-center gap-2">
                      {actionLoading[rec._id] === 'execute' ? <LoadingSpinner size="sm" /> : <CheckCircle2 size={14} />}
                      Accept & Execute
                    </button>
                    <button onClick={() => handleAction(rec._id, 'reject')} disabled={!!actionLoading[rec._id]}
                      className="btn-danger flex-1 flex items-center justify-center gap-2">
                      {actionLoading[rec._id] === 'reject' ? <LoadingSpinner size="sm" /> : <XCircle size={14} />}
                      Reject
                    </button>
                  </div>
                )}
                {rec.status === 'executed' && rec.executedAt && (
                  <p className="text-xs text-emerald-500 mt-auto">
                    ✅ Executed on {new Date(rec.executedAt).toLocaleString('en-IN')}
                    {rec.policyDecision === 'auto_executed' && <span className="ml-2 text-indigo-400">— 🤖 PolicyAgent</span>}
                  </p>
                )}
                {rec.status === 'rejected' && <p className="text-xs text-red-400 mt-auto">❌ Rejected</p>}
                {rec.status === 'failed' && (
                  <p className="text-xs text-orange-400 mt-auto">
                    ⚠️ Execution failed after retries — FailureAgent escalated
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
