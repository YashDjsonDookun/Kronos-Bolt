import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search, Filter, Eye, Bell, Zap, Link, X, Send, ChevronRight,
  Download, Bot, Activity, CheckCircle2, Clock, AlertCircle,
  RefreshCw, MessageSquare, Play, Cpu, Radio, User, ChevronDown,
  ArrowRight, Shield
} from 'lucide-react';
import { Theme, Language, MAC3Ticket, SLAStatus, Page } from '../types';
import { mockTickets } from '../data/mockData';
import AgentBadge from '../components/shared/AgentBadge';
import { getPalette } from '../utils/theme';

function adaptColor(rawColor: string, isDark: boolean): string {
  if (isDark) return rawColor;
  const p = getPalette(false);
  const map: Record<string, string> = {
    '#00e5ff': p.cyan, '#0891b2': p.cyan,
    '#ef4444': p.red,
    '#f59e0b': p.amber, '#d97706': p.amber,
    '#10b981': p.green, '#059669': p.green,
    '#3b82f6': p.blue,
    '#a855f7': '#7c3aed',
  };
  return map[rawColor] ?? rawColor;
}

interface TicketsProps {
  theme: Theme;
  language: Language;
  initialSLAFilter?: SLAStatus | null;
  setCurrentPage?: (page: Page, filter?: SLAStatus) => void;
}

type TabType = 'all' | 'chiffrage' | 'devis';

interface AgentEvent {
  id: string;
  ts: string;
  agent: string;
  agentType: 'sla-monitor' | 'reminder-agent' | 'risk-detector' | 'escalation-agent' | 'human';
  action: string;
  target: string;
  color: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  ticketRef?: string;
}

