import { useState, useEffect } from 'react';
import {
  AlertCircle, CheckCircle2, Clock, Zap, Activity,
  TrendingUp, Shield, Cpu, Radio,
  RefreshCw, AlertTriangle, Users, BarChart2
} from 'lucide-react';
import { Theme, Language } from '../../types';
import { perimeterKPIs } from '../../data/mockData';
import { getPalette } from '../../utils/theme';

interface WidgetProps {
  theme: Theme;
  language: Language;
}

// ─────────────────────────────────────────────
// PERIMETER HEALTH HEATMAP
// ─────────────────────────────────────────────
export function PerimeterHeatmap({ theme, language }: WidgetProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const { cardBg, border, textPrimary, textSecondary, cyan, red, amber, green, blue } = getPalette(isDark);

  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  const getHeatColor = (compliance: number) => {
    if (compliance >= 88) return green;
    if (compliance >= 82) return cyan;
    if (compliance >= 78) return amber;
    return red;
  };

  const getStatusDot = (agentStatus: string) => {
    if (agentStatus === 'Alert') return red;
    if (agentStatus === 'Monitoring') return amber;
    if (agentStatus === 'Nominal') return green;
    return cyan;
  };

  const shortName = (name: string) => {
    const map: Record<string, string> = {
      'MOA INTERNATIONAL': 'MOA INT',
      'MOE GLE': 'MOE GLE',
      'MOE JAVA/NET': 'JAVA/NET',
      'MOA IMATCH': 'IMATCH',
      'MOE INFOCENTRE': 'INFOCENTRE',
      'CONSO': 'CONSO',
      'MOE PSGL': 'PSGL',
      'PMO': 'PMO',
    };
    return map[name] || name;
  };

  return (
    <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: '7px' }}>
        <BarChart2 size={13} style={{ color: cyan }} />
        <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>
          {isEN ? 'Perimeter Health Heatmap' : 'Carte de Santé des Périmètres'}
        </span>
        <span style={{ marginLeft: 'auto', background: `${cyan}14`, border: `1px solid ${cyan}25`, color: cyan, fontSize: '8px', fontWeight: 700, padding: '1px 7px', borderRadius: '8px' }}>8 PERIMETERS</span>
      </div>

      <div style={{ padding: '10px 12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px', marginBottom: '10px' }}>
          {perimeterKPIs.map((p) => {
            const heatColor = getHeatColor(p.compliance);
            const dotColor = getStatusDot(p.agentStatus);
            const isHov = hoveredCell === p.perimeter;
            return (
              <div
                key={p.perimeter}
                onMouseEnter={() => setHoveredCell(p.perimeter)}
                onMouseLeave={() => setHoveredCell(null)}
                style={{
                  background: isHov ? `${heatColor}12` : `${heatColor}07`,
                  border: `1px solid ${isHov ? heatColor + '55' : heatColor + '25'}`,
                  borderRadius: '8px',
                  padding: '9px 10px',
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ color: textSecondary, fontSize: '8px', fontWeight: 700, letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                    {shortName(p.perimeter)}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: dotColor, boxShadow: `0 0 4px ${dotColor}` }} />
                  </div>
                </div>

                <div style={{ color: heatColor, fontSize: '18px', fontWeight: 800, lineHeight: 1, marginBottom: '3px' }}>
                  {p.compliance}%
                </div>
                <div style={{ color: textSecondary, fontSize: '8px', marginBottom: '5px' }}>
                  {isEN ? 'Compliance' : 'Conformité'}
                </div>

                <div style={{ height: '3px', background: isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0', borderRadius: '2px', overflow: 'hidden', marginBottom: '5px' }}>
                  <div style={{ width: `${p.compliance}%`, height: '100%', background: heatColor, borderRadius: '2px', transition: 'width 0.5s' }} />
                </div>

                {isHov && (
                  <div style={{
                    position: 'absolute', bottom: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)',
                    background: cardBg, border: `1px solid ${heatColor}40`, borderRadius: '8px',
                    padding: '8px 10px', zIndex: 50, whiteSpace: 'nowrap',
                    boxShadow: isDark ? '0 8px 30px rgba(0,0,0,0.7)' : '0 8px 30px rgba(0,0,0,0.12)',
                    minWidth: '160px',
                  }}>
                    <div style={{ color: heatColor, fontSize: '10px', fontWeight: 700, marginBottom: '5px' }}>{p.perimeter}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      {[
                        { label: isEN ? 'Total' : 'Total', value: p.total, color: textSecondary },
                        { label: isEN ? 'Delivered' : 'Livrés', value: p.delivered, color: green },
                        { label: isEN ? 'At Risk' : 'À risque', value: p.atRisk, color: amber },
                        { label: isEN ? 'Breached' : 'Dépassé', value: p.breached, color: red },
                        { label: isEN ? 'Missing Links' : 'Liens manquants', value: p.missingLinks, color: blue },
                      ].map((row, ri) => (
                        <div key={ri} style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                          <span style={{ color: textSecondary, fontSize: '9px' }}>{row.label}</span>
                          <span style={{ color: row.color, fontSize: '9px', fontWeight: 700 }}>{row.value}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: '5px', paddingTop: '4px', borderTop: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Cpu size={7} style={{ color: cyan }} />
                      <span style={{ color: cyan, fontSize: '8px' }}>Agent: {p.agentStatus}</span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: p.breached > 15 ? red : p.breached > 8 ? amber : textSecondary, fontSize: '8px', fontWeight: 600 }}>
                    {p.breached} {isEN ? 'breach' : 'dépas.'}
                  </span>
                  <span style={{ color: dotColor, fontSize: '7px', fontWeight: 700, background: `${dotColor}14`, padding: '1px 4px', borderRadius: '3px' }}>
                    {p.agentStatus.toUpperCase()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', paddingTop: '4px', borderTop: `1px solid ${border}` }}>
          {[
            { color: green, label: isEN ? '≥88% Healthy' : '≥88% Sain' },
            { color: cyan, label: isEN ? '82–87% Good' : '82–87% Bon' },
            { color: amber, label: isEN ? '78–81% Watch' : '78–81% Vigilance' },
            { color: red, label: isEN ? '<78% Critical' : '<78% Critique' },
          ].map((lg, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: lg.color }} />
              <span style={{ color: textSecondary, fontSize: '8px' }}>{lg.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// KRONOS AGENT STATUS PANEL
// ─────────────────────────────────────────────
const agentDefs = [
  {
    id: 'orchestrator', label: 'Orchestrator', icon: <Radio size={11} />, color: '#00e5ff',
    tasksToday: 42, lastAction: '09:30', nextRun: '09:35',
    actionsEN: ['Dispatched SLA batch to 7 agents', 'Synced JIRA — 1,000 tickets'],
    actionsFR: ['Lot SLA distribué aux 7 agents', 'Sync JIRA — 1 000 tickets'],
  },
  {
    id: 'sla-monitor', label: 'SLA Monitor', icon: <AlertCircle size={11} />, color: '#ef4444',
    tasksToday: 18, lastAction: '09:28', nextRun: '09:33',
    actionsEN: ['3 SLA breaches confirmed', 'Escalation queued for MAC3-13138'],
    actionsFR: ['3 dépassements SLA confirmés', 'Escalade en file MAC3-13138'],
  },
  {
    id: 'risk-detector', label: 'Risk Detector', icon: <AlertTriangle size={11} />, color: '#f59e0b',
    tasksToday: 27, lastAction: '09:25', nextRun: '09:40',
    actionsEN: ['MOA INTL pattern flagged (8 items)', '73% audit compliance scored'],
    actionsFR: ['Motif MOA INTL signalé (8 éléments)', 'Score conformité audit : 73%'],
  },
  {
    id: 'reminder-agent', label: 'Reminder Agent', icon: <Clock size={11} />, color: '#10b981',
    tasksToday: 15, lastAction: '09:20', nextRun: '09:50',
    actionsEN: ['8 reminder emails dispatched', 'ACK follow-ups scheduled x5'],
    actionsFR: ['8 e-mails de rappel envoyés', '5 relances ACK planifiées'],
  },
  {
    id: 'reporting-agent', label: 'Reporting', icon: <BarChart2 size={11} />, color: '#3b82f6',
    tasksToday: 9, lastAction: '09:10', nextRun: '10:00',
    actionsEN: ['Weekly PMO report generated', 'PowerBI sync: 50 records'],
    actionsFR: ['Rapport PMO hebdomadaire généré', 'Sync PowerBI : 50 enregistrements'],
  },
  {
    id: 'compliance-agent', label: 'Compliance', icon: <Shield size={11} />, color: '#a78bfa',
    tasksToday: 11, lastAction: '09:05', nextRun: '10:30',
    actionsEN: ['79 missing links audited', 'Compliance cert queued'],
    actionsFR: ['79 liens manquants audités', 'Certification conformité en file'],
  },
  {
    id: 'escalation-agent', label: 'Escalation', icon: <Zap size={11} />, color: '#fb923c',
    tasksToday: 5, lastAction: '08:58', nextRun: '09:58',
    actionsEN: ['2 VIP escalations sent to PMO lead', 'Legal review triggered: DEV-2048'],
    actionsFR: ['2 escalades VIP → responsable PMO', 'Revue juridique déclenchée: DEV-2048'],
  },
];

export function AgentStatusPanel({ theme, language }: WidgetProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [tick, setTick] = useState(0);
  const { cardBg, border, textPrimary, textSecondary, green } = getPalette(isDark);

  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 3200);
    return () => clearInterval(t);
  }, []);

  const totalTasksToday = agentDefs.reduce((s, a) => s + a.tasksToday, 0);

  return (
    <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: '7px' }}>
        <Cpu size={13} style={{ color: green }} />
        <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>
          {isEN ? 'KRONOS Agent Control' : 'Contrôle des Agents KRONOS'}
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: green, boxShadow: `0 0 5px ${green}` }} />
          <span style={{ color: green, fontSize: '9px', fontWeight: 700 }}>7/7 ONLINE</span>
        </div>
        <span style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: green, fontSize: '8px', fontWeight: 700, padding: '1px 7px', borderRadius: '8px' }}>
          {totalTasksToday} {isEN ? 'tasks today' : 'tâches auj.'}
        </span>
      </div>

      <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
        {agentDefs.map((agent) => {
          const msg = (isEN ? agent.actionsEN : agent.actionsFR)[tick % 2];
          return (
            <div
              key={agent.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '110px 1fr 52px',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 9px',
                background: `${agent.color}06`,
                border: `1px solid ${agent.color}18`,
                borderRadius: '7px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <div style={{
                  width: '20px', height: '20px', borderRadius: '5px', flexShrink: 0,
                  background: `${agent.color}18`, border: `1px solid ${agent.color}35`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: agent.color,
                }}>
                  {agent.icon}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: agent.color, fontSize: '9px', fontWeight: 800, letterSpacing: '0.3px' }}>{agent.label}</div>
                  <div style={{ color: textSecondary, fontSize: '8px' }}>Last: {agent.lastAction}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                <RefreshCw size={7} style={{ color: agent.color, flexShrink: 0, opacity: 0.6 }} />
                <span style={{ color: textSecondary, fontSize: '9px', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {msg}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                <span style={{
                  background: `${agent.color}14`, border: `1px solid ${agent.color}30`,
                  color: agent.color, fontSize: '8px', fontWeight: 700,
                  padding: '1px 5px', borderRadius: '3px',
                }}>
                  {agent.tasksToday} {isEN ? 'done' : 'faits'}
                </span>
                <span style={{ color: textSecondary, fontSize: '7px' }}>→ {agent.nextRun}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ESCALATION TIMELINE
// ─────────────────────────────────────────────
const escalations = [
  {
    id: 'ESC-001', ticket: 'MAC3-13138', ageDays: 4,
    titleEN: 'CIBOS Deposit — SLA Breach +4d', titleFR: 'CIBOS Deposit — Dépassement SLA +4j',
    owner: 'Marie Dupont', ownerRole: 'Consultant',
    to: 'PMO Lead', toLabel: 'L2',
    deadlineEN: 'EOD Today', deadlineFR: "Fin de journée",
    status: 'awaiting-response', severity: 'critical' as const,
    penaltyEN: '$340k at risk', penaltyFR: '340k$ à risque',
  },
  {
    id: 'ESC-002', ticket: 'MAC3-13305', ageDays: 4,
    titleEN: 'ETL Bloomberg — No ACK x4d', titleFR: 'ETL Bloomberg — Pas d\'ACK depuis 4j',
    owner: 'Nathalie Simon', ownerRole: 'Consultant',
    to: 'Account Manager', toLabel: 'L2',
    deadlineEN: 'Tomorrow 09:00', deadlineFR: 'Demain 09h00',
    status: 'sent', severity: 'critical' as const,
    penaltyEN: '$75k at risk', penaltyFR: '75k$ à risque',
  },
  {
    id: 'ESC-003', ticket: 'MAC3-13235', ageDays: 7,
    titleEN: 'IMATCH ML — Oldest breach (+7d)', titleFR: 'IMATCH ML — Plus ancien dépassement (+7j)',
    owner: 'Antoine Dubois', ownerRole: 'Consultant',
    to: 'Project Sponsor', toLabel: 'L3',
    deadlineEN: 'Overdue', deadlineFR: 'En retard',
    status: 'overdue', severity: 'critical' as const,
    penaltyEN: '$120k at risk', penaltyFR: '120k$ à risque',
  },
  {
    id: 'ESC-004', ticket: 'MAC3-13245', ageDays: 5,
    titleEN: 'GLE FIX 5.0 — Standby inactive 3d', titleFR: 'GLE FIX 5.0 — Standby inactif 3j',
    owner: 'Jean-Pierre Martin', ownerRole: 'Consultant',
    to: 'Line Manager', toLabel: 'L1',
    deadlineEN: 'Today 16:00', deadlineFR: "Aujourd'hui 16h00",
    status: 'sent', severity: 'warning' as const,
    penaltyEN: '$60k at risk', penaltyFR: '60k$ à risque',
  },
  {
    id: 'ESC-005', ticket: 'DEV-2048', ageDays: 2,
    titleEN: 'Devis GLE FIX — ACK breach review', titleFR: 'Devis GLE FIX — Revue dépassement ACK',
    owner: 'Jean-Pierre Martin', ownerRole: 'Consultant',
    to: 'Legal Compliance', toLabel: 'L3',
    deadlineEN: 'Pending legal', deadlineFR: 'En attente légal',
    status: 'pending', severity: 'warning' as const,
    penaltyEN: 'Legal review', penaltyFR: 'Revue juridique',
  },
];

export function EscalationTimeline({ theme, language }: WidgetProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const { cardBg, border, textPrimary, textSecondary, cyan, red, amber } = getPalette(isDark);

  const statusMeta: Record<string, { color: string; labelEN: string; labelFR: string }> = {
    'overdue': { color: red, labelEN: 'OVERDUE', labelFR: 'EN RETARD' },
    'awaiting-response': { color: amber, labelEN: 'AWAITING', labelFR: 'EN ATTENTE' },
    'sent': { color: cyan, labelEN: 'SENT', labelFR: 'ENVOYÉ' },
    'pending': { color: '#64748b', labelEN: 'PENDING', labelFR: 'EN FILE' },
  };

  return (
    <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: '7px' }}>
        <Zap size={13} style={{ color: red }} />
        <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>
          {isEN ? 'Escalation Timeline' : 'Chronologie des Escalades'}
        </span>
        <span style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: red, fontSize: '8px', fontWeight: 700, padding: '1px 7px', borderRadius: '8px', marginLeft: 'auto' }}>
          {escalations.filter(e => e.status === 'overdue' || e.status === 'awaiting-response').length} {isEN ? 'URGENT' : 'URGENT'}
        </span>
      </div>

      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '0' }}>
        {escalations.map((esc, idx) => {
          const sm = statusMeta[esc.status];
          const accColor = esc.severity === 'critical' ? red : amber;
          const isLast = idx === escalations.length - 1;
          return (
            <div key={esc.id} style={{ display: 'flex', gap: '10px', position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, width: '20px' }}>
                <div style={{
                  width: '14px', height: '14px', borderRadius: '50%', marginTop: '4px',
                  background: `${accColor}18`, border: `2px solid ${accColor}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: accColor }} />
                </div>
                {!isLast && <div style={{ width: '1px', flex: 1, background: border, margin: '2px 0' }} />}
              </div>

              <div style={{
                flex: 1, padding: '7px 9px', marginBottom: isLast ? '0' : '5px',
                background: `${accColor}05`, border: `1px solid ${accColor}18`, borderRadius: '7px',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', marginBottom: '3px' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 600, marginBottom: '1px' }}>
                      {isEN ? esc.titleEN : esc.titleFR}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ color: accColor, fontSize: '9px', fontWeight: 700 }}>{esc.ticket}</span>
                      <span style={{ color: textSecondary, fontSize: '8px' }}>→</span>
                      <span style={{ color: cyan, fontSize: '8px', fontWeight: 600 }}>{esc.to}</span>
                      <span style={{ background: `${cyan}14`, border: `1px solid ${cyan}25`, color: cyan, fontSize: '7px', padding: '0px 4px', borderRadius: '3px' }}>{esc.toLabel}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px', flexShrink: 0 }}>
                    <span style={{ background: `${sm.color}14`, border: `1px solid ${sm.color}30`, color: sm.color, fontSize: '7px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>
                      {isEN ? sm.labelEN : sm.labelFR}
                    </span>
                    <span style={{ color: accColor, fontSize: '8px', fontWeight: 600 }}>+{esc.ageDays}d</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: textSecondary, fontSize: '8px' }}>
                      <span style={{ color: textSecondary }}>{esc.owner}</span>
                    </span>
                    <span style={{ color: textSecondary, fontSize: '8px' }}>·</span>
                    <span style={{ color: esc.status === 'overdue' ? red : textSecondary, fontSize: '8px', fontWeight: esc.status === 'overdue' ? 700 : 400 }}>
                      {isEN ? `Next: ${esc.deadlineEN}` : `Prochaine: ${esc.deadlineFR}`}
                    </span>
                  </div>
                  <span style={{ color: accColor, fontSize: '8px', fontWeight: 600 }}>
                    {isEN ? esc.penaltyEN : esc.penaltyFR}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SLA FORECAST HORIZON
// ─────────────────────────────────────────────
const forecastDays = [
  { day: 'Today', dayFR: "Auj.", date: '04/18', noAction: 8, withKronos: 2, type: 'critical' as const },
  { day: 'Sat', dayFR: 'Sam', date: '04/19', noAction: 11, withKronos: 3, type: 'critical' as const },
  { day: 'Sun', dayFR: 'Dim', date: '04/20', noAction: 14, withKronos: 3, type: 'critical' as const },
  { day: 'Mon', dayFR: 'Lun', date: '04/21', noAction: 18, withKronos: 5, type: 'warning' as const },
  { day: 'Tue', dayFR: 'Mar', date: '04/22', noAction: 21, withKronos: 6, type: 'warning' as const },
  { day: 'Wed', dayFR: 'Mer', date: '04/23', noAction: 23, withKronos: 7, type: 'warning' as const },
  { day: 'Thu', dayFR: 'Jeu', date: '04/24', noAction: 19, withKronos: 5, type: 'info' as const },
];

export function SLAForecastHorizon({ theme, language }: WidgetProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const { cardBg, border, textPrimary, textSecondary, cyan, red, amber, green } = getPalette(isDark);

  const maxVal = Math.max(...forecastDays.map(d => d.noAction));
  const chartH = 70;
  const totalSaved = forecastDays.reduce((s, d) => s + (d.noAction - d.withKronos), 0);

  const barColor = (type: 'critical' | 'warning' | 'info', isKronos: boolean) => {
    if (isKronos) return green;
    return type === 'critical' ? red : type === 'warning' ? amber : cyan;
  };

  return (
    <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', gap: '7px' }}>
        <TrendingUp size={13} style={{ color: amber }} />
        <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>
          {isEN ? 'SLA Breach Forecast (7-Day)' : 'Prévision Dépassements SLA (7J)'}
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ background: `${green}12`, border: `1px solid ${green}25`, color: green, fontSize: '8px', fontWeight: 700, padding: '1px 6px', borderRadius: '5px' }}>
            KRONOS {isEN ? 'saves' : 'économise'} {totalSaved} {isEN ? 'breaches' : 'dépassements'}
          </span>
        </div>
      </div>

      <div style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: `${chartH + 20}px`, marginBottom: '8px' }}>
          {forecastDays.map((d, i) => {
            const noActH = Math.max((d.noAction / maxVal) * chartH, 4);
            const kronH = Math.max((d.withKronos / maxVal) * chartH, 3);
            const isHov = hoveredBar === i;
            const noActColor = barColor(d.type, false);
            const kronColor = barColor(d.type, true);
            return (
              <div
                key={i}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', cursor: 'pointer', position: 'relative' }}
                onMouseEnter={() => setHoveredBar(i)}
                onMouseLeave={() => setHoveredBar(null)}
              >
                {isHov && (
                  <div style={{
                    position: 'absolute', bottom: 'calc(100% + 4px)', left: '50%', transform: 'translateX(-50%)',
                    background: cardBg, border: `1px solid ${border}`, borderRadius: '7px',
                    padding: '7px 10px', zIndex: 50, whiteSpace: 'nowrap',
                    boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.7)' : '0 8px 24px rgba(0,0,0,0.12)',
                  }}>
                    <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 700, marginBottom: '4px' }}>{isEN ? d.day : d.dayFR} {d.date}</div>
                    <div style={{ color: noActColor, fontSize: '9px' }}>{isEN ? 'Without KRONOS:' : 'Sans KRONOS :'} <strong>{d.noAction} breaches</strong></div>
                    <div style={{ color: green, fontSize: '9px' }}>{isEN ? 'With KRONOS:' : 'Avec KRONOS :'} <strong>{d.withKronos} breaches</strong></div>
                    <div style={{ color: cyan, fontSize: '9px', marginTop: '2px' }}>
                      {isEN ? `Prevented: ${d.noAction - d.withKronos}` : `Évités : ${d.noAction - d.withKronos}`}
                    </div>
                  </div>
                )}

                <div style={{ width: '100%', display: 'flex', gap: '2px', alignItems: 'flex-end', height: `${chartH}px` }}>
                  <div style={{ flex: 1, height: `${noActH}px`, background: isHov ? noActColor : noActColor + 'aa', borderRadius: '3px 3px 0 0', transition: 'all 0.2s' }} />
                  <div style={{ flex: 1, height: `${kronH}px`, background: isHov ? kronColor : kronColor + 'aa', borderRadius: '3px 3px 0 0', transition: 'all 0.2s' }} />
                </div>

                <span style={{ color: i === 0 ? textPrimary : textSecondary, fontSize: '8px', fontWeight: i === 0 ? 700 : 400 }}>
                  {isEN ? d.day : d.dayFR}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '10px' }}>
          {[
            { color: red, label: isEN ? 'Without KRONOS (critical)' : 'Sans KRONOS (critique)' },
            { color: amber, label: isEN ? 'Without KRONOS (warning)' : 'Sans KRONOS (alerte)' },
            { color: green, label: isEN ? 'With KRONOS active' : 'Avec KRONOS actif' },
          ].map((lg, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: lg.color }} />
              <span style={{ color: textSecondary, fontSize: '8px' }}>{lg.label}</span>
            </div>
          ))}
        </div>

        <div style={{
          background: `${green}08`, border: `1px solid ${green}20`, borderRadius: '7px',
          padding: '8px 11px', display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <Activity size={11} style={{ color: green, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ color: green, fontSize: '10px', fontWeight: 700, marginBottom: '1px' }}>
              {isEN ? `KRONOS prevents ${totalSaved} SLA breaches this week` : `KRONOS prévient ${totalSaved} dépassements cette semaine`}
            </div>
            <div style={{ color: textSecondary, fontSize: '9px' }}>
              {isEN
                ? 'Auto-escalation + reassignment reduces breach rate by 68%'
                : 'Escalade automatique + réaffectation réduit les dépassements de 68%'}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1px' }}>
            <span style={{ color: green, fontSize: '16px', fontWeight: 800 }}>68%</span>
            <span style={{ color: textSecondary, fontSize: '8px' }}>{isEN ? 'reduction' : 'réduction'}</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginTop: '8px' }}>
          {[
            { labelEN: 'Peak Risk Day', labelFR: 'Jour Pic', value: 'Wed 04/23', color: amber, icon: <TrendingUp size={9} /> },
            { labelEN: 'Total Prevented', labelFR: 'Total Évités', value: `${totalSaved} breaches`, color: green, icon: <CheckCircle2 size={9} /> },
            { labelEN: 'Avg. Daily', labelFR: 'Moy. Journalière', value: `${(forecastDays.reduce((s, d) => s + d.withKronos, 0) / forecastDays.length).toFixed(1)}/day`, color: cyan, icon: <Users size={9} /> },
          ].map((stat, i) => (
            <div key={i} style={{ background: `${stat.color}07`, border: `1px solid ${stat.color}18`, borderRadius: '6px', padding: '6px 8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                <span style={{ color: stat.color }}>{stat.icon}</span>
                <span style={{ color: textSecondary, fontSize: '8px' }}>{isEN ? stat.labelEN : stat.labelFR}</span>
              </div>
              <div style={{ color: stat.color, fontSize: '11px', fontWeight: 700 }}>{stat.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// COMBINED ROW: renders all 4 widgets
// ─────────────────────────────────────────────
export function DashboardExtendedWidgets({ theme, language }: WidgetProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <PerimeterHeatmap theme={theme} language={language} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
        <AgentStatusPanel theme={theme} language={language} />
        <EscalationTimeline theme={theme} language={language} />
        <SLAForecastHorizon theme={theme} language={language} />
      </div>
    </div>
  );
}
