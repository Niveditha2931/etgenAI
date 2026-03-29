import React from 'react'
import { Bot, Users, Zap } from 'lucide-react'

export default function AutomationWidget({ status = {} }) {
  const { autoExecuted = 0, sentForApproval = 0, automationRate = 0 } = status

  // Circular SVG progress
  const radius = 40
  const circumference = 2 * Math.PI * radius
  const dash = (automationRate / 100) * circumference

  return (
    <div className="glass-card p-6 flex flex-col gap-5">
      <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
        <Bot size={16} className="text-indigo-400" />
        Automation Engine
      </h2>

      {/* Circular progress */}
      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg width="100" height="100" viewBox="0 0 100 100">
            {/* Background ring */}
            <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(99,102,241,0.1)" strokeWidth="8" />
            {/* Progress ring */}
            <circle
              cx="50" cy="50" r={radius} fill="none"
              stroke="url(#ringGrad)" strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={circumference / 4}
              style={{ transition: 'stroke-dasharray 1s ease' }}
            />
            <defs>
              <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
            <text x="50" y="46" textAnchor="middle" fill="#e2e8f0" fontSize="16" fontWeight="700">{automationRate}%</text>
            <text x="50" y="62" textAnchor="middle" fill="#64748b" fontSize="9">automated</text>
          </svg>
        </div>

        <div className="flex flex-col gap-4 flex-1">
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
            <Zap size={16} className="text-indigo-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Auto-Executed</p>
              <p className="text-xl font-bold text-indigo-400">{autoExecuted}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <Users size={16} className="text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Needs Approval</p>
              <p className="text-xl font-bold text-amber-400">{sentForApproval}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
