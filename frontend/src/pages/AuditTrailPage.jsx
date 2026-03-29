import React, { useEffect } from 'react'
import toast from 'react-hot-toast'
import { ScrollText, CheckCircle2, AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { AgentBadge } from '../components/SeverityBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import useStore from '../store/useStore'
import { getAuditLogs } from '../api'

const SEVERITY_ICON = {
  success : <CheckCircle2 size={14} className="text-emerald-400" />,
  warning : <AlertTriangle size={14} className="text-yellow-400" />,
  error   : <AlertCircle size={14} className="text-red-400" />,
  info    : <Info size={14} className="text-blue-400" />,
}

const SEVERITY_LINE_COLOR = {
  success : '#34d399',
  warning : '#facc15',
  error   : '#f87171',
  info    : '#60a5fa',
}

export default function AuditTrailPage() {
  const { auditLogs, setAuditLogs, loading, setLoading } = useStore()

  useEffect(() => {
    const fetch = async () => {
      setLoading('audit', true)
      try {
        const res = await getAuditLogs({ limit: 150 })
        setAuditLogs(res.data || [])
      } catch (e) { toast.error(e.message) }
      finally { setLoading('audit', false) }
    }
    fetch()
  }, [])

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>Audit Trail</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Complete timeline of all multi-agent decisions, reasoning, and state changes
        </p>
      </div>

      {loading.audit ? (
        <div className="glass-card p-16 flex justify-center"><LoadingSpinner text="Loading audit trail..." /></div>
      ) : auditLogs.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <ScrollText size={40} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No audit entries yet. Upload data and run analysis to see the trail.</p>
        </div>
      ) : (
        <div className="glass-card p-6">
          <div className="relative">
            <div className="absolute left-5 top-0 bottom-0 w-px"
              style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.5) 0%, transparent 100%)' }} />

            <div className="space-y-0">
              {auditLogs.map((log, i) => (
                <div key={log._id} className="relative flex gap-4 pb-6" style={{ animationDelay: `${i * 0.02}s` }}>
                  {/* Timeline dot */}
                  <div className="flex-shrink-0 w-10 flex justify-center">
                    <div className="w-[18px] h-[18px] rounded-full flex items-center justify-center mt-1"
                      style={{
                        background : '#12121a',
                        border     : `2px solid ${SEVERITY_LINE_COLOR[log.severity] || '#6366f1'}`,
                        zIndex     : 1,
                        boxShadow  : `0 0 8px ${SEVERITY_LINE_COLOR[log.severity] || '#6366f1'}40`,
                      }}>
                      <div className="w-1.5 h-1.5 rounded-full"
                        style={{ background: SEVERITY_LINE_COLOR[log.severity] || '#6366f1' }} />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <AgentBadge agent={log.agent} />
                      {SEVERITY_ICON[log.severity]}
                      <span className="text-sm font-semibold text-slate-200">{log.action}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">
                      {new Date(log.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>

                    {/* NEW: Reasoning field */}
                    {log.reasoning && (
                      <div className="mb-2 px-3 py-1.5 rounded-lg text-xs text-indigo-300 italic"
                        style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                        💡 {log.reasoning}
                      </div>
                    )}

                    {/* Details */}
                    {log.details && Object.keys(log.details).length > 0 && (
                      <details className="group">
                        <summary className="text-xs text-indigo-400 cursor-pointer hover:text-indigo-300 select-none">
                          View details ▸
                        </summary>
                        <pre className="mt-2 text-xs text-slate-500 bg-black/20 rounded-lg p-3 overflow-auto max-h-40 leading-relaxed">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </details>
                    )}

                    {/* NEW: Before / After state diff */}
                    {(log.beforeState && typeof log.beforeState === 'object' && Object.keys(log.beforeState).length > 0) && (
                      <details className="mt-1 group">
                        <summary className="text-xs text-amber-500 cursor-pointer hover:text-amber-400 select-none">
                          Before → After State ▸
                        </summary>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div>
                            <p className="text-xs text-slate-600 mb-1 font-semibold">Before</p>
                            <pre className="text-xs text-red-400/80 bg-black/20 rounded-lg p-2 overflow-auto max-h-28 leading-relaxed">
                              {JSON.stringify(log.beforeState, null, 2)}
                            </pre>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600 mb-1 font-semibold">After</p>
                            <pre className="text-xs text-emerald-400/80 bg-black/20 rounded-lg p-2 overflow-auto max-h-28 leading-relaxed">
                              {JSON.stringify(log.afterState, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