function showToast(msg: string, color = '#10b981') {
  const existing = document.querySelector('#kt');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'kt';
  toast.textContent = msg;
  toast.style.cssText = `position:fixed;bottom:28px;right:28px;background:${color};color:#fff;padding:10px 18px;border-radius:8px;font-size:12px;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.35);transition:opacity 0.3s`;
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

const slaStatusLabel: Record<string, { en: string; fr: string; cls: string }> = {
  ontime: { en: 'On Time', fr: 'Dans les délais', cls: 'badge-ontime' },
  atrisk: { en: 'At Risk', fr: 'À risque', cls: 'badge-atrisk' },
  breached: { en: 'Breached', fr: 'Dépassé', cls: 'badge-breached' },
};

const ticketStatusLabel: Record<string, { en: string; fr: string }> = {
  received: { en: 'Received', fr: 'Reçu' },
  acknowledged: { en: 'Acknowledged', fr: 'Accusé' },
  'in-progress': { en: 'In Progress', fr: 'En cours' },
  delivered: { en: 'Delivered', fr: 'Livré' },
  standby: { en: 'Standby', fr: 'Standby' },
  validated: { en: 'Validated', fr: 'Validé' },
};

const perimeters = ['All', 'MOA INTERNATIONAL', 'MOE GLE', 'MOE JAVA/NET', 'MOA IMATCH', 'MOE INFOCENTRE', 'CONSO'];
const assignees = ['All', 'Marie Dupont', 'Jean-Pierre Martin', 'Sophie Bernard', 'Pierre Leroy', 'Claire Fontaine', 'François Petit', 'Isabelle Rousseau', 'Nathalie Simon', 'Lucas Moreau', 'Émilie Laurent', 'Antoine Dubois', 'Camille Blanc'];
const statuses = ['All', 'received', 'acknowledged', 'in-progress', 'delivered', 'standby', 'validated'];
const slaStatuses = ['All', 'ontime', 'atrisk', 'breached'];

const SEED_EVENTS: AgentEvent[] = [
  { id: 'e1', ts: '09:02', agent: 'SLA Monitor', agentType: 'sla-monitor', action: 'Detected 8 tickets approaching SLA deadline within 48h', target: 'Batch · MAC3-13138, MAC3-11543 +6', color: '#00e5ff', severity: 'warning', ticketRef: 'MAC3-13138' },
  { id: 'e2', ts: '09:04', agent: 'Risk Detector', agentType: 'risk-detector', action: 'Flagged MAC3-204 — breach probability 81%', target: 'MAC3-204 · Consultant overload cause', color: '#ef4444', severity: 'critical', ticketRef: 'MAC3-204' },
  { id: 'e3', ts: '09:07', agent: 'Reminder Agent', agentType: 'reminder-agent', action: 'Auto-sent reminder to Marie Dupont (3 overdue)', target: 'marie.dupont@accenture.com', color: '#f59e0b', severity: 'warning' },
  { id: 'e4', ts: '09:10', agent: 'Human — Olivier Renard', agentType: 'human', action: 'Approved batch reassignment for 5 tickets', target: 'Escalate threshold exceeded — manual approval', color: '#10b981', severity: 'success' },
  { id: 'e5', ts: '09:11', agent: 'Escalation Agent', agentType: 'escalation-agent', action: 'Escalated MAC3-13215 to PMO Lead + Manager', target: 'pmo-lead@accenture.com, manager@accenture.com', color: '#ef4444', severity: 'critical', ticketRef: 'MAC3-13215' },
  { id: 'e6', ts: '09:14', agent: 'SLA Monitor', agentType: 'sla-monitor', action: 'Re-scored 116 tickets — 3 moved to At-Risk', target: 'Continuous scan cycle #47', color: '#00e5ff', severity: 'info' },
  { id: 'e7', ts: '09:18', agent: 'Risk Detector', agentType: 'risk-detector', action: 'Root cause analysis complete — 60% allocation driven', target: 'ACK, Chiffrage, Devis flows', color: '#ef4444', severity: 'warning' },
  { id: 'e8', ts: '09:22', agent: 'Human — Sophie Bernard', agentType: 'human', action: 'Marked MAC3-243 In Progress after agent alert', target: 'MAC3-243 — status updated in JIRA', color: '#10b981', severity: 'success', ticketRef: 'MAC3-243' },
];

const AGENT_COMMANDS = [
  { id: 'scan', label: 'Run SLA scan now', labelFR: 'Lancer scan SLA maintenant', agent: 'SLA Monitor', color: '#00e5ff', agentType: 'sla-monitor' as const },
  { id: 'remind', label: 'Send all at-risk reminders', labelFR: 'Envoyer toutes les relances', agent: 'Reminder Agent', color: '#f59e0b', agentType: 'reminder-agent' as const },
  { id: 'escalate', label: 'Escalate all breached tickets', labelFR: 'Escalader tous les dépassés', agent: 'Escalation Agent', color: '#ef4444', agentType: 'escalation-agent' as const },
  { id: 'risk', label: 'Detect new risk patterns', labelFR: 'Détecter nouveaux risques', agent: 'Risk Detector', color: '#f59e0b', agentType: 'risk-detector' as const },
  { id: 'rebalance', label: 'Rebalance workloads', labelFR: 'Rééquilibrer les charges', agent: 'SLA Monitor', color: '#00e5ff', agentType: 'sla-monitor' as const },
];

function getSLAAgentConfig(isDark: boolean): Record<SLAStatus, {
  color: string; bgColor: string; borderColor: string;
  titleEN: string; titleFR: string;
  contextEN: string; contextFR: string;
  actions: { labelEN: string; labelFR: string; type: 'email' | 'export' | 'escalate' | 'remind' }[];
  emailSubjectEN: (count: number) => string;
  emailSubjectFR: (count: number) => string;
  emailBodyEN: (tickets: MAC3Ticket[]) => string;
  emailBodyFR: (tickets: MAC3Ticket[]) => string;
}> {
  const p = getPalette(isDark);
  return {
  ontime: {
    color: p.cyan, bgColor: isDark ? 'rgba(0,229,255,0.08)' : 'rgba(8,145,178,0.07)', borderColor: isDark ? 'rgba(0,229,255,0.25)' : 'rgba(8,145,178,0.2)',
    titleEN: 'On-Time Tickets — Maintain Momentum', titleFR: 'Tickets dans les délais — Maintenir l\'élan',
    contextEN: 'SLA Monitor is tracking these tickets in real time. All progressing on schedule — proactive check-ins recommended.',
    contextFR: 'L\'agent SLA Monitor surveille ces tickets en temps réel. Tous avancent dans les délais.',
    actions: [
      { labelEN: 'Send Performance Summary', labelFR: 'Envoyer résumé performance', type: 'email' },
      { labelEN: 'Export On-Time Report', labelFR: 'Exporter rapport délais', type: 'export' },
    ],
    emailSubjectEN: (n) => `✅ SLA Performance Update — ${n} Tickets On Track`,
    emailSubjectFR: (n) => `✅ Mise à jour SLA — ${n} tickets dans les délais`,
    emailBodyEN: (tickets) => `Dear Team,\n\nKRONOS PMO Intelligence — SLA Performance Report\nGenerated: ${new Date().toLocaleDateString('en-GB')}\n\nThe following ${tickets.length} MAC3 tickets are progressing ON TIME:\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Assignee: ${t.assignee} | Perimeter: ${t.perimeter}`).join('\n\n')}\n\nAction Required: Continue monitoring. Next check-in in 24h.\n\nBest regards,\nKRONOS PMO Intelligence Platform\nAccenture`,
    emailBodyFR: (tickets) => `Bonjour,\n\nKRONOS PMO Intelligence — Rapport SLA\nGénéré le : ${new Date().toLocaleDateString('fr-FR')}\n\nLes ${tickets.length} tickets MAC3 suivants sont dans les délais :\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Consultant : ${t.assignee}`).join('\n\n')}\n\nCordialement,\nKRONOS PMO Intelligence\nAccenture`,
  },
  atrisk: {
    color: p.amber, bgColor: isDark ? 'rgba(245,158,11,0.08)' : 'rgba(180,83,9,0.07)', borderColor: isDark ? 'rgba(245,158,11,0.3)' : 'rgba(180,83,9,0.2)',
    titleEN: 'At-Risk Tickets — Immediate Action Required', titleFR: 'Tickets à risque — Action immédiate requise',
    contextEN: 'Risk Detector & Reminder agents have flagged these tickets. Reminders queued. Your approval to send escalations is recommended.',
    contextFR: 'Les agents Risk Detector et Reminder ont signalé ces tickets. Relances en file. Votre approbation pour les escalades est recommandée.',
    actions: [
      { labelEN: 'Send Urgent Reminders', labelFR: 'Envoyer relances urgentes', type: 'remind' },
      { labelEN: 'Export At-Risk Report', labelFR: 'Exporter rapport risques', type: 'export' },
      { labelEN: 'Escalate to Manager', labelFR: 'Escalader au manager', type: 'escalate' },
    ],
    emailSubjectEN: (n) => `⚠️ SLA WARNING — ${n} Tickets At Risk of Breach`,
    emailSubjectFR: (n) => `⚠️ ALERTE SLA — ${n} tickets à risque`,
    emailBodyEN: (tickets) => `Dear Consultant,\n\nKRONOS PMO Intelligence — URGENT SLA Warning\n\n⚠️ The following ${tickets.length} tickets are AT RISK:\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Assignee: ${t.assignee} | ${t.daysOverdue ? `+${t.daysOverdue}d overdue` : ''}`).join('\n\n')}\n\nKRONOS — PMO Intelligence\nAccenture`,
    emailBodyFR: (tickets) => `Bonjour,\n\nKRONOS PMO Intelligence — ALERTE SLA URGENTE\n\n⚠️ Les ${tickets.length} tickets suivants sont À RISQUE :\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Consultant : ${t.assignee}`).join('\n\n')}\n\nCordialement,\nKRONOS\nAccenture`,
  },
  breached: {
    color: p.red, bgColor: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(220,38,38,0.07)', borderColor: isDark ? 'rgba(239,68,68,0.3)' : 'rgba(220,38,38,0.2)',
    titleEN: 'SLA Breached — Critical Escalation Required', titleFR: 'SLA Dépassé — Escalade critique requise',
    contextEN: 'CRITICAL! Escalation Agent has already drafted formal escalation emails. Financial penalties may apply. Approve or override below.',
    contextFR: 'CRITIQUE ! L\'agent d\'Escalade a préparé des brouillons. Des pénalités financières peuvent s\'appliquer. Approuvez ou modifiez ci-dessous.',
    actions: [
      { labelEN: 'Send Escalation Email', labelFR: 'Envoyer email d\'escalade', type: 'escalate' },
      { labelEN: 'Send Breach Notification', labelFR: 'Envoyer notification dépassement', type: 'email' },
      { labelEN: 'Export Breach Report', labelFR: 'Exporter rapport dépassement', type: 'export' },
    ],
    emailSubjectEN: (n) => `🔴 ESCALATION — ${n} SLA Breaches — Immediate Action Required`,
    emailSubjectFR: (n) => `🔴 ESCALADE — ${n} dépassements SLA — Action requise`,
    emailBodyEN: (tickets) => `Dear PMO Lead,\n\nKRONOS PMO Intelligence — CRITICAL SLA BREACH NOTIFICATION\n\n🔴 The following ${tickets.length} tickets have BREACHED SLA:\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Assignee: ${t.assignee} | SLA BREACHED${t.daysOverdue ? ` +${t.daysOverdue}d` : ''}`).join('\n\n')}\n\nFinancial Impact: ~€${(tickets.length * 15000 + 5000).toLocaleString()} penalty exposure\n\nKRONOS — Escalation Agent\nAccenture PMO`,
    emailBodyFR: (tickets) => `Bonjour Lead PMO,\n\nKRONOS PMO Intelligence — DÉPASSEMENT SLA CRITIQUE\n\n🔴 Les ${tickets.length} tickets suivants ont DÉPASSÉ le SLA :\n\n${tickets.map(t => `  • ${t.ref} — ${t.title}\n    Consultant : ${t.assignee} | DÉPASSÉ${t.daysOverdue ? ` +${t.daysOverdue}j` : ''}`).join('\n\n')}\n\nImpact financier : ~${(tickets.length * 15000 + 5000).toLocaleString()} € d'exposition\n\nKRONOS — Agent Escalade\nAccenture PMO`,
  },
  };
}

function AgentIcon({ type, size = 14, isDark = true }: { type: string; size?: number; isDark?: boolean }) {
  const p = getPalette(isDark);
  const colors: Record<string, string> = {
    'sla-monitor': p.cyan, 'reminder-agent': p.amber,
    'risk-detector': p.red, 'escalation-agent': p.red, 'human': p.green,
  };
  const color = colors[type] ?? '#64748b';
  if (type === 'human') return <User size={size} style={{ color }} />;
  return <Bot size={size} style={{ color }} />;
}

