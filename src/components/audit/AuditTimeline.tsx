import { useState, useRef } from 'react';
import { AlertTriangle, TrendingUp, Users, ChevronRight, Zap, BarChart2, Clock, Shield, ArrowRight } from 'lucide-react';
import { Theme, Language } from '../../types';

interface AuditTimelineProps {
  theme: Theme;
  language: Language;
}

const totalTickets = 1287;
const criticalTickets = 154;
const breaches = 48;
const breachedCount = 110;
const atRisk = 56;
const escalated = 52;
const normal = 24;

const breachReasons = [
  { label: 'Allocations Delay', labelFR: 'Retard allocation', pct: 60, color: '#ef4444' },
  { label: 'Missing client inputs', labelFR: 'Données client manquantes', pct: 25, color: '#f59e0b' },
  { label: 'Internal backlog', labelFR: 'Retard interne', pct: 15, color: '#3b82f6' },
];

const incidents = [
  {
    id: 'MAC3-243', severity: 'critical', rootCause: 'Allocations Delay',
    slaActual: '6d', slaTarget: '3d', slaStatus: 'Doe 6d',
    escalationDays: 72, team: 'Team B', consultant: 'Henral Prieuts Imondie',
    escalatedAt: '32 min ago', auditRating: 6.9, stars: 4.5,
    action: 'Need: attent.huranton',
    clientEmail: 'Dear client, we have escalated MAC3-249 as our consete tiedlbreaton is delgate. You will now be consected within 2 hours.',
  },
  {
    id: 'MAC3-200', severity: 'warning', rootCause: 'Missing client inputs',
    slaActual: '4d', slaTarget: '2d', slaStatus: 'Doe 3d',
    escalationDays: 30, team: 'Team A', consultant: 'Marie Dupont',
    escalatedAt: '2h ago', auditRating: 7.2, stars: 3.5,
    action: 'Need: data collection',
    clientEmail: 'Dear client, we have escalated MAC3-263 as our consutions allocated is delayed. You will now be contacted within 2 hours.',
  },
  {
    id: 'MAC3-180', severity: 'warning', rootCause: 'Internal backlog',
    slaActual: '5d', slaTarget: '3d', slaStatus: 'Doe 5d',
    escalationDays: 45, team: 'Team C', consultant: 'Jean-Pierre Martin',
    escalatedAt: '5h ago', auditRating: 5.8, stars: 3,
    action: 'Need: resource realloc',
    clientEmail: 'Dear client, your request MAC3-180 is pending. Team is working on assignment.',
  },
];

const clientIncidents = [
  { name: 'Phoenix Innovate', desc: 'Breaching on 3 high priority SLAs, team - reset to rieiter backlog', color: '#f59e0b', count: 3 },
  { name: 'Societe Generale', desc: 'Missing deliverables: 12 CAL items overdue this week', color: '#ef4444', count: 12 },
  { name: 'BNP Paribas', desc: '5 escalations triggered for consultant overload', color: '#f59e0b', count: 5 },
];

const flowBreachData = [
  { category: 'Allocations Delay', breached: 110, atRisk: 30, escalated: 14 },
  { category: 'Missing Client Inputs', breached: 30, atRisk: 14, escalated: 0 },
  { category: 'Internal Backlog', breached: 14, atRisk: 0, escalated: 14 },
];

const deliverablesByPerimeter = [
  { name: 'MOA INTL', total: 2340, delivered: 1960, atRisk: 220, breached: 160 },
  { name: 'MOE GLE', total: 3850, delivered: 3200, atRisk: 380, breached: 270 },
  { name: 'JAVA/NET', total: 2520, delivered: 2100, atRisk: 240, breached: 180 },
  { name: 'IMATCH', total: 1610, delivered: 1300, atRisk: 180, breached: 130 },
  { name: 'INFOCENTRE', total: 1470, delivered: 1180, atRisk: 170, breached: 120 },
  { name: 'CONSO', total: 1380, delivered: 1120, atRisk: 160, breached: 100 },
  { name: 'PSGL', total: 830, delivered: 670, atRisk: 90, breached: 70 },
];

