import { TrendingDown, TrendingUp, AlertTriangle, CheckCircle, Zap } from 'lucide-react';
import { Theme, Language } from '../../types';

interface CEOExecDashboardProps {
  theme: Theme;
  language: Language;
}

export default function CEOExecDashboard({ theme, language }: CEOExecDashboardProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';

  const bg = isDark ? '#080c14' : '#f1f5f9';
  const cardBg = isDark ? '#111827' : '#ffffff';
  const border = isDark ? 'rgba(0,229,255,0.12)' : '#e2e8f0';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#64748b' : '#94a3b8';

  const kpis = [
    {
      label: isEN ? 'Revenue at Risk' : 'Chiffre d\'affaires à risque',
      value: '€2.3M',
      change: '-15%',
      isPositive: true,
      icon: TrendingDown,
      color: '#ef4444',
      trend: isEN ? 'Down from €2.7M' : 'Baisse de 2,7 M€',
    },
    {
      label: isEN ? 'On-Time Delivery' : 'Livraison dans les délais',
      value: '70%',
      change: '+5%',
      isPositive: true,
      icon: TrendingUp,
      color: '#10b981',
      trend: isEN ? 'Improved from 65%' : 'Amélioration de 65%',
    },
    {
      label: isEN ? 'SLA Breaches' : 'Dépassements SLA',
      value: '23',
      change: '-8',
      isPositive: true,
      icon: TrendingDown,
      color: '#f59e0b',
      trend: isEN ? 'Down from 31' : 'Baisse de 31',
    },
    {
      label: isEN ? 'Compliance Score' : 'Score de conformité',
      value: '73%',
      change: '+5%',
      isPositive: true,
      icon: TrendingUp,
      color: '#00e5ff',
      trend: isEN ? 'Target: 85%' : 'Cible : 85%',
    },
  ];

  const riskMatrix = [
    { severity: isEN ? 'Critical' : 'Critique', count: 8, exposure: '€1.2M', action: isEN ? 'Escalate' : 'Escalader', color: '#ef4444' },
    { severity: isEN ? 'High' : 'Élevé', count: 15, exposure: '€0.8M', action: isEN ? 'Monitor' : 'Surveiller', color: '#f59e0b' },
    { severity: isEN ? 'Medium' : 'Moyen', count: 32, exposure: '€0.3M', action: isEN ? 'Track' : 'Suivre', color: '#00e5ff' },
  ];

  const performanceByPerimeter = [
    { name: 'MOA INTERNATIONAL', sla: '52%', onTime: 8, atRisk: 4, breached: 8, trend: '↓' },
    { name: 'MOE GLE', sla: '78%', onTime: 25, atRisk: 8, breached: 4, trend: '↑' },
    { name: 'MOE JAVA/NET', sla: '72%', onTime: 12, atRisk: 5, breached: 3, trend: '→' },
    { name: 'MOA IMATCH', sla: '68%', onTime: 10, atRisk: 6, breached: 4, trend: '↑' },
  ];

  return (
    <div style={{ background: bg, minHeight: '100vh', padding: '24px' }}>
      {/* Executive Summary Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ color: textPrimary, fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>
          {isEN ? 'Executive Dashboard' : 'Tableau de Bord Exécutif'}
        </h1>
        <p style={{ color: textSecondary, fontSize: '13px' }}>
          {isEN ? 'Real-time PMO intelligence — Risk exposure, compliance, SLA health at a glance' : 'Intelligence PMO en temps réel — Exposition au risque, conformité, santé SLA en un coup d\'œil'}
        </p>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} style={{
              background: cardBg,
              border: `1px solid ${border}`,
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ color: textSecondary, fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>
                    {kpi.label}
                  </p>
                  <div style={{ fontSize: '28px', fontWeight: 900, color: textPrimary, fontFamily: 'monospace' }}>
                    {kpi.value}
                  </div>
                </div>
                <Icon size={20} style={{ color: kpi.color }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: kpi.isPositive ? '#10b981' : '#ef4444', fontSize: '12px', fontWeight: 700 }}>
                  {kpi.isPositive ? '✓' : '⚠'} {kpi.change}
                </span>
                <span style={{ color: textSecondary, fontSize: '11px' }}>{kpi.trend}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Risk Matrix */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '28px' }}>
        {/* Risk Breakdown */}
        <div style={{
          background: cardBg,
          border: `1px solid ${border}`,
          borderRadius: '12px',
          padding: '24px',
        }}>
          <h2 style={{ color: textPrimary, fontSize: '14px', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} style={{ color: '#ef4444' }} />
            {isEN ? 'Risk Matrix by Severity' : 'Matrice des risques par sévérité'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {riskMatrix.map((row, i) => (
              <div key={i} style={{
                display: 'grid',
                gridTemplateColumns: '0.8fr 0.6fr 0.6fr 1fr',
                gap: '12px',
                alignItems: 'center',
                padding: '12px',
                background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                borderRadius: '8px',
                borderLeft: `4px solid ${row.color}`,
              }}>
                <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{row.severity}</div>
                <div style={{ color: textSecondary, fontSize: '12px' }}>{row.count} {isEN ? 'tickets' : 'tickets'}</div>
                <div style={{ color: row.color, fontSize: '12px', fontWeight: 700 }}>{row.exposure}</div>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  <button style={{
                    background: `${row.color}15`,
                    border: `1px solid ${row.color}40`,
                    color: row.color,
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '10px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}>
                    {row.action}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Key Alerts */}
        <div style={{
          background: cardBg,
          border: `1px solid ${border}`,
          borderRadius: '12px',
          padding: '24px',
        }}>
          <h2 style={{ color: textPrimary, fontSize: '14px', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={16} style={{ color: '#f59e0b' }} />
            {isEN ? 'Immediate Actions' : 'Actions immédiates'}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ padding: '12px', background: 'rgba(239,68,68,0.1)', borderRadius: '8px', borderLeft: '3px solid #ef4444' }}>
              <p style={{ color: '#ef4444', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                {isEN ? 'URGENT' : 'URGENT'}: MAC3-13235
              </p>
              <p style={{ color: textSecondary, fontSize: '10px' }}>
                {isEN ? '7 days overdue, escalate now' : '7 jours de retard, escalader maintenant'}
              </p>
            </div>
            <div style={{ padding: '12px', background: 'rgba(245,158,11,0.1)', borderRadius: '8px', borderLeft: '3px solid #f59e0b' }}>
              <p style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                {isEN ? 'WARNING' : 'ALERTE'}: MOA INTL
              </p>
              <p style={{ color: textSecondary, fontSize: '10px' }}>
                {isEN ? '8 deliverables at risk' : '8 livrables à risque'}
              </p>
            </div>
            <div style={{ padding: '12px', background: 'rgba(0,229,255,0.1)', borderRadius: '8px', borderLeft: '3px solid #00e5ff' }}>
              <p style={{ color: '#00e5ff', fontSize: '11px', fontWeight: 700, marginBottom: '2px' }}>
                {isEN ? 'INFO' : 'INFO'}: Compliance
              </p>
              <p style={{ color: textSecondary, fontSize: '10px' }}>
                {isEN ? 'Audit ready — 73% score' : 'Audit prêt — Score 73%'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Performance by Perimeter */}
      <div style={{
        background: cardBg,
        border: `1px solid ${border}`,
        borderRadius: '12px',
        padding: '24px',
      }}>
        <h2 style={{ color: textPrimary, fontSize: '14px', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle size={16} style={{ color: '#10b981' }} />
          {isEN ? 'Performance by Perimeter' : 'Performance par périmètre'}
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc', borderBottom: `1px solid ${border}` }}>
                <th style={{ padding: '12px', textAlign: 'left', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  {isEN ? 'Perimeter' : 'Périmètre'}
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  SLA {isEN ? 'Score' : 'Score'}
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  ✓ {isEN ? 'On Time' : 'Délais'}
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  ⚠ {isEN ? 'At Risk' : 'À risque'}
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  ✗ {isEN ? 'Breached' : 'Dépassé'}
                </th>
                <th style={{ padding: '12px', textAlign: 'center', color: textSecondary, fontSize: '11px', fontWeight: 700, textTransform: 'uppercase' }}>
                  {isEN ? 'Trend' : 'Tendance'}
                </th>
              </tr>
            </thead>
            <tbody>
              {performanceByPerimeter.map((p, i) => (
                <tr key={i} style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px', color: textPrimary, fontSize: '12px', fontWeight: 600 }}>{p.name}</td>
                  <td style={{ padding: '12px', textAlign: 'center', color: parseInt(p.sla) > 70 ? '#10b981' : '#ef4444', fontSize: '12px', fontWeight: 700 }}>{p.sla}</td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#10b981', fontSize: '12px', fontWeight: 600 }}>{p.onTime}</td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#f59e0b', fontSize: '12px', fontWeight: 600 }}>{p.atRisk}</td>
                  <td style={{ padding: '12px', textAlign: 'center', color: '#ef4444', fontSize: '12px', fontWeight: 600 }}>{p.breached}</td>
                  <td style={{ padding: '12px', textAlign: 'center', color: p.trend === '↑' ? '#10b981' : p.trend === '↓' ? '#ef4444' : textSecondary, fontSize: '14px', fontWeight: 700 }}>
                    {p.trend}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Notes */}
      <div style={{ marginTop: '28px', padding: '16px', background: isDark ? 'rgba(0,229,255,0.05)' : 'rgba(8,145,178,0.05)', borderRadius: '8px', borderLeft: '3px solid #00e5ff' }}>
        <p style={{ color: textSecondary, fontSize: '11px', margin: 0 }}>
          📊 {isEN ? 'This dashboard updates every 5 minutes. AI agents are continuously monitoring 1,000+ MAC3 tickets and 10,000+ deliverables. For detailed analysis, see Critical Risks page.' : 'Ce tableau de bord se met à jour toutes les 5 minutes. Les agents IA surveillent continuellement 1 000+ tickets MAC3 et 10 000+ livrables. Pour une analyse détaillée, consultez la page Risques critiques.'}
        </p>
      </div>
    </div>
  );
}
