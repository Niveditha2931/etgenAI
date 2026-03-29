import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, AlertTriangle, Lightbulb,
  PlayCircle, ScrollText, Upload, Menu, X,
  Zap, TrendingDown,
} from 'lucide-react'

const links = [
  { to: '/',               icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/anomalies',      icon: AlertTriangle,    label: 'Anomalies' },
  { to: '/recommendations',icon: Lightbulb,        label: 'Recommendations' },
  { to: '/execution',      icon: PlayCircle,       label: 'Execution Logs' },
  { to: '/audit',          icon: ScrollText,       label: 'Audit Trail' },
  { to: '/upload',         icon: Upload,           label: 'Upload Data' },
]

export default function Navbar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className="flex flex-col h-screen sticky top-0 transition-all duration-300 z-30"
      style={{
        width: collapsed ? '72px' : '240px',
        background: 'linear-gradient(180deg, #12121a 0%, #0a0a0f 100%)',
        borderRight: '1px solid rgba(99,102,241,0.12)',
        minWidth: collapsed ? '72px' : '240px',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-5 pb-4">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 animate-pulse-glow"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
          <Zap size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-sm font-700 gradient-text" style={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
              CostIQ
            </div>
            <div className="text-xs text-slate-500">AI Cost Intelligence</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto p-1.5 rounded-lg text-slate-500 hover:text-slate-300 transition-colors"
          style={{ marginLeft: collapsed ? 'auto' : 'auto' }}
        >
          {collapsed ? <Menu size={16} /> : <X size={16} />}
        </button>
      </div>

      {/* Divider */}
      <div className="mx-4 mb-4" style={{ borderTop: '1px solid rgba(99,102,241,0.1)' }} />

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer badge */}
      {!collapsed && (
        <div className="p-4">
          <div className="glass-card p-3 text-center">
            <TrendingDown size={16} className="text-emerald-400 mx-auto mb-1" />
            <div className="text-xs text-slate-400">Multi-Agent AI System</div>
            <div className="text-xs text-emerald-400 font-semibold mt-0.5">5 Agents Active</div>
          </div>
        </div>
      )}
    </aside>
  )
}