function StarRating({ stars, max = 5 }: { stars: number; max?: number }) {
  return (
    <div style={{ display: 'flex', gap: '2px', alignItems: 'center' }}>
      {Array.from({ length: max }, (_, i) => {
        const filled = i + 1 <= Math.floor(stars);
        const half = !filled && i < stars;
        return (
          <svg key={i} width="10" height="10" viewBox="0 0 12 12">
            <defs>
              {half && (
                <linearGradient id={`half-${i}`}>
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="50%" stopColor="#374151" />
                </linearGradient>
              )}
            </defs>
            <path
              d="M6 1l1.4 2.8 3.1.4-2.2 2.2.5 3.1L6 8l-2.8 1.5.5-3.1L1.5 4.2l3.1-.4z"
              fill={filled ? '#f59e0b' : half ? `url(#half-${i})` : '#374151'}
            />
          </svg>
        );
      })}
    </div>
  );
}

function Tooltip({ children, content, isDark }: { children: React.ReactNode; content: React.ReactNode; isDark: boolean }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const show = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 8, left: rect.left });
    }
    setVisible(true);
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={show} onMouseLeave={() => setVisible(false)}>
      {children}
      {visible && (
        <div style={{
          position: 'fixed',
          top: pos.top,
          left: pos.left,
          zIndex: 9999,
          background: isDark ? '#1e2a3a' : '#ffffff',
          border: isDark ? '1px solid rgba(0,229,255,0.25)' : '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '12px 14px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
          minWidth: '220px',
          maxWidth: '300px',
          pointerEvents: 'none',
        }}>
          {content}
        </div>
      )}
    </div>
  );
}

