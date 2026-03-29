import React from 'react'

/**
 * Severity / status badge with pill styling.
 * variant: 'critical' | 'high' | 'medium' | 'low' | 'pending' | 'executed' | 'rejected' | 'accepted'
 */
export default function SeverityBadge({ variant, children }) {
  return (
    <span
      className={`badge-${variant} inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide`}
    >
      {children || variant}
    </span>
  )
}

/**
 * Agent-specific badge.
 * agent: 'DataAgent' | 'AnomalyAgent' | 'DecisionAgent' | 'ExecutionAgent' | 'AuditAgent' | 'System'
 */
export function AgentBadge({ agent }) {
  const key = agent.replace('Agent', '').toLowerCase()
  const label = agent
  return (
    <span className={`badge-agent-${key} inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold`}>
      {label}
    </span>
  )
}
