import React from 'react'
import { AlertOctagon, AlertTriangle, Clock } from 'lucide-react'

export default function SLAAlertPanel({ slaAlerts = {} }) {
  const { breached = [], atRisk = [] } = slaAlerts
  const total = breached.length + atRisk.length

  if (total === 0) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2 mb-4">
          <Clock size={16} className="text-emerald-400" />
          SLA Status
        </h2>
        <div className="text-center py-4 text-emerald-400 text-sm">
          ✅ All anomalies within SLA — no alerts
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
          <AlertOctagon size={16} className="text-red-400" />
          SLA Alerts
        </h2>
        <span className="text-xs px-2 py-0.5 rounded-full font-semibold text-red-400"
          style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
          {total} alert{total !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-2 max-h-52 overflow-y-auto">
        {breached.map((a) => (
          <div key={a._id} className="flex items-start gap-2 p-3 rounded-lg"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
            <AlertOctagon size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-red-400">BREACHED — {a.daysOpen || 0} days open</p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{a.description?.substring(0, 80)}...</p>
              <p className="text-xs text-slate-600 mt-0.5 capitalize">{a.category} · {a.severity}</p>
            </div>
          </div>
        ))}

        {atRisk.map((a) => (
          <div key={a._id} className="flex items-start gap-2 p-3 rounded-lg"
            style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
            <AlertTriangle size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-amber-400">AT RISK — {a.daysOpen || 0} days open</p>
              <p className="text-xs text-slate-400 mt-0.5 truncate">{a.description?.substring(0, 80)}...</p>
              <p className="text-xs text-slate-600 mt-0.5 capitalize">{a.category} · {a.severity}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
