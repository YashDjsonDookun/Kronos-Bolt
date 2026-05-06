import { useState, useMemo } from 'react';
import { RefreshCw, Download, ExternalLink, Filter, X, Bot, Activity, User, Send, CheckCircle2, Clock, Play, Radio, Search, ArrowRight, Cpu, CalendarClock, AlertTriangle, CreditCard as Edit3 } from 'lucide-react';
import { Theme, Language, Deliverable } from '../types';
import { mockDeliverables, perimeterKPIs } from '../data/mockData';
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

interface DeliverablesProps {
  theme: Theme;
  language: Language;
}

interface AgentEvent {
  id: string;
  ts: string;
  agent: string;
  agentType: 'link-checker' | 'compliance-agent' | 'reminder-agent' | 'human';
  action: string;
  target: string;
  color: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  delivId?: string;
}

// Local state for deferred dates (agent/human editable at runtime)
interface DeferredOverride {
  date: string;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}

function showToast(msg: string, color = '#10b981') {
  const existing = document.querySelector('#dt');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id = 'dt';
  el.textContent = msg;
  el.style.cssText = `position:fixed;bottom:28px;right:28px;background:${color};color:#fff;padding:10px 18px;border-radius:8px;font-size:12px;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.35);transition:opacity 0.3s`;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }, 3000);
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

const typeLabels: Record<string, { en: string; fr: string; color: string }> = {
  cadrage: { en: 'Cadrage', fr: 'Cadrage', color: '#a855f7' },
  specification: { en: 'Specification', fr: 'Spécification', color: '#00e5ff' },
  test: { en: 'Test', fr: 'Test', color: '#f59e0b' },
  mep: { en: 'MEP', fr: 'MEP', color: '#10b981' },
  'suivi-post-mep': { en: 'Post-MEP', fr: 'Suivi Post-MEP', color: '#3b82f6' },
};

const statusConfig: Record<string, { en: string; fr: string; color: string; bg: string }> = {
  delivered: { en: 'Delivered', fr: 'Livré', color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
  'not-delivered': { en: 'Not Delivered', fr: 'Non livré', color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  'at-risk': { en: 'At Risk', fr: 'À risque', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
};

const SEED_EVENTS: AgentEvent[] = [
  { id: 'a1', ts: '08:55', agent: 'Link Checker', agentType: 'link-checker', action: 'Scanned 342 deliverables — 79 missing SharePoint links', target: '79 records need links', color: '#ef4444', severity: 'critical' },
  { id: 'a2', ts: '09:00', agent: 'Compliance Agent', agentType: 'compliance-agent', action: 'Detected 23% non-compliance rate — MOA INTERNATIONAL highest', target: 'MOA INTERNATIONAL · 18 missing', color: '#f59e0b', severity: 'warning' },
  { id: 'a3', ts: '09:03', agent: 'Reminder Agent', agentType: 'reminder-agent', action: 'Auto-sent 12 reminders for overdue non-delivered items', target: '12 consultants notified', color: '#f59e0b', severity: 'warning' },
  { id: 'a4', ts: '09:08', agent: 'Human — Olivier Renard', agentType: 'human', action: 'Approved batch link-request for 79 missing entries', target: 'Manual approval granted', color: '#10b981', severity: 'success' },
  { id: 'a5', ts: '09:10', agent: 'Link Checker', agentType: 'link-checker', action: 'SharePoint compliance re-scored — 50% → target 80% by EOD', target: 'Remediation in progress', color: '#00e5ff', severity: 'info' },
  { id: 'a6', ts: '09:14', agent: 'Compliance Agent', agentType: 'compliance-agent', action: 'Flagged 8 at-risk deliverables with SLA deadline < 48h', target: 'Batch: spec + test types', color: '#ef4444', severity: 'critical' },
  { id: 'a7', ts: '09:19', agent: 'Human — Sophie Bernard', agentType: 'human', action: 'Added SharePoint link for CAL-2026-0342', target: 'CAL-2026-0342 — link verified', color: '#10b981', severity: 'success', delivId: 'CAL-2026-0342' },
];

const AGENT_COMMANDS = [
  { id: 'scan-links', label: 'Scan missing links', labelFR: 'Scanner liens manquants', agent: 'Link Checker', color: '#ef4444', agentType: 'link-checker' as const },
  { id: 'compliance', label: 'Run compliance check', labelFR: 'Contrôle conformité', agent: 'Compliance Agent', color: '#f59e0b', agentType: 'compliance-agent' as const },
  { id: 'remind', label: 'Send overdue reminders', labelFR: 'Relances en retard', agent: 'Reminder Agent', color: '#f59e0b', agentType: 'reminder-agent' as const },
];

function PerimeterMiniBar({ perimeter, delivered, total, isDark }: { perimeter: string; delivered: number; total: number; isDark: boolean }) {
  const pct = total > 0 ? (delivered / total) * 100 : 0;
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
        <span style={{ fontSize: 10, color: isDark ? '#94a3b8' : '#64748b' }} title={perimeter}>{perimeter.slice(0, 12)}</span>
        <span style={{ fontSize: 10, color: isDark ? '#f0f9ff' : '#0f172a', fontWeight: 600 }}>{delivered}/{total}</span>
      </div>
      <div style={{ height: 6, background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: pct >= 85 ? '#10b981' : pct >= 70 ? '#f59e0b' : '#ef4444', borderRadius: 3, transition: 'width 0.5s' }} />
      </div>
    </div>
  );
}

function MissingLinksByYear({ isDark }: { isDark: boolean }) {
  const data = [{ year: '2021', missing: 45 }, { year: '2022', missing: 32 }, { year: '2023', missing: 18 }, { year: '2024', missing: 12 }, { year: '2025', missing: 8 }, { year: '2026', missing: 79 }];
  const max = Math.max(...data.map(d => d.missing));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80, padding: '0 8px' }}>
      {data.map((d, i) => {
        const h = (d.missing / max) * 70;
        const color = d.year === '2026' ? '#ef4444' : '#f59e0b';
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <span style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: 9 }}>{d.missing}</span>
            <div style={{ width: '100%', height: `${h}px`, background: color, borderRadius: '3px 3px 0 0', opacity: 0.85 }} />
            <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 9 }}>{d.year}</span>
          </div>
        );
      })}
    </div>
  );
}

function AgentIcon({ type, size = 13, isDark = true }: { type: string; size?: number; isDark?: boolean }) {
  const p = getPalette(isDark);
  if (type === 'human') return <User size={size} style={{ color: p.green }} />;
  const colors: Record<string, string> = { 'link-checker': p.red, 'compliance-agent': p.amber, 'reminder-agent': p.amber };
  return <Bot size={size} style={{ color: colors[type] ?? p.textSecondary }} />;
}

