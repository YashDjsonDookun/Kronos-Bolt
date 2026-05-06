import { TrendingUp, TrendingDown, Ticket, Package, CheckCircle, AlertTriangle, Activity } from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import { Theme } from '../../types';

interface MetricCardProps {
  theme: Theme;
  label: string;
  value: string | number;
  subtitle: string;
  trend?: number;
  color: 'cyan' | 'purple' | 'green' | 'red' | 'amber';
  icon: string;
  onClick?: () => void;
}

const iconMap: Record<string, React.ComponentType<LucideProps>> = {
  ticket: Ticket,
  package: Package,
  'check-circle': CheckCircle,
  'alert-triangle': AlertTriangle,
  activity: Activity,
};

const colorMap = {
  cyan: {
    dark: { text: '#00e5ff', bg: 'rgba(0,229,255,0.1)', border: 'rgba(0,229,255,0.2)', glow: '0 0 20px rgba(0,229,255,0.15)' },
    light: { text: '#0891b2', bg: 'rgba(8,145,178,0.08)', border: '#bae6fd', glow: 'none' },
  },
  purple: {
    dark: { text: '#a855f7', bg: 'rgba(168,85,247,0.1)', border: 'rgba(168,85,247,0.2)', glow: '0 0 20px rgba(168,85,247,0.15)' },
    light: { text: '#7c3aed', bg: 'rgba(124,58,237,0.06)', border: '#ddd6fe', glow: 'none' },
  },
  green: {
    dark: { text: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)', glow: '0 0 20px rgba(16,185,129,0.15)' },
    light: { text: '#059669', bg: 'rgba(5,150,105,0.06)', border: '#a7f3d0', glow: 'none' },
  },
  red: {
    dark: { text: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)', glow: '0 0 20px rgba(239,68,68,0.15)' },
    light: { text: '#dc2626', bg: 'rgba(220,38,38,0.05)', border: '#fca5a5', glow: 'none' },
  },
  amber: {
    dark: { text: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)', glow: '0 0 20px rgba(245,158,11,0.15)' },
    light: { text: '#d97706', bg: 'rgba(217,119,6,0.06)', border: '#fde68a', glow: 'none' },
  },
};

export default function MetricCard({ theme, label, value, subtitle, trend, color, icon, onClick }: MetricCardProps) {
  const isDark = theme === 'dark';
  const c = colorMap[color][isDark ? 'dark' : 'light'];
  const Icon = iconMap[icon] || Activity;

  return (
    <div
      onClick={onClick}
      style={{
        background: isDark ? '#111827' : '#ffffff',
        border: `1px solid ${isDark ? c.border : c.border}`,
        boxShadow: isDark ? c.glow : '0 1px 4px rgba(0,0,0,0.07)',
        borderRadius: '12px',
        padding: '20px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s',
      }}
      className={`group ${onClick ? 'hover:scale-[1.02]' : ''}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '8px' }}
        >
          <Icon size={20} style={{ color: c.text }} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>

      <div style={{ color: c.text }} className="text-2xl font-bold mb-1 font-mono">
        {value}
      </div>

      <div style={{ color: isDark ? '#f0f9ff' : '#0f172a' }} className="text-sm font-semibold mb-1">
        {label}
      </div>

      <div style={{ color: isDark ? '#64748b' : '#94a3b8' }} className="text-xs">
        {subtitle}
      </div>
    </div>
  );
}
