import { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2, FolderOpen, ExternalLink, Cpu, AlertCircle, Zap, Send, Users,
  TrendingUp, Clock, ChevronRight, Activity, UserPlus, Bot, Bell, AlertTriangle,
  MessageSquare, RefreshCw, ChevronDown, ChevronUp, X, Calendar, Check,
  ThumbsUp, ThumbsDown, Eye, Inbox, Sparkles,
} from 'lucide-react';
import { Theme, Language, BAPerimeter, BA_PERIMETERS } from '../types';
import { useWorkspace, AgentEvent, AssignedConsultant, DeliveryPrompt } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

interface Props { theme: Theme; language: Language; }

const DEVIS_META: Record<string, { statusLabel: string; statusLabelFR: string; accent: string; days: number }> = {
  'MAC3-13205': { statusLabel: 'BUDGET VALIDATED', statusLabelFR: 'BUDGET VALIDÉ', accent: '#10b981', days: 2 },
  'MAC3-13230': { statusLabel: 'ACKNOWLEDGED', statusLabelFR: 'ACCUSÉ RÉCEPTION', accent: '#00e5ff', days: 0 },
  'MAC3-13215': { statusLabel: 'BUDGET VALIDATED', statusLabelFR: 'BUDGET VALIDÉ', accent: '#10b981', days: 5 },
  'MAC3-13225': { statusLabel: 'WORKSPACE ACTIVE', statusLabelFR: 'ESPACE ACTIF', accent: '#f59e0b', days: 10 },
  'MAC3-13240': { statusLabel: 'WORKSPACE ACTIVE', statusLabelFR: 'ESPACE ACTIF', accent: '#f59e0b', days: 6 },
};

const ROLE_LABELS: Record<string, string> = {
  'moa-lead': 'MOA Lead', 'moe-team-lead': 'MOE Lead',
  'business-analyst': 'BA', 'moe-consultant': 'MOE', 'orchestrator': 'KRONOS',
};

const SUBFOLDER_DUE_CONFIG = [
  { id: 'cadrage',             label: 'Cadrage',             color: '#00e5ff', dueDays: -2 },
  { id: 'specifications',      label: 'SFD / Spécifications', color: '#0891b2', dueDays: 1 },
  { id: 'test-unitaire',       label: 'Test Unitaire',        color: '#10b981', dueDays: 3 },
  { id: 'uat',                 label: 'UAT',                  color: '#f59e0b', dueDays: 5 },
  { id: 'test-non-regression', label: 'TNR',                  color: '#ef4444', dueDays: 7 },
  { id: 'pv-de-recette',       label: 'PV Recette',           color: '#10b981', dueDays: 10 },
  { id: 'std',                 label: 'STD',                  color: '#0891b2', dueDays: 12 },
  { id: 'mep',                 label: 'MEP',                  color: '#ef4444', dueDays: 14 },
];

function AgentTypingMsg({ msg, color, onDone }: { msg: string; color: string; onDone: () => void }) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      i++;
      setShown(msg.slice(0, i));
      if (i >= msg.length) { clearInterval(iv); onDone(); }
    }, 18);
    return () => clearInterval(iv);
  }, [msg]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span style={{ color, fontSize: '9px' }}>{shown}<span style={{ opacity: shown.length < msg.length ? 1 : 0 }}>▌</span></span>;
}

// Status config for prompts displayed in the Lead inbox/tracker
function promptStatusMeta(status: DeliveryPrompt['status'], isEN: boolean) {
  switch (status) {
    case 'sent':                 return { label: isEN ? 'Sent — awaiting ack' : 'Envoyé — attente ack', color: '#00e5ff' };
    case 'acknowledged':         return { label: isEN ? 'Acknowledged' : 'Accusé réception', color: '#f59e0b' };
    case 'date-change-requested': return { label: isEN ? 'Date change requested' : 'Report demandé', color: '#ef4444' };
    case 'date-change-approved': return { label: isEN ? 'Date change approved' : 'Report approuvé', color: '#10b981' };
    case 'date-change-rejected': return { label: isEN ? 'Date change rejected' : 'Report refusé', color: '#ef4444' };
    case 'uploaded':             return { label: isEN ? 'Deliverable uploaded ✓' : 'Livrable déposé ✓', color: '#10b981' };
    case 'closed':               return { label: isEN ? 'Closed' : 'Clôturé', color: '#475569' };
    default:                     return { label: status, color: '#475569' };
  }
}