export default function Deliverables({ theme, language }: DeliverablesProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const pal = getPalette(isDark);

  const [search, setSearch] = useState('');
  const [filterPerimeter, setFilterPerimeter] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [filterSharepoint, setFilterSharepoint] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [agentEvents, setAgentEvents] = useState<AgentEvent[]>(SEED_EVENTS);
  const [agentRunning, setAgentRunning] = useState<string | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [showAgentPanel, setShowAgentPanel] = useState(true);
  const [showLinkModal, setShowLinkModal] = useState<string | null>(null);
  const [linkInput, setLinkInput] = useState('');
  const [deferredModal, setDeferredModal] = useState<Deliverable | null>(null);
  const [deferredDate, setDeferredDate] = useState('');
  const [deferredReason, setDeferredReason] = useState('');
  const [deferredOverrides, setDeferredOverrides] = useState<Record<string, DeferredOverride>>({});
  const [detailModal, setDetailModal] = useState<Deliverable | null>(null);
  const pageSize = 15;

  const bg = isDark ? '#080c14' : '#f1f5f9';
  const cardBg = isDark ? '#111827' : '#ffffff';
  const border = isDark ? 'rgba(0,229,255,0.12)' : '#e2e8f0';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#64748b' : '#94a3b8';
  const inputStyle: React.CSSProperties = { background: isDark ? '#0d1525' : '#fff', border: `1px solid ${isDark ? 'rgba(0,229,255,0.2)' : '#e2e8f0'}`, borderRadius: 8, padding: '5px 10px', fontSize: 11, color: textPrimary, outline: 'none', colorScheme: isDark ? 'dark' : 'light' };

  const perimeters = ['All', ...Array.from(new Set(mockDeliverables.map(d => d.perimeter)))];
  const types = ['All', 'cadrage', 'specification', 'test', 'mep', 'suivi-post-mep'];

  const filtered = useMemo(() => {
    return mockDeliverables.filter(d => {
      if (filterPerimeter !== 'All' && d.perimeter !== filterPerimeter) return false;
      if (filterStatus !== 'All' && d.status !== filterStatus) return false;
      if (filterType !== 'All' && d.type !== filterType) return false;
      if (filterSharepoint === 'Yes' && !d.sharepointLink) return false;
      if (filterSharepoint === 'No' && d.sharepointLink) return false;
      if (search && !d.calitrackId.toLowerCase().includes(search.toLowerCase()) && !d.project.toLowerCase().includes(search.toLowerCase()) && !d.mac3Ref.toLowerCase().includes(search.toLowerCase()) && !d.projectCode.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [filterPerimeter, filterStatus, filterType, filterSharepoint, search]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const deliveredCount = mockDeliverables.filter(d => d.status === 'delivered').length;
  const total = mockDeliverables.length;
  const atRiskCount = mockDeliverables.filter(d => d.status === 'at-risk').length;
  const missingLinks = mockDeliverables.filter(d => !d.sharepointLink).length;
  const notDelivered = mockDeliverables.filter(d => d.status === 'not-delivered').length;
  const deferredCount = mockDeliverables.filter(d => d.deferredDeliveryDate || deferredOverrides[d.id]).length;

  const perimeterChart = perimeterKPIs.map(p => ({
    shortName: p.perimeter.replace('MOA INTERNATIONAL', 'MOA IN').replace('MOE GLE', 'GLE').replace('MOE JAVA/NET', 'JAVA').replace('MOA IMATCH', 'IMATCH').replace('MOE INFOCENTRE', 'INFO').replace('CONSO', 'CONSO').replace('MOE PSGL', 'PSGL').replace('PMO', 'PMO').slice(0, 8),
    delivered: p.delivered, notDelivered: p.total - p.delivered, total: p.total,
  }));
  const maxChart = Math.max(...perimeterChart.map(p => p.total));

  const addEvent = (event: Omit<AgentEvent, 'id' | 'ts'>) => {
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setAgentEvents(prev => [{ ...event, id: `a${Date.now()}`, ts }, ...prev].slice(0, 25));
  };

  const runCommand = (cmd: typeof AGENT_COMMANDS[0]) => {
    if (agentRunning) return;
    setAgentRunning(cmd.id);
    addEvent({ agent: cmd.agent, agentType: cmd.agentType, action: `${isEN ? 'Running' : 'Exécution'}: ${isEN ? cmd.label : cmd.labelFR}`, target: isEN ? 'Initiated by Olivier Renard' : 'Initié par Olivier Renard', color: cmd.color, severity: 'info' });
    const results: Record<string, string> = {
      'scan-links': isEN ? `Scan complete — ${missingLinks} missing links found, batch request generated` : `Scan terminé — ${missingLinks} liens manquants détectés`,
      compliance: isEN ? `Compliance check — ${Math.round((deliveredCount / total) * 100)}% delivery rate, ${atRiskCount} at risk` : `Contrôle — ${Math.round((deliveredCount / total) * 100)}% livré, ${atRiskCount} à risque`,
      remind: isEN ? `Sent ${notDelivered} reminders for non-delivered items` : `${notDelivered} relances envoyées`,
    };
    setTimeout(() => {
      addEvent({ agent: cmd.agent, agentType: cmd.agentType, action: results[cmd.id] ?? 'Task complete', target: isEN ? 'Task complete' : 'Tâche terminée', color: '#10b981', severity: 'success' });
      showToast(isEN ? `${cmd.agent} completed task` : `${cmd.agent} a terminé`, cmd.color);
      setAgentRunning(null);
    }, 1800);
  };

  const handleHumanCommand = () => {
    if (!commandInput.trim()) return;
    const cmd = commandInput.trim();
    addEvent({ agent: 'Human — Olivier Renard', agentType: 'human', action: `Command: "${cmd}"`, target: 'Manual instruction', color: '#10b981', severity: 'info' });
    setCommandInput('');
    setTimeout(() => {
      if (cmd.toLowerCase().includes('link') || cmd.toLowerCase().includes('lien')) {
        addEvent({ agent: 'Link Checker', agentType: 'link-checker', action: 'Processing link scan command', target: `${missingLinks} records queued`, color: '#ef4444', severity: 'warning' });
      } else if (cmd.toLowerCase().includes('remind') || cmd.toLowerCase().includes('relance')) {
        addEvent({ agent: 'Reminder Agent', agentType: 'reminder-agent', action: 'Sending reminders for all non-delivered items', target: `${notDelivered} consultants`, color: '#f59e0b', severity: 'warning' });
      } else if (cmd.toLowerCase().includes('defer') || cmd.toLowerCase().includes('report') || cmd.toLowerCase().includes('décal')) {
        const deferCount = Object.keys(deferredOverrides).length + deferredCount;
        addEvent({ agent: 'Compliance Agent', agentType: 'compliance-agent', action: `Deferred delivery scan — ${deferCount} items with deferred dates logged`, target: 'Propagating to MOA/MOE leads', color: '#f59e0b', severity: 'warning' });
      } else {
        addEvent({ agent: 'Compliance Agent', agentType: 'compliance-agent', action: 'Routing command to compliance workflow', target: cmd, color: '#f59e0b', severity: 'info' });
      }
    }, 600);
    showToast(isEN ? 'Command sent to KRONOS agents' : 'Commande envoyée aux agents', '#10b981');
  };

  const handleRowLinkRequest = (delivId: string) => {
    addEvent({ agent: 'Link Checker', agentType: 'link-checker', action: `Link request generated for ${delivId}`, target: `${delivId} — awaiting human to upload`, color: '#f59e0b', severity: 'warning', delivId });
    showToast(isEN ? 'Link request sent to responsible consultant' : 'Demande envoyée au consultant', '#f59e0b');
  };

  const handleRowRemind = (delivId: string, project: string) => {
    addEvent({ agent: 'Reminder Agent', agentType: 'reminder-agent', action: `Reminder sent for non-delivered item ${delivId}`, target: project.slice(0, 30), color: '#f59e0b', severity: 'warning', delivId });
    showToast(isEN ? `Reminder sent for ${delivId}` : `Relance envoyée pour ${delivId}`, '#f59e0b');
  };

  const handleAddLink = (delivId: string) => {
    if (!linkInput.startsWith('https://')) return;
    addEvent({ agent: 'Human — Olivier Renard', agentType: 'human', action: `SharePoint link added for ${delivId}`, target: linkInput.slice(0, 50), color: '#10b981', severity: 'success', delivId });
    addEvent({ agent: 'Link Checker', agentType: 'link-checker', action: `Link verified for ${delivId} — compliance +1`, target: 'Automated verification', color: '#10b981', severity: 'success', delivId });
    showToast(isEN ? 'Link added & verified by agent' : 'Lien ajouté et vérifié', '#10b981');
    setShowLinkModal(null);
    setLinkInput('');
  };

  const openDeferredModal = (d: Deliverable) => {
    const override = deferredOverrides[d.id];
    setDeferredDate(override?.date ?? d.deferredDeliveryDate ?? '');
    setDeferredReason(override?.reason ?? d.deferredDeliveryReason ?? '');
    setDeferredModal(d);
  };

  const handleSaveDeferred = () => {
    if (!deferredModal || !deferredDate || !deferredReason.trim()) return;
    const now = new Date().toLocaleString();
    setDeferredOverrides(prev => ({
      ...prev,
      [deferredModal.id]: { date: deferredDate, reason: deferredReason, updatedBy: 'Olivier Renard (PMO)', updatedAt: now },
    }));
    addEvent({
      agent: 'Human — Olivier Renard',
      agentType: 'human',
      action: `Deferred delivery date set for ${deferredModal.calitrackId} → ${deferredDate}`,
      target: deferredReason.slice(0, 60),
      color: '#f59e0b',
      severity: 'warning',
      delivId: deferredModal.calitrackId,
    });
    addEvent({
      agent: 'Compliance Agent',
      agentType: 'compliance-agent',
      action: `Deferred date propagated — notifying project lead for ${deferredModal.projectCode}`,
      target: `${deferredModal.project} · new date: ${deferredDate}`,
      color: '#f59e0b',
      severity: 'warning',
      delivId: deferredModal.calitrackId,
    });
    showToast(isEN ? `Deferred date saved & propagated by agent` : `Date décalée sauvegardée et propagée par l'agent`, '#f59e0b');
    setDeferredModal(null);
  };

  const getEffectiveDeferred = (d: Deliverable) => {
    const ov = deferredOverrides[d.id];
    return {
      date: ov?.date ?? d.deferredDeliveryDate ?? '',
      reason: ov?.reason ?? d.deferredDeliveryReason ?? '',
      updatedBy: ov?.updatedBy ?? 'Project Lead',
      isOverridden: !!ov,
    };
  };

  const exportCSV = () => {
    const headers = 'Project Code,Calitrack ID,MAC3 Ref,Type,Project,Perimeter,Due Date,Provided Deliverable Date,Status,Delivered Date,Deferred Delivery Date,Deferred Reason,SharePoint Link\n';
    const rows = mockDeliverables.map(d => {
      const eff = getEffectiveDeferred(d);
      return `${d.projectCode},${d.calitrackId},${d.mac3Ref},${d.type},"${d.project}",${d.perimeter},${d.dueDate},${d.providedDeliverableDate ?? ''},${d.status},${d.deliveredDate ?? ''},${eff.date},"${eff.reason}",${d.sharepointLink ?? ''}`;
    }).join('\n');
    triggerDownload('KRONOS_Deliverables_Export.csv', headers + rows, 'text/csv');
    addEvent({ agent: 'Compliance Agent', agentType: 'compliance-agent', action: `Exported ${mockDeliverables.length} deliverables to CSV`, target: 'Local download', color: '#10b981', severity: 'success' });
    showToast(isEN ? 'CSV exported!' : 'Export CSV réalisé !');
  };

  const sevColor = { info: adaptColor('#00e5ff', isDark), warning: adaptColor('#f59e0b', isDark), critical: adaptColor('#ef4444', isDark), success: adaptColor('#10b981', isDark) };

  return (
    <div style={{ background: bg, minHeight: '100vh', paddingTop: 64 }}>
      <div style={{ display: 'flex', gap: 0, minHeight: 'calc(100vh - 64px)' }}>

        {/* ── AGENT PANEL ── */}
        {showAgentPanel && (
          <div style={{ width: 288, flexShrink: 0, borderRight: `1px solid ${border}`, background: isDark ? '#090e1b' : '#fafbff', display: 'flex', flexDirection: 'column', position: 'sticky', top: 64, height: 'calc(100vh - 64px)', overflowY: 'auto' }}>

            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: pal.green }} />
                <span style={{ color: textPrimary, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {isEN ? 'Agent Activity' : 'Activité Agents'}
                </span>
              </div>
              <button onClick={() => setShowAgentPanel(false)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', padding: 2 }}><X size={13} /></button>
            </div>

            {/* Agent status */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${border}` }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[
                  { type: 'link-checker' as const, label: 'Link Checker', status: `${missingLinks} missing links`, color: adaptColor('#ef4444', isDark), running: agentRunning === 'scan-links' },
                  { type: 'compliance-agent' as const, label: 'Compliance Agent', status: `${Math.round((deliveredCount / total) * 100)}% delivery rate`, color: adaptColor('#f59e0b', isDark), running: agentRunning === 'compliance' },
                  { type: 'reminder-agent' as const, label: 'Reminder Agent', status: `${notDelivered} reminders queued`, color: adaptColor('#f59e0b', isDark), running: agentRunning === 'remind' },
                ].map((ag, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.03)' : '#f4f6fb', border: `1px solid ${ag.color}20` }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <Bot size={15} style={{ color: ag.color }} />
                      {ag.running && <div style={{ position: 'absolute', top: -3, right: -3, width: 6, height: 6, borderRadius: '50%', background: ag.color, animation: 'pulse 1s infinite' }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: textPrimary, fontSize: 10, fontWeight: 700 }}>{ag.label}</div>
                      <div style={{ color: ag.running ? ag.color : textSecondary, fontSize: 9 }}>{ag.running ? (isEN ? 'Running...' : 'En cours...') : ag.status}</div>
                    </div>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: ag.running ? ag.color : pal.green, flexShrink: 0, boxShadow: `0 0 4px ${ag.running ? ag.color : pal.green}` }} />
                  </div>
                ))}
              </div>
            </div>

            {/* Deferred summary pill */}
            {deferredCount > 0 && (
              <div style={{ margin: '8px 12px', padding: '7px 10px', borderRadius: 8, background: isDark ? 'rgba(245,158,11,0.08)' : '#fffbeb', border: `1px solid ${pal.amber}25`, display: 'flex', alignItems: 'center', gap: 7 }}>
                <CalendarClock size={12} style={{ color: pal.amber, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: pal.amber, fontSize: 10, fontWeight: 700 }}>{deferredCount} {isEN ? 'deferred deliveries' : 'livraisons décalées'}</div>
                  <div style={{ color: textSecondary, fontSize: 8 }}>{isEN ? 'Agent tracking new dates' : 'Agent surveille nouvelles dates'}</div>
                </div>
              </div>
            )}

            {/* Human command */}
            <div style={{ padding: '10px 12px', borderBottom: `1px solid ${border}` }}>
              <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <User size={10} style={{ color: pal.green }} /> {isEN ? 'Instruct Agents' : 'Instruire les agents'}
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                <input value={commandInput} onChange={e => setCommandInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleHumanCommand(); }}
                  placeholder={isEN ? 'e.g. scan missing links...' : 'ex. scanner liens manquants...'}
                  style={{ flex: 1, background: isDark ? '#0d1525' : '#fff', border: `1px solid ${isDark ? 'rgba(0,229,255,0.2)' : '#e2e8f0'}`, borderRadius: 7, padding: '6px 8px', fontSize: 10, color: textPrimary, outline: 'none', minWidth: 0 }} />
                <button onClick={handleHumanCommand} disabled={!commandInput.trim()} style={{ padding: '6px 8px', borderRadius: 7, background: commandInput.trim() ? `${pal.green}18` : 'transparent', border: `1px solid ${commandInput.trim() ? `${pal.green}35` : border}`, color: commandInput.trim() ? pal.green : textSecondary, cursor: commandInput.trim() ? 'pointer' : 'default' }}>
                  <Send size={11} />
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                {AGENT_COMMANDS.map(cmd => {
                  const cmdColor = adaptColor(cmd.color, isDark);
                  return (
                    <button key={cmd.id} onClick={() => runCommand(cmd)} disabled={!!agentRunning}
                      style={{ padding: '3px 8px', borderRadius: 20, fontSize: 9, fontWeight: 600, cursor: agentRunning ? 'not-allowed' : 'pointer', background: `${cmdColor}12`, border: `1px solid ${cmdColor}28`, color: cmdColor, display: 'flex', alignItems: 'center', gap: 4, opacity: agentRunning ? 0.5 : 1 }}>
                      {agentRunning === cmd.id ? <RefreshCw size={8} className="animate-spin" /> : <Play size={8} />}
                      {isEN ? cmd.label.split(' ').slice(0, 2).join(' ') : cmd.labelFR.split(' ').slice(0, 2).join(' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live feed */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }}>
              <div style={{ color: textSecondary, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                {isEN ? 'Live Feed' : 'Flux en direct'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {agentEvents.map(ev => (
                  <div key={ev.id} style={{ padding: '7px 9px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.025)' : '#f8fafc', border: `1px solid ${sevColor[ev.severity]}20`, position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 2, background: sevColor[ev.severity], borderRadius: '2px 0 0 2px' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3, paddingLeft: 4 }}>
                      <AgentIcon type={ev.agentType} size={11} isDark={isDark} />
                      <span style={{ color: textPrimary, fontSize: 9, fontWeight: 700, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.agent}</span>
                      <span style={{ color: textSecondary, fontSize: 8, flexShrink: 0 }}>{ev.ts}</span>
                    </div>
                    <div style={{ color: isDark ? '#cbd5e1' : '#475569', fontSize: 9, lineHeight: 1.4, paddingLeft: 4 }}>{ev.action}</div>
                    {ev.delivId && <div style={{ marginTop: 3, paddingLeft: 4 }}><span style={{ color: adaptColor('#00e5ff', isDark), fontSize: 8, fontWeight: 700 }}>{ev.delivId}</span></div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── MAIN CONTENT ── */}
        <div style={{ flex: 1, minWidth: 0, padding: '20px 20px' }}>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h1 style={{ color: textPrimary, fontSize: 20, fontWeight: 800, marginBottom: 2 }}>
                SMAC — {isEN ? 'Deliverable Tracking' : 'Suivi des Livrables'}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: textSecondary, fontSize: 11 }}>{isEN ? 'Last update: Apr 16, 2026 09:30' : 'Mis à jour : 16/04/2026 09h30'}</span>
                <span style={{ background: `${pal.green}18`, border: `1px solid ${pal.green}30`, color: pal.green, fontSize: 9, fontWeight: 700, padding: '1px 7px', borderRadius: 10 }}>LIVE</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: `${pal.cyan}12`, border: `1px solid ${pal.cyan}25`, borderRadius: 10, padding: '1px 7px', fontSize: 9, color: pal.cyan, fontWeight: 700 }}>
                  <Radio size={8} /> {isEN ? '3 agents active' : '3 agents actifs'}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 7 }}>
              {!showAgentPanel && (
                <button onClick={() => setShowAgentPanel(true)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: `${pal.cyan}14`, border: `1px solid ${pal.cyan}30`, color: pal.cyan, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                  <Bot size={13} /> {isEN ? 'Show Agents' : 'Voir Agents'}
                </button>
              )}
              <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: isDark ? 'rgba(0,229,255,0.1)' : '#dbeafe', border: isDark ? '1px solid rgba(0,229,255,0.3)' : '1px solid #bae6fd', color: pal.cyan, cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>
                <Download size={13} /> {isEN ? 'Export' : 'Exporter'}
              </button>
              <button onClick={() => { addEvent({ agent: 'Link Checker', agentType: 'link-checker', action: 'Manual Calitrack label sync triggered', target: 'All deliverable records', color: '#10b981', severity: 'info' }); showToast(isEN ? 'Labels updated!' : 'Étiquettes mises à jour !'); }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: isDark ? 'rgba(168,85,247,0.1)' : '#f3e8ff', border: isDark ? '1px solid rgba(168,85,247,0.3)' : '1px solid #ddd6fe', color: isDark ? '#a855f7' : '#7c3aed', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>
                <RefreshCw size={13} /> {isEN ? 'Sync Labels' : 'Sync Étiquettes'}
              </button>
            </div>
          </div>

          {/* Agent KPI banner */}
          <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: isDark ? 'rgba(239,68,68,0.06)' : '#fff5f5', border: `1px solid ${pal.red}25`, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Bot size={15} style={{ color: pal.red, flexShrink: 0 }} />
              <div>
                <div style={{ color: pal.red, fontSize: 10, fontWeight: 700 }}>
                  {isEN ? 'Link Checker Agent — Critical Finding' : 'Agent Link Checker — Constatation critique'}
                </div>
                <div style={{ color: textSecondary, fontSize: 9 }}>
                  {isEN ? `${missingLinks} deliverables missing SharePoint evidence links — compliance at risk` : `${missingLinks} livrables sans lien SharePoint — conformité à risque`}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
              <button onClick={() => runCommand(AGENT_COMMANDS[0])} disabled={!!agentRunning}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7, background: `${pal.red}12`, border: `1px solid ${pal.red}30`, color: pal.red, cursor: agentRunning ? 'not-allowed' : 'pointer', fontSize: 10, fontWeight: 700 }}>
                {agentRunning === 'scan-links' ? <RefreshCw size={11} className="animate-spin" /> : <Bot size={11} />}
                {isEN ? 'Agent: Scan All' : 'Agent: Scanner tout'}
              </button>
              <button onClick={() => runCommand(AGENT_COMMANDS[2])} disabled={!!agentRunning}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 7, background: `${pal.amber}12`, border: `1px solid ${pal.amber}28`, color: pal.amber, cursor: agentRunning ? 'not-allowed' : 'pointer', fontSize: 10, fontWeight: 700 }}>
                <Send size={11} /> {isEN ? 'Batch Remind' : 'Relances batch'}
              </button>
            </div>
          </div>

          {/* KPI cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 14 }}>
            {[
              { label: isEN ? 'Total Deliverables' : 'Total Livrables', value: total, color: pal.cyan, agent: isEN ? 'All tracked' : 'Tous suivis' },
              { label: isEN ? 'Delivered' : 'Livrés', value: deliveredCount, color: pal.green, agent: isEN ? `${Math.round((deliveredCount / total) * 100)}% rate` : `${Math.round((deliveredCount / total) * 100)}% taux` },
              { label: isEN ? 'Missing Links' : 'Liens manquants', value: missingLinks, color: pal.red, agent: isEN ? 'Agent flagged' : 'Signalé agent' },
              { label: isEN ? 'At Risk' : 'À risque', value: atRiskCount, color: pal.amber, agent: isEN ? 'Agent watching' : 'Agent surveille' },
              { label: isEN ? 'Deferred' : 'Décalés', value: deferredCount, color: isDark ? '#f97316' : '#c2410c', agent: isEN ? 'Date changed' : 'Date modifiée' },
            ].map((k, i) => (
              <div key={i} style={{ background: cardBg, border: `1px solid ${k.color}22`, borderRadius: 10, padding: '11px 14px', transition: 'all 0.2s' }}>
                <div style={{ color: k.color, fontSize: 22, fontWeight: 800, fontFamily: 'monospace' }}>{k.value}</div>
                <div style={{ color: textSecondary, fontSize: 10, marginTop: 2, fontWeight: 600 }}>{k.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 5 }}>
                  <Bot size={9} style={{ color: k.color, opacity: 0.7 }} />
                  <span style={{ color: k.color, fontSize: 8, opacity: 0.7 }}>{k.agent}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr', gap: 12, marginBottom: 14 }}>
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 12, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ color: textPrimary, fontSize: 11, fontWeight: 700 }}>{isEN ? 'Deliverable Status — Apr 2026' : 'Statut livrables — Avr 2026'}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 9, color: pal.green }}>
                  <Activity size={9} /> {isEN ? 'Compliance Agent monitoring' : 'Compliance Agent actif'}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 90 }}>
                {perimeterChart.map((p, i) => {
                  const maxH = 78;
                  const dH = maxChart > 0 ? (p.delivered / maxChart) * maxH : 0;
                  const ndH = maxChart > 0 ? (p.notDelivered / maxChart) * maxH : 0;
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <span style={{ color: textSecondary, fontSize: 8 }}>{p.total}</span>
                      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: '100%', height: `${ndH}px`, background: isDark ? 'rgba(245,158,11,0.6)' : '#fde68a', borderRadius: '2px 2px 0 0' }} />
                        <div style={{ width: '100%', height: `${dH}px`, background: pal.cyan, opacity: 0.8 }} />
                      </div>
                      <span style={{ color: textSecondary, fontSize: 8, textAlign: 'center', marginTop: 2 }}>{p.shortName}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                {[{ c: pal.cyan, l: isEN ? 'Delivered' : 'Livré' }, { c: isDark ? 'rgba(245,158,11,0.6)' : '#fde68a', l: isEN ? 'Not Delivered' : 'Non livré' }].map((lg, li) => (
                  <div key={li} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: 9, height: 9, background: lg.c, borderRadius: 2 }} />
                    <span style={{ color: textSecondary, fontSize: 9 }}>{lg.l}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 12, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ color: textPrimary, fontSize: 11, fontWeight: 700 }}>
                  {isEN ? 'Missing SharePoint Links' : 'Liens SharePoint manquants'}
                </div>
                <Bot size={12} style={{ color: pal.red }} />
              </div>
              <MissingLinksByYear isDark={isDark} />
              <div style={{ marginTop: 8, padding: '7px 10px', borderRadius: 8, background: `${pal.red}08`, border: `1px solid ${pal.red}25` }}>
                <div style={{ color: pal.red, fontSize: 10, fontWeight: 700, marginBottom: 3 }}>
                  {isEN ? `Agent finding: ${missingLinks} missing in 2026` : `Constatation agent : ${missingLinks} manquants en 2026`}
                </div>
                <div style={{ color: textSecondary, fontSize: 9 }}>{isEN ? '50% link compliance — target 80%' : '50% conformité — objectif 80%'}</div>
                <button onClick={() => runCommand(AGENT_COMMANDS[0])} disabled={!!agentRunning}
                  style={{ marginTop: 7, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '5px', borderRadius: 6, background: `${pal.red}12`, border: `1px solid ${pal.red}28`, color: pal.red, cursor: agentRunning ? 'not-allowed' : 'pointer', fontSize: 9, fontWeight: 700 }}>
                  {agentRunning === 'scan-links' ? <RefreshCw size={9} className="animate-spin" /> : <Bot size={9} />}
                  {isEN ? 'Auto-fix with agent' : 'Corriger avec agent'}
                </button>
              </div>
            </div>
          </div>

          {/* Perimeter progress */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ color: textPrimary, fontSize: 11, fontWeight: 700 }}>{isEN ? 'Delivery Progress by Perimeter' : 'Progression par périmètre'}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: pal.amber, fontSize: 9 }}>
                <Cpu size={9} /> {isEN ? 'Compliance Agent active' : 'Agent Conformité actif'}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {perimeterKPIs.map((p, i) => (
                <PerimeterMiniBar key={i} perimeter={p.perimeter} delivered={p.delivered} total={p.total} isDark={isDark} />
              ))}
            </div>
          </div>

          {/* Main Table */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: 12 }}>
            <div style={{ display: 'flex', gap: 8, padding: '10px 14px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: textSecondary }} />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder={isEN ? 'Search project code, MAC3, project...' : 'Rechercher code projet, MAC3...'} style={{ ...inputStyle, paddingLeft: 26, width: 210 }} />
              </div>
              <button onClick={() => setShowFilters(!showFilters)} style={{ ...inputStyle, display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer', color: showFilters ? pal.cyan : textSecondary } as React.CSSProperties}>
                <Filter size={11} /> {isEN ? 'Filters' : 'Filtres'}
              </button>
              {showFilters && (
                <>
                  <select value={filterPerimeter} onChange={e => setFilterPerimeter(e.target.value)} style={inputStyle}>
                    {perimeters.map((p, i) => <option key={i} value={p}>{p === 'All' ? (isEN ? 'All Perimeters' : 'Tous les périmètres') : p}</option>)}
                  </select>
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={inputStyle}>
                    <option value="All">{isEN ? 'All Statuses' : 'Tous les statuts'}</option>
                    <option value="delivered">{isEN ? 'Delivered' : 'Livré'}</option>
                    <option value="not-delivered">{isEN ? 'Not Delivered' : 'Non livré'}</option>
                    <option value="at-risk">{isEN ? 'At Risk' : 'À risque'}</option>
                  </select>
                  <select value={filterType} onChange={e => setFilterType(e.target.value)} style={inputStyle}>
                    {types.map((t, i) => <option key={i} value={t}>{t === 'All' ? (isEN ? 'All Types' : 'Tous les types') : t}</option>)}
                  </select>
                  <select value={filterSharepoint} onChange={e => setFilterSharepoint(e.target.value)} style={inputStyle}>
                    <option value="All">{isEN ? 'All Links' : 'Tous liens'}</option>
                    <option value="Yes">{isEN ? 'Link Present' : 'Lien présent'}</option>
                    <option value="No">{isEN ? 'Link Missing' : 'Lien manquant'}</option>
                  </select>
                  <button onClick={() => { setFilterPerimeter('All'); setFilterStatus('All'); setFilterType('All'); setFilterSharepoint('All'); setSearch(''); }} style={{ ...inputStyle, cursor: 'pointer', color: pal.red, display: 'flex', alignItems: 'center', gap: 4 } as React.CSSProperties}>
                    <X size={11} /> {isEN ? 'Clear' : 'Effacer'}
                  </button>
                </>
              )}
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: textSecondary, fontSize: 10 }}>{isEN ? `${filtered.length} of ${mockDeliverables.length} records` : `${filtered.length} sur ${mockDeliverables.length}`}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: pal.green, fontSize: 9 }}>
                  <Activity size={9} /> {isEN ? 'Agent-monitored' : 'Surveillé agent'}
                </div>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc' }}>
                    {[
                      isEN ? 'Project Code' : 'Code Projet',
                      isEN ? 'Calitrack ID' : 'Calitrack ID',
                      isEN ? 'MAC3 Ref' : 'Réf MAC3',
                      isEN ? 'Type' : 'Type',
                      isEN ? 'Project' : 'Projet',
                      isEN ? 'Perimeter' : 'Périmètre',
                      isEN ? 'Due Date' : 'Échéance',
                      isEN ? 'Provided Date' : 'Date fourniture',
                      isEN ? 'Deferred Date' : 'Date décalée',
                      'SharePoint',
                      isEN ? 'Status' : 'Statut',
                      isEN ? 'Agent Actions' : 'Actions Agent',
                    ].map((col, i) => (
                      <th key={i} style={{ padding: '7px 9px', textAlign: 'left', color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.map(d => {
                    const sc = statusConfig[d.status];
                    const typeCfg = typeLabels[d.type];
                    const eff = getEffectiveDeferred(d);
                    const rowBg = d.status === 'not-delivered' ? (isDark ? 'rgba(239,68,68,0.04)' : 'rgba(239,68,68,0.02)') : d.status === 'at-risk' ? (isDark ? 'rgba(245,158,11,0.03)' : 'rgba(245,158,11,0.02)') : 'transparent';
                    const overrideColor = isDark ? '#f97316' : '#c2410c';

                    return (
                      <tr key={d.id} className="data-row" style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9', background: rowBg, cursor: 'pointer' }} onClick={() => setDetailModal(d)}>
                        {/* Project Code */}
                        <td style={{ padding: '6px 9px' }} onClick={e => e.stopPropagation()}>
                          <span style={{ color: pal.cyan, fontFamily: 'monospace', fontSize: 9, fontWeight: 700 }}>{d.projectCode}</span>
                        </td>
                        {/* Calitrack ID */}
                        <td style={{ padding: '6px 9px' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ color: isDark ? '#94a3b8' : '#475569', fontFamily: 'monospace', fontSize: 9 }}>{d.calitrackId}</span>
                            {!d.sharepointLink && <div style={{ width: 5, height: 5, borderRadius: '50%', background: pal.red, flexShrink: 0 }} title={isEN ? 'Agent flagged: missing link' : 'Agent signalé: lien manquant'} />}
                          </div>
                        </td>
                        {/* MAC3 Ref */}
                        <td style={{ padding: '6px 9px' }}>
                          <span style={{ color: isDark ? '#a855f7' : '#7c3aed', fontFamily: 'monospace', fontSize: 9 }}>{d.mac3Ref}</span>
                        </td>
                        {/* Type */}
                        <td style={{ padding: '6px 9px' }}>
                          <span style={{ background: `${typeCfg?.color}18`, color: adaptColor(typeCfg?.color, isDark), border: `1px solid ${typeCfg?.color}28`, borderRadius: 5, padding: '1px 6px', fontSize: 8, fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isEN ? typeCfg?.en : typeCfg?.fr}
                          </span>
                        </td>
                        {/* Project */}
                        <td style={{ padding: '6px 9px', color: textPrimary, fontSize: 10, maxWidth: 130 }}>
                          <span title={d.project}>{d.project.slice(0, 18)}{d.project.length > 18 ? '…' : ''}</span>
                        </td>
                        {/* Perimeter */}
                        <td style={{ padding: '6px 9px', color: textSecondary, fontSize: 9, whiteSpace: 'nowrap' }}>
                          {d.perimeter.slice(0, 11)}{d.perimeter.length > 11 ? '…' : ''}
                        </td>
                        {/* Due Date */}
                        <td style={{ padding: '6px 9px', color: d.status === 'not-delivered' && new Date(d.dueDate) < new Date() ? pal.red : textSecondary, fontSize: 9, whiteSpace: 'nowrap', fontWeight: d.status === 'not-delivered' ? 700 : 400 }}>
                          {d.dueDate}
                        </td>
                        {/* Provided Deliverable Date */}
                        <td style={{ padding: '6px 9px' }}>
                          {d.providedDeliverableDate ? (
                            <span style={{ color: pal.green, fontSize: 9, fontWeight: 600 }}>{d.providedDeliverableDate}</span>
                          ) : (
                            <span style={{ color: textSecondary, fontSize: 8, fontStyle: 'italic' }}>—</span>
                          )}
                        </td>
                        {/* Deferred Delivery Date */}
                        <td style={{ padding: '6px 9px' }} onClick={e => e.stopPropagation()}>
                          {eff.date ? (
                            <button onClick={() => openDeferredModal(d)} style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                              <CalendarClock size={10} style={{ color: overrideColor, flexShrink: 0 }} />
                              <span style={{ color: overrideColor, fontSize: 9, fontWeight: 700 }}>{eff.date}</span>
                              {eff.isOverridden && <span style={{ background: `${overrideColor}18`, color: overrideColor, fontSize: 7, padding: '0 3px', borderRadius: 3, fontWeight: 700 }}>AGENT</span>}
                            </button>
                          ) : (
                            <button onClick={() => openDeferredModal(d)} style={{ display: 'flex', alignItems: 'center', gap: 3, background: `${pal.amber}10`, border: `1px solid ${pal.amber}22`, borderRadius: 4, cursor: 'pointer', color: pal.amber, padding: '1px 5px', fontSize: 8, fontWeight: 700 }}>
                              <Edit3 size={8} /> {isEN ? 'Set' : 'Définir'}
                            </button>
                          )}
                        </td>
                        {/* SharePoint */}
                        <td style={{ padding: '6px 9px' }}>
                          {d.sharepointLink ? (
                            <a href={d.sharepointLink} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} style={{ color: pal.green, display: 'flex', alignItems: 'center', gap: 3, fontSize: 9, textDecoration: 'none', fontWeight: 600 }}>
                              <ExternalLink size={10} /> Link
                            </a>
                          ) : (
                            <span style={{ color: pal.red, fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                              <Bot size={9} /> {isEN ? 'Flagged' : 'Signalé'}
                            </span>
                          )}
                        </td>
                        {/* Status */}
                        <td style={{ padding: '6px 9px' }}>
                          <span style={{ background: sc?.bg, color: adaptColor(sc?.color, isDark), border: `1px solid ${adaptColor(sc?.color, isDark)}28`, borderRadius: 8, padding: '2px 6px', fontSize: 8, fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isEN ? sc?.en : sc?.fr}
                          </span>
                        </td>
                        {/* Agent Actions */}
                        <td style={{ padding: '6px 9px' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                            {!d.sharepointLink && (
                              <button onClick={() => { setShowLinkModal(d.calitrackId); handleRowLinkRequest(d.calitrackId); }}
                                style={{ display: 'flex', alignItems: 'center', gap: 2, background: `${pal.amber}12`, border: `1px solid ${pal.amber}28`, borderRadius: 4, padding: '2px 5px', fontSize: 8, color: pal.amber, cursor: 'pointer', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                <Bot size={8} /> +{isEN ? 'Link' : 'Lien'}
                              </button>
                            )}
                            {d.status === 'not-delivered' && (
                              <button onClick={() => handleRowRemind(d.calitrackId, d.project)}
                                style={{ display: 'flex', alignItems: 'center', gap: 2, background: `${pal.red}10`, border: `1px solid ${pal.red}22`, borderRadius: 4, padding: '2px 5px', fontSize: 8, color: pal.red, cursor: 'pointer', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                <Send size={8} /> {isEN ? 'Remind' : 'Relancer'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, borderTop: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9' }}>
                <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={{ padding: '4px 10px', borderRadius: 6, border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', background: 'none', color: page === 1 ? textSecondary : textPrimary, cursor: page === 1 ? 'not-allowed' : 'pointer', fontSize: 11 }}>
                  ← {isEN ? 'Prev' : 'Préc'}
                </button>
                <span style={{ color: textSecondary, fontSize: 11 }}>{isEN ? `Page ${page} of ${totalPages}` : `Page ${page} sur ${totalPages}`}</span>
                <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} style={{ padding: '4px 10px', borderRadius: 6, border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0', background: 'none', color: page === totalPages ? textSecondary : textPrimary, cursor: page === totalPages ? 'not-allowed' : 'pointer', fontSize: 11 }}>
                  {isEN ? 'Next' : 'Suiv'} →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── DEFERRED DELIVERY MODAL ── */}
      {deferredModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setDeferredModal(null)}>
          <div style={{ background: isDark ? '#0d1525' : '#fff', border: `1px solid ${pal.amber}35`, borderRadius: 16, width: 560, maxWidth: '95vw', boxShadow: `0 20px 60px ${pal.amber}20` }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{ padding: '16px 20px', borderBottom: `1px solid ${pal.amber}20`, background: isDark ? `${pal.amber}06` : '#fffbeb', borderRadius: '16px 16px 0 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: `${pal.amber}18`, border: `1px solid ${pal.amber}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <CalendarClock size={18} style={{ color: pal.amber }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: pal.amber, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {isEN ? 'Deferred Delivery Date' : 'Date de livraison décalée'}
                  </div>
                  <div style={{ color: textPrimary, fontSize: 13, fontWeight: 700 }}>{deferredModal.project}</div>
                  <div style={{ color: textSecondary, fontSize: 10 }}>{deferredModal.projectCode} · {deferredModal.calitrackId} · {deferredModal.mac3Ref}</div>
                </div>
                <button onClick={() => setDeferredModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textSecondary, padding: 4 }}><X size={16} /></button>
              </div>

              {/* Human→Agent flow */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}>
                {[
                  { icon: <User size={10} />, label: isEN ? 'Project Lead advises' : 'Chef projet informe', color: pal.green },
                  { icon: <ArrowRight size={9} />, label: '', color: textSecondary },
                  { icon: <Bot size={10} />, label: isEN ? 'PMO enters date' : 'PMO saisit la date', color: pal.cyan },
                  { icon: <ArrowRight size={9} />, label: '', color: textSecondary },
                  { icon: <Bot size={10} />, label: isEN ? 'Agent propagates' : 'Agent propage', color: pal.amber },
                  { icon: <ArrowRight size={9} />, label: '', color: textSecondary },
                  { icon: <User size={10} />, label: isEN ? 'MOA/MOE notified' : 'MOA/MOE notifié', color: pal.green },
                ].map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <span style={{ color: s.color }}>{s.icon}</span>
                    {s.label && <span style={{ color: s.color, fontSize: 8, fontWeight: 600, whiteSpace: 'nowrap' }}>{s.label}</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '16px 20px' }}>
              {/* Current status */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 16 }}>
                {[
                  { label: isEN ? 'Original Due Date' : 'Échéance originale', value: deferredModal.dueDate, color: textPrimary },
                  { label: isEN ? 'Provided Date' : 'Date fourniture', value: deferredModal.providedDeliverableDate ?? '—', color: pal.green },
                  { label: isEN ? 'Current Status' : 'Statut actuel', value: isEN ? statusConfig[deferredModal.status]?.en : statusConfig[deferredModal.status]?.fr, color: adaptColor(statusConfig[deferredModal.status]?.color, isDark) },
                ].map((item, i) => (
                  <div key={i} style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', borderRadius: 7, padding: '8px 10px' }}>
                    <div style={{ color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{item.label}</div>
                    <div style={{ color: item.color, fontSize: 12, fontWeight: 700 }}>{item.value}</div>
                  </div>
                ))}
              </div>

              {/* Deferred date input */}
              <div style={{ marginBottom: 14 }}>
                <div style={{ color: textSecondary, fontSize: 10, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <CalendarClock size={11} style={{ color: pal.amber }} />
                  {isEN ? 'New Deferred Delivery Date' : 'Nouvelle date de livraison décalée'}
                  <span style={{ background: `${pal.amber}18`, color: pal.amber, fontSize: 8, padding: '1px 6px', borderRadius: 4, fontWeight: 700, marginLeft: 4 }}>
                    {isEN ? 'FROM PROJECT LEAD' : 'DU CHEF DE PROJET'}
                  </span>
                </div>
                <input
                  type="date"
                  value={deferredDate}
                  onChange={e => setDeferredDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1px solid ${deferredDate ? `${pal.amber}50` : isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: isDark ? '#111827' : '#f8fafc', color: textPrimary, fontSize: 13, outline: 'none', boxSizing: 'border-box', colorScheme: isDark ? 'dark' : 'light' }}
                />
              </div>

              {/* Reason input */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ color: textSecondary, fontSize: 10, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={11} style={{ color: pal.amber }} />
                  {isEN ? 'Reason for Deferred Delivery' : 'Raison pour date de livraison décalée'}
                </div>
                <textarea
                  value={deferredReason}
                  onChange={e => setDeferredReason(e.target.value)}
                  rows={3}
                  placeholder={isEN ? 'e.g. Infrastructure unavailable — migration postponed by project lead decision…' : 'ex. Infrastructure indisponible — migration reportée par décision du chef de projet…'}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1px solid ${deferredReason.trim() ? `${pal.amber}40` : isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: isDark ? '#111827' : '#f8fafc', color: textPrimary, fontSize: 11, outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6, boxSizing: 'border-box' }}
                />
              </div>

              {/* Agent propagation notice */}
              <div style={{ padding: '8px 12px', borderRadius: 8, background: isDark ? `${pal.cyan}06` : '#f0fdfe', border: `1px solid ${pal.cyan}18`, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={13} style={{ color: pal.cyan, flexShrink: 0 }} />
                <div>
                  <div style={{ color: pal.cyan, fontSize: 10, fontWeight: 700 }}>{isEN ? 'KRONOS Agent will automatically:' : 'L\'agent KRONOS va automatiquement :'}</div>
                  <div style={{ color: textSecondary, fontSize: 9, marginTop: 2 }}>
                    {isEN
                      ? '• Log the date change in audit trail • Notify MOA/MOE project leads • Update compliance tracking • Send email to responsible consultant'
                      : '• Enregistrer dans le journal d\'audit • Notifier les chefs de projet MOA/MOE • Mettre à jour le suivi conformité • Envoyer email au consultant responsable'}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '12px 20px', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : '#f1f5f9'}`, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeferredModal(null)} style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: 11 }}>
                {isEN ? 'Cancel' : 'Annuler'}
              </button>
              <button onClick={handleSaveDeferred} disabled={!deferredDate || !deferredReason.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, border: 'none', background: deferredDate && deferredReason.trim() ? pal.amber : (isDark ? '#334155' : '#e2e8f0'), color: deferredDate && deferredReason.trim() ? '#0f172a' : textSecondary, cursor: deferredDate && deferredReason.trim() ? 'pointer' : 'not-allowed', fontSize: 11, fontWeight: 700 }}>
                <CheckCircle2 size={13} />
                {isEN ? 'Save & Agent Propagates' : 'Enregistrer & Propager via Agent'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DETAIL MODAL ── */}
      {detailModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setDetailModal(null)}>
          <div style={{ background: isDark ? '#0d1525' : '#fff', border: `1px solid ${border}`, borderRadius: 16, padding: 22, width: 600, maxWidth: '95vw', maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                  <span style={{ color: pal.cyan, fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{detailModal.projectCode}</span>
                  <span style={{ color: textSecondary, fontSize: 11 }}>·</span>
                  <span style={{ color: isDark ? '#a855f7' : '#7c3aed', fontFamily: 'monospace', fontSize: 11 }}>{detailModal.mac3Ref}</span>
                </div>
                <div style={{ color: textPrimary, fontSize: 15, fontWeight: 700 }}>{detailModal.project}</div>
                <div style={{ color: textSecondary, fontSize: 10, marginTop: 2 }}>{detailModal.calitrackId} · {detailModal.perimeter}</div>
              </div>
              <button onClick={() => setDetailModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: textSecondary, padding: 4 }}><X size={18} /></button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
              {[
                { label: isEN ? 'Project Code' : 'Code Projet', value: detailModal.projectCode, color: pal.cyan },
                { label: isEN ? 'Calitrack ID' : 'Calitrack ID', value: detailModal.calitrackId, color: textPrimary },
                { label: isEN ? 'Type' : 'Type', value: isEN ? typeLabels[detailModal.type]?.en : typeLabels[detailModal.type]?.fr, color: adaptColor(typeLabels[detailModal.type]?.color, isDark) },
                { label: isEN ? 'Status' : 'Statut', value: isEN ? statusConfig[detailModal.status]?.en : statusConfig[detailModal.status]?.fr, color: adaptColor(statusConfig[detailModal.status]?.color, isDark) },
                { label: isEN ? 'Original Due Date' : 'Échéance originale', value: detailModal.dueDate, color: textPrimary },
                { label: isEN ? 'Provided Deliverable Date' : 'Date de fourniture', value: detailModal.providedDeliverableDate ?? '—', color: detailModal.providedDeliverableDate ? pal.green : textSecondary },
                { label: isEN ? 'Delivered Date' : 'Date de livraison', value: detailModal.deliveredDate ?? '—', color: detailModal.deliveredDate ? pal.green : textSecondary },
              ].map((item, i) => (
                <div key={i} style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', borderRadius: 7, padding: '8px 10px' }}>
                  <div style={{ color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{item.label}</div>
                  <div style={{ color: item.color, fontSize: 12, fontWeight: 600 }}>{item.value}</div>
                </div>
              ))}
            </div>

            {/* Deferred section */}
            {(() => {
              const eff = getEffectiveDeferred(detailModal);
              return eff.date ? (
                <div style={{ padding: '12px 14px', borderRadius: 10, background: isDark ? 'rgba(245,158,11,0.07)' : '#fffbeb', border: `1px solid ${pal.amber}28`, marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                    <CalendarClock size={14} style={{ color: pal.amber, flexShrink: 0 }} />
                    <span style={{ color: pal.amber, fontSize: 11, fontWeight: 700 }}>{isEN ? 'Deferred Delivery' : 'Livraison décalée'}</span>
                    {eff.isOverridden && <span style={{ background: `${pal.cyan}18`, color: pal.cyan, fontSize: 8, padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>AGENT UPDATED</span>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
                    <div style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#fff', borderRadius: 7, padding: '7px 10px' }}>
                      <div style={{ color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{isEN ? 'New Date' : 'Nouvelle date'}</div>
                      <div style={{ color: pal.amber, fontSize: 13, fontWeight: 800 }}>{eff.date}</div>
                    </div>
                    <div style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#fff', borderRadius: 7, padding: '7px 10px' }}>
                      <div style={{ color: textSecondary, fontSize: 9, fontWeight: 600, textTransform: 'uppercase', marginBottom: 2 }}>{isEN ? 'Reason' : 'Raison'}</div>
                      <div style={{ color: textPrimary, fontSize: 10, lineHeight: 1.5 }}>{eff.reason}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 6, color: textSecondary, fontSize: 9 }}>
                    {isEN ? 'Updated by' : 'Mis à jour par'}: <span style={{ color: pal.cyan, fontWeight: 600 }}>{eff.updatedBy}</span>
                  </div>
                </div>
              ) : null;
            })()}

            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
              <button onClick={() => { setDetailModal(null); openDeferredModal(detailModal); }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: `${pal.amber}14`, border: `1px solid ${pal.amber}30`, color: pal.amber, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                <CalendarClock size={12} /> {isEN ? 'Set / Edit Deferred Date' : 'Définir / Modifier date décalée'}
              </button>
              {!detailModal.sharepointLink && (
                <button onClick={() => { setDetailModal(null); setShowLinkModal(detailModal.calitrackId); handleRowLinkRequest(detailModal.calitrackId); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: `${pal.cyan}12`, border: `1px solid ${pal.cyan}28`, color: pal.cyan, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                  <Bot size={12} /> + {isEN ? 'Add Link' : 'Ajouter lien'}
                </button>
              )}
              <button onClick={() => setDetailModal(null)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 13px', borderRadius: 8, background: 'none', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textSecondary, cursor: 'pointer', fontSize: 11 }}>
                <X size={12} /> {isEN ? 'Close' : 'Fermer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LINK ADD MODAL ── */}
      {showLinkModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => { setShowLinkModal(null); setLinkInput(''); }}>
          <div style={{ background: isDark ? '#0d1525' : '#fff', border: `1px solid ${pal.cyan}30`, borderRadius: 14, padding: 22, width: 480, maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: `${pal.cyan}18`, border: `1px solid ${pal.cyan}35`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot size={18} style={{ color: pal.cyan }} />
              </div>
              <div>
                <div style={{ color: pal.cyan, fontSize: 10, fontWeight: 700, marginBottom: 1 }}>
                  {isEN ? 'Human + Agent: Add SharePoint Link' : 'Humain + Agent : Ajouter lien SharePoint'}
                </div>
                <div style={{ color: textPrimary, fontSize: 13, fontWeight: 700 }}>{showLinkModal}</div>
              </div>
              <button onClick={() => { setShowLinkModal(null); setLinkInput(''); }} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: textSecondary }}><X size={16} /></button>
            </div>
            <div style={{ padding: '8px 12px', borderRadius: 8, background: isDark ? `${pal.cyan}05` : '#f0fdfe', border: `1px solid ${pal.cyan}15`, marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {[
                  { icon: <Bot size={10} />, label: isEN ? 'Agent flagged' : 'Agent signalé', color: pal.red },
                  { icon: <ArrowRight size={9} />, label: '', color: textSecondary },
                  { icon: <User size={10} />, label: isEN ? 'You add link' : 'Vous ajoutez', color: pal.green },
                  { icon: <ArrowRight size={9} />, label: '', color: textSecondary },
                  { icon: <Bot size={10} />, label: isEN ? 'Agent verifies' : 'Agent vérifie', color: pal.cyan },
                ].map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ color: s.color }}>{s.icon}</span>
                    {s.label && <span style={{ color: s.color, fontSize: 9, fontWeight: 600 }}>{s.label}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: textSecondary, fontSize: 10, marginBottom: 6 }}>{isEN ? 'SharePoint URL' : 'URL SharePoint'}</div>
              <input value={linkInput} onChange={e => setLinkInput(e.target.value)} placeholder="https://accenture.sharepoint.com/..."
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: `1px solid ${linkInput.startsWith('https://') ? `${pal.green}45` : isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'}`, background: isDark ? '#111827' : '#f8fafc', color: textPrimary, fontSize: 12, outline: 'none', boxSizing: 'border-box' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowLinkModal(null); setLinkInput(''); }} style={{ padding: '8px 14px', borderRadius: 8, border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: 11 }}>
                {isEN ? 'Cancel' : 'Annuler'}
              </button>
              <button onClick={() => handleAddLink(showLinkModal)} disabled={!linkInput.startsWith('https://')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: linkInput.startsWith('https://') ? pal.green : '#334155', color: '#fff', cursor: linkInput.startsWith('https://') ? 'pointer' : 'not-allowed', fontSize: 11, fontWeight: 700 }}>
                <CheckCircle2 size={13} /> {isEN ? 'Add Link — Agent Verifies' : 'Ajouter — Agent Vérifie'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.6;transform:scale(1.2)} }`}</style>
    </div>
  );
}
