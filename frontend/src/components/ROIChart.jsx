import React from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

const fmt = (v) => `₹${(v || 0).toLocaleString('en-IN')}`

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card p-3 text-xs" style={{ border: '1px solid rgba(99,102,241,0.3)' }}>
      <p className="text-slate-300 font-semibold mb-2">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="mb-0.5">
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  )
}

export default function ROIChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center h-full text-slate-500 text-sm">
        No ROI data yet — run analysis to generate savings data
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="gradWaste" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#f87171" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#f87171" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gradRecovered" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#34d399" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
        <Area type="monotone" dataKey="detectedWaste" name="Detected Waste"
          stroke="#f87171" fill="url(#gradWaste)" strokeWidth={2} dot={{ r: 3, fill: '#f87171' }} />
        <Area type="monotone" dataKey="recovered" name="Recovered Savings"
          stroke="#34d399" fill="url(#gradRecovered)" strokeWidth={2} dot={{ r: 3, fill: '#34d399' }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
