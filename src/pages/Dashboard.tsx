import { useState, useEffect, useRef } from 'react';
import {
  AlertCircle, CheckCircle2, Clock, Zap,
  ExternalLink, Users, Search, TrendingUp, TrendingDown, BarChart2,
  AlertTriangle, Activity, ArrowRight,
  Target, Cpu, Radio, Mail, Send, X, Eye, RefreshCw
} from 'lucide-react';
import { Theme, Language, Page, AIInsight, InsightAction } from '../types';
import AgentBadge from '../components/shared/AgentBadge';
import SLADonutChartInteractive from '../components/charts/SLADonutChartInteractive';
import { mockInsights, mockAgentActivity } from '../data/mockData';
import { DashboardExtendedWidgets } from '../components/dashboard/DashboardWidgets';
import { getPalette } from '../utils/theme';

interface DashboardProps {
  theme: Theme;
  language: Language;
  setCurrentPage: (page: Page, filter?: import('../types').SLAStatus) => void;
}

interface ModalState {
  type: 'escalate' | 'assign' | 'mail-preview' | 'action-log' | null;
  data?: {
    to?: string;
    subject?: string;
    body?: string;
    title?: string;
    assignee?: string;
    steps?: string[];
  };
}

function showToast(msg: string, color = '#10b981') {
  const existing = document.querySelector('#kronos-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'kronos-toast';
  toast.textContent = msg;
  toast.style.cssText = `position:fixed;bottom:30px;right:30px;background:${color};color:white;padding:11px 20px;border-radius:8px;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 4px 24px rgba(0,0,0,0.4);transition:opacity 0.4s`;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 400); }, 3000);
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

const consultants = [
  { name: 'Marie Dupont', tickets: 17, load: 94, color: '#ef4444' },
  { name: 'Jean-Pierre Martin', tickets: 14, load: 78, color: '#f59e0b' },
  { name: 'Sophie Bernard', tickets: 12, load: 67, color: '#f59e0b' },
  { name: 'Pierre Leroy', tickets: 8, load: 44, color: '#10b981' },
  { name: 'Isabelle Rousseau', tickets: 6, load: 33, color: '#10b981' },
];

const priorities = [
  {
    rank: 1, severity: 'critical' as const,
    title: 'SLA Breaches (Next 48h)', titleFR: 'Dépassements SLA (48h)',
    causes: ['Consultant overload (+5 tickets)', 'Missing client inputs', '3 missing client inputs'],
    causesFR: ['Surcharge consultant (+5 tickets)', 'Données client manquantes', '3 saisies manquantes'],
    count: 8, revenue: '$340k',
    actions: [
      { label: 'Reassign Automatically', labelFR: 'Réassigner Auto', type: 'reassign', color: '#00e5ff' },
      { label: 'Send Client Reminder', labelFR: 'Relancer Client', type: 'mail', color: '#f59e0b' },
      { label: 'Escalate All', labelFR: 'Escalader Tout', type: 'escalate', color: '#ef4444' },
    ],
    forecast: '6 tickets may breach in next 48h', forecastFR: '6 tickets risquent de dépasser dans 48h',
  },
  {
    rank: 2, severity: 'critical' as const,
    title: 'Devis Jobs Overcharged (VIP)', titleFR: 'Devis Surchargés (VIP)',
    causes: ['5 due to consultant overload', '3 missing client inputs', 'No consultant assigned'],
    causesFR: ['5 dus à surcharge', '3 saisies manquantes', 'Aucun consultant assigné'],
    count: 5, revenue: '$210k',
    actions: [
      { label: 'Reassign Team', labelFR: 'Réassigner Équipe', type: 'reassign', color: '#00e5ff' },
      { label: 'Escalate VIP', labelFR: 'Escalader VIP', type: 'escalate', color: '#ef4444' },
      { label: 'Draft Email', labelFR: 'Brouillon E-mail', type: 'mail', color: '#f59e0b' },
    ],
    forecast: 'VIP client SLA exposure at 73%', forecastFR: 'Exposition SLA client VIP à 73%',
  },
  {
    rank: 3, severity: 'warning' as const,
    title: '4 Consultants Overloaded', titleFR: '4 Consultants Surchargés',
    causes: ['Marie Dupont: 17 active tickets', 'Affects 3 perimeters', 'Auto-rebalance available'],
    causesFR: ['Marie Dupont: 17 tickets actifs', 'Affecte 3 périmètres', 'Rééquilibrage auto disponible'],
    count: 4, revenue: '$180k',
    actions: [
      { label: 'Rebalance Workload', labelFR: 'Rééquilibrer', type: 'rebalance', color: '#a855f7' },
      { label: 'View Team Tickets', labelFR: 'Voir Tickets', type: 'navigate', color: '#00e5ff' },
    ],
    forecast: 'Workload imbalance growing 12% weekly', forecastFR: 'Déséquilibre croît de 12% par semaine',
  },
];


const monthlyData = [
  { month: 'Jan', ontime: 820, atrisk: 95, breached: 45 },
  { month: 'Feb', ontime: 890, atrisk: 110, breached: 62 },
  { month: 'Mar', ontime: 940, atrisk: 130, breached: 58 },
  { month: 'Apr', ontime: 1050, atrisk: 145, breached: 72 },
  { month: 'May', ontime: 1120, atrisk: 160, breached: 88 },
  { month: 'Jun', ontime: 1180, atrisk: 175, breached: 95 },
];

const predictiveRisks = [
  { ticket: 'MAC3-243', prob: 94, urgency: 'critical', cause: 'Consultant overload', suggestion: 'Reassign + notify client', days: 1 },
  { ticket: 'MAC3-204', prob: 81, urgency: 'critical', cause: 'Unusual token breaking', suggestion: 'Add resources + 2 iterations', days: 2 },
  { ticket: 'MAC3-180', prob: 67, urgency: 'warning', cause: 'Missing client validation', suggestion: 'Notify client, adjust deadline', days: 3 },
  { ticket: 'MAC3-155', prob: 52, urgency: 'warning', cause: 'Internal backlog', suggestion: 'Reallocate tasks', days: 5 },
  { ticket: 'MAC3-102', prob: 38, urgency: 'info', cause: 'Review pending 4d', suggestion: 'Send follow-up email', days: 7 },
];

const commandSuggestions = [
  'Fix all delayed chiffrage tickets',
  'Show VIP client risks',
  'Reassign overloaded team',
  'Escalate all SLA breaches',
  'Generate weekly audit report',
  'Send reminders to top 5 consultants',
];