export default function AuditTimeline({ theme, language }: AuditTimelineProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [selectedRange, setSelectedRange] = useState<'7' | '30' | 'today'>('7');
  const [selectedIncident, setSelectedIncident] = useState(incidents[0]);

  const cardBg = isDark ? '#111827' : '#ffffff';
  const panelBg = isDark ? '#0d1525' : '#f8fafc';
  const border = isDark ? 'rgba(0,229,255,0.12)' : '#e2e8f0';
  const borderSubtle = isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#64748b' : '#94a3b8';
  const textMuted = isDark ? '#374151' : '#cbd5e1';
  const cyan = '#00e5ff';

  const kpiCards = [
    {
      value: '1,287',
      label: isEN ? 'Total Tickets' : 'Total Tickets',
      sub: isEN ? 'FILTER > Main file Cutser' : 'FILTRE > Principal',
      icon: <Shield size={18} />, color: cyan,
      popover: {
        title: isEN ? 'Ticket Breakdown' : 'Répartition Tickets',
        lines: [
          { label: isEN ? 'Chiffrage' : 'Chiffrage', value: '892', color: cyan },
          { label: isEN ? 'Devis' : 'Devis', value: '395', color: '#10b981' },
          { label: isEN ? 'Critical' : 'Critique', value: '154', color: '#ef4444' },
        ]
      }
    },
    {
      value: '48',
      label: isEN ? 'Critical Breaches' : 'Dépassements Critiques',
      sub: isEN ? 'FILTER > lacing Breaches' : 'FILTRE > Dépassements',
      icon: <AlertTriangle size={18} />, color: '#ef4444',
      popover: {
        title: isEN ? 'Breach Types' : 'Types de dépassements',
        lines: [
          { label: 'Allocations Delay', value: '29', color: '#ef4444' },
          { label: 'Missing Inputs', value: '12', color: '#f59e0b' },
          { label: 'Internal Backlog', value: '7', color: '#3b82f6' },
        ]
      }
    },
    {
      value: '72',
      label: isEN ? 'Escalations Triggered' : 'Escalades Déclenchées',
      sub: isEN ? 'TREND > Breaches' : 'TENDANCE > Dépassements',
      icon: <Zap size={18} />, color: '#f59e0b',
      popover: {
        title: isEN ? 'Escalation Status' : 'Statut Escalades',
        lines: [
          { label: isEN ? 'Resolved' : 'Résolues', value: '44', color: '#10b981' },
          { label: isEN ? 'Pending' : 'En attente', value: '28', color: '#f59e0b' },
          { label: isEN ? 'Overdue' : 'Retard', value: '8', color: '#ef4444' },
        ]
      }
    },
    {
      value: '$840k',
      label: isEN ? 'Revenue Impacted' : 'Revenu Impacté',
      sub: isEN ? 'TODAY > All-Time scCleators' : 'AUJOURD\'HUI > Total',
      icon: <TrendingUp size={18} />, color: '#ef4444',
      popover: {
        title: isEN ? 'Impact by Perimeter' : 'Impact par Périmètre',
        lines: [
          { label: 'MOA INTERNATIONAL', value: '$240k', color: '#ef4444' },
          { label: 'MOE GLE', value: '$320k', color: '#f59e0b' },
          { label: 'Others', value: '$280k', color: '#64748b' },
        ]
      }
    },
  ];

  const maxDeliverable = Math.max(...deliverablesByPerimeter.map(d => d.total));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        {kpiCards.map((kpi, i) => (
          <Tooltip key={i} isDark={isDark} content={
            <div>
              <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>{kpi.popover.title}</div>
              {kpi.popover.lines.map((line, li) => (
                <div key={li} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ color: textSecondary, fontSize: '11px' }}>{line.label}</span>
                  <span style={{ color: line.color, fontSize: '12px', fontWeight: 700 }}>{line.value}</span>
                </div>
              ))}
            </div>
          }>
            <div style={{
              background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '14px 16px',
              cursor: 'default', transition: 'border-color 0.2s',
            }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = kpi.color + '60')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = border)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ color: kpi.color }}>{kpi.icon}</span>
                <span style={{ color: kpi.color, fontSize: '22px', fontWeight: 800, letterSpacing: '-0.5px' }}>{kpi.value}</span>
              </div>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>{kpi.label}</div>
              <div style={{ color: textSecondary, fontSize: '10px' }}>{kpi.sub}</div>
            </div>
          </Tooltip>
        ))}
      </div>

      {/* Main row: Flow + Timeline Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '16px' }}>

        {/* Left: Audit Insights Flow */}
        <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <div style={{ color: textPrimary, fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                {isEN ? 'Audit Insights Flow' : 'Flux Audit Insights'}
              </div>
              <div style={{ color: textSecondary, fontSize: '10px', marginTop: '2px' }}>
                {isEN ? `${totalTickets.toLocaleString()} Total Tickets  >  ${criticalTickets} Critical Tickets` : `${totalTickets.toLocaleString()} Tickets au total  >  ${criticalTickets} Critiques`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button
                style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '6px', background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.3)', color: cyan, fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}
              >
                <Zap size={10} /> AUTO-EXECUTE &gt; {isEN ? 'escalate all breaches' : 'escalader tout'}
              </button>
              {(['7', '30', 'today'] as const).map(r => (
                <button key={r} onClick={() => setSelectedRange(r)} style={{
                  padding: '4px 10px', borderRadius: '6px', fontSize: '10px', fontWeight: 600, cursor: 'pointer',
                  background: selectedRange === r ? (isDark ? 'rgba(0,229,255,0.15)' : '#dbeafe') : 'transparent',
                  border: selectedRange === r ? `1px solid ${cyan}50` : isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
                  color: selectedRange === r ? cyan : textSecondary,
                }}>
                  {r === '7' ? isEN ? 'Last 7 Days' : '7 Derniers J' : r === '30' ? isEN ? 'Last 30 Days' : '30 Derniers J' : isEN ? 'Today' : 'Aujourd\'hui'}
                </button>
              ))}
            </div>
          </div>

          {/* Flow Diagram */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px', overflowX: 'auto' }}>
            {/* Total node */}
            <Tooltip isDark={isDark} content={
              <div>
                <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>{isEN ? 'All Tickets' : 'Tous Tickets'}</div>
                <div style={{ color: cyan, fontSize: '20px', fontWeight: 800 }}>{totalTickets.toLocaleString()}</div>
                <div style={{ color: textSecondary, fontSize: '10px', marginTop: '4px' }}>Chiffrage + Devis combined</div>
              </div>
            }>
              <div style={{ textAlign: 'center', cursor: 'pointer' }}>
                <div style={{ color: cyan, fontSize: '20px', fontWeight: 800 }}>{totalTickets.toLocaleString()}</div>
                <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Total Tickets' : 'Total'}</div>
              </div>
            </Tooltip>
            <ChevronRight size={14} style={{ color: textMuted, flexShrink: 0 }} />
            {/* Critical node */}
            <Tooltip isDark={isDark} content={
              <div>
                <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>{isEN ? 'Critical Tickets' : 'Tickets Critiques'}</div>
                <div style={{ color: '#ef4444', fontSize: '20px', fontWeight: 800 }}>{criticalTickets}</div>
                <div style={{ color: textSecondary, fontSize: '10px', marginTop: '4px' }}>12% of total — urgent review required</div>
              </div>
            }>
              <div style={{ textAlign: 'center', cursor: 'pointer' }}>
                <div style={{ background: 'rgba(239,68,68,0.12)', borderRadius: '6px', padding: '4px 10px', marginBottom: '3px' }}>
                  <span style={{ color: '#ef4444', fontSize: '18px', fontWeight: 800 }}>{criticalTickets}</span>
                </div>
                <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Critical' : 'Critiques'}</div>
              </div>
            </Tooltip>
            <ChevronRight size={14} style={{ color: textMuted, flexShrink: 0 }} />
            {/* Breaches node */}
            <Tooltip isDark={isDark} content={
              <div>
                <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>{isEN ? 'SLA Breaches' : 'Dépassements SLA'}</div>
                <div style={{ color: '#f59e0b', fontSize: '20px', fontWeight: 800 }}>{breaches}</div>
                <div style={{ color: textSecondary, fontSize: '10px', marginTop: '4px' }}>31% of critical — immediate action needed</div>
              </div>
            }>
              <div style={{ textAlign: 'center', cursor: 'pointer' }}>
                <div style={{ background: 'rgba(245,158,11,0.12)', borderRadius: '6px', padding: '4px 10px', marginBottom: '3px' }}>
                  <span style={{ color: '#f59e0b', fontSize: '18px', fontWeight: 800 }}>{breaches}</span>
                </div>
                <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Breaches' : 'Dépassements'}</div>
              </div>
            </Tooltip>

            {/* Sankey-like bars */}
            <div style={{ flex: 1, position: 'relative', height: '90px', minWidth: '160px' }}>
              <svg width="100%" height="90" viewBox="0 0 200 90" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="grad-breach" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity="0.2" />
                  </linearGradient>
                  <linearGradient id="grad-risk" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
                  </linearGradient>
                  <linearGradient id="grad-esc" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.2" />
                  </linearGradient>
                  <linearGradient id="grad-ok" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
                  </linearGradient>
                </defs>
                <path d="M0,0 C80,0 120,0 200,0 L200,38 C120,38 80,45 0,48 Z" fill="url(#grad-breach)" />
                <path d="M0,48 C80,45 120,53 200,38 L200,60 C120,60 80,65 0,64 Z" fill="url(#grad-risk)" />
                <path d="M0,64 C80,65 120,70 200,60 L200,78 C120,78 80,80 0,80 Z" fill="url(#grad-esc)" />
                <path d="M0,80 C80,80 120,85 200,78 L200,90 C120,90 80,90 0,90 Z" fill="url(#grad-ok)" />
              </svg>
              <div style={{ position: 'absolute', right: '-4px', top: '2px', color: '#ef4444', fontSize: '11px', fontWeight: 700 }}>{breachedCount}</div>
              <div style={{ position: 'absolute', right: '-4px', top: '30px', color: '#f59e0b', fontSize: '11px', fontWeight: 700 }}>{atRisk}</div>
              <div style={{ position: 'absolute', right: '-4px', top: '52px', color: '#3b82f6', fontSize: '11px', fontWeight: 700 }}>{escalated}</div>
              <div style={{ position: 'absolute', right: '-4px', top: '72px', color: '#10b981', fontSize: '11px', fontWeight: 700 }}>{normal}</div>
            </div>

            {/* Status labels */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
              {[
                { label: 'Breached', color: '#ef4444', val: breachedCount },
                { label: 'At risk', color: '#f59e0b', val: atRisk },
                { label: 'Escalated', color: '#3b82f6', val: escalated },
                { label: 'Normal', color: '#10b981', val: normal },
              ].map((s, si) => (
                <Tooltip key={si} isDark={isDark} content={
                  <div>
                    <div style={{ color: s.color, fontSize: '14px', fontWeight: 700 }}>{s.val} {s.label}</div>
                    <div style={{ color: textSecondary, fontSize: '10px', marginTop: '4px' }}>
                      {s.label === 'Breached' ? 'SLA exceeded — escalation required' :
                        s.label === 'At risk' ? 'SLA at risk within 48h' :
                          s.label === 'Escalated' ? 'Escalation in progress' : 'On track, no action needed'}
                    </div>
                  </div>
                }>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: s.color, flexShrink: 0 }} />
                    <span style={{ color: s.color, fontSize: '10px', fontWeight: 600 }}>{s.label}</span>
                  </div>
                </Tooltip>
              ))}
            </div>
          </div>

          {/* Top reason for breaches + Sub-items */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div style={{ background: panelBg, borderRadius: '8px', padding: '12px' }}>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '10px' }}>
                {isEN ? 'Top Reason for Breaches' : 'Principale raison des dépassements'}
              </div>
              {breachReasons.map((r, ri) => (
                <Tooltip key={ri} isDark={isDark} content={
                  <div>
                    <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>{r.label}</div>
                    <div style={{ color: r.color, fontSize: '18px', fontWeight: 800 }}>{r.pct}%</div>
                    <div style={{ color: textSecondary, fontSize: '10px', marginTop: '4px' }}>
                      ~{Math.round(breaches * r.pct / 100)} tickets affected this period
                    </div>
                  </div>
                }>
                  <div style={{ marginBottom: '8px', cursor: 'pointer' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span style={{ color: textSecondary, fontSize: '10px' }}>{isEN ? r.label : r.labelFR}</span>
                      <span style={{ color: r.color, fontSize: '10px', fontWeight: 700 }}>{r.pct}%</span>
                    </div>
                    <div style={{ height: '4px', background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ width: `${r.pct}%`, height: '100%', background: r.color, borderRadius: '2px', transition: 'width 0.6s ease' }} />
                    </div>
                  </div>
                </Tooltip>
              ))}
            </div>

            {/* Flow breach table */}
            <div style={{ background: panelBg, borderRadius: '8px', padding: '12px' }}>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '10px' }}>
                {isEN ? 'Breach Flow by Cause' : 'Flux par Cause'}
              </div>
              {flowBreachData.map((row, ri) => (
                <div key={ri} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', cursor: 'pointer' }}>
                  <ArrowRight size={10} style={{ color: '#ef4444', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                      <span style={{ color: textSecondary, fontSize: '9px', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.category}</span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <span style={{ color: '#ef4444', fontSize: '9px', fontWeight: 700 }}>{row.breached}</span>
                        {row.atRisk > 0 && <span style={{ color: '#f59e0b', fontSize: '9px', fontWeight: 700 }}>{row.atRisk}</span>}
                        {row.escalated > 0 && <span style={{ color: '#3b82f6', fontSize: '9px', fontWeight: 700 }}>{row.escalated}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', height: '3px', borderRadius: '2px', overflow: 'hidden', gap: '1px' }}>
                      <div style={{ width: `${(row.breached / (row.breached + row.atRisk + row.escalated + 1)) * 100}%`, background: '#ef4444' }} />
                      <div style={{ width: `${(row.atRisk / (row.breached + row.atRisk + row.escalated + 1)) * 100}%`, background: '#f59e0b' }} />
                      <div style={{ width: `${(row.escalated / (row.breached + row.atRisk + row.escalated + 1)) * 100}%`, background: '#3b82f6' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Deliverables by Perimeter bar chart */}
          <div style={{ background: panelBg, borderRadius: '8px', padding: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div>
                <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>
                  {isEN ? 'Deliverables by Perimeter' : 'Livrables par Périmètre'}
                </div>
                <div style={{ color: textSecondary, fontSize: '9px', marginTop: '1px' }}>
                  {isEN ? '10,000+ total tracked' : '10 000+ suivis au total'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                {[{ color: '#10b981', label: isEN ? 'Delivered' : 'Livrés' }, { color: '#f59e0b', label: isEN ? 'At Risk' : 'À risque' }, { color: '#ef4444', label: isEN ? 'Breached' : 'Dépassés' }].map((leg, li) => (
                  <div key={li} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: leg.color }} />
                    <span style={{ color: textSecondary, fontSize: '9px' }}>{leg.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '64px' }}>
              {deliverablesByPerimeter.map((d, di) => {
                const deliveredH = (d.delivered / maxDeliverable) * 56;
                const atRiskH = (d.atRisk / maxDeliverable) * 56;
                const breachedH = (d.breached / maxDeliverable) * 56;
                return (
                  <Tooltip key={di} isDark={isDark} content={
                    <div>
                      <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>{d.name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '3px' }}>
                        <span style={{ color: textSecondary, fontSize: '10px' }}>Total</span>
                        <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>{d.total.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '3px' }}>
                        <span style={{ color: '#10b981', fontSize: '10px' }}>{isEN ? 'Delivered' : 'Livrés'}</span>
                        <span style={{ color: '#10b981', fontSize: '11px', fontWeight: 700 }}>{d.delivered.toLocaleString()}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '3px' }}>
                        <span style={{ color: '#f59e0b', fontSize: '10px' }}>{isEN ? 'At Risk' : 'À Risque'}</span>
                        <span style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 700 }}>{d.atRisk}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                        <span style={{ color: '#ef4444', fontSize: '10px' }}>{isEN ? 'Breached' : 'Dépassés'}</span>
                        <span style={{ color: '#ef4444', fontSize: '11px', fontWeight: 700 }}>{d.breached}</span>
                      </div>
                    </div>
                  }>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px', cursor: 'pointer' }}
                      onMouseEnter={e => (e.currentTarget.style.opacity = '0.8')}
                      onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                    >
                      <div style={{ width: '100%', display: 'flex', flexDirection: 'column-reverse', gap: '1px' }}>
                        <div style={{ width: '100%', height: `${deliveredH}px`, background: '#10b981', borderRadius: '2px 2px 0 0', minHeight: '4px' }} />
                        <div style={{ width: '100%', height: `${atRiskH}px`, background: '#f59e0b', minHeight: '2px' }} />
                        <div style={{ width: '100%', height: `${breachedH}px`, background: '#ef4444', borderRadius: '0', minHeight: '2px' }} />
                      </div>
                      <div style={{ color: textSecondary, fontSize: '8px', textAlign: 'center', whiteSpace: 'nowrap', marginTop: '3px' }}>{d.name}</div>
                    </div>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* Client Incidents row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
            <div style={{ background: panelBg, borderRadius: '8px', padding: '12px' }}>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart2 size={13} style={{ color: cyan }} />
                {isEN ? 'Top Client Incidents' : 'Incidents Clients Top'}
              </div>
              {breachReasons.map((r, ri) => (
                <div key={ri} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.color, flexShrink: 0 }} />
                  <span style={{ color: textSecondary, fontSize: '10px', flex: 1 }}>{isEN ? r.label : r.labelFR}</span>
                  <span style={{ color: r.color, fontSize: '10px', fontWeight: 700 }}>{r.pct}%</span>
                  <div style={{ width: '40px', height: '3px', background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${r.pct}%`, height: '100%', background: r.color }} />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ background: panelBg, borderRadius: '8px', padding: '12px' }}>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={13} style={{ color: '#f59e0b' }} />
                {isEN ? 'Top Client Incidents' : 'Incidents Clients'}
              </div>
              {clientIncidents.map((c, ci) => (
                <Tooltip key={ci} isDark={isDark} content={
                  <div>
                    <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>{c.name}</div>
                    <div style={{ color: textSecondary, fontSize: '10px' }}>{c.desc}</div>
                    <div style={{ color: c.color, fontSize: '11px', fontWeight: 600, marginTop: '6px' }}>{c.count} {isEN ? 'incidents' : 'incidents'}</div>
                  </div>
                }>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', marginBottom: '7px', cursor: 'pointer', padding: '4px', borderRadius: '4px', transition: 'background 0.15s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.03)' : '#f1f5f9')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: `${c.color}20`, border: `1px solid ${c.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Users size={11} style={{ color: c.color }} />
                    </div>
                    <div>
                      <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 600 }}>{c.name}</div>
                      <div style={{ color: textSecondary, fontSize: '9px', lineHeight: 1.3, marginTop: '1px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.desc}</div>
                    </div>
                  </div>
                </Tooltip>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Audit Timeline Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

          {/* Top incident quick view */}
          <div style={{ background: cardBg, border: `1px solid rgba(239,68,68,0.3)`, borderRadius: '12px', padding: '14px', boxShadow: isDark ? '0 0 20px rgba(239,68,68,0.08)' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <AlertTriangle size={14} style={{ color: '#ef4444' }} />
              <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{selectedIncident.id}</span>
              <span style={{ color: textSecondary, fontSize: '10px', marginLeft: 'auto' }}>15.1 b mit.</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
                <span style={{ color: textSecondary, fontSize: '10px', width: '75px' }}>Root Cause</span>
                <span style={{ color: '#ef4444', fontSize: '10px', fontWeight: 600 }}>{selectedIncident.rootCause}</span>
                <span style={{ color: textSecondary, fontSize: '9px', marginLeft: 'auto' }}>24h overdue</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '0', background: '#f59e0b', transform: 'rotate(45deg)' }} />
                <span style={{ color: textSecondary, fontSize: '10px', width: '75px' }}>SLA Delay</span>
                <span style={{ color: textPrimary, fontSize: '10px' }}>{selectedIncident.slaActual} vs {selectedIncident.slaTarget} SLA</span>
                <span style={{ color: textSecondary, fontSize: '9px', marginLeft: 'auto' }}>b Due {selectedIncident.slaStatus}</span>
                <span style={{ color: textSecondary, fontSize: '9px' }}>8 day -sche</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }} />
                <span style={{ color: textSecondary, fontSize: '10px', width: '75px' }}>Escalation</span>
                <span style={{ color: textPrimary, fontSize: '10px' }}>{selectedIncident.escalationDays}-days</span>
                <span style={{ color: textSecondary, fontSize: '9px', marginLeft: 'auto' }}>all breached (3ent.ago)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                <Users size={11} style={{ color: cyan }} />
                <span style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Need: attent.huranton' : 'Besoin: action urgente'}</span>
              </div>
            </div>
          </div>

          {/* Timeline section */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', flex: 1 }}>
            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${borderSubtle}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={13} style={{ color: cyan }} />
                <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{isEN ? 'Audit Timeline' : 'Timeline Audit'}</span>
              </div>
              <button style={{ color: cyan, fontSize: '10px', background: 'none', border: 'none', cursor: 'pointer' }}>
                {isEN ? 'View All Tickets' : 'Voir tout'}
              </button>
            </div>

            {/* Incident cards */}
            <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {incidents.map((inc, i) => (
                <div key={i}
                  onClick={() => setSelectedIncident(inc)}
                  style={{
                    background: selectedIncident.id === inc.id ? (isDark ? 'rgba(0,229,255,0.05)' : '#f0f9ff') : panelBg,
                    border: `1px solid ${selectedIncident.id === inc.id ? (isDark ? 'rgba(0,229,255,0.2)' : '#bae6fd') : borderSubtle}`,
                    borderRadius: '8px', padding: '10px 12px', cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>{inc.id}</span>
                    <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                      <button style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.2)', color: cyan, fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>
                        {isEN ? 'Reassign' : 'Réassigner'}
                      </button>
                      <button style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>
                        {isEN ? 'Reassign' : 'Réassigner'}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '5px', marginBottom: '5px', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                      <span style={{ color: textSecondary, fontSize: '9px', width: '60px' }}>Root Cause</span>
                      <span style={{ color: textPrimary, fontSize: '9px' }}>{inc.rootCause}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <AlertTriangle size={8} style={{ color: '#f59e0b' }} />
                      <span style={{ color: textSecondary, fontSize: '9px', width: '60px' }}>SLA Delay</span>
                      <span style={{ color: textPrimary, fontSize: '9px' }}>{inc.slaActual} vs {inc.slaTarget} SLA (b Doe {inc.slaStatus})</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <TrendingUp size={8} style={{ color: '#3b82f6' }} />
                      <span style={{ color: textSecondary, fontSize: '9px', width: '60px' }}>Escalated</span>
                      <span style={{ color: textPrimary, fontSize: '9px' }}>one Critical level {inc.escalatedAt}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', paddingTop: '5px', borderTop: `1px solid ${borderSubtle}` }}>
                    <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: '#f59e0b22', border: '1px solid #f59e0b40', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={8} style={{ color: '#f59e0b' }} />
                    </div>
                    <span style={{ color: textSecondary, fontSize: '9px' }}>{inc.team}</span>
                    <span style={{ color: textSecondary, fontSize: '9px' }}>•</span>
                    <span style={{ color: textSecondary, fontSize: '9px' }}>{inc.consultant} escalated:</span>
                    <span style={{ color: cyan, fontSize: '9px', fontWeight: 600 }}>Today</span>
                  </div>
                </div>
              ))}

              {/* Audit Rating */}
              <div style={{ background: panelBg, border: `1px solid ${borderSubtle}`, borderRadius: '8px', padding: '8px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: textSecondary, fontSize: '9px', width: '50px' }}>Quo08, Fic14</span>
                  <span style={{ color: textSecondary, fontSize: '9px' }}>Audit rating</span>
                  <span style={{ color: '#f59e0b', fontSize: '11px', fontWeight: 700 }}>{selectedIncident.auditRating}</span>
                  <StarRating stars={selectedIncident.stars} />
                  <span style={{ color: textMuted, fontSize: '9px' }}>?</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div style={{ background: panelBg, border: `1px solid ${borderSubtle}`, borderRadius: '8px', padding: '10px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>
                    {isEN ? 'Quick & Actions' : 'Actions Rapides'}
                  </span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button style={{ padding: '3px 10px', borderRadius: '4px', background: isDark ? 'rgba(0,229,255,0.12)' : '#dbeafe', border: isDark ? '1px solid rgba(0,229,255,0.3)' : '1px solid #bae6fd', color: cyan, fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>
                      {isEN ? 'Reassign' : 'Réassigner'}
                    </button>
                    <button style={{ padding: '3px 10px', borderRadius: '4px', background: isDark ? 'rgba(16,185,129,0.12)' : '#d1fae5', border: isDark ? '1px solid rgba(16,185,129,0.3)' : '1px solid #a7f3d0', color: '#10b981', fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>
                      {isEN ? 'Draft Email' : 'Brouillon'}
                    </button>
                  </div>
                </div>
                <div style={{
                  background: isDark ? '#0a1220' : '#f1f5f9',
                  borderRadius: '6px', padding: '8px 10px',
                  color: textSecondary, fontSize: '9px', lineHeight: 1.5,
                  borderLeft: '2px solid rgba(0,229,255,0.3)',
                }}>
                  {selectedIncident.clientEmail}
                </div>

                {/* Auto-execute button */}
                <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
                  <button style={{
                    display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '6px',
                    background: isDark ? 'rgba(0,229,255,0.15)' : '#dbeafe', border: isDark ? '1px solid rgba(0,229,255,0.3)' : '1px solid #93c5fd',
                    color: cyan, fontSize: '9px', fontWeight: 700, cursor: 'pointer',
                  }}>
                    <Zap size={9} />
                    AUTO-EXECUTE
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