export default function Tickets({ theme, language, initialSLAFilter, setCurrentPage: _setCurrentPage }: TicketsProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const SLA_AGENT_CONFIG = getSLAAgentConfig(isDark);
  const pal = getPalette(isDark);

  const [tab, setTab] = useState<TabType>('all');
  const [search, setSearch] = useState('');
  const [filterPerimeter, setFilterPerimeter] = useState('All');
  const [filterAssignee, setFilterAssignee] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterSLA, setFilterSLA] = useState('All');
  const [selectedTicket, setSelectedTicket] = useState<MAC3Ticket | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [agentModal, setAgentModal] = useState<SLAStatus | null>(null);
  const [emailBody, setEmailBody] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [agentEvents, setAgentEvents] = useState<AgentEvent[]>(SEED_EVENTS);
  const [commandInput, setCommandInput] = useState('');
  const [agentRunning, setAgentRunning] = useState<string | null>(null);
  const [showAgentPanel, setShowAgentPanel] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const appliedFilterRef = useRef(false);

  useEffect(() => {
    if (initialSLAFilter && !appliedFilterRef.current) {
      appliedFilterRef.current = true;
      setFilterSLA(initialSLAFilter);
      setShowFilters(true);
      setAgentModal(initialSLAFilter);
    }
  }, [initialSLAFilter]);

  useEffect(() => {
    if (!agentModal) return;
    const cfg = SLA_AGENT_CONFIG[agentModal];
    const affected = mockTickets.filter(t => t.slaStatus === agentModal);
    setEmailSubject(isEN ? cfg.emailSubjectEN(affected.length) : cfg.emailSubjectFR(affected.length));
    setEmailBody(isEN ? cfg.emailBodyEN(affected) : cfg.emailBodyFR(affected));
  }, [agentModal, isEN]);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [agentEvents]);

  const bg = isDark ? '#080c14' : '#f1f5f9';
  const cardBg = isDark ? '#111827' : '#ffffff';
  const border = isDark ? 'rgba(0,229,255,0.12)' : '#e2e8f0';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#64748b' : '#94a3b8';
  const tableHeaderBg = isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const inputStyle: React.CSSProperties = {
    background: isDark ? '#0d1525' : '#fff',
    border: `1px solid ${isDark ? 'rgba(0,229,255,0.2)' : '#e2e8f0'}`,
    borderRadius: '8px', padding: '6px 10px', fontSize: '11px', color: textPrimary, outline: 'none',
    colorScheme: isDark ? 'dark' : 'light',
  };

  const filteredTickets = useMemo(() => {
    return mockTickets.filter(t => {
      if (tab !== 'all' && t.type !== tab) return false;
      if (filterPerimeter !== 'All' && t.perimeter !== filterPerimeter) return false;
      if (filterAssignee !== 'All' && t.assignee !== filterAssignee) return false;
      if (filterStatus !== 'All' && t.status !== filterStatus) return false;
      if (filterSLA !== 'All' && t.slaStatus !== filterSLA) return false;
      if (search && !t.ref.toLowerCase().includes(search.toLowerCase()) && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.assignee.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [tab, filterPerimeter, filterAssignee, filterStatus, filterSLA, search]);

  const kpis = useMemo(() => {
    const all = mockTickets;
    return {
      total: all.length,
      acknowledged: all.filter(t => ['acknowledged', 'in-progress', 'delivered', 'validated'].includes(t.status)).length,
      inProgress: all.filter(t => t.status === 'in-progress').length,
      delivered: all.filter(t => t.status === 'delivered' || t.status === 'validated').length,
      breached: all.filter(t => t.slaStatus === 'breached').length,
      atRisk: all.filter(t => t.slaStatus === 'atrisk').length,
    };
  }, []);

  const kpiCards = [
    { label: isEN ? 'Total' : 'Total', value: kpis.total, color: pal.cyan, filter: null as string | null },
    { label: isEN ? 'Acknowledged' : 'Accusés', value: kpis.acknowledged, color: isDark ? '#a855f7' : '#7c3aed', filter: null },
    { label: isEN ? 'In Progress' : 'En cours', value: kpis.inProgress, color: pal.amber, filter: 'in-progress' },
    { label: isEN ? 'Delivered' : 'Livrés', value: kpis.delivered, color: pal.green, filter: 'delivered' },
    { label: isEN ? 'Breached' : 'Dépassés', value: kpis.breached, color: pal.red, filter: null, sla: 'breached' as SLAStatus },
    { label: isEN ? 'At Risk' : 'À risque', value: kpis.atRisk, color: pal.amber, filter: null, sla: 'atrisk' as SLAStatus },
  ];

  const tabItems: { id: TabType; label: string; labelFR: string }[] = [
    { id: 'all', label: 'All Tickets', labelFR: 'Tous les tickets' },
    { id: 'chiffrage', label: 'Chiffrage', labelFR: 'Chiffrage' },
    { id: 'devis', label: 'Devis', labelFR: 'Devis' },
  ];

  const addEvent = (event: Omit<AgentEvent, 'id' | 'ts'>) => {
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAgentEvents(prev => [{ ...event, id: `e${Date.now()}`, ts }, ...prev].slice(0, 25));
  };

  const runAgentCommand = (cmd: typeof AGENT_COMMANDS[0]) => {
    if (agentRunning) return;
    setAgentRunning(cmd.id);
    addEvent({ agent: cmd.agent, agentType: cmd.agentType, action: `${isEN ? 'Running' : 'Exécution'}: ${isEN ? cmd.label : cmd.labelFR}`, target: `${isEN ? 'Initiated by' : 'Initié par'} Olivier Renard (PMO)`, color: cmd.color, severity: 'info' });

    setTimeout(() => {
      const results: Record<string, string> = {
        scan: isEN ? 'SLA scan complete — 116 at-risk, 8 breached, 3 newly flagged' : 'Scan SLA terminé — 116 à risque, 8 dépassés, 3 nouveaux',
        remind: isEN ? 'Sent 14 reminders to 8 consultants with at-risk tickets' : '14 relances envoyées à 8 consultants',
        escalate: isEN ? 'Escalated 8 breached tickets to PMO Lead + Manager' : '8 tickets dépassés escaladés au Lead PMO',
        risk: isEN ? 'Identified 3 new risk patterns — ACK delay 72%, Chiffrage 58%' : '3 nouveaux patterns de risque identifiés',
        rebalance: isEN ? 'Rebalanced 12 tickets across 5 consultants — avg load 65%→52%' : '12 tickets redistribués — charge moy. 65%→52%',
      };
      addEvent({ agent: cmd.agent, agentType: cmd.agentType, action: results[cmd.id] ?? 'Task completed', target: isEN ? 'Action complete' : 'Action terminée', color: '#10b981', severity: 'success' });
      showToast(isEN ? `${cmd.agent} completed task` : `${cmd.agent} a terminé la tâche`, cmd.color);
      setAgentRunning(null);
    }, 1800);
  };

  const handleRowAgentAction = (ticket: MAC3Ticket, type: 'remind' | 'escalate' | 'reassign') => {
    const actions: Record<string, { action: string; target: string; agent: string; agentType: AgentEvent['agentType']; color: string; sev: AgentEvent['severity'] }> = {
      remind: { action: `Reminder sent to ${ticket.assignee} for ${ticket.ref}`, target: `${ticket.assignee.toLowerCase().replace(' ', '.')}@accenture.com`, agent: 'Reminder Agent', agentType: 'reminder-agent', color: '#f59e0b', sev: 'warning' },
      escalate: { action: `Escalated ${ticket.ref} to PMO Lead`, target: 'pmo-lead@accenture.com', agent: 'Escalation Agent', agentType: 'escalation-agent', color: '#ef4444', sev: 'critical' },
      reassign: { action: `Flagged ${ticket.ref} for reassignment`, target: `Current: ${ticket.assignee}`, agent: 'SLA Monitor', agentType: 'sla-monitor', color: '#00e5ff', sev: 'info' },
    };
    const a = actions[type];
    addEvent({ agent: a.agent, agentType: a.agentType, action: a.action, target: a.target, color: a.color, severity: a.sev, ticketRef: ticket.ref });
    if (type === 'remind') {
      const name = ticket.assignee.toLowerCase().replace(' ', '.');
      const sub = `SLA Reminder — ${ticket.ref}`;
      const body = `Bonjour ${ticket.assignee.split(' ')[0]},\n\nRelance KRONOS — Ticket ${ticket.ref}\nTitre : ${ticket.title}\nStatut SLA : ${slaStatusLabel[ticket.slaStatus]?.en}\n${ticket.daysOverdue ? `Retard : +${ticket.daysOverdue}j\n` : ''}\nMerci de mettre à jour le statut dans JIRA.\n\nKRONOS — PMO Intelligence\nAccenture`;
      window.open(`mailto:${name}@accenture.com?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`, '_blank');
    } else if (type === 'escalate') {
      const sub = `ESCALATION — ${ticket.ref} — SLA Breached`;
      const body = `Dear PMO Lead,\n\nTicket ${ticket.ref} (${ticket.title}) requires immediate escalation.\nAssignee: ${ticket.assignee} | Status: ${ticket.status}\nDays Overdue: ${ticket.daysOverdue ?? 0}\n\nKRONOS — Escalation Agent\nAccenture`;
      window.open(`mailto:pmo-lead@accenture.com?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`, '_blank');
    }
    showToast(a.action, a.color);
  };

  const handleAgentAction = (actionType: string, status: SLAStatus) => {
    const cfg = SLA_AGENT_CONFIG[status];
    const affected = mockTickets.filter(t => t.slaStatus === status);
    const recipients = [...new Set(affected.map(t => `${t.assignee.toLowerCase().replace(/ /g, '.')}@accenture.com`))].join(',');
    if (actionType === 'email' || actionType === 'remind' || actionType === 'escalate') {
      const to = actionType === 'escalate' ? 'manager@accenture.com,pmo-lead@accenture.com' : recipients;
      window.open(`mailto:${to}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`, '_blank');
      addEvent({ agent: actionType === 'escalate' ? 'Escalation Agent' : 'Reminder Agent', agentType: actionType === 'escalate' ? 'escalation-agent' : 'reminder-agent', action: `Batch ${actionType} sent for ${affected.length} ${status} tickets`, target: to.split(',')[0] + (to.includes(',') ? ' +more' : ''), color: cfg.color, severity: actionType === 'escalate' ? 'critical' : 'warning' });
      showToast(isEN ? 'Email client opened' : 'Client email ouvert', cfg.color);
    } else if (actionType === 'export') {
      const csvRows = [['MAC3 Ref', 'Title', 'Assignee', 'Perimeter', 'Status', 'SLA Status', 'Days Overdue'], ...affected.map(t => [t.ref, t.title, t.assignee, t.perimeter, t.status, t.slaStatus, t.daysOverdue ?? 0])];
      triggerDownload(`KRONOS_${status}_${new Date().toISOString().split('T')[0]}.csv`, csvRows.map(r => r.map(v => `"${v}"`).join(',')).join('\n'), 'text/csv');
      addEvent({ agent: 'SLA Monitor', agentType: 'sla-monitor', action: `Exported ${affected.length} ${status} tickets to CSV`, target: 'Local download', color: '#10b981', severity: 'success' });
      showToast(isEN ? `Exported ${affected.length} tickets` : `${affected.length} tickets exportés`, cfg.color);
    }
  };

  const handleHumanCommand = () => {
    if (!commandInput.trim()) return;
    const cmd = commandInput.trim();
    addEvent({ agent: 'Human — Olivier Renard', agentType: 'human', action: `Command: "${cmd}"`, target: 'Manual instruction to KRONOS agents', color: '#10b981', severity: 'info' });
    setCommandInput('');

    setTimeout(() => {
      if (cmd.toLowerCase().includes('remind') || cmd.toLowerCase().includes('relance')) {
        addEvent({ agent: 'Reminder Agent', agentType: 'reminder-agent', action: 'Processing manual remind command — queuing reminders', target: `${kpis.atRisk} at-risk tickets`, color: '#f59e0b', severity: 'warning' });
      } else if (cmd.toLowerCase().includes('escalat') || cmd.toLowerCase().includes('breach')) {
        addEvent({ agent: 'Escalation Agent', agentType: 'escalation-agent', action: 'Escalation batch prepared — awaiting confirmation', target: `${kpis.breached} breached tickets`, color: '#ef4444', severity: 'critical' });
      } else if (cmd.toLowerCase().includes('scan') || cmd.toLowerCase().includes('check')) {
        addEvent({ agent: 'SLA Monitor', agentType: 'sla-monitor', action: 'On-demand SLA scan initiated', target: `${kpis.total} tickets re-evaluated`, color: '#00e5ff', severity: 'info' });
      } else {
        addEvent({ agent: 'SLA Monitor', agentType: 'sla-monitor', action: `Command received — routing to appropriate agent`, target: cmd, color: '#00e5ff', severity: 'info' });
      }
    }, 600);
    showToast(isEN ? 'Command sent to KRONOS agents' : 'Commande envoyée aux agents KRONOS', '#10b981');
  };

  const activeFilterCfg = filterSLA !== 'All' ? SLA_AGENT_CONFIG[filterSLA as SLAStatus] : null;
  const severityDot = { info: pal.cyan, warning: pal.amber, critical: pal.red, success: pal.green };

  return (
    <div style={{ background: bg, minHeight: '100vh', paddingTop: '64px' }}>
      <div style={{ display: 'flex', gap: 0, minHeight: 'calc(100vh - 64px)' }}>

        {/* ── AGENT PANEL (left rail) ── */}
        {showAgentPanel && (
          <div style={{ width: 300, flexShrink: 0, borderRight: `1px solid ${border}`, background: isDark ? '#090e1b' : '#fafbff', display: 'flex', flexDirection: 'column', position: 'sticky', top: 64, height: 'calc(100vh - 64px)', overflowY: 'auto' }}>

            {/* Panel header */}
            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
                <span style={{ color: textPrimary, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {isEN ? 'Agent Activity' : 'Activité Agents'}
                </span>
              </div>
              <button onClick={() => setShowAgentPanel(false)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', padding: 2 }}>
                <X size={13} />
              </button>
            </div>

            {/* Agent status pills */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${border}` }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[
                  { type: 'sla-monitor' as const, label: 'SLA Monitor', status: 'Watching 116 tickets', color: adaptColor('#00e5ff', isDark), running: agentRunning === 'scan' || agentRunning === 'rebalance' },
                  { type: 'reminder-agent' as const, label: 'Reminder Agent', status: '8 reminders queued', color: adaptColor('#f59e0b', isDark), running: agentRunning === 'remind' },
                  { type: 'risk-detector' as const, label: 'Risk Detector', status: '12 patterns flagged', color: adaptColor('#ef4444', isDark), running: agentRunning === 'risk' },
                  { type: 'escalation-agent' as const, label: 'Escalation Agent', status: '3 drafts ready', color: adaptColor('#ef4444', isDark), running: agentRunning === 'escalate' },
                ].map((ag, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.03)' : '#f4f6fb', border: `1px solid ${ag.color}15` }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <Bot size={15} style={{ color: ag.color }} />
                      {ag.running && (
                        <div style={{ position: 'absolute', top: -3, right: -3, width: 6, height: 6, borderRadius: '50%', background: ag.color, animation: 'pulse 1s infinite' }} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: textPrimary, fontSize: 10, fontWeight: 700 }}>{ag.label}</div>
                      <div style={{ color: ag.running ? ag.color : textSecondary, fontSize: 9 }}>
                        {ag.running ? (isEN ? 'Running...' : 'En cours...') : ag.status}
                      </div>
                    </div>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: ag.running ? ag.color : '#10b981', flexShrink: 0, boxShadow: `0 0 4px ${ag.running ? ag.color : '#10b981'}` }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Human command input */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${border}` }}>
              <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <User size={10} style={{ color: '#10b981' }} />
                {isEN ? 'Instruct Agents' : 'Instruire les agents'}
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                <input
                  value={commandInput}
                  onChange={e => setCommandInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleHumanCommand(); }}
                  placeholder={isEN ? 'e.g. send reminders...' : 'ex. envoyer les relances...'}
                  style={{ flex: 1, background: isDark ? '#0d1525' : '#fff', border: `1px solid ${isDark ? 'rgba(0,229,255,0.2)' : '#e2e8f0'}`, borderRadius: 7, padding: '6px 8px', fontSize: 10, color: textPrimary, outline: 'none', minWidth: 0 }}
                />
                <button onClick={handleHumanCommand} disabled={!commandInput.trim()} style={{ padding: '6px 8px', borderRadius: 7, background: commandInput.trim() ? 'rgba(16,185,129,0.15)' : 'transparent', border: `1px solid ${commandInput.trim() ? 'rgba(16,185,129,0.3)' : border}`, color: commandInput.trim() ? '#10b981' : textSecondary, cursor: commandInput.trim() ? 'pointer' : 'default' }}>
                  <Send size={11} />
                </button>
              </div>
              {/* Quick command chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                {AGENT_COMMANDS.slice(0, 3).map(cmd => {
                  const cc = adaptColor(cmd.color, isDark);
                  return (
                  <button key={cmd.id} onClick={() => runAgentCommand(cmd)} disabled={!!agentRunning}
                    style={{ padding: '3px 8px', borderRadius: 20, fontSize: 9, fontWeight: 600, cursor: agentRunning ? 'not-allowed' : 'pointer', background: `${cc}15`, border: `1px solid ${cc}30`, color: cc, display: 'flex', alignItems: 'center', gap: 4, opacity: agentRunning ? 0.5 : 1 }}>
                    {agentRunning === cmd.id ? <RefreshCw size={8} className="animate-spin" /> : <Play size={8} />}
                    {isEN ? cmd.label.split(' ').slice(0, 2).join(' ') : cmd.labelFR.split(' ').slice(0, 2).join(' ')}
                  </button>
                  );
                })}
              </div>
            </div>

            {/* Live agent feed */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }} ref={feedRef}>
              <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                {isEN ? 'Live Feed' : 'Flux en direct'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {agentEvents.map(ev => (
                  <div key={ev.id} style={{ padding: '7px 9px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.025)' : '#f8fafc', border: `1px solid ${severityDot[ev.severity]}18`, position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 2, background: severityDot[ev.severity], borderRadius: '2px 0 0 2px' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3, paddingLeft: 4 }}>
                      <AgentIcon type={ev.agentType} size={11} isDark={isDark} />
                      <span style={{ color: textPrimary, fontSize: 9, fontWeight: 700, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.agent}</span>
                      <span style={{ color: textSecondary, fontSize: 8, flexShrink: 0 }}>{ev.ts}</span>
                    </div>
                    <div style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: 9, lineHeight: 1.4, paddingLeft: 4 }}>{ev.action}</div>
                    {ev.ticketRef && (
                      <div style={{ marginTop: 3, paddingLeft: 4 }}>
                        <span style={{ color: adaptColor('#00e5ff', isDark), fontSize: 8, fontWeight: 700 }}>{ev.ticketRef}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ── MAIN CONTENT ── */}
        <div style={{ flex: 1, minWidth: 0, padding: '20px 20px' }}>

          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h1 style={{ color: textPrimary, fontSize: 20, fontWeight: 800, marginBottom: 2 }}>
                {isEN ? 'MAC3 Ticket Management' : 'Gestion des Tickets MAC3'}
              </h1>
              <div style={{ color: textSecondary, fontSize: 11, display: 'flex', alignItems: 'center', gap: 8 }}>
                {isEN ? 'JIRA-tracked Chiffrage & Devis — SLA Control' : 'Chiffrage & Devis suivis JIRA — Contrôle SLA'}
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 10, padding: '1px 7px', fontSize: 9, color: '#10b981', fontWeight: 700 }}>
                  <Radio size={8} /> {isEN ? '4 agents live' : '4 agents actifs'}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {!showAgentPanel && (() => {
                const cc = adaptColor('#00e5ff', isDark);
                return (
                  <button onClick={() => setShowAgentPanel(true)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: `${cc}15`, border: `1px solid ${cc}30`, color: cc, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                    <Bot size={13} /> {isEN ? 'Show Agents' : 'Voir Agents'}
                  </button>
                );
              })()}
              {AGENT_COMMANDS.slice(3).map(cmd => {
                const cc = adaptColor(cmd.color, isDark);
                return (
                  <button key={cmd.id} onClick={() => runAgentCommand(cmd)} disabled={!!agentRunning}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: `${cc}15`, border: `1px solid ${cc}30`, color: cc, cursor: agentRunning ? 'not-allowed' : 'pointer', fontSize: 11, fontWeight: 700, opacity: agentRunning ? 0.5 : 1 }}>
                    {agentRunning === cmd.id ? <RefreshCw size={11} className="animate-spin" /> : <Cpu size={11} />}
                    {isEN ? cmd.label : cmd.labelFR}
                  </button>
                );
              })}
            </div>
          </div>

          {/* KPI Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, marginBottom: 16 }}>
            {kpiCards.map((k, i) => (
              <div key={i} onClick={() => { if (k.sla) { setFilterSLA(k.sla); setShowFilters(true); setAgentModal(k.sla); } else if (k.filter) { setFilterStatus(k.filter); setShowFilters(true); } }}
                style={{ background: cardBg, border: `1px solid ${k.sla === filterSLA ? k.color + '50' : border}`, borderRadius: 10, padding: '11px 13px', cursor: k.sla || k.filter ? 'pointer' : 'default', transition: 'all 0.2s', boxShadow: k.sla === filterSLA ? `0 0 12px ${k.color}25` : 'none' }}>
                <div style={{ color: k.color, fontSize: 22, fontWeight: 800, fontFamily: 'monospace' }}>{k.value}</div>
                <div style={{ color: textSecondary, fontSize: 9, marginTop: 2, fontWeight: 600 }}>{k.label}</div>
                {(k.sla === 'breached' || k.sla === 'atrisk') && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 4 }}>
                    <Bot size={9} style={{ color: k.color, opacity: 0.7 }} />
                    <span style={{ color: k.color, fontSize: 8, opacity: 0.7 }}>{isEN ? 'Agent watching' : 'Agent surveille'}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Agent filter banner */}
          {activeFilterCfg && (
            <div style={{ background: activeFilterCfg.bgColor, border: `1px solid ${activeFilterCfg.borderColor}`, borderRadius: 12, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: activeFilterCfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Bot size={18} style={{ color: '#080c14' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: activeFilterCfg.color, fontSize: 11, fontWeight: 700, marginBottom: 2 }}>
                  KRONOS {isEN ? 'Agent Recommendation' : 'Recommandation Agent'} — {isEN ? SLA_AGENT_CONFIG[filterSLA as SLAStatus]?.titleEN : SLA_AGENT_CONFIG[filterSLA as SLAStatus]?.titleFR}
                </div>
                <div style={{ color: textSecondary, fontSize: 10, lineHeight: 1.5 }}>{isEN ? activeFilterCfg.contextEN : activeFilterCfg.contextFR}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {activeFilterCfg.actions.map((action, ai) => (
                    <button key={ai} onClick={() => handleAgentAction(action.type, filterSLA as SLAStatus)}
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7, background: `${activeFilterCfg.color}14`, border: `1px solid ${activeFilterCfg.color}30`, color: activeFilterCfg.color, cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                      {action.type === 'export' ? <Download size={11} /> : action.type === 'escalate' ? <Zap size={11} /> : <Send size={11} />}
                      {isEN ? action.labelEN : action.labelFR}
                    </button>
                  ))}
                  <button onClick={() => setAgentModal(filterSLA as SLAStatus)}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7, background: activeFilterCfg.color, border: 'none', color: '#080c14', cursor: 'pointer', fontSize: 10, fontWeight: 700 }}>
                    <MessageSquare size={11} /> {isEN ? 'Full Agent View' : 'Vue Agent Complète'} <ChevronRight size={10} />
                  </button>
                  <button onClick={() => setFilterSLA('All')} style={{ padding: '5px 11px', borderRadius: 7, background: 'none', border: `1px solid ${activeFilterCfg.borderColor}`, color: textSecondary, cursor: 'pointer', fontSize: 10 }}>
                    {isEN ? 'Clear Filter' : 'Effacer filtre'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tabs + Filters */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 12, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 14px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9', flexWrap: 'wrap' }}>
              {tabItems.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  style={{ padding: '5px 12px', borderRadius: 7, fontSize: 11, fontWeight: 600, background: tab === t.id ? (isDark ? 'rgba(0,229,255,0.12)' : 'rgba(8,145,178,0.1)') : 'transparent', border: tab === t.id ? `1px solid ${isDark ? 'rgba(0,229,255,0.3)' : '#bae6fd'}` : '1px solid transparent', color: tab === t.id ? (isDark ? '#00e5ff' : '#0891b2') : textSecondary, cursor: 'pointer', transition: 'all 0.15s' }}>
                  {isEN ? t.label : t.labelFR}
                  <span style={{ marginLeft: 5, background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9', borderRadius: 10, padding: '1px 6px', fontSize: 9 }}>
                    {mockTickets.filter(tk => t.id === 'all' || tk.type === t.id).length}
                  </span>
                </button>
              ))}
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 7, alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: textSecondary }} />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder={isEN ? 'Search tickets...' : 'Rechercher...'} style={{ ...inputStyle, paddingLeft: 26, width: 160 }} />
                </div>
                <button onClick={() => setShowFilters(!showFilters)} style={{ ...inputStyle, display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', color: showFilters ? (isDark ? '#00e5ff' : '#0891b2') : textSecondary } as React.CSSProperties}>
                  <Filter size={11} /> {isEN ? 'Filters' : 'Filtres'}
                  {filterSLA !== 'All' && <span style={{ background: '#ef4444', borderRadius: '50%', width: 5, height: 5, display: 'inline-block' }} />}
                </button>
              </div>
            </div>

            {showFilters && (
              <div style={{ display: 'flex', gap: 8, padding: '8px 14px', flexWrap: 'wrap', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #f1f5f9' }}>
                {[
                  { label: isEN ? 'Perimeter' : 'Périmètre', value: filterPerimeter, onChange: setFilterPerimeter, opts: perimeters },
                  { label: isEN ? 'Assignee' : 'Consultant', value: filterAssignee, onChange: setFilterAssignee, opts: assignees },
                  { label: isEN ? 'Status' : 'Statut', value: filterStatus, onChange: setFilterStatus, opts: statuses },
                  { label: 'SLA', value: filterSLA, onChange: (v: string) => { setFilterSLA(v); if (v !== 'All') { setAgentModal(v as SLAStatus); } }, opts: slaStatuses },
                ].map((f, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ color: textSecondary, fontSize: 10, whiteSpace: 'nowrap' }}>{f.label}:</span>
                    <select value={f.value} onChange={e => f.onChange(e.target.value)} style={{ ...inputStyle, padding: '3px 7px' } as React.CSSProperties}>
                      {f.opts.map((o, oi) => <option key={oi} value={o}>{o === 'All' ? (isEN ? 'All' : 'Tous') : o}</option>)}
                    </select>
                  </div>
                ))}
                <button onClick={() => { setFilterPerimeter('All'); setFilterAssignee('All'); setFilterStatus('All'); setFilterSLA('All'); setSearch(''); }} style={{ ...inputStyle, cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4 } as React.CSSProperties}>
                  <X size={11} /> {isEN ? 'Clear All' : 'Effacer tout'}
                </button>
              </div>
            )}

            <div style={{ padding: '6px 14px', color: textSecondary, fontSize: 10, borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 8 }}>
              {isEN ? `${filteredTickets.length} of ${mockTickets.length} tickets` : `${filteredTickets.length} sur ${mockTickets.length} tickets`}
              {filterSLA !== 'All' && <span style={{ color: activeFilterCfg?.color, fontWeight: 600 }}>— SLA {isEN ? 'filter active' : 'filtre actif'}</span>}
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, color: '#10b981', fontSize: 9 }}>
                <Activity size={9} /> {isEN ? 'Agents monitoring all rows' : 'Agents surveillent toutes les lignes'}
              </div>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: tableHeaderBg }}>
                    {[isEN ? 'Budget' : 'Budget', 'MAC3 Ref', isEN ? 'Type' : 'Type', isEN ? 'Client' : 'Client', isEN ? 'Perimeter' : 'Périmètre', isEN ? 'Assignee' : 'Consultant', isEN ? 'SLA Deadline' : 'Deadline SLA', isEN ? 'Status' : 'Statut', isEN ? 'SLA' : 'SLA', isEN ? 'Agent Actions' : 'Actions Agent'].map((col, i) => (
                      <th key={i} style={{ padding: '8px 10px', textAlign: 'left', color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map(ticket => {
                    const slaCfg = slaStatusLabel[ticket.slaStatus];
                    const slaDeadline = ticket.acknowledgedAt ? new Date(new Date(ticket.acknowledgedAt).getTime() + ticket.slaDelivery * 86400000).toISOString().split('T')[0] : '—';
                    const rowHighlight = ticket.slaStatus === 'breached' ? (isDark ? 'rgba(239,68,68,0.04)' : '#fff5f5') : ticket.slaStatus === 'atrisk' ? (isDark ? 'rgba(245,158,11,0.03)' : '#fffbeb') : 'transparent';
                    const isExpanded = expandedRow === ticket.id.toString();
                    const agentNote = ticket.slaStatus === 'breached' ? { agent: 'Escalation Agent', note: isEN ? 'Escalation drafted — awaiting human approval' : 'Escalade préparée — approbation humaine requise', color: pal.red } : ticket.slaStatus === 'atrisk' ? { agent: 'Reminder Agent', note: isEN ? 'Reminder queued for next cycle (15 min)' : 'Relance en file — prochain cycle (15 min)', color: pal.amber } : null;

                    return (
                      <>
                        <tr key={ticket.id} className="data-row"
                          style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9', cursor: 'pointer', background: rowHighlight, transition: 'background 0.15s' }}
                          onClick={() => setSelectedTicket(ticket)}>
                          <td style={{ padding: '7px 10px', color: isDark ? '#00e5ff' : '#0891b2', fontWeight: 700, fontSize: 10, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{ticket.id.toString().padStart(3, '0')}</td>
                          <td style={{ padding: '7px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span style={{ color: isDark ? '#a855f7' : '#7c3aed', fontWeight: 600, fontSize: 10, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{ticket.ref}</span>
                              {ticket.slaStatus !== 'ontime' && (
                                <button onClick={e => { e.stopPropagation(); setExpandedRow(isExpanded ? null : ticket.id.toString()); }}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: ticket.slaStatus === 'breached' ? pal.red : pal.amber, padding: 0, display: 'flex', alignItems: 'center' }}>
                                  <ChevronDown size={11} style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                                </button>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '7px 10px' }}>
                            <span style={{ background: ticket.type === 'chiffrage' ? (isDark ? 'rgba(0,229,255,0.1)' : '#dbeafe') : (isDark ? 'rgba(168,85,247,0.1)' : '#f3e8ff'), color: ticket.type === 'chiffrage' ? (isDark ? '#00e5ff' : '#0891b2') : (isDark ? '#a855f7' : '#7c3aed'), border: `1px solid ${ticket.type === 'chiffrage' ? (isDark ? 'rgba(0,229,255,0.3)' : '#bae6fd') : (isDark ? 'rgba(168,85,247,0.3)' : '#ddd6fe')}`, borderRadius: 5, padding: '1px 7px', fontSize: 9, fontWeight: 600 }}>
                              {ticket.type === 'chiffrage' ? 'Chiffrage' : 'Devis'}
                            </span>
                          </td>
                          <td style={{ padding: '7px 10px', color: textSecondary, fontSize: 10, whiteSpace: 'nowrap' }}>{ticket.client}</td>
                          <td style={{ padding: '7px 10px', color: textSecondary, fontSize: 10, maxWidth: 100 }}><span title={ticket.perimeter}>{ticket.perimeter.slice(0, 11)}{ticket.perimeter.length > 11 ? '…' : ''}</span></td>
                          <td style={{ padding: '7px 10px', color: textPrimary, fontSize: 10, whiteSpace: 'nowrap' }}>{ticket.assignee.split(' ')[0][0]}. {ticket.assignee.split(' ')[1]}</td>
                          <td style={{ padding: '7px 10px', color: textSecondary, fontSize: 10, whiteSpace: 'nowrap' }}>{slaDeadline}</td>
                          <td style={{ padding: '7px 10px' }}>
                            <span style={{ background: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9', color: textSecondary, borderRadius: 5, padding: '1px 6px', fontSize: 9 }}>
                              {isEN ? ticketStatusLabel[ticket.status]?.en : ticketStatusLabel[ticket.status]?.fr}
                            </span>
                          </td>
                          <td style={{ padding: '7px 10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span className={slaCfg?.cls} style={{ padding: '2px 7px', borderRadius: 20, fontSize: 9, fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {isEN ? slaCfg?.en : slaCfg?.fr}
                              </span>
                              {ticket.daysOverdue !== undefined && ticket.daysOverdue > 0 && (
                                <span style={{ color: pal.red, fontWeight: 700, fontSize: 9 }}>+{ticket.daysOverdue}d</span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: '7px 10px' }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                              <button onClick={() => setSelectedTicket(ticket)} title={isEN ? 'View' : 'Voir'} style={{ background: 'none', border: 'none', cursor: 'pointer', color: isDark ? '#00e5ff' : '#0891b2', padding: 2 }}><Eye size={12} /></button>
                              <button onClick={() => handleRowAgentAction(ticket, 'remind')} title={isEN ? 'Agent: Remind' : 'Agent: Relancer'}
                                style={{ background: `${pal.amber}18`, border: `1px solid ${pal.amber}30`, borderRadius: 4, cursor: 'pointer', color: pal.amber, padding: '2px 5px', display: 'flex', alignItems: 'center', gap: 3, fontSize: 8, fontWeight: 700 }}>
                                <Bot size={9} />{isEN ? 'Remind' : 'Relancer'}
                              </button>
                              {ticket.slaStatus === 'breached' && (
                                <button onClick={() => handleRowAgentAction(ticket, 'escalate')} title={isEN ? 'Agent: Escalate' : 'Agent: Escalader'}
                                  style={{ background: `${pal.red}18`, border: `1px solid ${pal.red}30`, borderRadius: 4, cursor: 'pointer', color: pal.red, padding: '2px 5px', display: 'flex', alignItems: 'center', gap: 3, fontSize: 8, fontWeight: 700 }}>
                                  <Zap size={9} />{isEN ? 'Escalate' : 'Escalader'}
                                </button>
                              )}
                              <button onClick={() => { const sub = `SLA Link — ${ticket.ref}`; showToast(isEN ? 'SharePoint link dialog' : 'Dialogue lien SharePoint'); }}
                                title={isEN ? 'Add Link' : 'Ajouter lien'} style={{ background: 'none', border: 'none', cursor: 'pointer', color: isDark ? '#a855f7' : '#7c3aed', padding: 2 }}>
                                <Link size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {/* Inline agent note row */}
                        {isExpanded && agentNote && (
                          <tr key={`${ticket.id}-agent`} style={{ background: `${agentNote.color}06` }}>
                            <td colSpan={10} style={{ padding: '6px 14px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Bot size={12} style={{ color: agentNote.color, flexShrink: 0 }} />
                                <span style={{ color: agentNote.color, fontSize: 10, fontWeight: 700 }}>{agentNote.agent}</span>
                                <ArrowRight size={10} style={{ color: textSecondary }} />
                                <span style={{ color: textSecondary, fontSize: 10 }}>{agentNote.note}</span>
                                <div style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>
                                  <button onClick={() => { handleRowAgentAction(ticket, 'remind'); setExpandedRow(null); }}
                                    style={{ padding: '3px 9px', borderRadius: 5, background: `${agentNote.color}15`, border: `1px solid ${agentNote.color}30`, color: agentNote.color, cursor: 'pointer', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                                    <CheckCircle2 size={9} /> {isEN ? 'Approve & Send' : 'Approuver'}
                                  </button>
                                  <button onClick={() => setExpandedRow(null)}
                                    style={{ padding: '3px 9px', borderRadius: 5, background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textSecondary, cursor: 'pointer', fontSize: 9 }}>
                                    {isEN ? 'Override' : 'Ignorer'}
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ── AGENT MODAL ── */}
      {agentModal && (() => {
        const cfg = SLA_AGENT_CONFIG[agentModal];
        const affected = mockTickets.filter(t => t.slaStatus === agentModal);
        return (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setAgentModal(null)}>
            <div style={{ background: isDark ? '#0d1525' : '#fff', border: `1px solid ${cfg.borderColor}`, borderRadius: 16, width: 680, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto', boxShadow: `0 20px 60px ${cfg.color}25` }} onClick={e => e.stopPropagation()}>
              <div style={{ padding: '18px 22px', borderBottom: `1px solid ${cfg.borderColor}`, background: cfg.bgColor, borderRadius: '16px 16px 0 0' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: cfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Bot size={20} style={{ color: '#080c14' }} />
                    </div>
                    <div>
                      <div style={{ color: cfg.color, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>KRONOS {isEN ? 'Agent Recommendation' : 'Recommandation Agent'}</div>
                      <div style={{ color: textPrimary, fontSize: 15, fontWeight: 800 }}>{isEN ? cfg.titleEN : cfg.titleFR}</div>
                    </div>
                  </div>
                  <button onClick={() => setAgentModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textSecondary, padding: 4, flexShrink: 0 }}><X size={18} /></button>
                </div>
                <div style={{ color: textSecondary, fontSize: 11, marginTop: 10, lineHeight: 1.6 }}>{isEN ? cfg.contextEN : cfg.contextFR}</div>

                {/* Human-agent interaction: who did what */}
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderRadius: 8 }}>
                    <Bot size={12} style={{ color: cfg.color }} />
                    <span style={{ color: cfg.color, fontSize: 11, fontWeight: 700 }}>{affected.length}</span>
                    <span style={{ color: textSecondary, fontSize: 9 }}>{isEN ? 'tickets flagged by agent' : 'tickets signalés'}</span>
                  </div>
                  {agentModal === 'breached' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderRadius: 8 }}>
                      <Shield size={12} style={{ color: pal.red }} />
                      <span style={{ color: pal.red, fontSize: 11, fontWeight: 700 }}>€{(affected.length * 15000 + 5000).toLocaleString()}</span>
                      <span style={{ color: textSecondary, fontSize: 9 }}>{isEN ? 'penalty exposure' : 'exposition pénalité'}</span>
                    </div>
                  )}
                  {agentModal === 'atrisk' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px', background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderRadius: 8 }}>
                      <Clock size={12} style={{ color: pal.amber }} />
                      <span style={{ color: pal.amber, fontSize: 11, fontWeight: 700 }}>48h</span>
                      <span style={{ color: textSecondary, fontSize: 9 }}>{isEN ? 'max time to act' : 'temps max'}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Agent action chain — shows the human-agent flow */}
              <div style={{ padding: '14px 22px', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9'}` }}>
                <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
                  {isEN ? 'Human → Agent Workflow' : 'Flux Humain → Agent'}
                </div>
                <div style={{ display: 'flex', gap: 0, alignItems: 'center', overflowX: 'auto', paddingBottom: 4 }}>
                  {[
                    { icon: <Bot size={12} />, label: isEN ? 'Agent detected' : 'Agent détecté', sub: isEN ? 'Automatic scan' : 'Scan automatique', color: cfg.color, done: true },
                    { icon: <AlertCircle size={12} />, label: isEN ? 'Risk scored' : 'Risque évalué', sub: `${affected.length} ${isEN ? 'tickets' : 'tickets'}`, color: cfg.color, done: true },
                    { icon: <MessageSquare size={12} />, label: isEN ? 'Draft prepared' : 'Brouillon prêt', sub: isEN ? 'Agent drafted action' : 'Action préparée', color: cfg.color, done: true },
                    { icon: <User size={12} />, label: isEN ? 'Your approval' : 'Votre approbation', sub: isEN ? 'Review & send' : 'Réviser & envoyer', color: pal.green, done: false },
                  ].map((step, si) => (
                    <div key={si} style={{ display: 'flex', alignItems: 'center' }}>
                      <div style={{ textAlign: 'center', minWidth: 80 }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: step.done ? `${step.color}20` : `${pal.green}20`, border: `2px solid ${step.done ? step.color : pal.green}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', color: step.done ? step.color : pal.green }}>
                          {step.icon}
                        </div>
                        <div style={{ color: step.done ? textPrimary : pal.green, fontSize: 9, fontWeight: 700, marginTop: 4 }}>{step.label}</div>
                        <div style={{ color: textSecondary, fontSize: 8 }}>{step.sub}</div>
                      </div>
                      {si < 3 && <div style={{ width: 28, height: 2, background: `linear-gradient(90deg, ${cfg.color}60, ${cfg.color}20)`, margin: '0 2px', marginBottom: 24 }} />}
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 7, marginTop: 12, flexWrap: 'wrap' }}>
                  {cfg.actions.map((action, ai) => (
                    <button key={ai} onClick={() => handleAgentAction(action.type, agentModal)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, background: cfg.bgColor, border: `1px solid ${cfg.borderColor}`, borderRadius: 8, padding: '8px 14px', color: cfg.color, cursor: 'pointer', fontSize: 11, fontWeight: 700, transition: 'all 0.15s' }}>
                      {action.type === 'email' || action.type === 'remind' ? <Send size={12} /> : action.type === 'escalate' ? <Zap size={12} /> : <Download size={12} />}
                      {isEN ? action.labelEN : action.labelFR}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Email */}
              <div style={{ padding: '14px 22px' }}>
                <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Send size={11} /> {isEN ? 'Agent-Drafted Email Template — Editable' : 'Email Rédigé par l\'Agent — Modifiable'}
                </div>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ color: textSecondary, fontSize: 10, marginBottom: 4 }}>{isEN ? 'Subject' : 'Objet'}</div>
                  <input value={emailSubject} onChange={e => setEmailSubject(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: isDark ? '#111827' : '#f8fafc', color: textPrimary, fontSize: 12, outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <div style={{ color: textSecondary, fontSize: 10, marginBottom: 4 }}>{isEN ? 'Body (editable)' : 'Corps (modifiable)'}</div>
                  <textarea value={emailBody} onChange={e => setEmailBody(e.target.value)} rows={10} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: isDark ? '#111827' : '#f8fafc', color: textPrimary, fontSize: 11, outline: 'none', resize: 'vertical', fontFamily: 'monospace', lineHeight: 1.6, boxSizing: 'border-box' }} />
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button onClick={() => setAgentModal(null)} style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: 11 }}>
                    {isEN ? 'Close' : 'Fermer'}
                  </button>
                  <button onClick={() => { const affected2 = mockTickets.filter(t => t.slaStatus === agentModal); const to = agentModal === 'breached' ? 'manager@accenture.com,pmo-lead@accenture.com' : [...new Set(affected2.map(t => `${t.assignee.toLowerCase().replace(/ /g, '.')}@accenture.com`))].join(','); window.open(`mailto:${to}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`, '_blank'); addEvent({ agent: 'Human — Olivier Renard', agentType: 'human', action: `Approved & sent agent email for ${agentModal} tickets`, target: to.split(',')[0], color: '#10b981', severity: 'success' }); showToast(isEN ? 'Email opened — human approved' : 'Email ouvert — approuvé', '#10b981'); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: cfg.color, color: '#080c14', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                    <CheckCircle2 size={13} /> {isEN ? 'Approve & Send' : 'Approuver & Envoyer'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── TICKET DETAIL MODAL ── */}
      {selectedTicket && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setSelectedTicket(null)}>
          <div style={{ background: isDark ? '#0d1525' : '#fff', border: `1px solid ${isDark ? 'rgba(0,229,255,0.25)' : '#e2e8f0'}`, borderRadius: 16, padding: 22, width: 600, maxWidth: '95vw', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <span style={{ color: isDark ? '#a855f7' : '#7c3aed', fontFamily: 'monospace', fontSize: 13, fontWeight: 700 }}>{selectedTicket.ref}</span>
                <div style={{ color: textPrimary, fontSize: 15, fontWeight: 700, marginTop: 4 }}>{selectedTicket.title}</div>
              </div>
              <button onClick={() => setSelectedTicket(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textSecondary, padding: 4 }}><X size={18} /></button>
            </div>

            {/* Agent watchlist badge */}
            {selectedTicket.slaStatus !== 'ontime' && (
              <div style={{ marginBottom: 14, padding: '8px 12px', borderRadius: 8, background: selectedTicket.slaStatus === 'breached' ? `${pal.red}10` : `${pal.amber}10`, border: `1px solid ${selectedTicket.slaStatus === 'breached' ? `${pal.red}30` : `${pal.amber}30`}`, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={14} style={{ color: selectedTicket.slaStatus === 'breached' ? pal.red : pal.amber, flexShrink: 0 }} />
                <div>
                  <span style={{ color: selectedTicket.slaStatus === 'breached' ? pal.red : pal.amber, fontSize: 10, fontWeight: 700 }}>
                    {selectedTicket.slaStatus === 'breached' ? (isEN ? 'Escalation Agent active — escalation drafted' : 'Agent Escalade actif — escalade préparée') : (isEN ? 'Reminder Agent active — reminder queued in 15 min' : 'Agent Relance actif — relance dans 15 min')}
                  </span>
                  <div style={{ color: textSecondary, fontSize: 9, marginTop: 2 }}>
                    {isEN ? 'Approve agent action below to execute, or override.' : 'Approuvez l\'action agent ci-dessous ou ignorez.'}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                { label: isEN ? 'Type' : 'Type', value: selectedTicket.type === 'chiffrage' ? 'Chiffrage' : 'Devis' },
                { label: isEN ? 'Client' : 'Client', value: selectedTicket.client },
                { label: isEN ? 'Perimeter' : 'Périmètre', value: selectedTicket.perimeter },
                { label: isEN ? 'Assignee' : 'Consultant', value: selectedTicket.assignee },
                { label: isEN ? 'Status' : 'Statut', value: isEN ? ticketStatusLabel[selectedTicket.status]?.en : ticketStatusLabel[selectedTicket.status]?.fr },
                { label: 'SLA', value: isEN ? slaStatusLabel[selectedTicket.slaStatus]?.en : slaStatusLabel[selectedTicket.slaStatus]?.fr },
              ].map((item, i) => (
                <div key={i} style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', borderRadius: 7, padding: '8px 10px' }}>
                  <div style={{ color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{item.label}</div>
                  <div style={{ color: textPrimary, fontSize: 12, fontWeight: 600 }}>{item.value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
              <button onClick={() => { handleRowAgentAction(selectedTicket, 'remind'); setSelectedTicket(null); }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: `${pal.amber}15`, border: `1px solid ${pal.amber}30`, color: pal.amber, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                <Bot size={12} /> {isEN ? 'Agent: Send Reminder' : 'Agent: Envoyer relance'}
              </button>
              {selectedTicket.slaStatus === 'breached' && (
                <button onClick={() => { handleRowAgentAction(selectedTicket, 'escalate'); setSelectedTicket(null); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: `${pal.red}15`, border: `1px solid ${pal.red}30`, color: pal.red, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                  <Zap size={12} /> {isEN ? 'Agent: Escalate' : 'Agent: Escalader'}
                </button>
              )}
              <button onClick={() => setSelectedTicket(null)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textSecondary, cursor: 'pointer', fontSize: 11 }}>
                <X size={12} /> {isEN ? 'Close' : 'Fermer'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.6;transform:scale(1.2)} }`}</style>
    </div>
  );
}
