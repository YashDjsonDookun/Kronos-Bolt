import { useState, useEffect, useCallback } from 'react';
import { Users, ArrowLeft, CheckCircle2, Clock, Cpu, Zap, AlertCircle, UserPlus, GitBranch, FolderPlus, FolderOpen, ExternalLink, Send, ChevronDown, Link2, TrendingUp, Shield, RefreshCw, CreditCard as Edit3, X, Check, Bell, BarChart3, Bot, Radio, ArrowRight, UserCheck, Search, Trash2, AlertTriangle, Eye, Inbox, ThumbsUp, ThumbsDown, Calendar, ChevronUp, Sparkles } from 'lucide-react';
import { Theme, Language, Page, SLAStatus, BAPerimeter, MOEPerimeter, BA_PERIMETERS, MOE_PERIMETERS, ConsultantProfile } from '../types';
import { useWorkspace, AssignedConsultant, DeliveryPrompt } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

interface Props {
  theme: Theme;
  language: Language;
  setCurrentPage: (page: Page, filter?: SLAStatus) => void;
}

interface FolderNotification {
  ref: string;
  subId: string;
  subLabel: string;
  folderUrl: string;
  notifiedAt: string;
  acknowledged: boolean;
  powerBiSubmitted: boolean;
  powerBiLink: string;
}

const SUBFOLDER_STRUCTURE = [
  { id: 'cadrage', label: 'Cadrage', labelFR: 'Cadrage', color: '#00e5ff' },
  { id: 'specifications', label: 'SFD', labelFR: 'SFD', color: '#0891b2' },
  { id: 'test-unitaire', label: 'Test Unitaire', labelFR: 'Test Unitaire', color: '#10b981' },
  { id: 'uat', label: 'UAT', labelFR: 'UAT', color: '#f59e0b' },
  { id: 'test-non-regression', label: 'TNR', labelFR: 'TNR', color: '#ef4444' },
  { id: 'pv-de-recette', label: 'PV de Recette', labelFR: 'PV de Recette', color: '#10b981' },
  { id: 'std', label: 'STD', labelFR: 'STD', color: '#0891b2' },
  { id: 'mep', label: 'MEP', labelFR: 'MEP', color: '#ef4444' },
];

