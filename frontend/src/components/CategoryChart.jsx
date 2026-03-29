import React from 'react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = ['#6366f1', '#8b5cf6', '#f87171', '#34d399', '#fbbf24', '#22d3ee', '#f472b6', '#a78bfa']

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const p = payload[0]
  return (
    <div style={{ background: '#1a1a27', border: '1px solid rgba(99,102,241,0.3)', borderRadius: 10, padding: '10px 14px' }}>
      <p style={{ color: p.payload.fill, fontSize: 13, fontWeight: 600 }}>{p.name}</p>
      <p style={{ color: '#cbd5e1', fontSize: 13 }}>₹{p.value?.toLocaleString('en-IN')}</p>
      <p style={{ color: '#64748b', fontSize: 11 }}>{((p.payload.percent || 0) * 100).toFixed(1)}% of total</p>
    </div>
  )
}

export default function CategoryChart({ data }) {
  if (!data?.length) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-500 text-sm">
        No category data. Upload expenses to see breakdown.
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%" cy="50%"
          innerRadius={55} outerRadius={85}
          paddingAngle={3}
          dataKey="value"
          nameKey="name"
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          iconType="circle" iconSize={8}
          wrapperStyle={{ fontSize: 11, color: '#94a3b8' }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