export default function MOALeadWorkspace({ theme, language }: Props) {
  const isEN = language === 'EN';
  const isDark = theme === 'dark';
  const bg = isDark ? '#060b14' : '#f0f4f8';
  const cardBg = isDark ? '#0d1829' : '#ffffff';
  const cardBgAlt = isDark ? '#0a1525' : '#f7f9fc';
  const border = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
  const textPrimary = isDark ? '#e8edf5' : '#0d1829';
  const textSecondary = isDark ? '#6b7fa3' : '#5a6a88';
  const cyan = '#00e5ff';
  const green = '#10b981';
  const amber = '#f59e0b';
  const red = '#ef4444';

  const {
    projects, createSharePoint, assignBA,
    deliveryPrompts, sendDeliveryPrompt, decideDateChange,
  } = useWorkspace();
  const { user } = useAuth();
  const { consultants } = useAuth();

  const [creating, setCreating] = useState<string | null>(null);
  const [typingMsg, setTypingMsg] = useState<{ ref: string; msg: string; color: string } | null>(null);
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [selectedPerimeter, setSelectedPerimeter] = useState<BAPerimeter>('INTERNATIONAL BA');
  const [pickedBAId, setPickedBAId] = useState<Record<string, string>>({});
  const [assigningBA, setAssigningBA] = useState<string | null>(null);

  // Agent panel state
  const [agentPanelOpen, setAgentPanelOpen] = useState(true);
  const [agentScanning, setAgentScanning] = useState(false);
  const [agentTab, setAgentTab] = useState<'actions' | 'inbox'>('actions');
  const [agentActions, setAgentActions] = useState<{
    id: string; ref: string; sfId: string; sfLabel: string; sfColor: string;
    consultantId: string; consultantName: string; consultantEmail: string;
    urgency: 'overdue' | 'due-soon'; sending: boolean; sent: boolean;
  }[]>([]);
  const [promptPreview, setPromptPreview] = useState<typeof agentActions[0] | null>(null);
  const [decidingPromptId, setDecidingPromptId] = useState<string | null>(null);

  const baConsultants = consultants.filter(c => c.role === 'business-analyst' && c.perimeter === selectedPerimeter);
  const refs = Object.keys(projects);

  // ─── Scan all projects for pending deliverables ───────────────────────────
  const runScan = useCallback(() => {
    setAgentScanning(true);
    setTimeout(() => {
      const actions: typeof agentActions = [];
      refs.forEach(ref => {
        const p = projects[ref];
        if (!p.spCreated || !p.assignedBA) return;
        SUBFOLDER_DUE_CONFIG.forEach(sf => {
          const state = p.subfolders[sf.id];
          if (!state?.created || state.deliverableLink) return;
          const urgency = sf.dueDays <= 0 ? 'overdue' : sf.dueDays <= 5 ? 'due-soon' : null;
          if (!urgency) return;
          const alreadySent = deliveryPrompts.some(
            dp => dp.ref === ref && dp.sfId === sf.id
              && !['uploaded', 'closed'].includes(dp.status),
          );
          if (alreadySent) return;
          const id = `${ref}-${sf.id}`;
          if (actions.find(a => a.id === id)) return;
          actions.push({
            id, ref, sfId: sf.id, sfLabel: sf.label, sfColor: sf.color,
            consultantId: p.assignedBA!.id,
            consultantName: p.assignedBA!.name,
            consultantEmail: p.assignedBA!.email,
            urgency, sending: false, sent: false,
          });
        });
      });
      setAgentActions(actions);
      setAgentScanning(false);
    }, 1600);
  }, [refs, projects, deliveryPrompts]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { runScan(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-remove actions when deliverable uploaded
  useEffect(() => {
    setAgentActions(prev => prev.filter(a => !projects[a.ref]?.subfolders[a.sfId]?.deliverableLink));
  }, [projects]);

  const buildPromptMessage = (a: typeof agentActions[0]) => {
    const pTitle = projects[a.ref]?.title ?? a.ref;
    const urgStr = a.urgency === 'overdue'
      ? (isEN ? 'is OVERDUE' : 'est EN RETARD')
      : (isEN ? 'is due soon' : 'arrive bientôt à échéance');
    const lead = user?.name ?? 'Project Lead';
    if (isEN) {
      return `Hi ${a.consultantName.split(' ')[0]},\n\nThis is an automated reminder from KRONOS on behalf of ${lead}.\n\nThe deliverable "${a.sfLabel}" for project ${a.ref} — ${pTitle} ${urgStr}.\n\nPlease:\n1. Upload the document to the SharePoint folder\n2. Submit the SharePoint link in KRONOS\n\nAlternatively, if you need more time, you can request a due-date change directly in your KRONOS workspace.\n\nThis action will update the PowerBI delivery dashboard.\n\nKRONOS Delivery Agent`;
    }
    return `Bonjour ${a.consultantName.split(' ')[0]},\n\nCeci est un rappel automatique de KRONOS de la part de ${lead}.\n\nLe livrable "${a.sfLabel}" pour le projet ${a.ref} — ${pTitle} ${urgStr}.\n\nMerci de :\n1. Déposer le document dans le dossier SharePoint\n2. Soumettre le lien SharePoint dans KRONOS\n\nSi vous avez besoin d'un délai supplémentaire, vous pouvez demander un report directement dans votre espace KRONOS.\n\nCela mettra à jour le tableau de bord PowerBI.\n\nAgent Livraison KRONOS`;
  };

  const handleSendPrompt = (action: typeof agentActions[0]) => {
    setAgentActions(prev => prev.map(a => a.id === action.id ? { ...a, sending: true } : a));
    const message = buildPromptMessage(action);
    setTimeout(() => {
      sendDeliveryPrompt({
        ref: action.ref,
        sfId: action.sfId,
        sfLabel: action.sfLabel,
        toConsultantId: action.consultantId,
        toConsultantName: action.consultantName,
        toConsultantEmail: action.consultantEmail,
        fromLeadName: user?.name ?? 'Project Lead',
        urgency: action.urgency,
        message,
      });
      setAgentActions(prev => prev.map(a => a.id === action.id ? { ...a, sending: false, sent: true } : a));
      setPromptPreview(null);
    }, 1200);
  };

  const handleSendAll = () => {
    const idle = agentActions.filter(a => !a.sent && !a.sending);
    idle.forEach((a, i) => setTimeout(() => handleSendPrompt(a), i * 700));
  };

  const handleDecideDate = (promptId: string, approve: boolean) => {
    setDecidingPromptId(promptId);
    setTimeout(() => {
      decideDateChange(promptId, approve);
      setDecidingPromptId(null);
    }, 800);
  };

  const handleCreate = (ref: string) => {
    if (projects[ref].spCreated || creating) return;
    setCreating(ref);
    setTypingMsg({ ref, msg: `Scanning devis ${ref} — budget confirmed: ${projects[ref].budget}...`, color: amber });
  };

  const onTypingDone = () => {
    if (!creating) return;
    const ref = creating;
    setTimeout(() => {
      setTypingMsg({ ref, msg: `Provisioning SharePoint root at /sites/MAC3-Projects/${ref}...`, color: cyan });
      setTimeout(() => {
        createSharePoint(ref);
        setCreating(null);
        setTypingMsg(null);
      }, 1800);
    }, 600);
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const handleAssignBA = (ref: string) => {
    const cid = pickedBAId[ref];
    if (!cid || assigningBA) return;
    const found = consultants.find(c => c.id === cid);
    if (!found) return;
    setAssigningBA(ref);
    const consultant: AssignedConsultant = {
      id: found.id, name: found.name, email: found.email,
      avatar: found.avatar, perimeter: found.perimeter,
      assignedAt: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    setTimeout(() => { assignBA(ref, consultant); setAssigningBA(null); }, 900);
  };

  const allEvents: (AgentEvent & { projRef: string })[] = refs
    .flatMap(r => projects[r].agentEvents.map(e => ({ ...e, projRef: r })))
    .sort((a, b) => b.ts.localeCompare(a.ts))
    .slice(0, 12);

  const kpis = [
    { label: 'Active Projects', labelFR: 'Projets Actifs', value: refs.filter(r => projects[r].spCreated).length, color: green, icon: <TrendingUp size={13} /> },
    { label: 'Pending Setup', labelFR: 'En attente config.', value: refs.filter(r => !projects[r].spCreated).length, color: amber, icon: <Clock size={13} /> },
    { label: 'Budget Committed', labelFR: 'Budget Engagé', value: '€ 930 500', color: cyan, icon: <Activity size={13} /> },
    { label: 'BA Teams Notified', labelFR: 'Équipes BA Notifiées', value: refs.filter(r => projects[r].baNotified).length, color: green, icon: <Users size={13} /> },
  ];

  const pendingActions = agentActions.filter(a => !a.sent);
  const sentPrompts = deliveryPrompts.filter(dp => dp.status !== 'uploaded' && dp.status !== 'closed');
  const dateChangeRequests = deliveryPrompts.filter(dp => dp.status === 'date-change-requested');
  const inboxBadge = dateChangeRequests.length;

  return (
    <div style={{ padding: '20px 24px', background: bg, minHeight: 'calc(100vh - 64px)' }}>

      {/* Header */}
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
            <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: green, boxShadow: `0 0 6px ${green}` }} />
            <span style={{ color: green, fontSize: '9px', fontWeight: 800, letterSpacing: '0.07em' }}>MOA TEAM LEAD — KRONOS v2</span>
          </div>
          <h1 style={{ color: textPrimary, fontSize: '17px', fontWeight: 800, marginBottom: '2px' }}>
            {isEN ? 'Devis Validation & Project Workspace Control' : 'Validation Devis & Contrôle Espaces Projet'}
          </h1>
          <p style={{ color: textSecondary, fontSize: '10px' }}>
            {isEN
              ? 'Acknowledge validated devis, provision workspaces, assign consultants and monitor deliverable progress via KRONOS Delivery Agent.'
              : 'Validez les devis, provisionnez les espaces, assignez les consultants et suivez les livrables via l\'Agent Livraison KRONOS.'}
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
        {kpis.map((k, i) => (
          <div key={i} style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <div style={{ color: k.color }}>{k.icon}</div>
              <span style={{ color: textSecondary, fontSize: '9px', fontWeight: 600 }}>{isEN ? k.label : k.labelFR}</span>
            </div>
            <div style={{ color: k.color, fontSize: '20px', fontWeight: 800 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          KRONOS DELIVERY AGENT PANEL
      ═══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: '16px', background: cardBg, border: `1.5px solid ${isDark ? 'rgba(0,229,255,0.2)' : 'rgba(0,180,220,0.25)'}`, borderRadius: '14px', overflow: 'hidden' }}>

        {/* Panel header */}
        <div
          style={{ padding: '11px 16px', background: isDark ? 'rgba(0,229,255,0.04)' : 'rgba(0,180,220,0.04)', borderBottom: agentPanelOpen ? `1px solid ${isDark ? 'rgba(0,229,255,0.1)' : 'rgba(0,180,220,0.12)'}` : 'none', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => setAgentPanelOpen(p => !p)}
        >
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${cyan}14`, border: `1px solid ${cyan}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Bot size={15} style={{ color: cyan }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ color: textPrimary, fontSize: '12px', fontWeight: 800 }}>
                {isEN ? 'KRONOS Delivery Agent' : 'Agent Livraison KRONOS'}
              </span>
              <span style={{ background: `${cyan}14`, border: `1px solid ${cyan}28`, color: cyan, fontSize: '7px', fontWeight: 800, padding: '1px 6px', borderRadius: '10px', letterSpacing: '0.05em' }}>AI</span>
              {pendingActions.length > 0 && (
                <span style={{ background: red, color: '#fff', fontSize: '8px', fontWeight: 800, padding: '1px 6px', borderRadius: '10px' }}>{pendingActions.length}</span>
              )}
              {inboxBadge > 0 && (
                <span style={{ background: amber, color: '#fff', fontSize: '8px', fontWeight: 800, padding: '1px 6px', borderRadius: '10px' }}>
                  {inboxBadge} {isEN ? 'awaiting decision' : 'décision requise'}
                </span>
              )}
            </div>
            <div style={{ color: textSecondary, fontSize: '9px' }}>
              {isEN
                ? 'Scans all projects for pending deliverables · Prompts consultants · Tracks responses · Manages due-date decisions'
                : 'Scanne les projets · Relance les consultants · Suit les réponses · Gère les reports de délai'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexShrink: 0 }}>
            <button
              onClick={e => { e.stopPropagation(); runScan(); }}
              style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 9px', borderRadius: '6px', background: `${cyan}10`, border: `1px solid ${cyan}22`, color: cyan, fontSize: '8px', fontWeight: 700, cursor: 'pointer' }}
            >
              <RefreshCw size={9} style={{ animation: agentScanning ? 'spin 1s linear infinite' : 'none' }} />
              {isEN ? 'Scan' : 'Scanner'}
            </button>
            {pendingActions.length > 1 && (
              <button
                onClick={e => { e.stopPropagation(); handleSendAll(); }}
                style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 9px', borderRadius: '6px', background: `${amber}12`, border: `1px solid ${amber}28`, color: amber, fontSize: '8px', fontWeight: 700, cursor: 'pointer' }}
              >
                <Zap size={9} /> {isEN ? 'Send All' : 'Tout envoyer'}
              </button>
            )}
            {agentPanelOpen ? <ChevronUp size={14} style={{ color: textSecondary }} /> : <ChevronDown size={14} style={{ color: textSecondary }} />}
          </div>
        </div>

        {agentPanelOpen && (
          <div>
            {/* Sub-tabs */}
            <div style={{ padding: '8px 16px 0', display: 'flex', gap: '6px', borderBottom: `1px solid ${border}` }}>
              {([
                { key: 'actions', label: isEN ? 'Pending Actions' : 'Actions en Attente', badge: pendingActions.length, icon: <Sparkles size={10} /> },
                { key: 'inbox',   label: isEN ? 'Lead Inbox' : 'Boîte Lead',             badge: inboxBadge,            icon: <Inbox size={10} /> },
              ] as const).map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setAgentTab(tab.key)}
                  style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px', borderRadius: '7px 7px 0 0', background: agentTab === tab.key ? cardBg : 'transparent', border: agentTab === tab.key ? `1px solid ${border}` : '1px solid transparent', borderBottom: agentTab === tab.key ? `1px solid ${cardBg}` : '1px solid transparent', marginBottom: '-1px', color: agentTab === tab.key ? textPrimary : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}
                >
                  {tab.icon} {tab.label}
                  {tab.badge > 0 && (
                    <span style={{ background: tab.key === 'inbox' ? amber : red, color: '#fff', fontSize: '7px', fontWeight: 800, padding: '0 4px', borderRadius: '8px' }}>{tab.badge}</span>
                  )}
                </button>
              ))}
            </div>

            <div style={{ padding: '12px 16px' }}>

              {/* ─── ACTIONS TAB ─── */}
              {agentTab === 'actions' && (
                <>
                  {pendingActions.length === 0 && agentActions.filter(a => a.sent).length === 0 && !agentScanning ? (
                    <div style={{ textAlign: 'center', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '7px' }}>
                      <CheckCircle2 size={22} style={{ color: green }} />
                      <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>
                        {isEN ? 'All deliverables on track' : 'Tous les livrables sont à jour'}
                      </span>
                      <span style={{ color: textSecondary, fontSize: '9px' }}>
                        {isEN ? 'No pending prompts. Click Scan to refresh.' : 'Aucun prompt en attente. Cliquez Scanner.'}
                      </span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                      {agentScanning && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: `${cyan}06`, border: `1px solid ${cyan}18` }}>
                          <RefreshCw size={12} style={{ color: cyan, animation: 'spin 1s linear infinite' }} />
                          <span style={{ color: cyan, fontSize: '10px', fontWeight: 600 }}>
                            {isEN ? 'KRONOS scanning all workspaces…' : 'KRONOS analyse tous les espaces…'}
                          </span>
                        </div>
                      )}
                      {agentActions.map(action => {
                        const isOverdue = action.urgency === 'overdue';
                        const urgColor = isOverdue ? red : amber;
                        const urgLabel = isOverdue ? (isEN ? 'OVERDUE' : 'EN RETARD') : (isEN ? 'DUE SOON' : 'BIENTÔT');
                        const UrgIcon = isOverdue ? AlertTriangle : Clock;
                        const pTitle = projects[action.ref]?.title ?? action.ref;
                        return (
                          <div key={action.id} style={{
                            display: 'flex', alignItems: 'center', gap: '12px',
                            padding: '10px 13px', borderRadius: '11px',
                            background: action.sent ? `${green}06` : isDark ? `${urgColor}08` : `${urgColor}05`,
                            border: `1px solid ${action.sent ? green + '25' : urgColor + '28'}`,
                            transition: 'all 0.3s',
                          }}>
                            {/* Urgency icon */}
                            <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${action.sent ? green : urgColor}14`, border: `1px solid ${action.sent ? green : urgColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {action.sent
                                ? <CheckCircle2 size={14} style={{ color: green }} />
                                : <UrgIcon size={14} style={{ color: urgColor }} />}
                            </div>
                            {/* Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
                                {!action.sent && (
                                  <span style={{ background: `${urgColor}16`, border: `1px solid ${urgColor}28`, color: urgColor, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '8px' }}>{urgLabel}</span>
                                )}
                                <span style={{ color: action.sent ? green : textSecondary, fontSize: '9px', fontWeight: 700 }}>{action.ref}</span>
                                <span style={{ color: textSecondary, fontSize: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>{pTitle}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <div style={{ width: '6px', height: '6px', borderRadius: '2px', background: action.sfColor, flexShrink: 0 }} />
                                <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{action.sfLabel}</span>
                                <span style={{ color: textSecondary, fontSize: '8px' }}>→</span>
                                <div style={{ width: '18px', height: '18px', borderRadius: '5px', background: `${amber}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <span style={{ color: amber, fontSize: '7px', fontWeight: 800 }}>
                                    {action.consultantName.split(' ').map(w => w[0]).join('')}
                                  </span>
                                </div>
                                <span style={{ color: textSecondary, fontSize: '9px' }}>{action.consultantName}</span>
                              </div>
                            </div>
                            {/* Actions */}
                            <div style={{ display: 'flex', gap: '5px', flexShrink: 0 }}>
                              {!action.sent && (
                                <>
                                  <button
                                    onClick={() => setPromptPreview(action)}
                                    disabled={action.sending}
                                    style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '5px 9px', borderRadius: '6px', background: `${urgColor}10`, border: `1px solid ${urgColor}25`, color: urgColor, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}
                                  >
                                    <Eye size={10} /> {isEN ? 'Preview' : 'Aperçu'}
                                  </button>
                                  <button
                                    onClick={() => handleSendPrompt(action)}
                                    disabled={action.sending}
                                    style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '5px 10px', borderRadius: '6px', background: action.sending ? `${cyan}06` : `${cyan}12`, border: `1px solid ${cyan}28`, color: cyan, fontSize: '9px', fontWeight: 700, cursor: action.sending ? 'default' : 'pointer' }}
                                  >
                                    {action.sending
                                      ? <><Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} />{isEN ? 'Sending…' : 'Envoi…'}</>
                                      : <><Send size={10} />{isEN ? 'Send Prompt' : 'Envoyer'}</>}
                                  </button>
                                </>
                              )}
                              {action.sent && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: green, fontSize: '9px', fontWeight: 700 }}>
                                  <CheckCircle2 size={11} /> {isEN ? 'Prompt sent' : 'Prompt envoyé'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* ─── INBOX TAB (date-change decisions + all sent prompts) ─── */}
              {agentTab === 'inbox' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {sentPrompts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '20px', color: textSecondary, fontSize: '10px' }}>
                      {isEN ? 'No active prompts. Send prompts from the Actions tab.' : 'Aucun prompt actif. Envoyez des prompts depuis l\'onglet Actions.'}
                    </div>
                  ) : (
                    sentPrompts.map(dp => {
                      const sMeta = promptStatusMeta(dp.status, isEN);
                      const isDateRequest = dp.status === 'date-change-requested';
                      const isDeciding = decidingPromptId === dp.id;
                      const pTitle = projects[dp.ref]?.title ?? dp.ref;
                      return (
                        <div key={dp.id} style={{
                          borderRadius: '11px',
                          border: `1px solid ${isDateRequest ? amber + '40' : sMeta.color + '20'}`,
                          background: isDateRequest ? (isDark ? `${amber}08` : '#fffbeb') : (isDark ? `${sMeta.color}05` : `${sMeta.color}03`),
                          overflow: 'hidden',
                        }}>
                          {/* Header row */}
                          <div style={{ padding: '9px 13px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
                                <span style={{ background: `${sMeta.color}16`, border: `1px solid ${sMeta.color}28`, color: sMeta.color, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '8px' }}>{sMeta.label}</span>
                                <span style={{ color: textSecondary, fontSize: '9px', fontWeight: 700 }}>{dp.ref}</span>
                                <span style={{ color: textSecondary, fontSize: '8px' }}>{pTitle}</span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <div style={{ width: '6px', height: '6px', borderRadius: '2px', background: SUBFOLDER_DUE_CONFIG.find(s => s.id === dp.sfId)?.color ?? cyan, flexShrink: 0 }} />
                                <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{dp.sfLabel}</span>
                                <span style={{ color: textSecondary, fontSize: '8px' }}>→ {dp.toConsultantName}</span>
                                <span style={{ color: textSecondary, fontSize: '7px', marginLeft: 'auto' }}>{dp.sentAt}</span>
                              </div>
                            </div>
                          </div>

                          {/* Date-change request decision panel */}
                          {isDateRequest && dp.requestedDate && (
                            <div style={{ padding: '10px 13px', background: isDark ? `${amber}10` : '#fef3c7', borderTop: `1px solid ${amber}25` }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                <Calendar size={13} style={{ color: amber, flexShrink: 0, marginTop: '2px' }} />
                                <div style={{ flex: 1 }}>
                                  <div style={{ color: amber, fontSize: '10px', fontWeight: 800, marginBottom: '4px' }}>
                                    {isEN ? 'Consultant requested a due-date change' : 'Le consultant demande un report de délai'}
                                  </div>
                                  <div style={{ color: textSecondary, fontSize: '9px', marginBottom: '6px', lineHeight: 1.5 }}>
                                    <span style={{ fontWeight: 700, color: textPrimary }}>{dp.toConsultantName}</span>
                                    {isEN ? ' proposes new date: ' : ' propose la date : '}
                                    <span style={{ color: amber, fontWeight: 800 }}>{dp.requestedDate}</span>
                                    {dp.requestedDateReason && (
                                      <><br />{isEN ? 'Reason: ' : 'Motif : '}<em>{dp.requestedDateReason}</em></>
                                    )}
                                  </div>
                                  <div style={{ display: 'flex', gap: '7px' }}>
                                    <button
                                      onClick={() => handleDecideDate(dp.id, true)}
                                      disabled={isDeciding}
                                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 14px', borderRadius: '7px', background: `${green}14`, border: `1px solid ${green}30`, color: green, fontSize: '9px', fontWeight: 800, cursor: isDeciding ? 'default' : 'pointer' }}
                                    >
                                      {isDeciding ? <Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} /> : <ThumbsUp size={10} />}
                                      {isEN ? 'Approve — update KRONOS & PowerBI' : 'Approuver — mettre à jour KRONOS & PowerBI'}
                                    </button>
                                    <button
                                      onClick={() => handleDecideDate(dp.id, false)}
                                      disabled={isDeciding}
                                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 14px', borderRadius: '7px', background: `${red}10`, border: `1px solid ${red}28`, color: red, fontSize: '9px', fontWeight: 800, cursor: isDeciding ? 'default' : 'pointer' }}
                                    >
                                      <ThumbsDown size={10} />
                                      {isEN ? 'Reject — maintain deadline' : 'Rejeter — maintenir l\'échéance'}
                                    </button>
                                  </div>
                                  <div style={{ marginTop: '5px', color: textSecondary, fontSize: '8px' }}>
                                    {isEN
                                      ? 'Approving will update the due date in KRONOS, the deliverable record, and PowerBI. Consultant will be notified automatically.'
                                      : 'L\'approbation met à jour l\'échéance dans KRONOS, la fiche livrable et PowerBI. Le consultant sera notifié automatiquement.'}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Acknowledged / approved / rejected status detail */}
                          {(dp.status === 'date-change-approved' || dp.status === 'date-change-rejected') && (
                            <div style={{ padding: '8px 13px', borderTop: `1px solid ${border}`, background: dp.status === 'date-change-approved' ? `${green}06` : `${red}06` }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                {dp.status === 'date-change-approved'
                                  ? <Check size={11} style={{ color: green }} />
                                  : <X size={11} style={{ color: red }} />}
                                <span style={{ color: dp.status === 'date-change-approved' ? green : red, fontSize: '9px', fontWeight: 700 }}>
                                  {dp.status === 'date-change-approved'
                                    ? (isEN ? `New due date approved: ${dp.approvedDate} — KRONOS & PowerBI updated` : `Nouveau délai approuvé : ${dp.approvedDate} — KRONOS & PowerBI mis à jour`)
                                    : (isEN ? 'Date change rejected — original deadline stands' : 'Report refusé — échéance d\'origine maintenue')}
                                </span>
                                {dp.dateDecidedAt && <span style={{ color: textSecondary, fontSize: '7px', marginLeft: 'auto' }}>{dp.dateDecidedAt}</span>}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {/* ═══════════════════════════════════════════════════════════════════════ */}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '14px', alignItems: 'start' }}>

        {/* LEFT: Project cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {refs.map(ref => {
            const p = projects[ref];
            const meta = DEVIS_META[ref] || { statusLabel: 'ACKNOWLEDGED', statusLabelFR: 'ACCUSÉ RÉCEPTION', accent: cyan, days: 0 };
            const isCreating = creating === ref;
            const isSelected = selectedRef === ref;
            const subCount = Object.values(p.subfolders).filter(s => s.created).length;
            const delivCount = Object.values(p.subfolders).filter(s => s.deliverableLink).length;
            const jiraCount = p.jiraTickets.length;
            const pendingDelivs = subCount - delivCount;

            // Active prompts for this project
            const projectPrompts = deliveryPrompts.filter(dp => dp.ref === ref && !['uploaded', 'closed'].includes(dp.status));

            return (
              <div
                key={ref}
                style={{ background: cardBg, border: `1.5px solid ${isSelected ? meta.accent + '50' : p.spCreated ? meta.accent + '20' : border}`, borderRadius: '12px', overflow: 'hidden', transition: 'border-color 0.3s', cursor: 'pointer' }}
                onClick={() => setSelectedRef(isSelected ? null : ref)}
              >
                {/* Card top */}
                <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ color: meta.accent, fontSize: '10px', fontWeight: 800 }}>{ref}</span>
                      <span style={{ background: `${meta.accent}14`, color: meta.accent, fontSize: '8px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>
                        {isEN ? meta.statusLabel : meta.statusLabelFR}
                      </span>
                      {projectPrompts.length > 0 && (
                        <span style={{ background: `${amber}16`, border: `1px solid ${amber}30`, color: amber, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <MessageSquare size={8} /> {projectPrompts.length} prompt{projectPrompts.length > 1 ? 's' : ''}
                        </span>
                      )}
                      <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>{p.client} · {p.perimeter}</span>
                    </div>
                    <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>{p.title}</div>
                    <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                      <span style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Budget:' : 'Budget :'} <span style={{ color: green, fontWeight: 700 }}>{p.budget}</span></span>
                      <span style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Validated:' : 'Validé :'} {p.acknowledgedAt}</span>
                      {p.spCreated && <>
                        <span style={{ color: textSecondary, fontSize: '9px' }}>BA: <span style={{ color: pendingDelivs > 0 ? amber : green }}>{delivCount}/{subCount} {isEN ? 'delivered' : 'livrés'}</span></span>
                        <span style={{ color: textSecondary, fontSize: '9px' }}>MOE: <span style={{ color: '#ef4444' }}>{jiraCount} JIRA</span></span>
                      </>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                    {!p.spCreated ? (
                      <button
                        onClick={e => { e.stopPropagation(); handleCreate(ref); }}
                        disabled={!!creating}
                        style={{ padding: '7px 14px', borderRadius: '7px', border: 'none', cursor: creating ? 'default' : 'pointer', background: isCreating ? `${amber}20` : `${green}20`, color: isCreating ? amber : green, fontSize: '10px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                      >
                        {isCreating ? <><Cpu size={11} style={{ animation: 'spin 1s linear infinite' }} /> Creating...</> : <><Zap size={11} /> {isEN ? 'Create Workspace' : 'Créer Espace'}</>}
                      </button>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: `${green}14`, border: `1px solid ${green}25`, borderRadius: '6px', padding: '5px 10px' }}>
                        <CheckCircle2 size={11} style={{ color: green }} />
                        <span style={{ color: green, fontSize: '9px', fontWeight: 700 }}>Active</span>
                      </div>
                    )}
                    <ChevronRight size={12} style={{ color: textSecondary, transform: isSelected ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                  </div>
                </div>

                {/* Typing animation */}
                {isCreating && typingMsg?.ref === ref && (
                  <div style={{ padding: '8px 16px', background: `${amber}06`, borderTop: `1px solid ${amber}15`, display: 'flex', gap: '7px', alignItems: 'center' }}>
                    <Cpu size={10} style={{ color: amber, flexShrink: 0 }} />
                    <AgentTypingMsg msg={typingMsg.msg} color={typingMsg.color} onDone={onTypingDone} />
                  </div>
                )}

                {/* Expanded detail */}
                {isSelected && p.spCreated && (
                  <div style={{ padding: '10px 16px', background: `${green}04`, borderTop: `1px solid rgba(255,255,255,0.04)` }}>
                    {/* SP root link */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <FolderOpen size={11} style={{ color: green }} />
                      <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{isEN ? 'SharePoint Root Workspace' : 'Espace SharePoint Racine'}</span>
                    </div>
                    <div style={{ background: cardBgAlt, borderRadius: '7px', padding: '7px 10px', border: `1px solid ${green}20`, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                      <ExternalLink size={10} style={{ color: green, flexShrink: 0 }} />
                      <span style={{ color: cyan, fontSize: '9px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.rootUrl}</span>
                      <button onClick={e => { e.stopPropagation(); copyUrl(p.rootUrl); }} style={{ padding: '2px 8px', borderRadius: '4px', background: `${cyan}12`, border: `1px solid ${cyan}20`, color: cyan, fontSize: '8px', fontWeight: 700, cursor: 'pointer' }}>{copiedUrl === p.rootUrl ? '✓ Copied' : 'Copy'}</button>
                    </div>

                    {/* BA Assignment */}
                    {!p.assignedBA ? (
                      <div style={{ background: `${amber}06`, border: `1px solid ${amber}20`, borderRadius: '8px', padding: '10px 12px', marginBottom: '10px' }}>
                        <div style={{ color: amber, fontSize: '9px', fontWeight: 800, marginBottom: '7px', letterSpacing: '0.04em' }}>
                          {isEN ? 'ASSIGN BUSINESS ANALYST' : 'ASSIGNER ANALYSTE FONCTIONNEL'}
                        </div>
                        <div style={{ marginBottom: '7px' }}>
                          <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '4px' }}>Perimeter</div>
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {BA_PERIMETERS.map(per => (
                              <button key={per} onClick={e => { e.stopPropagation(); setSelectedPerimeter(per); }} style={{ padding: '3px 8px', borderRadius: '4px', background: selectedPerimeter === per ? `${amber}16` : 'transparent', border: `1px solid ${selectedPerimeter === per ? amber + '40' : border}`, color: selectedPerimeter === per ? amber : textSecondary, fontSize: '8px', fontWeight: selectedPerimeter === per ? 700 : 400, cursor: 'pointer' }}>{per}</button>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px', marginBottom: '8px' }}>
                          {baConsultants.map(c => (
                            <button key={c.id} onClick={e => { e.stopPropagation(); setPickedBAId(prev => ({ ...prev, [ref]: c.id })); }} style={{ background: pickedBAId[ref] === c.id ? `${amber}12` : cardBg, border: `1.5px solid ${pickedBAId[ref] === c.id ? amber : border}`, borderRadius: '7px', padding: '6px 8px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <div style={{ width: '22px', height: '22px', borderRadius: '5px', background: `${amber}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <span style={{ color: amber, fontSize: '7px', fontWeight: 800 }}>{c.avatar}</span>
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ color: textPrimary, fontSize: '8px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                                <div style={{ color: textSecondary, fontSize: '7px' }}>{c.perimeter}</div>
                              </div>
                              {pickedBAId[ref] === c.id && <CheckCircle2 size={10} style={{ color: amber, flexShrink: 0 }} />}
                            </button>
                          ))}
                          {baConsultants.length === 0 && <div style={{ color: textSecondary, fontSize: '8px', padding: '8px 0', gridColumn: '1/-1', opacity: 0.6 }}>{isEN ? 'No BAs in this perimeter' : 'Aucun BA dans ce périmètre'}</div>}
                        </div>
                        <button onClick={e => { e.stopPropagation(); handleAssignBA(ref); }} disabled={!pickedBAId[ref] || assigningBA === ref} style={{ padding: '6px 14px', borderRadius: '6px', background: pickedBAId[ref] && assigningBA !== ref ? `${amber}18` : 'transparent', border: `1px solid ${pickedBAId[ref] && assigningBA !== ref ? amber + '40' : border}`, color: pickedBAId[ref] && assigningBA !== ref ? amber : textSecondary, fontSize: '9px', fontWeight: 700, cursor: pickedBAId[ref] && assigningBA !== ref ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          {assigningBA === ref ? <><Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} /> Assigning...</> : <><UserPlus size={10} /> {isEN ? 'Assign & Notify via KRONOS' : 'Assigner & Notifier via KRONOS'}</>}
                        </button>
                      </div>
                    ) : (
                      <div style={{ background: `${amber}06`, border: `1px solid ${amber}20`, borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '6px', background: `${amber}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <span style={{ color: amber, fontSize: '8px', fontWeight: 800 }}>{p.assignedBA.avatar}</span>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ color: amber, fontSize: '8px', fontWeight: 700 }}>{p.assignedBA.name}</div>
                          <div style={{ color: textSecondary, fontSize: '7px' }}>{p.assignedBA.perimeter} · {isEN ? 'Notified' : 'Notifié'} {p.assignedBA.assignedAt}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <Bell size={9} style={{ color: amber }} />
                          <span style={{ color: amber, fontSize: '8px', fontWeight: 700 }}>BA {isEN ? 'Notified' : 'Notifié'}</span>
                        </div>
                      </div>
                    )}

                    {/* Progress summary */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div style={{ background: cardBgAlt, border: `1px solid ${amber}20`, borderRadius: '7px', padding: '8px 10px' }}>
                        <div style={{ color: amber, fontSize: '9px', fontWeight: 700, marginBottom: '4px' }}>BA Progress</div>
                        <div style={{ color: textPrimary, fontSize: '18px', fontWeight: 800 }}>{subCount} <span style={{ fontSize: '9px', color: textSecondary }}>/ 7 folders</span></div>
                        <div style={{ color: textSecondary, fontSize: '8px', marginTop: '2px' }}>{delivCount} {isEN ? 'deliverables submitted' : 'livrables soumis'}</div>
                        <div style={{ marginTop: '6px', height: '4px', background: border, borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${(subCount / 7) * 100}%`, background: amber, borderRadius: '2px', transition: 'width 0.5s' }} />
                        </div>
                      </div>
                      <div style={{ background: cardBgAlt, border: `1px solid #ef444420`, borderRadius: '7px', padding: '8px 10px' }}>
                        <div style={{ color: '#ef4444', fontSize: '9px', fontWeight: 700, marginBottom: '4px' }}>MOE / JIRA</div>
                        <div style={{ color: textPrimary, fontSize: '18px', fontWeight: 800 }}>{jiraCount} <span style={{ fontSize: '9px', color: textSecondary }}>tickets</span></div>
                        <div style={{ color: textSecondary, fontSize: '8px', marginTop: '2px' }}>
                          {p.assignedMOE ? <span style={{ color: '#ef4444' }}>{p.assignedMOE.name}</span> : <span style={{ opacity: 0.6 }}>{isEN ? 'No MOE assigned' : 'Aucun MOE assigné'}</span>}
                        </div>
                        <div style={{ marginTop: '6px', display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                          {p.jiraTickets.slice(0, 3).map(t => (
                            <span key={t.key} style={{ background: '#ef444414', color: '#ef4444', fontSize: '7px', padding: '1px 4px', borderRadius: '3px', fontWeight: 700 }}>{t.key}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* RIGHT: Activity Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', position: 'sticky', top: '80px' }}>

          {/* Agent status panel */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', borderBottom: `1px solid rgba(255,255,255,0.05)`, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Cpu size={12} style={{ color: cyan }} />
              <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>KRONOS Orchestrator</span>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: green, boxShadow: `0 0 4px ${green}` }} />
                <span style={{ color: green, fontSize: '8px', fontWeight: 700 }}>LIVE</span>
              </div>
            </div>
            <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '260px', overflowY: 'auto' }}>
              {allEvents.length === 0 ? (
                <div style={{ color: textSecondary, fontSize: '9px', textAlign: 'center', padding: '16px 0' }}>No activity yet</div>
              ) : allEvents.map((e, i) => (
                <div key={e.id} style={{ display: 'flex', gap: '7px', padding: '5px 6px', borderRadius: '6px', background: i === 0 ? `${e.color}08` : 'transparent', alignItems: 'flex-start' }}>
                  <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: e.color, flexShrink: 0, marginTop: '4px' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center', marginBottom: '1px' }}>
                      <span style={{ background: `${e.color}14`, color: e.color, fontSize: '7px', fontWeight: 800, padding: '0px 4px', borderRadius: '3px' }}>{ROLE_LABELS[e.role]}</span>
                      <span style={{ color: e.color, fontSize: '8px', fontWeight: 700 }}>{e.action}</span>
                    </div>
                    <div style={{ color: textSecondary, fontSize: '8px' }}>{e.projRef} · {e.detail}</div>
                    <div style={{ color: textSecondary, fontSize: '7px', opacity: 0.6, marginTop: '1px' }}>{e.ts}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Insight */}
          <div style={{ background: `${cyan}06`, border: `1px solid ${cyan}18`, borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
              <AlertCircle size={11} style={{ color: cyan, flexShrink: 0, marginTop: '1px' }} />
              <div>
                <div style={{ color: cyan, fontSize: '9px', fontWeight: 800, marginBottom: '3px' }}>KRONOS AI INSIGHT</div>
                <div style={{ color: textSecondary, fontSize: '8px', lineHeight: 1.6 }}>
                  {isEN
                    ? 'MAC3-13215 budget (€210K) has been validated for 5 days without workspace creation. Recommend immediate provisioning to unblock consultant billing.'
                    : 'Le budget MAC3-13215 (210K€) est validé depuis 5 jours sans création d\'espace. Provisionnement recommandé immédiatement.'}
                </div>
              </div>
            </div>
          </div>

          {/* Role visibility */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '8px' }}>CROSS-ROLE VISIBILITY</div>
            {[
              { role: 'BA', desc: isEN ? 'Receives prompts in KRONOS inbox · uploads or requests date-change' : 'Reçoit les prompts dans KRONOS · dépose ou demande report', color: amber },
              { role: 'MOE', desc: isEN ? 'Receives project access for JIRA & folders' : 'Reçoit accès pour JIRA & dossiers', color: red },
              { role: 'PMO', desc: isEN ? 'Full read access — all KPIs & audit trail' : 'Accès lecture complet — KPIs & audit', color: cyan },
            ].map(r => (
              <div key={r.role} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '5px' }}>
                <div style={{ width: '20px', height: '20px', borderRadius: '5px', background: `${r.color}12`, border: `1px solid ${r.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ color: r.color, fontSize: '7px', fontWeight: 800 }}>{r.role}</span>
                </div>
                <span style={{ color: textSecondary, fontSize: '8px' }}>{r.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Prompt Preview Modal ─── */}
      {promptPreview && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          onClick={() => setPromptPreview(null)}
        >
          <div
            style={{ background: cardBg, border: `1.5px solid ${cyan}35`, borderRadius: '16px', width: '100%', maxWidth: '540px', overflow: 'hidden', boxShadow: `0 0 60px ${cyan}18, 0 30px 80px rgba(0,0,0,0.5)` }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 18px', background: isDark ? `${cyan}06` : '#f0fdff', borderBottom: `1px solid ${cyan}18`, display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: `${cyan}14`, border: `1px solid ${cyan}28`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MessageSquare size={16} style={{ color: cyan }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 800 }}>{isEN ? 'Delivery Prompt Preview' : 'Aperçu du Prompt de Livraison'}</div>
                <div style={{ color: textSecondary, fontSize: '9px' }}>
                  {promptPreview.ref} · {promptPreview.sfLabel} → {promptPreview.consultantName}
                </div>
              </div>
              <button onClick={() => setPromptPreview(null)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer' }}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: '16px 18px' }}>
              <div style={{ background: cardBgAlt, border: `1px solid ${border}`, borderRadius: '10px', padding: '14px', marginBottom: '14px', maxHeight: '280px', overflowY: 'auto' }}>
                <pre style={{ color: textPrimary, fontSize: '10px', lineHeight: 1.75, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>
                  {buildPromptMessage(promptPreview)}
                </pre>
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button onClick={() => setPromptPreview(null)} style={{ padding: '7px 14px', borderRadius: '8px', background: 'transparent', border: `1px solid ${border}`, color: textSecondary, fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                  {isEN ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  onClick={() => handleSendPrompt(promptPreview)}
                  style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 18px', borderRadius: '8px', background: `${cyan}14`, border: `1px solid ${cyan}30`, color: cyan, fontSize: '10px', fontWeight: 800, cursor: 'pointer' }}
                >
                  <Send size={12} /> {isEN ? 'Send to Consultant' : 'Envoyer au consultant'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