export default function LeadWorkspacePage({ theme, language, setCurrentPage }: Props) {
  const isFR = language === 'FR';
  const isDark = theme === 'dark';
  const { projects, createSharePoint, assignBA, assignMOE, createSubfolder, submitDeliverable, deliveryPrompts, sendDeliveryPrompt, decideDateChange } = useWorkspace();
  const { user } = useAuth();
  const { consultants, getMOEsByPerimeter, addConsultant } = useAuth();

  const [animPhase, setAnimPhase] = useState(0);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [creatingWS, setCreatingWS] = useState<string | null>(null);
  const [selectedPerimeter, setSelectedPerimeter] = useState<BAPerimeter>('INTERNATIONAL BA');
  const [selectedMOEPerimeter, setSelectedMOEPerimeter] = useState<Record<string, MOEPerimeter>>({});
  const [pickedBA, setPickedBA] = useState<Record<string, string>>({});
  const [pickedMOE, setPickedMOE] = useState<Record<string, string>>({});
  const [assigningBA, setAssigningBA] = useState<string | null>(null);
  const [assigningMOE, setAssigningMOE] = useState<string | null>(null);
  const [creatingFolder, setCreatingFolder] = useState<string | null>(null);
  const [editingBA, setEditingBA] = useState<string | null>(null);
  const [editingMOE, setEditingMOE] = useState<string | null>(null);
  const [spLinkInput, setSpLinkInput] = useState<Record<string, string>>({});
  const [spLinkPosting, setSpLinkPosting] = useState<string | null>(null);
  const [spLinkSuccess, setSpLinkSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'projects' | 'governance' | 'team' | 'agent'>('projects');

  // Team Registry state
  const [resourceSearch, setResourceSearch] = useState('');
  const [addForm, setAddForm] = useState({
    open: false,
    name: '', email: '', role: 'moe-consultant' as 'business-analyst' | 'moe-consultant',
    perimeter: '' as BAPerimeter | MOEPerimeter | '',
    saving: false, saved: false,
  });
  const [addedThisSession, setAddedThisSession] = useState<ConsultantProfile[]>([]);

  // ── KRONOS Delivery Agent state ──────────────────────────────────────────
  const SUBFOLDER_DUE_CFG = [
    { id: 'cadrage',             label: 'Cadrage',              color: '#00e5ff', dueDays: -2 },
    { id: 'specifications',      label: 'SFD / Spécifications', color: '#0891b2', dueDays: 1  },
    { id: 'test-unitaire',       label: 'Test Unitaire',        color: '#10b981', dueDays: 3  },
    { id: 'uat',                 label: 'UAT',                  color: '#f59e0b', dueDays: 5  },
    { id: 'test-non-regression', label: 'TNR',                  color: '#ef4444', dueDays: 7  },
    { id: 'pv-de-recette',       label: 'PV Recette',           color: '#10b981', dueDays: 10 },
  ];
  type AgentScanAction = {
    id: string; ref: string; sfId: string; sfLabel: string; sfColor: string;
    consultantId: string; consultantName: string; consultantEmail: string;
    urgency: 'overdue' | 'due-soon'; sending: boolean; sent: boolean;
  };
  const [agentActions, setAgentActions] = useState<AgentScanAction[]>([]);
  const [agentScanning, setAgentScanning] = useState(false);
  const [agentTab, setAgentTab] = useState<'actions' | 'inbox'>('actions');
  const [promptPreview, setPromptPreview] = useState<AgentScanAction | null>(null);
  const [promptEditedMsg, setPromptEditedMsg] = useState<string>('');
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const allRefs = Object.keys(projects);

  const runAgentScan = useCallback(() => {
    setAgentScanning(true);
    setTimeout(() => {
      const actions: AgentScanAction[] = [];
      allRefs.forEach(ref => {
        const p = projects[ref];
        if (!p.spCreated || !p.assignedBA) return;
        SUBFOLDER_DUE_CFG.forEach(sf => {
          const state = p.subfolders[sf.id];
          if (!state?.created || state.deliverableLink) return;
          const urgency = sf.dueDays <= 0 ? 'overdue' : sf.dueDays <= 5 ? 'due-soon' : null;
          if (!urgency) return;
          const alreadySent = deliveryPrompts.some(
            dp => dp.ref === ref && dp.sfId === sf.id && !['uploaded', 'closed'].includes(dp.status),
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
    }, 1400);
  }, [allRefs, projects, deliveryPrompts]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { runAgentScan(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setAgentActions(prev => prev.filter(a => !projects[a.ref]?.subfolders[a.sfId]?.deliverableLink));
  }, [projects]);

  const buildPromptMsg = (a: AgentScanAction) => {
    const pTitle = projects[a.ref]?.title ?? a.ref;
    const urgStr = a.urgency === 'overdue' ? (isFR ? 'est EN RETARD' : 'is OVERDUE') : (isFR ? 'arrive bientôt à échéance' : 'is due soon');
    const lead = user?.name ?? 'Project Lead';
    if (isFR) return `Bonjour ${a.consultantName.split(' ')[0]},\n\nRappel automatique KRONOS de la part de ${lead}.\n\nLe livrable "${a.sfLabel}" pour le projet ${a.ref} — ${pTitle} ${urgStr}.\n\nMerci de :\n1. Déposer le document dans le dossier SharePoint\n2. Soumettre le lien dans KRONOS\n\nVous pouvez aussi demander un report directement dans votre espace KRONOS.\n\nAgent Livraison KRONOS`;
    return `Hi ${a.consultantName.split(' ')[0]},\n\nThis is an automated reminder from KRONOS on behalf of ${lead}.\n\nThe deliverable "${a.sfLabel}" for project ${a.ref} — ${pTitle} ${urgStr}.\n\nPlease:\n1. Upload the document to the SharePoint folder\n2. Submit the SharePoint link in KRONOS\n\nAlternatively you can request a due-date change in your KRONOS workspace.\n\nKRONOS Delivery Agent`;
  };

  const handleSendPrompt = (action: AgentScanAction, customMsg?: string) => {
    setAgentActions(prev => prev.map(a => a.id === action.id ? { ...a, sending: true } : a));
    setTimeout(() => {
      sendDeliveryPrompt({
        ref: action.ref, sfId: action.sfId, sfLabel: action.sfLabel,
        toConsultantId: action.consultantId, toConsultantName: action.consultantName,
        toConsultantEmail: action.consultantEmail,
        fromLeadName: user?.name ?? 'Project Lead',
        urgency: action.urgency, message: customMsg ?? buildPromptMsg(action),
      });
      setAgentActions(prev => prev.map(a => a.id === action.id ? { ...a, sending: false, sent: true } : a));
      setPromptPreview(null);
    }, 1100);
  };

  const handleSendAll = () => {
    agentActions.filter(a => !a.sent && !a.sending).forEach((a, i) => setTimeout(() => handleSendPrompt(a), i * 600));
  };

  const handleDecide = (promptId: string, approve: boolean) => {
    setDecidingId(promptId);
    setTimeout(() => { decideDateChange(promptId, approve); setDecidingId(null); }, 800);
  };

  const pendingActions = agentActions.filter(a => !a.sent);
  const dateChangeRequests = deliveryPrompts.filter(dp => dp.status === 'date-change-requested');
  const sentPrompts = deliveryPrompts.filter(dp => !['uploaded', 'closed'].includes(dp.status));
  // ── end agent state ──────────────────────────────────────────────────────

  // Folder notifications from KRONOS agent
  const [folderNotifications, setFolderNotifications] = useState<FolderNotification[]>([]);
  const [powerBiInput, setPowerBiInput] = useState<Record<string, string>>({});
  const [powerBiPosting, setPowerBiPosting] = useState<string | null>(null);

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 100);
    const t2 = setTimeout(() => setAnimPhase(2), 250);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#0d1525]/90' : 'bg-white';
  const cardBorder = isDark ? 'border-white/[0.06]' : 'border-slate-200';
  const sectionBg = isDark ? 'bg-[#080c14]' : 'bg-slate-50';
  const green = '#10b981';
  const amber = '#f59e0b';
  const cyan = '#00e5ff';
  const red = '#ef4444';

  const refs = Object.keys(projects);
  const activeProjects = refs.filter(r => projects[r].spCreated);
  const pendingSetup = refs.filter(r => !projects[r].spCreated);
  const totalFolders = refs.reduce((sum, r) => sum + Object.values(projects[r].subfolders).filter(s => s.created).length, 0);
  const totalDeliverables = refs.reduce((sum, r) => sum + Object.values(projects[r].subfolders).filter(s => s.deliverableLink).length, 0);
  const totalJira = refs.reduce((sum, r) => sum + projects[r].jiraTickets.length, 0);

  const baConsultants = consultants.filter(c => c.role === 'business-analyst' && c.perimeter === selectedPerimeter);
  const getMOEList = (ref: string) => {
    const peri = selectedMOEPerimeter[ref];
    return peri ? getMOEsByPerimeter(peri) : [];
  };

  const pendingNotifications = folderNotifications.filter(n => !n.acknowledged);

  const handleCreateWS = (ref: string) => {
    if (creatingWS) return;
    setCreatingWS(ref);
    setTimeout(() => { createSharePoint(ref); setCreatingWS(null); }, 1200);
  };

  const handleAssignBA = (ref: string) => {
    const cid = pickedBA[ref];
    if (!cid || assigningBA) return;
    const found = consultants.find(c => c.id === cid);
    if (!found) return;
    setAssigningBA(ref);
    const consultant: AssignedConsultant = {
      id: found.id, name: found.name, email: found.email,
      avatar: found.avatar, perimeter: found.perimeter,
      assignedAt: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    setTimeout(() => { assignBA(ref, consultant); setAssigningBA(null); setEditingBA(null); }, 900);
  };

  const handleAssignMOE = (ref: string) => {
    const cid = pickedMOE[ref];
    if (!cid || assigningMOE) return;
    const moeList = getMOEList(ref);
    const found = moeList.find(c => c.id === cid);
    if (!found) return;
    setAssigningMOE(ref);
    const consultant: AssignedConsultant = {
      id: found.id, name: found.name, email: found.email,
      avatar: found.avatar, perimeter: found.perimeter,
      assignedAt: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    setTimeout(() => { assignMOE(ref, consultant); setAssigningMOE(null); setEditingMOE(null); }, 900);
  };

  const handleCreateFolder = (ref: string, subId: string, subLabel: string) => {
    if (creatingFolder) return;
    setCreatingFolder(subId);
    setTimeout(() => {
      createSubfolder(ref, subId, subLabel);
      setCreatingFolder(null);
      // KRONOS agent notifies project lead after folder is provisioned
      const folderUrl = `${projects[ref]?.rootUrl}/${subId}`;
      const notif: FolderNotification = {
        ref, subId, subLabel, folderUrl,
        notifiedAt: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
        acknowledged: false,
        powerBiSubmitted: false,
        powerBiLink: '',
      };
      setFolderNotifications(prev => [notif, ...prev]);
    }, 600);
  };

  const handlePostSpLink = (ref: string, subId: string) => {
    const link = spLinkInput[`${ref}-${subId}`];
    if (!link || spLinkPosting) return;
    if (!link.startsWith('https://')) return;
    setSpLinkPosting(`${ref}-${subId}`);
    setTimeout(() => {
      submitDeliverable(ref, subId, link);
      setSpLinkPosting(null);
      setSpLinkSuccess(`${ref}-${subId}`);
      setTimeout(() => setSpLinkSuccess(null), 2000);
    }, 800);
  };

  const handleAcknowledgeNotification = (ref: string, subId: string) => {
    setFolderNotifications(prev => prev.map(n =>
      n.ref === ref && n.subId === subId ? { ...n, acknowledged: true } : n
    ));
  };

  const handlePowerBiSubmit = (ref: string, subId: string) => {
    const key = `${ref}-${subId}`;
    const link = powerBiInput[key];
    if (!link || powerBiPosting) return;
    setPowerBiPosting(key);
    setTimeout(() => {
      submitDeliverable(ref, subId, link);
      setFolderNotifications(prev => prev.map(n =>
        n.ref === ref && n.subId === subId ? { ...n, powerBiSubmitted: true, powerBiLink: link, acknowledged: true } : n
      ));
      setPowerBiPosting(null);
    }, 900);
  };

  const handleAddResource = () => {
    if (!addForm.name.trim() || !addForm.email.trim() || !addForm.perimeter) return;
    setAddForm(f => ({ ...f, saving: true }));
    setTimeout(() => {
      const initials = addForm.name.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
      const newConsultant: ConsultantProfile = {
        id: `new-${Date.now()}`,
        name: addForm.name.trim(),
        email: addForm.email.trim().toLowerCase(),
        role: addForm.role,
        perimeter: addForm.perimeter as BAPerimeter | MOEPerimeter,
        avatar: initials,
      };
      addConsultant(newConsultant);
      setAddedThisSession(prev => [...prev, newConsultant]);
      setAddForm({ open: false, name: '', email: '', role: 'moe-consultant', perimeter: '', saving: false, saved: true });
      setTimeout(() => setAddForm(f => ({ ...f, saved: false })), 3000);
    }, 800);
  };

  const kpis = [
    { label: isFR ? 'Projets Actifs' : 'Active Projects', value: activeProjects.length, color: green, icon: TrendingUp },
    { label: isFR ? 'En Attente' : 'Pending Setup', value: pendingSetup.length, color: amber, icon: Clock },
    { label: isFR ? 'BA Assignes' : 'BA Assigned', value: refs.filter(r => projects[r].assignedBA).length, color: amber, icon: UserPlus },
    { label: isFR ? 'MOE Assignes' : 'MOE Assigned', value: refs.filter(r => projects[r].assignedMOE).length, color: red, icon: GitBranch },
    { label: isFR ? 'Dossiers' : 'Folders', value: `${totalFolders}/${refs.length * 8}`, color: cyan, icon: FolderOpen },
    { label: isFR ? 'Livrables' : 'Deliverables', value: totalDeliverables, color: green, icon: CheckCircle2 },
    { label: 'JIRA', value: totalJira, color: red, icon: GitBranch },
  ];

  const aiRecommendations = [];
  if (pendingSetup.length > 0) {
    aiRecommendations.push({
      severity: 'warning' as const,
      text: isFR
        ? `${pendingSetup.length} projet(s) valide(s) n'ont pas encore d'espace SharePoint. Creez les espaces pour debloquer les assignations.`
        : `${pendingSetup.length} validated project(s) still lack SharePoint workspaces. Create workspaces to unlock team assignments.`,
    });
  }
  const unassignedBA = refs.filter(r => projects[r].spCreated && !projects[r].assignedBA);
  if (unassignedBA.length > 0) {
    aiRecommendations.push({
      severity: 'critical' as const,
      text: isFR
        ? `${unassignedBA.length} projet(s) actif(s) sans Business Analyst. Risque de retard sur la documentation.`
        : `${unassignedBA.length} active project(s) missing a Business Analyst. Documentation delivery at risk.`,
    });
  }
  const lowFolderProjects = refs.filter(r => projects[r].spCreated && Object.values(projects[r].subfolders).filter(s => s.created).length < 4);
  if (lowFolderProjects.length > 0) {
    aiRecommendations.push({
      severity: 'info' as const,
      text: isFR
        ? `${lowFolderProjects.length} projet(s) ont moins de 50% de structure de dossiers completee. Recommandation: prioriser la creation de dossiers Cadrage et SFD.`
        : `${lowFolderProjects.length} project(s) have less than 50% folder structure complete. Recommendation: prioritize Cadrage and SFD folder creation.`,
    });
  }

  return (
    <div className={`min-h-screen ${sectionBg}`} style={{ paddingTop: 64 }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {/* Breadcrumb */}
        <div className={`flex items-center gap-3 mb-2 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <button onClick={() => setCurrentPage('mac3')} className={`flex items-center gap-1.5 text-xs font-medium ${textSecondary} hover:text-[#00e5ff] transition-colors`}>
            <ArrowLeft className="w-3.5 h-3.5" />
            MAC3
          </button>
          <span className={textSecondary}>/</span>
          <span className="text-xs font-bold" style={{ color: green }}>
            {isFR ? 'Espace Leadership' : 'Leadership Workspace'}
          </span>
        </div>

        {/* Header */}
        <div className={`flex items-start justify-between mb-6 transition-all duration-500 delay-100 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${green}15`, border: `1px solid ${green}25` }}>
              <Users className="w-5 h-5" style={{ color: green }} />
            </div>
            <div>
              <h1 className={`text-xl font-bold ${textPrimary}`}>
                {isFR ? 'Espace Leadership Projet' : 'Project Leadership Workspace'}
              </h1>
              <p className={`text-xs ${textSecondary}`}>
                {isFR ? 'Coordination, assignation equipe, provisionnement SharePoint, gouvernance' : 'Coordination, team assignment, SharePoint provisioning, governance'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {pendingNotifications.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 20, background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.2)' }}>
                <Bell style={{ width: 12, height: 12, color: cyan }} />
                <span style={{ color: cyan, fontSize: 11, fontWeight: 700 }}>{pendingNotifications.length} {isFR ? 'dossiers prets' : 'folders ready'}</span>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: cyan, boxShadow: `0 0 6px ${cyan}` }} />
              </div>
            )}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              <Shield className="w-3 h-3" />
              {isFR ? '4 Agents Actifs' : '4 Active Agents'}
            </div>
          </div>
        </div>

        {/* KPI Bar */}
        <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4 mb-6 transition-all duration-500 delay-200 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {kpis.map((k, i) => (
              <div key={i} className={`flex items-center gap-2 p-2.5 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                <k.icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: k.color }} />
                <div>
                  <div className={`text-sm font-bold ${textPrimary}`}>{k.value}</div>
                  <div className={`text-[9px] ${textSecondary} leading-tight`}>{k.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* KRONOS Folder Notifications */}
        {folderNotifications.length > 0 && (
          <div className={`mb-6 transition-all duration-500 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot style={{ width: 14, height: 14, color: cyan }} />
              </div>
              <div>
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Notifications KRONOS — Dossiers Provisionnés' : 'KRONOS Notifications — Provisioned Folders'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                  <Radio style={{ width: 9, height: 9, color: cyan }} />
                  <span style={{ color: cyan, fontSize: 9, fontWeight: 700 }}>
                    {isFR ? 'L\'agent a créé des dossiers — action requise' : 'Agent provisioned folders — your action required'}
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {folderNotifications.map(notif => {
                const pbKey = `${notif.ref}-${notif.subId}`;
                const isPosting = powerBiPosting === pbKey;
                const sf = SUBFOLDER_STRUCTURE.find(s => s.id === notif.subId);
                const accentColor = sf?.color ?? cyan;
                return (
                  <div key={pbKey} style={{
                    background: isDark ? '#0a0f1a' : '#fff',
                    border: `1px solid ${notif.powerBiSubmitted ? green + '40' : notif.acknowledged ? 'rgba(255,255,255,0.06)' : accentColor + '35'}`,
                    borderRadius: 14,
                    overflow: 'hidden',
                    opacity: notif.powerBiSubmitted ? 0.75 : 1,
                    transition: 'all 0.3s ease',
                  }}>
                    {/* Notification header */}
                    <div style={{ background: notif.powerBiSubmitted ? `${green}08` : `${accentColor}08`, borderBottom: `1px solid ${notif.powerBiSubmitted ? green + '20' : accentColor + '15'}`, padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 24, height: 24, borderRadius: 7, background: accentColor + '15', border: `1px solid ${accentColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {notif.powerBiSubmitted
                            ? <CheckCircle2 style={{ width: 12, height: 12, color: green }} />
                            : <Bell style={{ width: 12, height: 12, color: accentColor }} />}
                        </div>
                        <div>
                          <span style={{ color: isDark ? '#f0f9ff' : '#0f172a', fontSize: 12, fontWeight: 700 }}>
                            {isFR ? 'Dossier prêt:' : 'Folder ready:'} <span style={{ color: accentColor }}>{notif.subLabel}</span>
                            <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontWeight: 400, marginLeft: 6, fontSize: 11 }}>— {notif.ref}</span>
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 9 }}>{notif.notifiedAt}</span>
                        {notif.powerBiSubmitted && (
                          <span style={{ color: green, fontSize: 9, fontWeight: 700, padding: '2px 8px', background: green + '10', border: `1px solid ${green}20`, borderRadius: 20 }}>
                            POWERBI SYNCED
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {/* Agent message */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ width: 20, height: 20, borderRadius: 6, background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                          <Bot style={{ width: 10, height: 10, color: cyan }} />
                        </div>
                        <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: 11, lineHeight: 1.5, margin: 0 }}>
                          {isFR
                            ? `L'agent KRONOS a provisionné le dossier SharePoint "${notif.subLabel}" pour le projet ${notif.ref}. Le dossier est opérationnel. Vous pouvez maintenant soumettre le lien du livrable pour l'alimenter dans PowerBI.`
                            : `KRONOS agent provisioned the SharePoint folder "${notif.subLabel}" for project ${notif.ref}. The folder is live. You can now submit the deliverable link to feed it into the PowerBI deliverables pipeline.`}
                        </p>
                      </div>

                      {/* Folder URL */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`, borderRadius: 8 }}>
                        <ExternalLink style={{ width: 11, height: 11, color: accentColor, flexShrink: 0 }} />
                        <span style={{ color: accentColor, fontSize: 10, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{notif.folderUrl}</span>
                      </div>

                      {notif.powerBiSubmitted ? (
                        /* Submitted state */
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: green + '08', border: `1px solid ${green}20`, borderRadius: 8 }}>
                          <BarChart3 style={{ width: 13, height: 13, color: green, flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ color: green, fontSize: 10, fontWeight: 700 }}>{isFR ? 'Livrable soumis à PowerBI' : 'Deliverable submitted to PowerBI'}</div>
                            <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{notif.powerBiLink}</div>
                          </div>
                          <CheckCircle2 style={{ width: 14, height: 14, color: green, flexShrink: 0 }} />
                        </div>
                      ) : (
                        /* Submission form */
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
                            <BarChart3 style={{ width: 11, height: 11, color: '#a78bfa' }} />
                            <span style={{ color: '#a78bfa', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                              {isFR ? 'Soumettre à PowerBI — Action requise' : 'Submit to PowerBI — Your Action Required'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              value={powerBiInput[pbKey] || ''}
                              onChange={e => setPowerBiInput(prev => ({ ...prev, [pbKey]: e.target.value }))}
                              placeholder={isFR ? 'https://sharepoint.com/... lien livrable' : 'https://sharepoint.com/... deliverable link'}
                              style={{
                                flex: 1, background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                                border: `1px solid ${powerBiInput[pbKey]?.startsWith('https://') ? accentColor + '40' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                                borderRadius: 8, padding: '7px 10px', color: isDark ? '#e2e8f0' : '#1e293b',
                                fontSize: 10, outline: 'none', minWidth: 0,
                              }}
                            />
                            <button
                              onClick={() => handlePowerBiSubmit(notif.ref, notif.subId)}
                              disabled={!powerBiInput[pbKey]?.startsWith('https://') || isPosting}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 8,
                                background: powerBiInput[pbKey]?.startsWith('https://') ? accentColor + '15' : 'transparent',
                                border: `1px solid ${powerBiInput[pbKey]?.startsWith('https://') ? accentColor + '35' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                                color: powerBiInput[pbKey]?.startsWith('https://') ? accentColor : isDark ? '#64748b' : '#94a3b8',
                                fontSize: 10, fontWeight: 700, cursor: powerBiInput[pbKey]?.startsWith('https://') ? 'pointer' : 'default',
                                whiteSpace: 'nowrap', flexShrink: 0,
                              }}
                            >
                              {isPosting
                                ? <><RefreshCw style={{ width: 11, height: 11 }} className="animate-spin" />{isFR ? 'Envoi...' : 'Sending...'}</>
                                : <><Send style={{ width: 11, height: 11 }} />{isFR ? 'Envoyer à PowerBI' : 'Send to PowerBI'}</>}
                            </button>
                            {!notif.acknowledged && (
                              <button
                                onClick={() => handleAcknowledgeNotification(notif.ref, notif.subId)}
                                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 10px', borderRadius: 8, background: 'transparent', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: isDark ? '#64748b' : '#94a3b8', fontSize: 10, cursor: 'pointer' }}
                              >
                                <X style={{ width: 11, height: 11 }} />
                                {isFR ? 'Ignorer' : 'Dismiss'}
                              </button>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 5 }}>
                            <ArrowRight style={{ width: 9, height: 9, color: isDark ? '#475569' : '#94a3b8' }} />
                            <span style={{ color: isDark ? '#475569' : '#94a3b8', fontSize: 9 }}>
                              {isFR ? 'Le lien sera synchronisé automatiquement dans le tableau PowerBI livraisons MAC3' : 'Link will auto-sync into the MAC3 PowerBI deliverables dashboard'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* AI Recommendations */}
        {aiRecommendations.length > 0 && (
          <div className={`mb-6 transition-all duration-500 delay-200 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4" style={{ color: cyan }} />
              <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                {isFR ? 'Recommandations KRONOS' : 'KRONOS Recommendations'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {aiRecommendations.map((rec, i) => (
                <div key={i} className={`rounded-xl border p-4 ${cardBg} ${
                  rec.severity === 'critical' ? (isDark ? 'border-red-500/30' : 'border-red-200')
                  : rec.severity === 'warning' ? (isDark ? 'border-amber-500/30' : 'border-amber-200')
                  : (isDark ? 'border-cyan-500/20' : 'border-cyan-200')
                }`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      rec.severity === 'critical' ? 'bg-red-500' : rec.severity === 'warning' ? 'bg-amber-500' : 'bg-cyan-500'
                    }`} />
                    <span className={`text-[10px] font-bold uppercase ${
                      rec.severity === 'critical' ? 'text-red-400' : rec.severity === 'warning' ? 'text-amber-400' : 'text-cyan-400'
                    }`}>
                      {rec.severity === 'critical' ? (isFR ? 'Critique' : 'Critical') : rec.severity === 'warning' ? (isFR ? 'Attention' : 'Warning') : (isFR ? 'Info' : 'Info')}
                    </span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${textSecondary}`}>{rec.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className={`flex gap-2 mb-5 p-1 rounded-lg ${isDark ? 'bg-black/30' : 'bg-slate-100'}`}>
          {[
            { id: 'projects',   icon: FolderOpen,  labelEN: 'Projects & Assignment',    labelFR: 'Projets & Assignation',     badge: null },
            { id: 'governance', icon: Shield,       labelEN: 'Governance & Structure',   labelFR: 'Gouvernance & Structure',   badge: null },
            { id: 'team',       icon: Users,        labelEN: `Team Registry (${consultants.length})`, labelFR: `Registre Équipe (${consultants.length})`, badge: addedThisSession.length > 0 ? `+${addedThisSession.length}` : null },
            { id: 'agent',      icon: Bot,          labelEN: 'Delivery Agent',           labelFR: 'Agent Livraison',           badge: (pendingActions.length + dateChangeRequests.length) || null },
          ].map(tab => {
            const isActive = activeTab === tab.id;
            const isAgent = tab.id === 'agent';
            const activeBg = isAgent ? 'rgba(0,229,255,0.12)' : 'rgba(16,185,129,0.15)';
            const activeBorder = isAgent ? 'rgba(0,229,255,0.28)' : 'rgba(16,185,129,0.25)';
            const activeColor = isAgent ? cyan : green;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all duration-200"
                style={isActive ? { background: activeBg, border: `1px solid ${activeBorder}`, color: activeColor } : { border: '1px solid transparent', color: isDark ? '#64748b' : '#94a3b8' }}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {isFR ? tab.labelFR : tab.labelEN}
                {tab.badge !== null && (
                  <span style={{ background: isAgent ? (dateChangeRequests.length > 0 ? amber : cyan) : green, color: isAgent ? '#000' : '#000', fontSize: '8px', fontWeight: 800, borderRadius: '10px', padding: '1px 5px', marginLeft: '2px' }}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <div className="space-y-4">
            {refs.map(ref => {
              const p = projects[ref];
              const isExpanded = expandedProject === ref;
              const isCreating = creatingWS === ref;
              const subCount = Object.values(p.subfolders).filter(s => s.created).length;
              const delivCount = Object.values(p.subfolders).filter(s => s.deliverableLink).length;
              const jiraCount = p.jiraTickets.length;
              const statusColor = p.spCreated ? green : amber;
              const moeList = getMOEList(ref);
              const currentMOEPeri = selectedMOEPerimeter[ref];
              const progress = subCount / 8;

              return (
                <div key={ref} className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden transition-all duration-300`}
                  style={{ borderLeft: `3px solid ${statusColor}` }}>

                  {/* Project Header */}
                  <button className="w-full text-left p-4 flex items-center gap-4"
                    onClick={() => setExpandedProject(isExpanded ? null : ref)}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${statusColor}12`, border: `1px solid ${statusColor}20` }}>
                      {p.spCreated ? <CheckCircle2 className="w-5 h-5" style={{ color: green }} /> : <Clock className="w-5 h-5" style={{ color: amber }} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-bold" style={{ color: statusColor }}>{ref}</span>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                          style={{ color: statusColor, background: `${statusColor}12` }}>
                          {p.spCreated ? (isFR ? 'ACTIF' : 'ACTIVE') : (isFR ? 'EN ATTENTE' : 'PENDING')}
                        </span>
                        <span className={`text-[10px] ${textSecondary} ml-auto`}>{p.client} — {p.perimeter}</span>
                      </div>
                      <div className={`text-sm font-semibold ${textPrimary} truncate`}>{p.title}</div>
                      <div className="flex items-center gap-4 mt-1.5">
                        <span className={`text-[10px] ${textSecondary}`}>{isFR ? 'Budget:' : 'Budget:'} <span style={{ color: green }} className="font-semibold">{p.budget}</span></span>
                        {p.assignedBA && <span className={`text-[10px] ${textSecondary}`}>BA: <span style={{ color: amber }} className="font-semibold">{p.assignedBA.name}</span></span>}
                        {p.assignedMOE && <span className={`text-[10px] ${textSecondary}`}>MOE: <span style={{ color: red }} className="font-semibold">{p.assignedMOE.name}</span></span>}
                      </div>
                      {p.spCreated && (
                        <div className="flex items-center gap-4 mt-1.5">
                          <div className="flex items-center gap-2 flex-1">
                            <div className={`h-1 rounded-full flex-1 max-w-40 overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                              <div className="h-full rounded-full transition-all" style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${green}, ${cyan})` }} />
                            </div>
                            <span className={`text-[9px] font-medium ${textSecondary}`}>{subCount}/8</span>
                          </div>
                          <span className={`text-[9px] ${textSecondary}`}>{delivCount} {isFR ? 'livrables' : 'deliverables'} — {jiraCount} JIRA</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {!p.spCreated && (
                        <button onClick={(e) => { e.stopPropagation(); handleCreateWS(ref); }}
                          disabled={!!creatingWS}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-bold transition-all hover:scale-105"
                          style={{ background: `${green}15`, border: `1px solid ${green}30`, color: green }}>
                          {isCreating ? <><Cpu className="w-3 h-3 animate-spin" /> {isFR ? 'Creation...' : 'Creating...'}</> : <><Zap className="w-3 h-3" /> {isFR ? 'Creer Espace' : 'Create Workspace'}</>}
                        </button>
                      )}
                      <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        style={{ color: statusColor }} />
                    </div>
                  </button>

                  {/* Expanded Active Project */}
                  {isExpanded && p.spCreated && (
                    <div className="px-5 pb-5" style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                      {/* SharePoint Root */}
                      <div className="mt-4 mb-5">
                        <div className="flex items-center gap-2 mb-2">
                          <FolderOpen className="w-3.5 h-3.5" style={{ color: green }} />
                          <span className={`text-[11px] font-bold ${textPrimary}`}>{isFR ? 'Espace SharePoint Racine' : 'SharePoint Root Workspace'}</span>
                        </div>
                        <div className={`flex items-center gap-2 px-3 py-2.5 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ border: `1px solid ${green}15` }}>
                          <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" style={{ color: cyan }} />
                          <span className="text-[10px] flex-1 truncate" style={{ color: cyan }}>{p.rootUrl}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Left: Team Assignment */}
                        <div>
                          <div className="flex items-center gap-1.5 mb-3">
                            <UserPlus className="w-3.5 h-3.5" style={{ color: amber }} />
                            <span className={`text-[11px] font-bold ${textPrimary}`}>{isFR ? 'Assignation Equipe' : 'Team Assignment'}</span>
                          </div>

                          {/* BA */}
                          <div className={`rounded-xl p-3 mb-3 ${isDark ? 'bg-amber-500/5' : 'bg-amber-50/50'}`} style={{ border: `1px solid ${amber}20` }}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="text-[10px] font-bold" style={{ color: amber }}>{isFR ? 'ANALYSTE FONCTIONNEL' : 'BUSINESS ANALYST'}</div>
                              {p.assignedBA && (
                                <button onClick={() => setEditingBA(editingBA === ref ? null : ref)}
                                  className="flex items-center gap-1 text-[9px] font-medium transition-colors"
                                  style={{ color: editingBA === ref ? red : amber }}>
                                  {editingBA === ref ? <><X className="w-2.5 h-2.5" /> {isFR ? 'Annuler' : 'Cancel'}</> : <><Edit3 className="w-2.5 h-2.5" /> {isFR ? 'Modifier' : 'Edit'}</>}
                                </button>
                              )}
                            </div>

                            {(!p.assignedBA || editingBA === ref) ? (
                              <>
                                <div className="flex gap-1 flex-wrap mb-2">
                                  {BA_PERIMETERS.map(per => (
                                    <button key={per} onClick={() => setSelectedPerimeter(per)}
                                      className="text-[9px] px-2 py-0.5 rounded-md transition-all"
                                      style={{ background: selectedPerimeter === per ? `${amber}15` : 'transparent', border: `1px solid ${selectedPerimeter === per ? amber + '40' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, color: selectedPerimeter === per ? amber : undefined }}>
                                      {per}
                                    </button>
                                  ))}
                                </div>
                                <div className="space-y-1 mb-2 max-h-28 overflow-y-auto">
                                  {baConsultants.length === 0 && <div className={`text-[9px] ${textSecondary} py-2 text-center`}>{isFR ? 'Aucun BA dans ce perimetre' : 'No BA in this perimeter'}</div>}
                                  {baConsultants.map(c => (
                                    <button key={c.id} onClick={() => setPickedBA(prev => ({ ...prev, [ref]: c.id }))}
                                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-all"
                                      style={{ background: pickedBA[ref] === c.id ? `${amber}10` : 'transparent', border: `1px solid ${pickedBA[ref] === c.id ? amber : 'transparent'}` }}>
                                      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: `${amber}15` }}>
                                        <span className="text-[8px] font-bold" style={{ color: amber }}>{c.avatar}</span>
                                      </div>
                                      <span className={`text-[10px] font-medium ${textPrimary} flex-1 truncate`}>{c.name}</span>
                                      {pickedBA[ref] === c.id && <CheckCircle2 className="w-3 h-3 flex-shrink-0" style={{ color: amber }} />}
                                    </button>
                                  ))}
                                </div>
                                <button onClick={() => handleAssignBA(ref)} disabled={!pickedBA[ref] || assigningBA === ref}
                                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-bold transition-all w-full justify-center"
                                  style={{ background: pickedBA[ref] ? `${amber}15` : 'transparent', border: `1px solid ${pickedBA[ref] ? amber + '30' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, color: pickedBA[ref] ? amber : undefined, cursor: pickedBA[ref] ? 'pointer' : 'default' }}>
                                  {assigningBA === ref ? <><Cpu className="w-3 h-3 animate-spin" /> {isFR ? 'Assignation...' : 'Assigning...'}</> : <><Send className="w-3 h-3" /> {isFR ? 'Assigner BA' : 'Assign BA'}</>}
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${amber}15` }}>
                                  <span className="text-[9px] font-bold" style={{ color: amber }}>{p.assignedBA.avatar}</span>
                                </div>
                                <div className="flex-1">
                                  <div className="text-[10px] font-bold" style={{ color: amber }}>{p.assignedBA.name}</div>
                                  <div className={`text-[9px] ${textSecondary}`}>{p.assignedBA.perimeter} — {isFR ? 'Notifie' : 'Notified'} {p.assignedBA.assignedAt}</div>
                                </div>
                                <CheckCircle2 className="w-4 h-4" style={{ color: green }} />
                              </div>
                            )}
                          </div>

                          {/* MOE */}
                          <div className={`rounded-xl p-3 ${isDark ? 'bg-red-500/5' : 'bg-red-50/50'}`} style={{ border: `1px solid ${red}20` }}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="text-[10px] font-bold" style={{ color: red }}>{isFR ? 'CONSULTANT MOE' : 'MOE CONSULTANT'}</div>
                              {p.assignedMOE && (
                                <button onClick={() => setEditingMOE(editingMOE === ref ? null : ref)}
                                  className="flex items-center gap-1 text-[9px] font-medium transition-colors"
                                  style={{ color: editingMOE === ref ? red : '#ef4444' }}>
                                  {editingMOE === ref ? <><X className="w-2.5 h-2.5" /> {isFR ? 'Annuler' : 'Cancel'}</> : <><Edit3 className="w-2.5 h-2.5" /> {isFR ? 'Modifier' : 'Edit'}</>}
                                </button>
                              )}
                            </div>

                            {(!p.assignedMOE || editingMOE === ref) ? (
                              <>
                                {/* MOE perimeter selector */}
                                <div className="flex gap-1 flex-wrap mb-2">
                                  {MOE_PERIMETERS.map(per => (
                                    <button key={per}
                                      onClick={() => setSelectedMOEPerimeter(prev => ({ ...prev, [ref]: per }))}
                                      className="text-[9px] px-2 py-0.5 rounded-md transition-all"
                                      style={{
                                        background: currentMOEPeri === per ? `${red}15` : 'transparent',
                                        border: `1px solid ${currentMOEPeri === per ? red + '40' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
                                        color: currentMOEPeri === per ? red : undefined,
                                      }}>
                                      {per}
                                    </button>
                                  ))}
                                </div>
                                <div className="space-y-1 mb-2 max-h-28 overflow-y-auto">
                                  {!currentMOEPeri && <div className={`text-[9px] ${textSecondary} py-2 text-center`}>{isFR ? 'Selectionnez un perimetre MOE' : 'Select a MOE perimeter above'}</div>}
                                  {currentMOEPeri && moeList.length === 0 && <div className={`text-[9px] ${textSecondary} py-2 text-center`}>{isFR ? 'Aucun MOE dans ce perimetre' : 'No MOE in this perimeter'}</div>}
                                  {moeList.map(c => (
                                    <button key={c.id} onClick={() => setPickedMOE(prev => ({ ...prev, [ref]: c.id }))}
                                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-all"
                                      style={{ background: pickedMOE[ref] === c.id ? `${red}10` : 'transparent', border: `1px solid ${pickedMOE[ref] === c.id ? red : 'transparent'}` }}>
                                      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: `${red}15` }}>
                                        <span className="text-[8px] font-bold" style={{ color: red }}>{c.avatar}</span>
                                      </div>
                                      <span className={`text-[10px] font-medium ${textPrimary} flex-1 truncate`}>{c.name}</span>
                                      {pickedMOE[ref] === c.id && <CheckCircle2 className="w-3 h-3 flex-shrink-0" style={{ color: red }} />}
                                    </button>
                                  ))}
                                </div>
                                <button onClick={() => handleAssignMOE(ref)} disabled={!pickedMOE[ref] || assigningMOE === ref}
                                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-bold transition-all w-full justify-center"
                                  style={{ background: pickedMOE[ref] ? `${red}15` : 'transparent', border: `1px solid ${pickedMOE[ref] ? red + '30' : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, color: pickedMOE[ref] ? red : undefined, cursor: pickedMOE[ref] ? 'pointer' : 'default' }}>
                                  {assigningMOE === ref ? <><Cpu className="w-3 h-3 animate-spin" /> {isFR ? 'Assignation...' : 'Assigning...'}</> : <><Send className="w-3 h-3" /> {isFR ? 'Assigner MOE' : 'Assign MOE'}</>}
                                </button>
                              </>
                            ) : (
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${red}15` }}>
                                  <span className="text-[9px] font-bold" style={{ color: red }}>{p.assignedMOE.avatar}</span>
                                </div>
                                <div className="flex-1">
                                  <div className="text-[10px] font-bold" style={{ color: red }}>{p.assignedMOE.name}</div>
                                  <div className={`text-[9px] ${textSecondary}`}>{p.assignedMOE.perimeter} — {isFR ? 'Notifie' : 'Notified'} {p.assignedMOE.assignedAt}</div>
                                </div>
                                <CheckCircle2 className="w-4 h-4" style={{ color: green }} />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Folder Structure */}
                        <div>
                          <div className="flex items-center gap-1.5 mb-3">
                            <FolderPlus className="w-3.5 h-3.5" style={{ color: cyan }} />
                            <span className={`text-[11px] font-bold ${textPrimary}`}>{isFR ? 'Structure Projet Gouvernance' : 'Governance Folder Structure'}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {SUBFOLDER_STRUCTURE.map(sf => {
                              const exists = p.subfolders[sf.id]?.created;
                              const hasDeliv = p.subfolders[sf.id]?.deliverableLink;
                              const isCreatingThis = creatingFolder === sf.id;
                              const linkKey = `${ref}-${sf.id}`;
                              return (
                                <div key={sf.id}
                                  className={`px-2.5 py-2 rounded-lg transition-all ${isDark ? 'bg-black/15' : 'bg-slate-50'}`}
                                  style={{ border: `1px solid ${exists ? sf.color + '25' : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                                  <div className="flex items-center gap-2">
                                    {exists ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" style={{ color: hasDeliv ? green : sf.color }} />
                                    ) : (
                                      <button onClick={() => handleCreateFolder(ref, sf.id, sf.label)} disabled={!!creatingFolder} className="flex-shrink-0">
                                        {isCreatingThis
                                          ? <Cpu className="w-3.5 h-3.5 animate-spin" style={{ color: sf.color }} />
                                          : <FolderPlus className="w-3.5 h-3.5 cursor-pointer hover:scale-110 transition-transform" style={{ color: sf.color }} />}
                                      </button>
                                    )}
                                    <span className={`text-[10px] font-medium flex-1 truncate ${exists ? textPrimary : textSecondary}`}>
                                      {isFR ? sf.labelFR : sf.label}
                                    </span>
                                    {hasDeliv && <Link2 className="w-3 h-3 flex-shrink-0" style={{ color: green }} />}
                                  </div>
                                  {exists && !hasDeliv && (
                                    <div className="mt-1.5 flex items-center gap-1">
                                      <input
                                        value={spLinkInput[linkKey] || ''}
                                        onChange={e => setSpLinkInput(prev => ({ ...prev, [linkKey]: e.target.value }))}
                                        placeholder="https://..."
                                        className={`text-[8px] bg-transparent border rounded px-1.5 py-0.5 flex-1 outline-none ${textPrimary}`}
                                        style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', minWidth: 0 }}
                                      />
                                      <button
                                        onClick={() => handlePostSpLink(ref, sf.id)}
                                        disabled={!spLinkInput[linkKey]?.startsWith('https://') || spLinkPosting === linkKey}
                                        className="flex-shrink-0"
                                      >
                                        {spLinkSuccess === linkKey ? (
                                          <Check className="w-3 h-3" style={{ color: green }} />
                                        ) : spLinkPosting === linkKey ? (
                                          <RefreshCw className="w-3 h-3 animate-spin" style={{ color: cyan }} />
                                        ) : (
                                          <Send className="w-3 h-3 cursor-pointer" style={{ color: spLinkInput[linkKey]?.startsWith('https://') ? cyan : isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)' }} />
                                        )}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Progress */}
                          <div className={`mt-3 p-3 rounded-lg ${isDark ? 'bg-black/15' : 'bg-slate-50'}`} style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className={`text-[10px] font-semibold ${textSecondary}`}>{isFR ? 'Avancement Projet' : 'Project Progress'}</span>
                              <span className="text-[10px] font-bold" style={{ color: green }}>{subCount}/8</span>
                            </div>
                            <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${green}, ${cyan})` }} />
                            </div>
                            <div className="flex items-center gap-4 mt-2">
                              <span className={`text-[9px] ${textSecondary}`}>{delivCount} {isFR ? 'livrables soumis' : 'deliverables submitted'}</span>
                              <span className={`text-[9px] ${textSecondary}`}>{jiraCount} {isFR ? 'tickets JIRA' : 'JIRA tickets'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Agent Log */}
                      {p.agentEvents.length > 0 && (
                        <div className="mt-4">
                          <div className="flex items-center gap-1.5 mb-2">
                            <Cpu className="w-3.5 h-3.5" style={{ color: cyan }} />
                            <span className={`text-[11px] font-bold ${textPrimary}`}>{isFR ? 'Journal KRONOS' : 'KRONOS Activity Log'}</span>
                          </div>
                          <div className={`rounded-lg p-2.5 space-y-1.5 max-h-32 overflow-y-auto ${isDark ? 'bg-black/15' : 'bg-slate-50'}`} style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                            {p.agentEvents.slice(0, 8).map(e => (
                              <div key={e.id} className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: e.color }} />
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color: e.color, background: `${e.color}10` }}>
                                  {e.role === 'orchestrator' ? 'KRONOS' : e.role === 'moa-lead' ? 'Lead' : e.role === 'business-analyst' ? 'BA' : 'MOE'}
                                </span>
                                <span className={`text-[9px] ${textSecondary} flex-1 truncate`}>{e.action} — {e.detail}</span>
                                <span className={`text-[8px] ${textSecondary}`}>{e.ts}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pending project */}
                  {isExpanded && !p.spCreated && (
                    <div className="px-5 pb-5" style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                      <div className={`mt-3 flex items-start gap-3 p-4 rounded-xl ${isDark ? 'bg-amber-500/5' : 'bg-amber-50'}`} style={{ border: `1px solid ${amber}20` }}>
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: amber }} />
                        <div>
                          <div className="text-[11px] font-bold mb-1" style={{ color: amber }}>
                            {isFR ? 'Devis valide — En attente de provisionnement' : 'Devis validated — Awaiting workspace provisioning'}
                          </div>
                          <div className={`text-[10px] ${textSecondary} leading-relaxed`}>
                            {isFR
                              ? `Le devis ${ref} (${p.budget}) est valide depuis ${p.acknowledgedAt}. Creez l'espace SharePoint pour debloquer l'assignation des consultants et la creation des dossiers.`
                              : `Devis ${ref} (${p.budget}) has been validated since ${p.acknowledgedAt}. Create the SharePoint workspace to unlock consultant assignment and folder creation.`}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Governance Tab */}
        {activeTab === 'governance' && (
          <div className="space-y-4">
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <FolderPlus className="w-4 h-4" style={{ color: cyan }} />
                <span className={`text-sm font-bold ${textPrimary}`}>{isFR ? 'Structure Standard des Dossiers' : 'Standard Folder Structure Template'}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {SUBFOLDER_STRUCTURE.map((sf, i) => (
                  <div key={sf.id} className={`p-3 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ border: `1px solid ${sf.color}20` }}>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: `${sf.color}15` }}>
                        <span className="text-[9px] font-bold" style={{ color: sf.color }}>{i + 1}</span>
                      </div>
                      <span className={`text-[11px] font-semibold ${textPrimary}`}>{isFR ? sf.labelFR : sf.label}</span>
                    </div>
                    <div className={`text-[9px] ${textSecondary}`}>
                      {sf.id === 'cadrage' ? (isFR ? 'Document de cadrage initial' : 'Initial scoping document')
                        : sf.id === 'specifications' ? (isFR ? 'Specifications fonctionnelles' : 'Functional specifications')
                        : sf.id === 'test-unitaire' ? (isFR ? 'Tests unitaires & rapports' : 'Unit tests & reports')
                        : sf.id === 'uat' ? (isFR ? 'Tests d\'acceptation utilisateur' : 'User acceptance testing')
                        : sf.id === 'test-non-regression' ? (isFR ? 'Tests de non-regression' : 'Non-regression testing')
                        : sf.id === 'pv-de-recette' ? (isFR ? 'Proces-verbal de recette' : 'Acceptance report')
                        : sf.id === 'std' ? (isFR ? 'Specifications techniques' : 'Technical specifications')
                        : (isFR ? 'Mise en production' : 'Production deployment')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4 h-4" style={{ color: green }} />
                <span className={`text-sm font-bold ${textPrimary}`}>{isFR ? 'Vue d\'Ensemble Gouvernance' : 'Governance Overview'}</span>
              </div>
              <div className="space-y-2">
                {refs.map(ref => {
                  const p = projects[ref];
                  const subCount = Object.values(p.subfolders).filter(s => s.created).length;
                  const delivCount = Object.values(p.subfolders).filter(s => s.deliverableLink).length;
                  const progress = subCount / 8;
                  return (
                    <div key={ref} className={`flex items-center gap-4 p-3 rounded-lg ${isDark ? 'bg-black/15' : 'bg-slate-50'}`}>
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.spCreated ? green : amber }} />
                      <span className="text-[10px] font-bold w-24 flex-shrink-0" style={{ color: p.spCreated ? green : amber }}>{ref}</span>
                      <span className={`text-[10px] ${textPrimary} flex-1 truncate font-medium`}>{p.title}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={`text-[9px] ${textSecondary} w-8 text-right`}>{subCount}/8</span>
                        <div className={`h-1.5 w-20 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                          <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${green}, ${cyan})` }} />
                        </div>
                      </div>
                      <span className={`text-[9px] ${textSecondary} w-16 text-right`}>{delivCount} {isFR ? 'livrables' : 'deliverables'}</span>
                      <span className={`text-[9px] ${textSecondary} w-12 text-right`}>{p.jiraTickets.length} JIRA</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {/* ─── TEAM REGISTRY TAB ─── */}
        {activeTab === 'team' && (
          <div className="space-y-4">

            {/* Header row */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <UserCheck className="w-4 h-4" style={{ color: green }} />
                    <span className={`text-sm font-bold ${textPrimary}`}>
                      {isFR ? 'Registre des Ressources — Onboarding Nouveau Consultant' : 'Team Resource Registry — New Consultant Onboarding'}
                    </span>
                  </div>
                  <p className={`text-xs ${textSecondary}`}>
                    {isFR
                      ? 'Ajoutez un nouveau consultant — il apparaîtra immédiatement dans les listes d\'assignation des projets.'
                      : 'Add a new consultant — they will immediately appear in project assignment dropdowns and workspace filters.'}
                  </p>
                </div>
                <button
                  onClick={() => setAddForm(f => ({ ...f, open: !f.open, saved: false }))}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all hover:scale-105"
                  style={{ background: `${green}15`, border: `1px solid ${green}30`, color: green }}
                >
                  {addForm.open ? <><X className="w-3.5 h-3.5" /> {isFR ? 'Annuler' : 'Cancel'}</> : <><UserPlus className="w-3.5 h-3.5" /> {isFR ? 'Ajouter Ressource' : 'Add Resource'}</>}
                </button>
              </div>

              {addForm.saved && (
                <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: `${green}10`, border: `1px solid ${green}25` }}>
                  <CheckCircle2 className="w-4 h-4" style={{ color: green }} />
                  <span className="text-xs font-semibold" style={{ color: green }}>
                    {isFR ? 'Ressource ajoutée avec succès — visible dans tous les modules d\'assignation.' : 'Resource added successfully — now visible in all assignment panels.'}
                  </span>
                </div>
              )}

              {/* Add Resource Form */}
              {addForm.open && (
                <div className="mt-4 p-4 rounded-xl" style={{ background: isDark ? 'rgba(16,185,129,0.04)' : '#f0fdf4', border: `1px solid ${green}20` }}>
                  <div className="text-xs font-bold mb-4" style={{ color: green }}>
                    {isFR ? 'Nouveau Consultant — Informations' : 'New Consultant — Details'}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* Full Name */}
                    <div>
                      <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${textSecondary}`}>
                        {isFR ? 'Nom complet *' : 'Full Name *'}
                      </label>
                      <input
                        value={addForm.name}
                        onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                        placeholder={isFR ? 'Prénom Nom' : 'First Last'}
                        className={`w-full px-3 py-2 rounded-lg text-xs outline-none ${textPrimary}`}
                        style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${addForm.name ? green + '40' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}` }}
                      />
                    </div>
                    {/* Email */}
                    <div>
                      <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${textSecondary}`}>
                        {isFR ? 'Email Accenture *' : 'Accenture Email *'}
                      </label>
                      <input
                        value={addForm.email}
                        onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="prenom.nom@accenture.com"
                        type="email"
                        className={`w-full px-3 py-2 rounded-lg text-xs outline-none ${textPrimary}`}
                        style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${addForm.email.includes('@') ? green + '40' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}` }}
                      />
                    </div>
                  </div>

                  {/* Role selector */}
                  <div className="mb-4">
                    <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-2 ${textSecondary}`}>
                      {isFR ? 'Rôle *' : 'Role *'}
                    </label>
                    <div className="flex gap-3">
                      {([
                        { id: 'moe-consultant', labelEN: 'MOE Consultant', labelFR: 'Consultant MOE', color: red },
                        { id: 'business-analyst', labelEN: 'Business Analyst', labelFR: 'Analyste Fonctionnel', color: amber },
                      ] as const).map(r => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setAddForm(f => ({ ...f, role: r.id, perimeter: '' }))}
                          className="flex-1 py-2.5 rounded-lg text-xs font-bold transition-all"
                          style={{ border: `1.5px solid ${addForm.role === r.id ? r.color : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, background: addForm.role === r.id ? `${r.color}12` : 'transparent', color: addForm.role === r.id ? r.color : undefined }}
                        >
                          {isFR ? r.labelFR : r.labelEN}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Perimeter selector */}
                  <div className="mb-5">
                    <label className={`block text-[10px] font-semibold uppercase tracking-wider mb-2 ${textSecondary}`}>
                      {isFR ? 'Périmètre *' : 'Perimeter *'}
                    </label>
                    <div className="flex gap-1.5 flex-wrap">
                      {(addForm.role === 'moe-consultant' ? MOE_PERIMETERS : BA_PERIMETERS).map(p => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAddForm(f => ({ ...f, perimeter: p }))}
                          className="px-2.5 py-1 rounded-md text-[10px] font-semibold transition-all"
                          style={{
                            background: addForm.perimeter === p ? (addForm.role === 'moe-consultant' ? `${red}12` : `${amber}12`) : 'transparent',
                            border: `1px solid ${addForm.perimeter === p ? (addForm.role === 'moe-consultant' ? red : amber) + '50' : isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0'}`,
                            color: addForm.perimeter === p ? (addForm.role === 'moe-consultant' ? red : amber) : undefined,
                          }}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Preview + Submit */}
                  {addForm.name && addForm.email && addForm.perimeter && (
                    <div className="mb-4 p-3 rounded-lg" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                      <div className="text-[10px] font-bold mb-2" style={{ color: cyan }}>{isFR ? 'Aperçu — Accès workspace' : 'Preview — Workspace access'}</div>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: addForm.role === 'moe-consultant' ? `${red}15` : `${amber}15` }}>
                          <span className="text-xs font-bold" style={{ color: addForm.role === 'moe-consultant' ? red : amber }}>
                            {addForm.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className={`text-xs font-bold ${textPrimary}`}>{addForm.name}</div>
                          <div className={`text-[10px] ${textSecondary}`}>{addForm.email}</div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ color: addForm.role === 'moe-consultant' ? red : amber, background: addForm.role === 'moe-consultant' ? `${red}12` : `${amber}12` }}>
                              {addForm.role === 'moe-consultant' ? 'MOE' : 'BA'}
                            </span>
                            <span className={`text-[9px] ${textSecondary}`}>{addForm.perimeter}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[9px] font-semibold" style={{ color: green }}>{isFR ? 'Sera visible dans' : 'Will appear in'}</div>
                          <div className={`text-[9px] ${textSecondary}`}>{isFR ? 'Assignation projets' : 'Project assignment'}</div>
                          <div className={`text-[9px] ${textSecondary}`}>{isFR ? 'Workspace MOE' : 'MOE Workspace'}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleAddResource}
                    disabled={!addForm.name.trim() || !addForm.email.trim() || !addForm.perimeter || addForm.saving}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold transition-all"
                    style={{
                      background: (addForm.name && addForm.email && addForm.perimeter) ? `${green}18` : 'transparent',
                      border: `1px solid ${(addForm.name && addForm.email && addForm.perimeter) ? green + '40' : isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}`,
                      color: (addForm.name && addForm.email && addForm.perimeter) ? green : undefined,
                      cursor: (addForm.name && addForm.email && addForm.perimeter) ? 'pointer' : 'default',
                    }}
                  >
                    {addForm.saving
                      ? <><Cpu className="w-3.5 h-3.5 animate-spin" /> {isFR ? 'Enregistrement...' : 'Saving...'}</>
                      : <><UserCheck className="w-3.5 h-3.5" /> {isFR ? 'Ajouter au registre' : 'Add to Registry'}</>}
                  </button>
                </div>
              )}
            </div>

            {/* Team grid */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" style={{ color: cyan }} />
                  <span className={`text-sm font-bold ${textPrimary}`}>
                    {isFR ? 'Tous les consultants' : 'All Consultants'} <span style={{ color: cyan }}>({consultants.length})</span>
                  </span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: isDark ? '#475569' : '#94a3b8' }} />
                  <input
                    value={resourceSearch}
                    onChange={e => setResourceSearch(e.target.value)}
                    placeholder={isFR ? 'Rechercher...' : 'Search...'}
                    className={`pl-8 pr-3 py-1.5 rounded-lg text-xs outline-none ${textPrimary}`}
                    style={{ background: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0'}`, width: '180px' }}
                  />
                </div>
              </div>

              {/* MOE section */}
              {(['moe-consultant', 'business-analyst'] as const).map(role => {
                const roleConsultants = consultants
                  .filter(c => c.role === role)
                  .filter(c => !resourceSearch || c.name.toLowerCase().includes(resourceSearch.toLowerCase()) || c.perimeter.toLowerCase().includes(resourceSearch.toLowerCase()) || c.email.toLowerCase().includes(resourceSearch.toLowerCase()));
                const roleColor = role === 'moe-consultant' ? red : amber;
                const roleLabel = role === 'moe-consultant' ? (isFR ? 'Consultants MOE' : 'MOE Consultants') : (isFR ? 'Analystes Fonctionnels (BA)' : 'Business Analysts (BA)');
                const assignedCount = Object.values(projects).filter(p => role === 'moe-consultant' ? p.assignedMOE : p.assignedBA).length;
                if (roleConsultants.length === 0 && resourceSearch) return null;
                return (
                  <div key={role} className="mb-5">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="h-px flex-1" style={{ background: `${roleColor}20` }} />
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2" style={{ color: roleColor }}>
                        {roleLabel} — {roleConsultants.length} {isFR ? 'consultants' : 'consultants'} · {assignedCount} {isFR ? 'assignés' : 'assigned'}
                      </span>
                      <div className="h-px flex-1" style={{ background: `${roleColor}20` }} />
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {roleConsultants.map(c => {
                        const assignedProjects = Object.entries(projects).filter(([, p]) =>
                          role === 'moe-consultant' ? p.assignedMOE?.id === c.id : p.assignedBA?.id === c.id
                        );
                        const isNew = addedThisSession.some(a => a.id === c.id);
                        return (
                          <div
                            key={c.id}
                            className={`p-3 rounded-xl transition-all ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}
                            style={{ border: `1px solid ${isNew ? green + '40' : roleColor + '15'}` }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 relative" style={{ background: `${roleColor}15` }}>
                                <span className="text-[9px] font-bold" style={{ color: roleColor }}>{c.avatar}</span>
                                {isNew && <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 border-2" style={{ borderColor: isDark ? '#0d1829' : '#fff' }} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className={`text-[10px] font-bold truncate ${textPrimary}`}>{c.name}</div>
                                {isNew && <span className="text-[8px] font-bold" style={{ color: green }}>NEW</span>}
                              </div>
                            </div>
                            <div className={`text-[9px] truncate mb-1.5 ${textSecondary}`}>{c.email}</div>
                            <div className="flex items-center justify-between">
                              <span className="text-[8px] font-semibold px-1.5 py-0.5 rounded" style={{ color: roleColor, background: `${roleColor}10` }}>
                                {c.perimeter.replace(' MOE', '').replace(' BA', '').replace(' MOA', '')}
                              </span>
                              <span className="text-[8px]" style={{ color: assignedProjects.length > 0 ? green : isDark ? '#374151' : '#cbd5e1' }}>
                                {assignedProjects.length > 0 ? `${assignedProjects.length} proj.` : isFR ? 'libre' : 'free'}
                              </span>
                            </div>
                            {assignedProjects.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {assignedProjects.slice(0, 2).map(([ref]) => (
                                  <span key={ref} className="text-[7px] font-bold px-1 py-0.5 rounded" style={{ color: cyan, background: `${cyan}10` }}>{ref}</span>
                                ))}
                                {assignedProjects.length > 2 && <span className="text-[7px]" style={{ color: isDark ? '#475569' : '#94a3b8' }}>+{assignedProjects.length - 2}</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* How it works info box */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4`}>
              <div className="flex items-center gap-2 mb-3">
                <Bot className="w-4 h-4" style={{ color: cyan }} />
                <span className={`text-xs font-bold ${textPrimary}`}>{isFR ? 'Comment ça fonctionne — Onboarding KRONOS' : 'How it works — KRONOS Onboarding'}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { step: '1', title: isFR ? 'Ajouter la ressource' : 'Add the resource', desc: isFR ? 'Renseignez le nom, email, rôle et périmètre. KRONOS enregistre immédiatement.' : 'Fill in name, email, role and perimeter. KRONOS registers immediately.', color: green },
                  { step: '2', title: isFR ? 'Assignation automatique disponible' : 'Assignment instantly available', desc: isFR ? 'Le consultant apparaît dans tous les panneaux d\'assignation BA/MOE des projets actifs.' : 'The consultant appears in all BA/MOE assignment panels for active projects.', color: cyan },
                  { step: '3', title: isFR ? 'Workspace accessible' : 'Workspace accessible', desc: isFR ? 'Dès l\'assignation à un projet, le consultant accède à son espace de travail KRONOS.' : 'Once assigned to a project, the consultant accesses their KRONOS workspace.', color: amber },
                ].map(item => (
                  <div key={item.step} className={`p-3 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ border: `1px solid ${item.color}15` }}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold" style={{ background: `${item.color}15`, color: item.color }}>{item.step}</div>
                      <span className="text-[11px] font-bold" style={{ color: item.color }}>{item.title}</span>
                    </div>
                    <p className={`text-[10px] leading-relaxed ${textSecondary}`}>{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            DELIVERY AGENT TAB
        ══════════════════════════════════════════════════════════ */}
        {activeTab === 'agent' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Agent header */}
            <div style={{ background: isDark ? '#0d1829' : '#fff', border: `1.5px solid rgba(0,229,255,0.2)`, borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bot style={{ width: 20, height: 20, color: cyan }} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                    <span style={{ color: isDark ? '#e8edf5' : '#0d1829', fontSize: 15, fontWeight: 800 }}>
                      {isFR ? 'Agent Livraison KRONOS' : 'KRONOS Delivery Agent'}
                    </span>
                    <span style={{ background: 'rgba(0,229,255,0.14)', border: '1px solid rgba(0,229,255,0.28)', color: cyan, fontSize: 8, fontWeight: 800, padding: '2px 7px', borderRadius: 10 }}>AI</span>
                    {pendingActions.length > 0 && <span style={{ background: '#ef4444', color: '#fff', fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 10 }}>{pendingActions.length}</span>}
                    {dateChangeRequests.length > 0 && <span style={{ background: amber, color: '#000', fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 10 }}>{dateChangeRequests.length} {isFR ? 'décision requise' : 'awaiting decision'}</span>}
                  </div>
                  <p style={{ color: isDark ? '#6b7fa3' : '#5a6a88', fontSize: 10, margin: 0 }}>
                    {isFR
                      ? 'Scanne tous les projets · Détecte les livrables en retard · Relance les consultants · Suit les réponses · Gère les reports de délai'
                      : 'Scans all projects · Detects overdue deliverables · Prompts consultants · Tracks responses · Manages due-date decisions'}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button onClick={runAgentScan} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', borderRadius: 8, background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.22)', color: cyan, fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                  <RefreshCw style={{ width: 11, height: 11, animation: agentScanning ? 'spin 1s linear infinite' : 'none' }} />
                  {isFR ? 'Scanner' : 'Scan'}
                </button>
                {pendingActions.length > 1 && (
                  <button onClick={handleSendAll} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '7px 14px', borderRadius: 8, background: `${amber}12`, border: `1px solid ${amber}28`, color: amber, fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                    <Zap style={{ width: 11, height: 11 }} />{isFR ? 'Tout envoyer' : 'Send All'}
                  </button>
                )}
              </div>
            </div>

            {/* Sub-tabs */}
            <div style={{ display: 'flex', gap: 6, borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}`, paddingBottom: 0 }}>
              {([
                { key: 'actions', labelEN: 'Pending Actions', labelFR: 'Actions en Attente', badge: pendingActions.length, icon: <Sparkles style={{ width: 11, height: 11 }} /> },
                { key: 'inbox',   labelEN: 'Lead Inbox',      labelFR: 'Boîte Lead',         badge: dateChangeRequests.length, icon: <Inbox style={{ width: 11, height: 11 }} /> },
              ] as const).map(t => (
                <button key={t.key} onClick={() => setAgentTab(t.key)}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 14px', borderRadius: '8px 8px 0 0', background: agentTab === t.key ? (isDark ? '#0d1829' : '#fff') : 'transparent', border: agentTab === t.key ? `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}` : '1px solid transparent', borderBottom: agentTab === t.key ? `1px solid ${isDark ? '#0d1829' : '#fff'}` : '1px solid transparent', marginBottom: '-1px', color: agentTab === t.key ? (isDark ? '#e8edf5' : '#0d1829') : (isDark ? '#6b7fa3' : '#94a3b8'), fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                  {t.icon}{isFR ? t.labelFR : t.labelEN}
                  {t.badge > 0 && <span style={{ background: t.key === 'inbox' ? amber : '#ef4444', color: '#fff', fontSize: 8, fontWeight: 800, padding: '0 5px', borderRadius: 8 }}>{t.badge}</span>}
                </button>
              ))}
            </div>

            {/* ── ACTIONS tab ── */}
            {agentTab === 'actions' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {agentScanning && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 10, background: isDark ? 'rgba(0,229,255,0.05)' : '#f0fdff', border: '1px solid rgba(0,229,255,0.15)' }}>
                    <RefreshCw style={{ width: 13, height: 13, color: cyan, animation: 'spin 1s linear infinite' }} />
                    <span style={{ color: cyan, fontSize: 11, fontWeight: 600 }}>{isFR ? 'KRONOS analyse tous les espaces…' : 'KRONOS scanning all workspaces…'}</span>
                  </div>
                )}
                {!agentScanning && agentActions.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 32, background: isDark ? '#0d1829' : '#fff', borderRadius: 12, border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 style={{ width: 28, height: 28, color: green }} />
                    <span style={{ color: isDark ? '#e8edf5' : '#0d1829', fontSize: 13, fontWeight: 700 }}>{isFR ? 'Tous les livrables sont à jour' : 'All deliverables on track'}</span>
                    <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 11 }}>{isFR ? 'Aucun prompt en attente. Cliquez Scanner pour actualiser.' : 'No pending prompts. Click Scan to refresh.'}</span>
                  </div>
                )}
                {agentActions.map(action => {
                  const isOverdue = action.urgency === 'overdue';
                  const urgColor = isOverdue ? '#ef4444' : amber;
                  const pTitle = projects[action.ref]?.title ?? action.ref;
                  return (
                    <div key={action.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 12, background: action.sent ? `${green}06` : isDark ? `${urgColor}08` : `${urgColor}05`, border: `1px solid ${action.sent ? green + '25' : urgColor + '28'}`, transition: 'all 0.3s' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: `${action.sent ? green : urgColor}14`, border: `1px solid ${action.sent ? green : urgColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {action.sent ? <CheckCircle2 style={{ width: 16, height: 16, color: green }} /> : isOverdue ? <AlertTriangle style={{ width: 15, height: 15, color: urgColor }} /> : <Clock style={{ width: 15, height: 15, color: urgColor }} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                          {!action.sent && <span style={{ background: `${urgColor}16`, border: `1px solid ${urgColor}28`, color: urgColor, fontSize: 8, fontWeight: 800, padding: '1px 6px', borderRadius: 8 }}>{isOverdue ? (isFR ? 'EN RETARD' : 'OVERDUE') : (isFR ? 'BIENTÔT' : 'DUE SOON')}</span>}
                          <span style={{ color: action.sent ? green : isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10, fontWeight: 700 }}>{action.ref}</span>
                          <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{pTitle}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 2, background: action.sfColor, flexShrink: 0 }} />
                          <span style={{ color: isDark ? '#e8edf5' : '#0d1829', fontSize: 12, fontWeight: 700 }}>{action.sfLabel}</span>
                          <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10 }}>→</span>
                          <div style={{ width: 22, height: 22, borderRadius: 6, background: `${amber}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <span style={{ color: amber, fontSize: 8, fontWeight: 800 }}>{action.consultantName.split(' ').map((w: string) => w[0]).join('')}</span>
                          </div>
                          <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10 }}>{action.consultantName}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        {!action.sent && (
                          <>
                            <button onClick={() => { setPromptPreview(action); setPromptEditedMsg(buildPromptMsg(action)); }} disabled={action.sending} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 11px', borderRadius: 7, background: `${urgColor}10`, border: `1px solid ${urgColor}25`, color: urgColor, fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                              <Eye style={{ width: 11, height: 11 }} />{isFR ? 'Aperçu' : 'Preview'}
                            </button>
                            <button onClick={() => handleSendPrompt(action)} disabled={action.sending} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 7, background: action.sending ? 'rgba(0,229,255,0.06)' : 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.28)', color: cyan, fontSize: 10, fontWeight: 700, cursor: action.sending ? 'default' : 'pointer' }}>
                              {action.sending ? <><RefreshCw style={{ width: 11, height: 11, animation: 'spin 1s linear infinite' }} />{isFR ? 'Envoi…' : 'Sending…'}</> : <><Send style={{ width: 11, height: 11 }} />{isFR ? 'Envoyer' : 'Send Prompt'}</>}
                            </button>
                          </>
                        )}
                        {action.sent && <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: green, fontSize: 10, fontWeight: 700 }}><CheckCircle2 style={{ width: 13, height: 13 }} />{isFR ? 'Envoyé' : 'Sent'}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── INBOX tab (date-change decisions + all active prompts) ── */}
            {agentTab === 'inbox' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sentPrompts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 32, background: isDark ? '#0d1829' : '#fff', borderRadius: 12, border: `1px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}`, color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 12 }}>
                    {isFR ? 'Aucun prompt actif. Envoyez des prompts depuis l\'onglet Actions.' : 'No active prompts. Send prompts from the Actions tab.'}
                  </div>
                ) : sentPrompts.map(dp => {
                  const isDateReq = dp.status === 'date-change-requested';
                  const isDeciding = decidingId === dp.id;
                  const statusColors: Record<DeliveryPrompt['status'], string> = {
                    'sent': '#00e5ff', 'acknowledged': amber,
                    'date-change-requested': '#ef4444', 'date-change-approved': green,
                    'date-change-rejected': '#ef4444', 'uploaded': green, 'closed': '#475569',
                  };
                  const statusLabels: Record<DeliveryPrompt['status'], string> = {
                    'sent': isFR ? 'Envoyé — attente ack' : 'Sent — awaiting ack',
                    'acknowledged': isFR ? 'Accusé réception' : 'Acknowledged',
                    'date-change-requested': isFR ? 'Report demandé ⚡' : 'Date change requested ⚡',
                    'date-change-approved': isFR ? 'Report approuvé ✓' : 'Date approved ✓',
                    'date-change-rejected': isFR ? 'Report refusé' : 'Date rejected',
                    'uploaded': isFR ? 'Livré ✓' : 'Delivered ✓',
                    'closed': isFR ? 'Clôturé' : 'Closed',
                  };
                  const sc = statusColors[dp.status];
                  const pTitle = projects[dp.ref]?.title ?? dp.ref;
                  return (
                    <div key={dp.id} style={{ borderRadius: 12, border: `1px solid ${isDateReq ? amber + '40' : sc + '20'}`, background: isDateReq ? (isDark ? `${amber}08` : '#fffbeb') : isDark ? `${sc}05` : '#fff', overflow: 'hidden' }}>
                      <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3, flexWrap: 'wrap' }}>
                            <span style={{ background: `${sc}16`, border: `1px solid ${sc}28`, color: sc, fontSize: 8, fontWeight: 800, padding: '1px 6px', borderRadius: 8 }}>{statusLabels[dp.status]}</span>
                            <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10, fontWeight: 700 }}>{dp.ref}</span>
                            <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pTitle}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <div style={{ width: 8, height: 8, borderRadius: 2, background: SUBFOLDER_DUE_CFG.find(s => s.id === dp.sfId)?.color ?? cyan, flexShrink: 0 }} />
                            <span style={{ color: isDark ? '#e8edf5' : '#0d1829', fontSize: 12, fontWeight: 700 }}>{dp.sfLabel}</span>
                            <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10 }}>→ {dp.toConsultantName}</span>
                            <span style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 9, marginLeft: 'auto' }}>{dp.sentAt}</span>
                          </div>
                        </div>
                      </div>
                      {/* Date-change decision panel */}
                      {isDateReq && dp.requestedDate && (
                        <div style={{ padding: '12px 16px', background: isDark ? `${amber}10` : '#fef3c7', borderTop: `1px solid ${amber}25` }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                            <Calendar style={{ width: 14, height: 14, color: amber, flexShrink: 0, marginTop: 2 }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ color: amber, fontSize: 11, fontWeight: 800, marginBottom: 5 }}>
                                {isFR ? 'Report de délai demandé par le consultant' : 'Consultant requested a due-date change'}
                              </div>
                              <div style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: 10, marginBottom: 8, lineHeight: 1.5 }}>
                                <strong style={{ color: isDark ? '#e8edf5' : '#0d1829' }}>{dp.toConsultantName}</strong>
                                {isFR ? ' propose la date : ' : ' proposes new date: '}
                                <strong style={{ color: amber }}>{dp.requestedDate}</strong>
                                {dp.requestedDateReason && <><br />{isFR ? 'Motif : ' : 'Reason: '}<em>{dp.requestedDateReason}</em></>}
                              </div>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={() => handleDecide(dp.id, true)} disabled={isDeciding} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 16px', borderRadius: 8, background: `${green}14`, border: `1px solid ${green}30`, color: green, fontSize: 10, fontWeight: 800, cursor: isDeciding ? 'default' : 'pointer' }}>
                                  {isDeciding ? <RefreshCw style={{ width: 11, height: 11, animation: 'spin 1s linear infinite' }} /> : <ThumbsUp style={{ width: 11, height: 11 }} />}
                                  {isFR ? 'Approuver — mettre à jour KRONOS & PowerBI' : 'Approve — update KRONOS & PowerBI'}
                                </button>
                                <button onClick={() => handleDecide(dp.id, false)} disabled={isDeciding} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 16px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)', color: '#ef4444', fontSize: 10, fontWeight: 800, cursor: isDeciding ? 'default' : 'pointer' }}>
                                  <ThumbsDown style={{ width: 11, height: 11 }} />
                                  {isFR ? 'Rejeter — maintenir l\'échéance' : 'Reject — maintain deadline'}
                                </button>
                              </div>
                              <p style={{ color: isDark ? '#475569' : '#94a3b8', fontSize: 9, marginTop: 6 }}>
                                {isFR ? 'L\'approbation met à jour KRONOS, la fiche livrable et PowerBI. Le consultant sera notifié automatiquement.' : 'Approving updates the due date in KRONOS, the deliverable record, and PowerBI. Consultant is notified automatically.'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                      {/* Approved/rejected result */}
                      {(dp.status === 'date-change-approved' || dp.status === 'date-change-rejected') && (
                        <div style={{ padding: '8px 16px', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, background: dp.status === 'date-change-approved' ? `${green}06` : 'rgba(239,68,68,0.06)', display: 'flex', alignItems: 'center', gap: 7 }}>
                          {dp.status === 'date-change-approved' ? <Check style={{ width: 12, height: 12, color: green }} /> : <X style={{ width: 12, height: 12, color: '#ef4444' }} />}
                          <span style={{ color: dp.status === 'date-change-approved' ? green : '#ef4444', fontSize: 10, fontWeight: 700 }}>
                            {dp.status === 'date-change-approved'
                              ? (isFR ? `Nouveau délai approuvé : ${dp.approvedDate} — KRONOS & PowerBI mis à jour` : `New due date approved: ${dp.approvedDate} — KRONOS & PowerBI updated`)
                              : (isFR ? 'Report refusé — échéance d\'origine maintenue' : 'Date change rejected — original deadline stands')}
                          </span>
                          {dp.dateDecidedAt && <span style={{ color: isDark ? '#475569' : '#94a3b8', fontSize: 9, marginLeft: 'auto' }}>{dp.dateDecidedAt}</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}
        {/* ══ end Delivery Agent tab ══ */}

        {/* Prompt preview modal */}
        {promptPreview && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
            onClick={() => setPromptPreview(null)}>
            <div style={{ background: isDark ? '#0a1020' : '#fff', border: '1.5px solid rgba(0,229,255,0.3)', borderRadius: 16, width: '100%', maxWidth: 520, overflow: 'hidden', boxShadow: '0 0 60px rgba(0,229,255,0.12), 0 30px 80px rgba(0,0,0,0.5)' }}
              onClick={e => e.stopPropagation()}>
              <div style={{ padding: '14px 20px', background: isDark ? 'rgba(0,229,255,0.05)' : '#f0fdff', borderBottom: '1px solid rgba(0,229,255,0.15)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 9, background: 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bot style={{ width: 16, height: 16, color: cyan }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: isDark ? '#e8edf5' : '#0d1829', fontSize: 13, fontWeight: 800 }}>{isFR ? 'Aperçu du Prompt Agent' : 'Agent Prompt Preview'}</div>
                  <div style={{ color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10 }}>{promptPreview.ref} · {promptPreview.sfLabel} → {promptPreview.consultantName}</div>
                </div>
                <button onClick={() => setPromptPreview(null)} style={{ background: 'none', border: 'none', color: isDark ? '#6b7fa3' : '#94a3b8', cursor: 'pointer' }}><X style={{ width: 16, height: 16 }} /></button>
              </div>
              <div style={{ padding: '16px 20px' }}>
                <div style={{ position: 'relative', marginBottom: 6 }}>
                  <textarea
                    value={promptEditedMsg}
                    onChange={e => setPromptEditedMsg(e.target.value)}
                    rows={12}
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      border: `1.5px solid ${isDark ? 'rgba(0,229,255,0.18)' : '#cbd5e1'}`,
                      borderRadius: 10, padding: '12px 14px',
                      color: isDark ? '#e8edf5' : '#0d1829',
                      fontSize: 11, lineHeight: 1.75, fontFamily: 'inherit',
                      resize: 'vertical', outline: 'none',
                    }}
                  />
                  <span style={{ position: 'absolute', top: 8, right: 10, background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)', color: cyan, fontSize: 8, fontWeight: 700, padding: '2px 6px', borderRadius: 5, pointerEvents: 'none' }}>
                    {isFR ? 'MODIFIABLE' : 'EDITABLE'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 }}>
                  <button onClick={() => setPromptEditedMsg(buildPromptMsg(promptPreview))} style={{ padding: '5px 10px', borderRadius: 7, background: 'transparent', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 9, fontWeight: 600, cursor: 'pointer' }}>
                    {isFR ? 'Réinitialiser' : 'Reset to default'}
                  </button>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => setPromptPreview(null)} style={{ padding: '7px 14px', borderRadius: 8, background: 'transparent', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: isDark ? '#6b7fa3' : '#94a3b8', fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>{isFR ? 'Annuler' : 'Cancel'}</button>
                    <button onClick={() => handleSendPrompt(promptPreview, promptEditedMsg)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 18px', borderRadius: 8, background: 'rgba(0,229,255,0.14)', border: '1px solid rgba(0,229,255,0.3)', color: cyan, fontSize: 10, fontWeight: 800, cursor: 'pointer' }}>
                      <Send style={{ width: 12, height: 12 }} />{isFR ? 'Envoyer' : 'Send Prompt'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
