import { Theme } from '../../types';

type AgentType = 'orchestrator' | 'sla-monitor' | 'risk-detector' | 'reminder-agent' | 'reporting-agent';

interface AgentBadgeProps {
  theme: Theme;
  agentType: AgentType;
  size?: 'sm' | 'md';
  showDot?: boolean;
}

const agentConfig: Record<AgentType, { label: string; color: string; darkBg: string; lightBg: string; lightColor: string; dot: string }> = {
  orchestrator: { label: 'Orchestrator', color: '#a855f7', darkBg: 'rgba(168,85,247,0.15)', lightBg: 'rgba(124,58,237,0.08)', lightColor: '#7c3aed', dot: '#a855f7' },
  'sla-monitor': { label: 'SLA Monitor', color: '#00e5ff', darkBg: 'rgba(0,229,255,0.12)', lightBg: 'rgba(8,145,178,0.08)', lightColor: '#0891b2', dot: '#00e5ff' },
  'risk-detector': { label: 'Risk Detector', color: '#ef4444', darkBg: 'rgba(239,68,68,0.12)', lightBg: 'rgba(220,38,38,0.07)', lightColor: '#dc2626', dot: '#ef4444' },
  'reminder-agent': { label: 'Reminder Agent', color: '#f59e0b', darkBg: 'rgba(245,158,11,0.12)', lightBg: 'rgba(217,119,6,0.07)', lightColor: '#d97706', dot: '#f59e0b' },
  'reporting-agent': { label: 'Reporting Agent', color: '#10b981', darkBg: 'rgba(16,185,129,0.12)', lightBg: 'rgba(5,150,105,0.07)', lightColor: '#059669', dot: '#10b981' },
};

export default function AgentBadge({ theme, agentType, size = 'sm', showDot = true }: AgentBadgeProps) {
  const isDark = theme === 'dark';
  const config = agentConfig[agentType];
  const color = isDark ? config.color : config.lightColor;
  const bg = isDark ? config.darkBg : config.lightBg;

  return (
    <span
      style={{
        background: bg,
        color: color,
        border: `1px solid ${color}30`,
        borderRadius: '20px',
        padding: size === 'sm' ? '2px 8px' : '4px 12px',
        fontSize: size === 'sm' ? '10px' : '11px',
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        whiteSpace: 'nowrap',
      }}
    >
      {showDot && (
        <span
          style={{
            width: size === 'sm' ? '5px' : '6px',
            height: size === 'sm' ? '5px' : '6px',
            borderRadius: '50%',
            background: config.dot,
            flexShrink: 0,
          }}
        />
      )}
      {config.label}
    </span>
  );
}