export default function Dashboard({ theme, language, setCurrentPage }: DashboardProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [modal, setModal] = useState<ModalState>({ type: null });
  const [assignee, setAssignee] = useState('Marie Dupont');
  const [autoMode, setAutoMode] = useState(false);
  const [cmdFocus, setCmdFocus] = useState(false);
  const [cmdValue, setCmdValue] = useState('');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [rightTabActive, setRightTabActive] = useState<'insights' | 'risks' | 'feed'>('insights');
  const [actionLog, setActionLog] = useState<{ msg: string; color: string; ts: string }[]>([]);
  const cmdRef = useRef<HTMLInputElement>(null);

  const pal = getPalette(isDark);
  const bg = pal.bg;
  const cardBg = pal.cardBg;
  const cardBgAlt = isDark ? 'rgba(10,16,28,0.9)' : '#f8fafc';
  const border = pal.border;
  const borderRed = pal.red + '30';
  const textPrimary = pal.textPrimary;
  const textSecondary = pal.textSecondary;
  const textMuted = pal.textMuted;
  const cyan = pal.cyan;
  const red = pal.red;
  const amber = pal.amber;
  const green = pal.green;
  const purple = isDark ? '#a855f7' : '#7c3aed';

  const maxMonthly = Math.max(...monthlyData.map(d => d.ontime + d.atrisk + d.breached));

  const logAction = (msg: string, color: string) => {
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setActionLog(prev => [{ msg, color, ts }, ...prev].slice(0, 20));
    showToast(msg, color);
  };

  const openMail = (to: string, subject: string, body: string) => {
    setModal({ type: 'mail-preview', data: { to, subject, body } });
  };

  const sendOutlook = (to: string, subject: string, body: string) => {
    window.open(`mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
    logAction(`Email sent to ${to}`, amber);
    setModal({ type: null });
  };

  const handlePriorityAction = (actionType: string, label: string, pTitle: string) => {
    if (actionType === 'mail') {
      const to = 'consultant@accenture.com';
      const subject = `[KRONOS ALERT] Action Required — ${pTitle}`;
      const body = `Bonjour,\n\nKRONOS PMO Intelligence a détecté une situation critique nécessitant votre action immédiate.\n\nSujet: ${pTitle}\n\nTickets affectés:\n• MAC3-13138 — Chiffrage, Marie Dupont (+4j)\n• MAC3-11543 — Devis, Jean-Pierre Martin (+2j)\n• MAC3-13215 — Devis CONSO, François Petit (+3j)\n\nAction requise avant 16h00 aujourd'hui.\n\nCordialement,\nKRONOS PMO Intelligence\nAccenture`;
      openMail(to, subject, body);
    } else if (actionType === 'escalate') {
      openMail(
        'pmo-lead@accenture.com; manager@accenture.com',
        `[ESCALATION KRONOS] ${pTitle}`,
        `Dear PMO Lead,\n\nKRONOS has automatically detected a CRITICAL SLA breach requiring executive escalation.\n\nIssue: ${pTitle}\nRevenue at Risk: $340,000\nTickets Affected: 8\nTime to Breach: < 48 hours\n\nROOT CAUSE ANALYSIS:\n• 60% due to consultant allocation imbalance\n• 25% due to missing client inputs\n• 15% unassigned tickets\n\nRECOMMENDED ACTIONS:\n1. Immediate reassignment of 5 overloaded tickets\n2. Client reminder batch (3 accounts)\n3. Deadline adjustment for 2 VIP tickets\n\nThis escalation was generated automatically by KRONOS Agent SLA-Monitor v2.1\n\nRegards,\nKRONOS PMO Intelligence Platform\nAccenture Operations`
      );
    } else if (actionType === 'reassign') {
      setModal({
        type: 'action-log',
        data: {
          title: label,
          steps: [
            '✓ Scanning 8 overloaded tickets across 3 consultants...',
            '✓ Found 4 available consultants with capacity < 40%',
            '✓ Reassigning MAC3-13138 → Sophie Bernard (8 tickets)',
            '✓ Reassigning MAC3-11543 → Pierre Leroy (6 tickets)',
            '✓ Reassigning MAC3-13215 → Claire Fontaine (5 tickets)',
            '✓ Sending notification emails to impacted consultants...',
            '✓ Updating JIRA assignments via API...',
            '✓ SLA risk reduced from 94% → 28%',
            '✓ All 8 tickets successfully reassigned',
          ],
        },
      });
      logAction(`${label} — 8 tickets reassigned automatically`, cyan);
    } else if (actionType === 'rebalance') {
      setModal({
        type: 'action-log',
        data: {
          title: 'Workload Rebalance',
          steps: [
            '✓ Analyzing workload across 12 active consultants...',
            '✓ Identified 4 overloaded (>70% capacity)',
            '✓ Identified 5 underloaded (<30% capacity)',
            '✓ Marie Dupont: 17 → 10 tickets (-7 redistributed)',
            '✓ Jean-Pierre Martin: 14 → 9 tickets (-5 redistributed)',
            '✓ Added 5 tickets to Claire Fontaine (new: 8)',
            '✓ Added 4 tickets to Camille Blanc (new: 7)',
            '✓ JIRA updated, notifications dispatched',
            '✓ Average team load: 65% → 52%',
          ],
        },
      });
      logAction('Workload rebalanced across 12 consultants', purple);
    } else if (actionType === 'navigate') {
      setCurrentPage('mac3-tickets');
    }
  };

  const handleSLASegmentClick = (status: 'ontime' | 'atrisk' | 'breached') => {
    setCurrentPage('mac3-tickets', status);
  };

  const handleInsightAction = (action: InsightAction, insight: AIInsight) => {
    if (action.type === 'view-tickets') setCurrentPage('mac3-tickets');
    else if (action.type === 'escalate') {
      openMail(
        'pmo-lead@accenture.com',
        `[ESCALATION] ${insight.title}`,
        `Dear PMO Lead,\n\nKRONOS has detected: ${insight.title}\n\nAffected: ${insight.affectedCount}\n\n${insight.description}\n\nImmediate action required.\n\nKRONOS PMO Intelligence`
      );
    }
    else if (action.type === 'assign') setModal({ type: 'assign' as unknown as 'action-log', data: { title: insight.title } });
    else if (action.type === 'send-reminder') {
      openMail(
        'consultant@accenture.com',
        `[KRONOS REMINDER] ${insight.title}`,
        `Bonjour,\n\nRappel automatique KRONOS: ${insight.title}\n\n${insight.description}\n\nMerci d'agir avant la fin de journée.\n\nKRONOS PMO Intelligence`
      );
    }
    else if (action.type === 'download') {
      triggerDownload('KRONOS_Report.pdf', `KRONOS Report\n${insight.title}\nGenerated: ${new Date().toLocaleString()}\n${insight.description}`, 'text/plain');
      logAction('Report exported', green);
    }
    else if (action.type === 'report') {
      triggerDownload('KRONOS_Export.csv', `ticket,status,assignee,sla\nMAC3-13138,Breached,Marie Dupont,+4d\nMAC3-11543,Breached,Jean-Pierre,+2d\n`, 'text/csv');
      logAction('Excel exported', green);
    }
  };

  const cmdExamples = commandSuggestions.filter(s => cmdValue ? s.toLowerCase().includes(cmdValue.toLowerCase()) : true);

  const handleCmdSelect = (s: string) => {
    setCmdValue(s);
    if (s.includes('chiffrage') || s.includes('delayed')) {
      setCurrentPage('mac3-tickets');
    } else if (s.includes('VIP') || s.includes('risk')) {
      setCurrentPage('mac3-critical-risks');
    } else if (s.includes('overload') || s.includes('team')) {
      handlePriorityAction('rebalance', 'Rebalance Workload', 'Resource Overload');
    } else if (s.includes('Escalate') || s.includes('SLA')) {
      openMail('pmo-lead@accenture.com', '[KRONOS] Batch SLA Escalation', 'All active SLA breaches have been escalated by KRONOS PMO Intelligence.\n\nSee attached report for details.');
    } else if (s.includes('audit') || s.includes('report')) {
      triggerDownload('KRONOS_Audit_Report.csv', 'KRONOS Audit Report\n\nGenerated: ' + new Date().toLocaleString(), 'text/plain');
      logAction('Audit report generated', green);
    } else if (s.includes('reminders')) {
      openMail('consultants@accenture.com', '[KRONOS] Batch Reminder — SLA Action Required', 'Dear Team,\n\nKRONOS has identified 15 tickets requiring immediate attention.\n\nPlease log in to JIRA and update your ticket statuses.\n\nKRONOS PMO Intelligence');
    }
  };

  return (
    <div style={{ background: bg, minHeight: '100vh', paddingTop: '64px' }}>

      {/* CRITICAL ACTION BAR */}
      <div style={{
        position: 'sticky', top: '64px', zIndex: 40,
        background: 'linear-gradient(90deg, rgba(239,68,68,0.2) 0%, rgba(6,11,20,0.98) 35%)',
        borderBottom: `1px solid ${borderRed}`,
        backdropFilter: 'blur(14px)',
        padding: '9px 20px',
        display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
        boxShadow: '0 1px 30px rgba(239,68,68,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flex: 1, minWidth: 0 }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: red, boxShadow: `0 0 8px ${red}`, flexShrink: 0, animation: 'pulse 1.5s ease-in-out infinite' }} />
          <span style={{ color: red, fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            12 CRITICAL ACTIONS REQUIRED TO PROTECT $730K REVENUE
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '3px 6px', border: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
          <span style={{ fontSize: '10px', color: textSecondary }}>MODE:</span>
          <button onClick={() => setAutoMode(false)} style={{ padding: '2px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: 600, background: !autoMode ? 'rgba(255,255,255,0.1)' : 'none', border: 'none', color: !autoMode ? textPrimary : textSecondary, cursor: 'pointer' }}>Manual</button>
          <button onClick={() => { setAutoMode(true); logAction('Switched to Autonomous Mode — KRONOS will auto-execute critical actions', cyan); }} style={{ padding: '2px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: 600, background: autoMode ? `rgba(0,229,255,0.15)` : 'none', border: autoMode ? `1px solid ${cyan}40` : 'none', color: autoMode ? cyan : textSecondary, cursor: 'pointer' }}>Auto</button>
        </div>
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'nowrap' }}>
          {[
            { label: 'Fix All SLA', color: red, action: () => handlePriorityAction('reassign', 'Fix All SLA Breaches', 'SLA Breaches') },
            { label: 'Reassign', color: amber, action: () => handlePriorityAction('rebalance', 'Reassign Overloaded', 'Resource Overload') },
            { label: 'Send Reminders', color: cyan, action: () => openMail('consultants@accenture.com', '[KRONOS] SLA Reminder — Action Required', 'Dear Consultants,\n\nKRONOS PMO Intelligence has identified the following tickets requiring immediate action:\n\n• MAC3-13138 — Chiffrage overdue by 4 days\n• MAC3-11543 — Devis overdue by 2 days\n• MAC3-13215 — ACK missing for 3 days\n\nPlease update JIRA before EOD.\n\nKRONOS Agent\nAccenture PMO') },
            { label: 'Escalate VIP', color: purple, action: () => openMail('pmo-lead@accenture.com; coo@accenture.com', '[VIP ESCALATION] Critical SLA Risk — $210k at stake', 'Dear Executive Team,\n\nKRONOS has identified VIP client SLA risk at 73% probability of breach within 48 hours.\n\nClients affected: CIB, GTB, INSURANCE\nRevenue at risk: $210,000\n\nImmediately action is required.\n\nKRONOS PMO Intelligence') },
            { label: 'Audit Report', color: green, action: () => { triggerDownload('KRONOS_Audit_' + new Date().toISOString().split('T')[0] + '.csv', 'KRONOS Audit Report\nDate: ' + new Date().toLocaleString() + '\n\nSLA Breaches: 8\nAt Risk: 116\nRevenue Exposure: $730,000\n\nTop Issues:\n1. Consultant overload — Marie Dupont (17 tickets)\n2. Missing client inputs — 3 accounts\n3. Unassigned tickets — 5 devis\n\nGenerated by KRONOS PMO Intelligence', 'text/csv'); logAction('Audit report exported', green); } },
          ].map((btn, i) => (
            <button key={i} onClick={btn.action} style={{
              padding: '4px 10px', borderRadius: '6px', fontSize: '10px', fontWeight: 700, cursor: 'pointer',
              background: `${btn.color}18`, border: `1px solid ${btn.color}40`, color: btn.color,
              transition: 'all 0.15s', whiteSpace: 'nowrap',
            }}
              onMouseEnter={e => (e.currentTarget.style.background = `${btn.color}30`)}
              onMouseLeave={e => (e.currentTarget.style.background = `${btn.color}18`)}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

        {/* SMART COMMAND SEARCH */}
        <div style={{ position: 'relative' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            background: cardBg, border: `1px solid ${cmdFocus ? cyan + '45' : border}`,
            borderRadius: '10px', padding: '9px 14px',
            boxShadow: cmdFocus ? `0 0 20px ${cyan}12` : 'none',
            transition: 'all 0.2s',
          }}>
            <Search size={14} style={{ color: cmdFocus ? cyan : textSecondary, flexShrink: 0 }} />
            <input
              ref={cmdRef}
              value={cmdValue}
              onChange={e => setCmdValue(e.target.value)}
              onFocus={() => setCmdFocus(true)}
              onBlur={() => setTimeout(() => setCmdFocus(false), 160)}
              onKeyDown={e => { if (e.key === 'Enter' && cmdExamples[0]) handleCmdSelect(cmdExamples[0]); }}
              placeholder={isEN ? 'Search command, or delegate anything to KRONOS...' : 'Rechercher ou déléguer une commande...'}
              style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: textPrimary, fontSize: '13px' }}
            />
            <span style={{ background: `${cyan}18`, border: `1px solid ${cyan}30`, color: cyan, fontSize: '9px', fontWeight: 700, padding: '2px 8px', borderRadius: '5px' }}>AI READY</span>
            <span style={{ color: textMuted, fontSize: '10px', background: 'rgba(255,255,255,0.04)', borderRadius: '4px', padding: '2px 6px' }}>⌘K</span>
          </div>
          {cmdFocus && cmdExamples.length > 0 && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 5px)', left: 0, right: 0,
              background: cardBg, border: `1px solid ${border}`, borderRadius: '10px',
              padding: '6px', zIndex: 200, boxShadow: isDark ? '0 16px 40px rgba(0,0,0,0.7)' : '0 8px 30px rgba(0,0,0,0.12)',
            }}>
              {cmdExamples.slice(0, 5).map((s, i) => (
                <button key={i} onMouseDown={() => handleCmdSelect(s)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
                    padding: '8px 10px', borderRadius: '6px', background: 'none', border: 'none',
                    color: textPrimary, fontSize: '12px', cursor: 'pointer', textAlign: 'left',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = `rgba(0,229,255,0.07)`)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                >
                  <Zap size={11} style={{ color: cyan, flexShrink: 0 }} />
                  {s}
                  <ArrowRight size={10} style={{ color: textMuted, marginLeft: 'auto' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* KPI CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
          {[
            { label: 'Tickets Volume', labelFR: 'Volume Tickets', value: '1,287', sub: '1,000 MAC3 tickets', subFR: '1 000 tickets MAC3', trend: +18, color: cyan, icon: <Target size={15} />, page: 'mac3-tickets' as Page },
            { label: 'Deliverables', labelFR: 'Livrables', value: '10,439', sub: '342 Multi-Perimeter', subFR: '342 Multi-périmètre', trend: -11, color: green, icon: <CheckCircle2 size={15} />, page: 'mac3-deliverables' as Page },
            { label: 'SLA Risks (48h)', labelFR: 'Risques SLA (48h)', value: '116', sub: 'Next 48h window', subFR: 'Fenêtre 48h', trend: +6, color: amber, icon: <AlertTriangle size={15} />, page: 'mac3-tickets' as Page },
            { label: 'Missing Links', labelFR: 'Liens Manquants', value: '79', sub: 'SharePoint evidence', subFR: 'Preuves SharePoint', trend: -3, color: purple, icon: <ExternalLink size={15} />, page: 'mac3-tickets' as Page },
            { label: 'Revenue at Risk', labelFR: 'Revenu à Risque', value: '$730k', sub: 'Active SLA exposure', subFR: 'Exposition SLA active', trend: +9, color: red, icon: <AlertCircle size={15} />, page: 'mac3-critical-risks' as Page },
          ].map((kpi, i) => (
            <div key={i}
              onClick={() => setCurrentPage(kpi.page)}
              style={{
                background: cardBg, border: `1px solid ${kpi.color}22`,
                borderRadius: '10px', padding: '13px', cursor: 'pointer',
                transition: 'all 0.2s', position: 'relative', overflow: 'hidden',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.border = `1px solid ${kpi.color}55`;
                (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 22px ${kpi.color}12`;
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.border = `1px solid ${kpi.color}22`;
                (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
              }}
            >
              <div style={{ position: 'absolute', top: 0, right: 0, width: '55px', height: '55px', background: `radial-gradient(circle at top right, ${kpi.color}12, transparent)` }} />
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '7px' }}>
                <span style={{ color: kpi.color, opacity: 0.85 }}>{kpi.icon}</span>
                <span style={{
                  fontSize: '9px', fontWeight: 700, padding: '2px 5px', borderRadius: '4px',
                  background: kpi.trend > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
                  color: kpi.trend > 0 ? red : green, display: 'flex', alignItems: 'center', gap: '2px',
                }}>
                  {kpi.trend > 0 ? <TrendingUp size={8} /> : <TrendingDown size={8} />}
                  {kpi.trend > 0 ? '+' : ''}{kpi.trend}%
                </span>
              </div>
              <div style={{ color: kpi.color, fontSize: '21px', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: '1px' }}>{kpi.value}</div>
              <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 600, marginBottom: '1px' }}>{isEN ? kpi.label : kpi.labelFR}</div>
              <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? kpi.sub : kpi.subFR}</div>
            </div>
          ))}
        </div>

        {/* MAIN GRID: 3 columns */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr 0.85fr', gap: '12px', alignItems: 'start' }}>

          {/* LEFT: TODAY'S PRIORITIES */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '12px 14px', borderBottom: `1px solid rgba(255,255,255,0.05)`, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Target size={13} style={{ color: red }} />
              <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{isEN ? "Today's Priorities" : "Priorités du Jour"}</span>
              <span style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: red, fontSize: '8px', fontWeight: 700, padding: '1px 6px', borderRadius: '9px', marginLeft: 'auto' }}>AUTO-RANKED</span>
              <button onClick={() => handlePriorityAction('reassign', 'Reassign All', 'All Priorities')} style={{ padding: '2px 8px', borderRadius: '5px', background: `${cyan}12`, border: `1px solid ${cyan}30`, color: cyan, fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>Reassign</button>
              <button onClick={() => openMail('pmo-lead@accenture.com', '[ESCALATION] All Active SLA Breaches', 'All active SLA breaches have been escalated by KRONOS.\n\nSee dashboard for details.')} style={{ padding: '2px 8px', borderRadius: '5px', background: `${red}12`, border: `1px solid ${red}30`, color: red, fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}>Escalate</button>
            </div>
            {priorities.map((p, i) => (
              <div key={i} style={{
                padding: '11px 14px',
                borderBottom: i < priorities.length - 1 ? `1px solid rgba(255,255,255,0.03)` : 'none',
                background: i === 0 ? 'rgba(239,68,68,0.025)' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '5px' }}>
                  <div style={{
                    width: '18px', height: '18px', borderRadius: '50%', flexShrink: 0,
                    background: p.severity === 'critical' ? 'rgba(239,68,68,0.14)' : 'rgba(245,158,11,0.14)',
                    border: `1px solid ${p.severity === 'critical' ? red : amber}35`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '9px', fontWeight: 800, color: p.severity === 'critical' ? red : amber,
                  }}>{p.rank}</div>
                  <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, flex: 1 }}>{isEN ? p.title : p.titleFR}</span>
                  <span style={{ background: p.severity === 'critical' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', color: p.severity === 'critical' ? red : amber, fontSize: '9px', padding: '1px 5px', borderRadius: '4px', fontWeight: 700, flexShrink: 0 }}>{p.count}</span>
                  <span style={{ color: p.severity === 'critical' ? red : amber, fontSize: '10px', fontWeight: 700, flexShrink: 0 }}>{p.revenue}</span>
                </div>
                <div style={{ paddingLeft: '25px', marginBottom: '7px' }}>
                  {(isEN ? p.causes : p.causesFR).map((c, ci) => (
                    <div key={ci} style={{ color: textSecondary, fontSize: '10px', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '1px' }}>
                      <div style={{ width: '3px', height: '3px', borderRadius: '50%', background: p.severity === 'critical' ? red : amber, flexShrink: 0 }} />
                      {c}
                    </div>
                  ))}
                </div>
                <div style={{ paddingLeft: '25px', display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  {p.actions.map((a, ai) => (
                    <button key={ai}
                      onClick={() => handlePriorityAction(a.type, isEN ? a.label : a.labelFR, isEN ? p.title : p.titleFR)}
                      style={{
                        padding: '3px 9px', borderRadius: '5px', fontSize: '9px', fontWeight: 700, cursor: 'pointer',
                        background: `${a.color}14`, border: `1px solid ${a.color}35`, color: a.color,
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = `${a.color}25`)}
                      onMouseLeave={e => (e.currentTarget.style.background = `${a.color}14`)}
                    >
                      {isEN ? a.label : a.labelFR}
                    </button>
                  ))}
                </div>
                <div style={{ paddingLeft: '25px', background: `${cyan}06`, border: `1px solid ${cyan}14`, borderRadius: '5px', padding: '4px 7px 4px 32px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Cpu size={9} style={{ color: cyan, flexShrink: 0, marginLeft: '-20px' }} />
                  <span style={{ color: cyan, fontSize: '9px' }}>AI: {isEN ? p.forecast : p.forecastFR}</span>
                </div>
              </div>
            ))}
          </div>

          {/* MIDDLE: SLA + DELIVERABLES + RESOURCE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

            {/* SLA Compliance */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div>
                  <h3 style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '2px' }}>
                    {isEN ? 'SLA Compliance' : 'Conformité SLA'}
                  </h3>
                  <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? '1,000 MAC3 tickets · click segment to filter' : '1 000 tickets MAC3 · cliquer pour filtrer'}</div>
                </div>
                <div style={{ display: 'flex', gap: '5px' }}>
                  {[{ color: cyan, label: '70% On Time' }, { color: amber, label: '20% Risk' }, { color: red, label: '10% Breach' }].map((lg, li) => (
                    <div key={li} style={{ padding: '3px 7px', borderRadius: '5px', background: `${lg.color}10`, border: `1px solid ${lg.color}20` }}>
                      <span style={{ color: lg.color, fontSize: '9px', fontWeight: 700 }}>{lg.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <SLADonutChartInteractive theme={theme} language={language} onSegmentClick={handleSLASegmentClick} />
            </div>

            {/* Deliverables (2026) */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '14px 16px' }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '10px' }}>
                <CheckCircle2 size={13} style={{ color: green }} />
                <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{isEN ? 'Deliverables (2026)' : 'Livrables (2026)'}</span>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                  {[{ color: green, label: isEN ? 'Delivered' : 'Livrés' }, { color: amber, label: isEN ? 'At Risk' : 'À Risque' }, { color: red, label: isEN ? 'Breached' : 'Retard' }].map((lg, li) => (
                    <div key={li} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <div style={{ width: '9px', height: '9px', borderRadius: '2px', background: lg.color }} />
                      <span style={{ color: textSecondary, fontSize: '9px' }}>{lg.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* KPI summary row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '12px' }}>
                {[
                  { label: isEN ? 'Total YTD' : 'Total YTD', value: '10,439', color: cyan, sub: '2026' },
                  { label: isEN ? 'Delivered' : 'Livrés', value: '7,308', color: green, sub: '70%' },
                  { label: isEN ? 'At Risk' : 'À Risque', value: '2,075', color: amber, sub: '20%' },
                  { label: isEN ? 'Breached' : 'Retard', value: '1,056', color: red, sub: '10%' },
                ].map((s, i) => (
                  <div key={i} style={{ padding: '8px 10px', borderRadius: '8px', background: `${s.color}07`, border: `1px solid ${s.color}18` }}>
                    <div style={{ color: s.color, fontSize: '15px', fontWeight: 800, lineHeight: 1, marginBottom: '2px' }}>{s.value}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: textSecondary, fontSize: '8px' }}>{s.label}</span>
                      <span style={{ color: `${s.color}90`, fontSize: '9px', fontWeight: 700 }}>{s.sub}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Stacked bar chart */}
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '28px' }}>
                  {['1.5k', '1.1k', '0.7k', '0.3k'].map((lbl, i) => (
                    <span key={i} style={{ color: textMuted, fontSize: '7px', lineHeight: 1 }}>{lbl}</span>
                  ))}
                </div>
                <div style={{ marginLeft: '32px' }}>
                  {/* Horizontal grid lines */}
                  <div style={{ position: 'relative', height: '120px', borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
                    {[0.25, 0.5, 0.75].map((pct, gi) => (
                      <div key={gi} style={{ position: 'absolute', left: 0, right: 0, bottom: `${pct * 100}%`, borderTop: `1px dashed rgba(255,255,255,0.04)` }} />
                    ))}
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '100%' }}>
                      {monthlyData.map((d, i) => {
                        const maxH = 110;
                        const ontimeH = Math.max((d.ontime / maxMonthly) * maxH, 5);
                        const atriskH = Math.max((d.atrisk / maxMonthly) * maxH, 3);
                        const breachedH = Math.max((d.breached / maxMonthly) * maxH, 3);
                        const isHov = hoveredBar === i;
                        const total = d.ontime + d.atrisk + d.breached;
                        return (
                          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', cursor: 'pointer', position: 'relative', height: '100%', justifyContent: 'flex-end' }}
                            onMouseEnter={() => setHoveredBar(i)} onMouseLeave={() => setHoveredBar(null)}>
                            {isHov && (
                              <div style={{ position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)', background: cardBg, border: `1px solid rgba(0,229,255,0.2)`, borderRadius: '8px', padding: '8px 12px', zIndex: 60, fontSize: '9px', whiteSpace: 'nowrap', boxShadow: '0 6px 24px rgba(0,0,0,0.7)', minWidth: '110px' }}>
                                <div style={{ color: textPrimary, fontWeight: 700, marginBottom: '4px', fontSize: '10px' }}>{d.month} — {total.toLocaleString()}</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}><span style={{ color: green }}>Delivered</span><span style={{ color: green, fontWeight: 700 }}>{d.ontime.toLocaleString()}</span></div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}><span style={{ color: amber }}>At Risk</span><span style={{ color: amber, fontWeight: 700 }}>{d.atrisk}</span></div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}><span style={{ color: red }}>Breached</span><span style={{ color: red, fontWeight: 700 }}>{d.breached}</span></div>
                                </div>
                              </div>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', borderRadius: '3px 3px 0 0', overflow: 'hidden', opacity: isHov ? 1 : 0.85, transition: 'opacity 0.15s' }}>
                              <div style={{ height: `${breachedH}px`, background: red, transition: 'height 0.3s' }} />
                              <div style={{ height: `${atriskH}px`, background: amber, transition: 'height 0.3s' }} />
                              <div style={{ height: `${ontimeH}px`, background: green, transition: 'height 0.3s' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '5px' }}>
                    {monthlyData.map((d, i) => (
                      <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                        <span style={{ color: hoveredBar === i ? textPrimary : textSecondary, fontSize: '9px', fontWeight: hoveredBar === i ? 700 : 400, transition: 'color 0.15s' }}>{d.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Trend insight */}
              <div style={{ marginTop: '10px', padding: '6px 10px', background: `${cyan}06`, border: `1px solid ${cyan}14`, borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Cpu size={9} style={{ color: cyan, flexShrink: 0 }} />
                <span style={{ color: cyan, fontSize: '9px' }}>
                  {isEN ? 'AI: Breach rate +8% MoM — MOA INTERNATIONAL driving 40% of delays. Auto-rebalance recommended.' : 'IA: Retards +8% /mois — MOA INTERNATIONAL représente 40% des retards.'}
                </span>
              </div>
            </div>

            {/* Resource Load */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '9px' }}>
                <Users size={13} style={{ color: purple }} />
                <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 700 }}>{isEN ? 'Resource Load' : 'Charge Consultants'}</span>
                <button
                  onClick={() => handlePriorityAction('rebalance', 'Rebalance All', 'Resource Overload')}
                  style={{ marginLeft: 'auto', padding: '2px 8px', borderRadius: '5px', background: `${purple}12`, border: `1px solid ${purple}30`, color: purple, fontSize: '9px', cursor: 'pointer', fontWeight: 600 }}
                  onMouseEnter={e => (e.currentTarget.style.background = `${purple}22`)}
                  onMouseLeave={e => (e.currentTarget.style.background = `${purple}12`)}
                >
                  {isEN ? 'Rebalance All' : 'Rééquilibrer'}
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {consultants.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: `${c.color}18`, border: `1px solid ${c.color}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ color: c.color, fontSize: '7px', fontWeight: 800 }}>{c.name.split(' ').map(n => n[0]).join('')}</span>
                    </div>
                    <span style={{ color: textPrimary, fontSize: '10px', width: '115px', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                    <div style={{ flex: 1, height: '5px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${c.load}%`, height: '100%', background: `linear-gradient(90deg, ${c.color}, ${c.color}80)`, borderRadius: '3px', transition: 'width 0.5s' }} />
                    </div>
                    <span style={{ color: c.color, fontSize: '10px', fontWeight: 700, width: '24px', textAlign: 'right', flexShrink: 0 }}>{c.tickets}</span>
                    <span style={{ color: textSecondary, fontSize: '8px', width: '28px', flexShrink: 0 }}>{c.load}%</span>
                    <button
                      onClick={() => handlePriorityAction('rebalance', `Rebalance ${c.name}`, 'Resource Overload')}
                      style={{ padding: '2px 6px', borderRadius: '4px', background: `${purple}10`, border: `1px solid ${purple}20`, color: purple, fontSize: '8px', cursor: 'pointer', flexShrink: 0 }}
                    >Fix</button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Tabbed Panel - Insights / Risks / Feed */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0', background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>

            {/* TAB HEADER */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid rgba(255,255,255,0.05)`, display: 'flex', alignItems: 'center', gap: '6px' }}>
              {[
                { id: 'insights', label: isEN ? 'Insights' : 'Alertes', icon: <AlertCircle size={11} /> },
                { id: 'risks', label: isEN ? 'Risks' : 'Risques', icon: <Radio size={11} /> },
                { id: 'feed', label: isEN ? 'Feed' : 'Activité', icon: <Activity size={11} /> },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setRightTabActive(t.id as 'insights' | 'risks' | 'feed')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    padding: '5px 10px', borderRadius: '6px', border: 'none',
                    background: rightTabActive === t.id ? `${cyan}14` : 'transparent',
                    color: rightTabActive === t.id ? cyan : textSecondary,
                    fontSize: '9px', fontWeight: 700, cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  {t.icon} {t.label}
                </button>
              ))}
              <div style={{ marginLeft: 'auto', width: '5px', height: '5px', borderRadius: '50%', background: green, boxShadow: `0 0 4px ${green}` }} />
            </div>

            {/* TAB CONTENT */}
            <div style={{ flex: 1, padding: '10px', overflowY: 'auto', maxHeight: '700px', display: 'flex', flexDirection: 'column', gap: '6px' }}>

              {rightTabActive === 'insights' && (
                <>
                  {mockInsights.map((insight, i) => {
                    const isCrit = insight.severity === 'critical';
                    const isWarn = insight.severity === 'warning';
                    const accent = isCrit ? red : isWarn ? amber : cyan;
                    return (
                      <div key={i} style={{ background: `${accent}06`, border: `1px solid ${accent}18`, borderRadius: '7px', padding: '7px 9px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '5px', marginBottom: '3px' }}>
                          {isCrit ? <AlertCircle size={10} style={{ color: red, flexShrink: 0, marginTop: '1px' }} /> : isWarn ? <Clock size={10} style={{ color: amber, flexShrink: 0, marginTop: '1px' }} /> : <CheckCircle2 size={10} style={{ color: cyan, flexShrink: 0, marginTop: '1px' }} />}
                          <div style={{ flex: 1 }}>
                            <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 600, marginBottom: '1px' }}>{insight.title}</div>
                            <div style={{ color: textSecondary, fontSize: '8px', lineHeight: 1.4 }}>{insight.description.substring(0, 80)}...</div>
                          </div>
                          <span style={{ background: `${accent}14`, color: accent, fontSize: '7px', fontWeight: 700, padding: '1px 3px', borderRadius: '2px', flexShrink: 0 }}>{insight.affectedCount}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '3px', paddingLeft: '15px' }}>
                          {insight.actions.slice(0, 1).map((action, ai) => (
                            <button key={ai} onClick={() => handleInsightAction(action, insight)}
                              style={{ padding: '2px 6px', borderRadius: '3px', fontSize: '8px', fontWeight: 600, cursor: 'pointer', background: `${accent}12`, border: `1px solid ${accent}25`, color: accent }}
                              onMouseEnter={e => (e.currentTarget.style.background = `${accent}22`)}
                              onMouseLeave={e => (e.currentTarget.style.background = `${accent}12`)}
                            >{action.label.split(' ')[0]}</button>
                          ))}
                        </div>
                      </div>
                    );
                  }).slice(0, 4)}
                </>
              )}

              {rightTabActive === 'risks' && (
                <>
                  {predictiveRisks.map((r, i) => {
                    const accent = r.urgency === 'critical' ? red : r.urgency === 'warning' ? amber : cyan;
                    return (
                      <div key={i} style={{ background: cardBgAlt, borderRadius: '7px', padding: '6px 8px', border: `1px solid ${accent}14` }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                          <span style={{ color: accent, fontSize: '9px', fontWeight: 700 }}>{r.ticket}</span>
                          <div style={{ flex: 1, height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '1px', overflow: 'hidden' }}>
                            <div style={{ width: `${r.prob}%`, height: '100%', background: accent }} />
                          </div>
                          <span style={{ color: accent, fontSize: '8px', fontWeight: 600 }}>{r.prob}%</span>
                        </div>
                        <div style={{ color: textSecondary, fontSize: '8px' }}>{r.cause.substring(0, 60)}...</div>
                      </div>
                    );
                  }).slice(0, 5)}
                </>
              )}

              {rightTabActive === 'feed' && (
                <>
                  {[
                    ...actionLog.map(l => ({ isCustom: true, msg: l.msg, color: l.color, ts: l.ts })),
                    ...mockAgentActivity.slice(0, 8 - Math.min(actionLog.length, 4)).map(act => ({
                      isCustom: false, act,
                    })),
                  ].slice(0, 8).map((item, i) => {
                    if ((item as { isCustom: boolean }).isCustom) {
                      const l = item as { msg: string; color: string; ts: string; isCustom: boolean };
                      return (
                        <div key={`custom-${i}`} style={{ display: 'flex', gap: '4px', alignItems: 'flex-start', padding: '5px 7px', borderRadius: '5px', background: i === 0 ? `${l.color}08` : 'transparent' }}>
                          <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: l.color, flexShrink: 0, marginTop: '3px' }} />
                          <div style={{ flex: 1, color: textPrimary, fontSize: '8px', fontWeight: 500 }}>{l.msg}</div>
                          <div style={{ color: l.color, fontSize: '7px', flexShrink: 0, fontWeight: 700 }}>NOW</div>
                        </div>
                      );
                    }
                    const a = (item as { act: typeof mockAgentActivity[0] }).act;
                    return (
                      <div key={a.id} style={{ display: 'flex', gap: '4px', alignItems: 'flex-start', padding: '4px 6px', borderRadius: '5px', fontSize: '8px' }}>
                        <AgentBadge theme={theme} agentType={a.agent} size="sm" showDot />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: textPrimary, fontSize: '8px', fontWeight: 500 }}>{a.action}</div>
                          <div style={{ color: textSecondary, fontSize: '7px' }}>{a.target}</div>
                        </div>
                        <div style={{ color: textMuted, fontSize: '7px', flexShrink: 0 }}>
                          {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

            </div>
          </div>
        </div>

        {/* EXTENDED WIDGETS: Heatmap + Agent Control + Escalation Timeline + SLA Forecast */}
        <DashboardExtendedWidgets theme={theme} language={language} />

      </div>

      {/* MAIL PREVIEW MODAL (Outlook-style) */}
      {modal.type === 'mail-preview' && modal.data && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: '#0f1c2e', border: `1px solid rgba(0,229,255,0.2)`, borderRadius: '14px', width: '560px', maxWidth: '95vw', boxShadow: '0 24px 80px rgba(0,0,0,0.7)', overflow: 'hidden' }}>

            {/* Outlook-style header */}
            <div style={{ background: '#0a4ebc', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '5px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flex: 1 }}>
                <Mail size={14} style={{ color: 'white' }} />
                <span style={{ color: 'white', fontSize: '12px', fontWeight: 700 }}>Microsoft Outlook — New Message</span>
              </div>
              <button onClick={() => setModal({ type: null })} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: '2px' }}>
                <X size={14} />
              </button>
            </div>

            {/* Toolbar */}
            <div style={{ background: '#112244', padding: '6px 14px', display: 'flex', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              {['File', 'Message', 'Insert', 'Options', 'Format Text'].map(t => (
                <span key={t} style={{ color: 'rgba(255,255,255,0.5)', fontSize: '10px', cursor: 'pointer' }}>{t}</span>
              ))}
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                <span style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: green, fontSize: '9px', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                  AI-DRAFTED BY KRONOS
                </span>
              </div>
            </div>

            {/* Fields */}
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
                <span style={{ color: textSecondary, fontSize: '11px', width: '50px', flexShrink: 0 }}>To:</span>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: '5px', padding: '4px 8px' }}>
                  {(modal.data.to || '').split(';').map((addr, i) => (
                    <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: 'rgba(10,78,188,0.3)', border: '1px solid rgba(10,78,188,0.5)', borderRadius: '4px', padding: '1px 6px', fontSize: '10px', color: '#93c5fd', margin: '2px' }}>
                      {addr.trim()}
                    </span>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
                <span style={{ color: textSecondary, fontSize: '11px', width: '50px', flexShrink: 0 }}>Subject:</span>
                <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 600 }}>{modal.data.subject}</span>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '6px', padding: '10px 12px', maxHeight: '200px', overflowY: 'auto' }}>
                <pre style={{ color: '#cbd5e1', fontSize: '11px', lineHeight: 1.7, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{modal.data.body}</pre>
              </div>

              {/* KRONOS signature */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '24px', height: '24px', borderRadius: '6px', background: `${cyan}20`, border: `1px solid ${cyan}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Cpu size={12} style={{ color: cyan }} />
                </div>
                <div>
                  <div style={{ color: cyan, fontSize: '10px', fontWeight: 700 }}>KRONOS PMO Intelligence</div>
                  <div style={{ color: textSecondary, fontSize: '9px' }}>AI-drafted & verified — Accenture Operations</div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button onClick={() => setModal({ type: null })} style={{ padding: '7px 14px', borderRadius: '7px', border: `1px solid rgba(255,255,255,0.1)`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
              <button
                onClick={() => {
                  const { to = '', subject = '', body = '' } = modal.data ?? {};
                  logAction(`Email sent to ${(to || '').split(';')[0].trim()}`, amber);
                  sendOutlook(to, subject, body);
                }}
                style={{ padding: '7px 16px', borderRadius: '7px', border: 'none', background: '#0a4ebc', color: 'white', cursor: 'pointer', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#1a5ecc')}
                onMouseLeave={e => (e.currentTarget.style.background = '#0a4ebc')}
              >
                <Send size={12} /> Send via Outlook
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTION LOG MODAL */}
      {modal.type === 'action-log' && modal.data && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: cardBg, border: `1px solid ${cyan}25`, borderRadius: '14px', width: '500px', maxWidth: '95vw', boxShadow: '0 24px 80px rgba(0,0,0,0.7)', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: `1px solid rgba(255,255,255,0.06)`, display: 'flex', alignItems: 'center', gap: '9px' }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: cyan, boxShadow: `0 0 7px ${cyan}` }} />
              <span style={{ color: textPrimary, fontSize: '13px', fontWeight: 700 }}>{modal.data.title}</span>
              <button onClick={() => setModal({ type: null })} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: textSecondary, cursor: 'pointer' }}><X size={14} /></button>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ background: `${cyan}06`, border: `1px solid ${cyan}15`, borderRadius: '8px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                {(modal.data.steps || []).map((step, i) => (
                  <AnimatedStep key={i} step={step} delay={i * 280} cyan={cyan} textPrimary={textPrimary} />
                ))}
              </div>
              <div style={{ display: 'flex', gap: '7px', padding: '8px', background: `${green}06`, border: `1px solid ${green}15`, borderRadius: '7px', alignItems: 'center' }}>
                <CheckCircle2 size={13} style={{ color: green, flexShrink: 0 }} />
                <span style={{ color: green, fontSize: '11px', fontWeight: 600 }}>KRONOS has executed all actions automatically. JIRA and email updated.</span>
              </div>
            </div>
            <div style={{ padding: '12px 18px', borderTop: `1px solid rgba(255,255,255,0.05)`, display: 'flex', gap: '7px', justifyContent: 'flex-end' }}>
              <button onClick={() => { triggerDownload('KRONOS_ActionLog.txt', (modal.data?.steps || []).join('\n'), 'text/plain'); logAction('Action log exported', green); }} style={{ padding: '7px 14px', borderRadius: '7px', border: `1px solid ${green}35`, background: `${green}12`, color: green, cursor: 'pointer', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Eye size={11} /> Export Log
              </button>
              <button onClick={() => setModal({ type: null })} style={{ padding: '7px 16px', borderRadius: '7px', border: 'none', background: cyan, color: '#000', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN MODAL */}
      {(modal.type as string) === 'assign' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: cardBg, border: `1px solid ${purple}35`, borderRadius: '14px', padding: '22px', width: '360px', maxWidth: '90vw' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Users size={14} style={{ color: purple }} />
              <h3 style={{ color: textPrimary, fontSize: '14px', fontWeight: 700 }}>Assign to Consultant</h3>
              <button onClick={() => setModal({ type: null })} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: textSecondary, cursor: 'pointer' }}><X size={13} /></button>
            </div>
            <select value={assignee} onChange={e => setAssignee(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: `1px solid ${purple}35`, background: '#0f1c2e', color: textPrimary, marginBottom: '14px', fontSize: '12px', colorScheme: 'dark' }}>
              {['Marie Dupont', 'Jean-Pierre Martin', 'Sophie Bernard', 'Pierre Leroy', 'Claire Fontaine', 'Camille Blanc'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button onClick={() => setModal({ type: null })} style={{ padding: '7px 14px', borderRadius: '7px', border: `1px solid rgba(255,255,255,0.1)`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
              <button onClick={() => { setModal({ type: null }); logAction(`Assigned to ${assignee}`, purple); }} style={{ padding: '7px 16px', borderRadius: '7px', border: 'none', background: purple, color: 'white', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>Assign</button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
    </div>
  );
}

function AnimatedStep({ step, delay, cyan, textPrimary }: { step: string; delay: number; cyan: string; textPrimary: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: visible ? 1 : 0, transition: 'opacity 0.3s', height: '18px' }}>
      {visible ? (
        <>
          <RefreshCw size={10} style={{ color: cyan, flexShrink: 0 }} />
          <span style={{ color: textPrimary, fontSize: '11px' }}>{step}</span>
        </>
      ) : null}
    </div>
  );
}
