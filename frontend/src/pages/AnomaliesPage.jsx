import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { AlertTriangle, Filter } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import useStore from '../store/useStore'
import { getAnomalies } from '../api'

const TYPE_LABELS = {
  duplicate_transaction: '🔁 Duplicate',
  spending_spike: '📈 Spike',
  unused_subscription: '💤 Unused Sub',
  budget_overrun: '💰 Overrun',
  irregular_pattern: '🔀 Irregular',
}

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

export default function AnomaliesPage() {
  const { anomalies, setAnomalies, loading, setLoading } = useStore()
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const fetch = async () => {
      setLoading('anomalies', true)
      try {
        const res = await getAnomalies({ status: 'all' })
        setAnomalies(res.data || [])
      } catch (e) { toast.error(e.message) }
      finally { setLoading('anomalies', false) }
    }
    fetch()
  }, [])

  const displayed = filter === 'all' ? anomalies : anomalies.filter((a) => a.severity === filter)

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>
            Anomaly Detection
          </h1>
          <p className="text-slate-400 mt-1 text-sm">
            {anomalies.length} anomalies detected — Total loss: <span className="text-red-400 font-semibold">
              {fmt(anomalies.reduce((s, a) => s + (a.estimatedLoss || 0), 0))}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-500" />
          {['all', 'critical', 'high', 'medium', 'low'].map((v) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                filter === v
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              style={filter !== v ? { background: 'rgba(255,255,255,0.05)' } : {}}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading.anomalies ? (
        <div className="glass-card p-16 flex justify-center"><LoadingSpinner text="Fetching anomalies..." /></div>
      ) : displayed.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <AlertTriangle size={40} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No anomalies found. Run AI analysis from the dashboard.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((a, i) => (
            <div key={a._id} className="glass-card glass-card-hover p-5" style={{ animationDelay: `${i * 0.04}s` }}>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 mt-0.5">
                  <AlertTriangle size={20} className={
                    a.severity === 'critical' ? 'text-red-400' :
                    a.severity === 'high' ? 'text-orange-400' :
                    a.severity === 'medium' ? 'text-yellow-400' : 'text-green-400'
                  } />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <SeverityBadge variant={a.severity} />
                    <span className="text-xs px-2 py-0.5 rounded-full text-slate-400"
                      style={{ background: 'rgba(255,255,255,0.06)' }}>
                      {TYPE_LABELS[a.type] || a.type}
                    </span>
                    {a.vendor && (
                      <span className="text-xs text-slate-500 font-medium">{a.vendor}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{a.description}</p>
                  <div className="flex items-center gap-6 mt-3">
                    <span className="text-xs text-slate-500">
                      Estimated Loss: <span className="text-red-400 font-semibold text-sm">{fmt(a.estimatedLoss)}</span>
                    </span>
                    {a.category && (
                      <span className="text-xs text-slate-500 capitalize">
                        Category: <span className="text-slate-300">{a.category}</span>
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Detected: {new Date(a.detectedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  {a.relatedExpenseIds?.length > 0 && (
                    <p className="text-xs text-slate-600 mt-2">
                      {a.relatedExpenseIds.length} related transaction{a.relatedExpenseIds.length > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
                <div className="flex-shrink-0">
                  <SeverityBadge variant={a.status === 'active' ? 'pending' : 'executed'}>
                    {a.status}
                  </SeverityBadge>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
