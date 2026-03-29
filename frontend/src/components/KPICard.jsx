import React from 'react'

/**
 * KPI metric card with icon, value, label, and optional trend.
 */
export default function KPICard({ icon: Icon, label, value, subtitle, color = 'indigo', large = false }) {
  const colorMap = {
    indigo: { bg: 'rgba(99,102,241,0.12)', icon: '#818cf8', border: 'rgba(99,102,241,0.2)', glow: 'glow-indigo' },
    emerald: { bg: 'rgba(16,185,129,0.1)', icon: '#34d399', border: 'rgba(16,185,129,0.2)', glow: 'glow-emerald' },
    red: { bg: 'rgba(239,68,68,0.1)', icon: '#f87171', border: 'rgba(239,68,68,0.2)', glow: 'glow-red' },
    amber: { bg: 'rgba(245,158,11,0.1)', icon: '#fbbf24', border: 'rgba(245,158,11,0.2)', glow: 'glow-amber' },
  }
  const c = colorMap[color] || colorMap.indigo

  return (
    <div className="glass-card glass-card-hover p-6 animate-fade-in-up" style={{ border: `1px solid ${c.border}` }}>
      <div className="flex items-start justify-between mb-4">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: c.bg }}>
          <Icon size={22} style={{ color: c.icon }} />
        </div>
      </div>
      <div className={`font-bold gradient-text mb-1`} style={{ fontSize: large ? '2rem' : '1.5rem', lineHeight: 1 }}>
        {value}
      </div>
      <div className="text-sm font-semibold text-slate-300 mt-1">{label}</div>
      {subtitle && <div className="text-xs text-slate-500 mt-1">{subtitle}</div>}
    </div>
  )
}
