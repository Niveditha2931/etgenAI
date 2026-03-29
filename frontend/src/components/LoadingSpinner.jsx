import React from 'react'

export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = { sm: 20, md: 32, lg: 48 }
  const s = sizes[size] || 32
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        style={{
          width: s, height: s,
          border: `3px solid rgba(99,102,241,0.15)`,
          borderTop: `3px solid #6366f1`,
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      {text && <p className="text-sm text-slate-400">{text}</p>}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
