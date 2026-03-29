import React, { useEffect } from 'react'
import toast from 'react-hot-toast'
import { PlayCircle, Mail, Webhook, Ticket } from 'lucide-react'
import SeverityBadge from '../components/SeverityBadge'
import LoadingSpinner from '../components/LoadingSpinner'
import useStore from '../store/useStore'
import { getRecommendations } from '../api'

const fmt = (n) => `₹${(n || 0).toLocaleString('en-IN')}`

export default function ExecutionLogsPage() {
  const { recommendations, setRecommendations, loading, setLoading } = useStore()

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

  const executed = recommendations.filter((r) => r.status === 'executed')

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100" style={{ letterSpacing: '-0.02em' }}>Execution Logs</h1>
        <p className="text-slate-400 mt-1 text-sm">{executed.length} actions executed by the AI system</p>
      </div>

      {loading.recommendations ? (
        <div className="glass-card p-16 flex justify-center"><LoadingSpinner text="Loading execution logs..." /></div>
      ) : executed.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <PlayCircle size={40} className="text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No actions executed yet. Accept recommendations to trigger execution.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Vendor</th>
                <th>Savings</th>
                <th>Simulated Notifications</th>
                <th>Status</th>
                <th>Executed At</th>
              </tr>
            </thead>
            <tbody>
              {executed.map((rec) => (
                <tr key={rec._id}>
                  <td>
                    <div className="text-sm text-slate-200 font-medium">{rec.action}</div>
                    {rec.category && (
                      <div className="text-xs text-slate-500 capitalize mt-0.5">{rec.category}</div>
                    )}
                  </td>
                  <td className="text-slate-300 text-sm">{rec.vendor || '—'}</td>
                  <td className="text-emerald-400 font-semibold text-sm">{fmt(rec.estimatedSavings)}</td>
                  <td>
                    <div className="flex gap-2 flex-wrap">
                      <span className="flex items-center gap-1 text-xs text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full border border-blue-400/20">
                        <Mail size={10} /> Email
                      </span>
                      <span className="flex items-center gap-1 text-xs text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded-full border border-purple-400/20">
                        <Webhook size={10} /> Slack
                      </span>
                      {rec.priority === 'high' && (
                        <span className="flex items-center gap-1 text-xs text-orange-400 bg-orange-400/10 px-2 py-0.5 rounded-full border border-orange-400/20">
                          <Ticket size={10} /> Jira
                        </span>
                      )}
                    </div>
                  </td>
                  <td><SeverityBadge variant="executed">Executed</SeverityBadge></td>
                  <td className="text-slate-400 text-xs">
                    {rec.executedAt ? new Date(rec.executedAt).toLocaleString('en-IN') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
