import { useState, useMemo, useEffect } from 'react';
import {
  Users, Wrench, ArrowLeft, Clock, AlertCircle,
  Search, Filter, GitBranch, FolderOpen, ChevronRight,
  TrendingUp, Shield, BarChart3, UserCheck, Briefcase,
  CheckCircle2, Plus, Send, RefreshCw, Link2, ExternalLink,
  ChevronDown, X, Check, Upload, Layers, Zap,
  Activity, Circle, Target, Eye, Inbox, AlertTriangle,
  Calendar, ChevronUp
} from 'lucide-react';
import { Theme, Language, Page, SLAStatus } from '../types';
import { useWorkspace, DeliveryPrompt } from '../context/WorkspaceContext';
import { CONSULTANT_REGISTRY } from '../context/AuthContext';

interface Props {
  theme: Theme;
  language: Language;
  setCurrentPage: (page: Page, filter?: SLAStatus) => void;
}

interface SubtaskDraft {
  title: string;
  type: string;
  priority: string;
  description: string;
}

const TICKET_STATUSES = ['To Do', 'In Progress', 'In Review', 'Blocked', 'Done'] as const;
type TicketStatus = typeof TICKET_STATUSES[number];

const STATUS_META: Record<TicketStatus, { color: string; next: TicketStatus[]; icon: string; agentHint: string }> = {
  'To Do':      { color: '#64748b', next: ['In Progress'],             icon: '○', agentHint: 'Ready to start. Assign and begin work.' },
  'In Progress':{ color: '#00e5ff', next: ['In Review', 'Blocked'],    icon: '◑', agentHint: 'Active development. Move to In Review when ready for QA.' },
  'In Review':  { color: '#f59e0b', next: ['In Progress', 'Done'],     icon: '◕', agentHint: 'Awaiting review sign-off. Approve to close or push back.' },
  'Blocked':    { color: '#ef4444', next: ['In Progress', 'To Do'],    icon: '✕', agentHint: 'Blocked — KRONOS flagged this for lead attention. Unblock to resume.' },
  'Done':       { color: '#10b981', next: [],                          icon: '●', agentHint: 'Closed. KRONOS will notify the project lead automatically.' },
};

const SUBFOLDER_STRUCTURE = [
  { id: 'cadrage', label: 'Cadrage', color: '#00e5ff' },
  { id: 'specifications', label: 'SFD', color: '#0891b2' },
  { id: 'test-unitaire', label: 'Test Unitaire', color: '#10b981' },
  { id: 'uat', label: 'UAT', color: '#f59e0b' },
  { id: 'test-non-regression', label: 'TNR', color: '#ef4444' },
  { id: 'pv-de-recette', label: 'PV Recette', color: '#10b981' },
  { id: 'std', label: 'STD', color: '#0891b2' },
  { id: 'mep', label: 'MEP', color: '#ef4444' },
];

const TICKET_TYPES = ['Epic', 'Story', 'Task', 'Bug', 'Subtask'];
const TICKET_PRIORITIES = ['P1 - Critical', 'P2 - High', 'P3 - Medium', 'P4 - Low'];

const EXTRA_CONSULTANTS = [
  { id: 'dc1', name: 'Emma Laurent', email: 'e.laurent@accenture.com', role: 'business-analyst' as const, perimeter: 'INTERNATIONAL BA' as const, avatar: 'EL' },
  { id: 'dc2', name: 'Pierre Duval', email: 'p.duval@accenture.com', role: 'moe-consultant' as const, perimeter: 'GLE MOE' as const, avatar: 'PD' },
  { id: 'dc3', name: 'Isabelle Simon', email: 'i.simon@accenture.com', role: 'business-analyst' as const, perimeter: 'INTELLIMATCH MOA' as const, avatar: 'IS' },
  { id: 'dc4', name: 'Marc Rousseau', email: 'm.rousseau@accenture.com', role: 'moe-consultant' as const, perimeter: 'BGC MOE' as const, avatar: 'MR' },
  { id: 'dc5', name: 'Claire Bonnet', email: 'c.bonnet@accenture.com', role: 'business-analyst' as const, perimeter: 'RDJ CRE MOA' as const, avatar: 'CB' },
  { id: 'dc6', name: 'Alain Mercier', email: 'a.mercier@accenture.com', role: 'moe-consultant' as const, perimeter: 'MOTEUR MOE' as const, avatar: 'AM' },
  { id: 'dc7', name: 'Nathalie Leroy', email: 'n.leroy@accenture.com', role: 'moe-consultant' as const, perimeter: 'PARAMETRAGE MOE' as const, avatar: 'NL' },
  { id: 'dc8', name: 'David Fournier', email: 'd.fournier@accenture.com', role: 'moe-consultant' as const, perimeter: 'PSGL MOE' as const, avatar: 'DF' },
  { id: 'dc9', name: 'Valerie Morel', email: 'v.morel@accenture.com', role: 'business-analyst' as const, perimeter: 'INTERNATIONAL BA' as const, avatar: 'VM' },
  { id: 'dc10', name: 'Christophe Gauthier', email: 'c.gauthier@accenture.com', role: 'moe-consultant' as const, perimeter: 'CRUDIE MOE' as const, avatar: 'CG' },
];

const ALL_CONSULTANTS = [...CONSULTANT_REGISTRY, ...EXTRA_CONSULTANTS];

// ─── Per-consultant full workspace modal ────────────────────────────────────
function ConsultantWorkspace({
  consultant, projects, allRefs, isDark, isFR, onClose,
  onSubmitDeliverable, onAddJiraTicket, onUpdateJiraTicket,
}: {
  consultant: typeof ALL_CONSULTANTS[0];
  projects: ReturnType<typeof useWorkspace>['projects'];
  allRefs: string[];
  isDark: boolean;
  isFR: boolean;
  onClose: () => void;
  onSubmitDeliverable: (ref: string, subId: string, link: string) => void;
  onAddJiraTicket: (ref: string, ticket: any) => void;
  onUpdateJiraTicket: (ref: string, key: string, patch: any) => void;
}) {
  const isBA = consultant.role === 'business-analyst';
  const roleColor = isBA ? '#f59e0b' : '#ef4444';
  const cyan = '#00e5ff';
  const green = '#10b981';

  const assignments = allRefs.filter(r => projects[r].assignedBA?.id === consultant.id || projects[r].assignedMOE?.id === consultant.id);

  const [projectSearch, setProjectSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [activeProjectTab, setActiveProjectTab] = useState<'deliverables' | 'tickets'>('deliverables');

  // Deliverable upload state per folder
  const [linkInputs, setLinkInputs] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<Set<string>>(new Set());

  // JIRA ticket creation state
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketDraft, setTicketDraft] = useState<SubtaskDraft>({ title: '', type: 'Task', priority: 'P3 - Medium', description: '' });
  const [ticketWorkflow, setTicketWorkflow] = useState<'AMRP' | 'AMRB' | 'MAC3'>('AMRP');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState(false);

  // Inline ticket editing state
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);
  const [editingDesc, setEditingDesc] = useState<string | null>(null);
  const [descDraft, setDescDraft] = useState('');
  const [savingDesc, setSavingDesc] = useState(false);

  // Delivery prompts for this consultant (from KRONOS Lead agent)
  const { deliveryPrompts, acknowledgePrompt, requestDateChange, consultantUploadDeliverable } = useWorkspace();
  const consultantPrompts = deliveryPrompts.filter(dp =>
    dp.toConsultantId === consultant.id ||
    dp.toConsultantEmail === consultant.email ||
    dp.toConsultantName === consultant.name,
  );
  const [inboxOpen, setInboxOpen] = useState(true);
  const [promptLinkInputs, setPromptLinkInputs] = useState<Record<string, string>>({});
  const [promptDateInputs, setPromptDateInputs] = useState<Record<string, string>>({});
  const [promptReasonInputs, setPromptReasonInputs] = useState<Record<string, string>>({});
  const [promptShowDateForm, setPromptShowDateForm] = useState<Record<string, boolean>>({});
  const [promptActioning, setPromptActioning] = useState<string | null>(null);

  const filteredProjects = assignments.filter(ref => {
    if (!projectSearch) return true;
    const p = projects[ref];
    return ref.toLowerCase().includes(projectSearch.toLowerCase()) || p.title.toLowerCase().includes(projectSearch.toLowerCase()) || p.client.toLowerCase().includes(projectSearch.toLowerCase());
  });

  const selectedP = selectedProject ? projects[selectedProject] : null;
  const totalDeliverables = assignments.reduce((s, ref) => s + Object.values(projects[ref].subfolders).filter(sf => sf.deliverableLink).length, 0);

  const totalTickets = assignments.reduce((s, ref) => s + projects[ref].jiraTickets.length, 0);
  const pendingFolders = assignments.reduce((s, ref) => {
    const p = projects[ref];
    return s + Object.values(p.subfolders).filter(sf => sf.created && !sf.deliverableLink).length;
  }, 0);

  const handleUpload = (ref: string, subId: string) => {
    const key = `${ref}-${subId}`;
    const link = linkInputs[key];
    if (!link?.startsWith('https://') || uploading) return;
    setUploading(key);
    setTimeout(() => {
      onSubmitDeliverable(ref, subId, link);
      setUploaded(prev => new Set([...prev, key]));
      setUploading(null);
      setLinkInputs(prev => { const n = { ...prev }; delete n[key]; return n; });
    }, 800);
  };

  const handleCreateTicket = (ref: string) => {
    if (!ticketDraft.title.trim() || creatingTicket) return;
    setCreatingTicket(true);
    const workflow = ticketWorkflow;
    const newKey = `${workflow}-${Math.floor(5000 + Math.random() * 3000)}`;
    const ticket = {
      key: newKey, workflow,
      title: ticketDraft.title,
      description: ticketDraft.description || undefined,
      type: ticketDraft.type,
      status: 'To Do',
      url: `https://jira.accenture.com/browse/${newKey}`,
      createdAt: new Date().toISOString(),
      priority: ticketDraft.priority,
    };
    setTimeout(() => {
      onAddJiraTicket(ref, ticket);
      setCreatingTicket(false);
      setTicketSuccess(true);
      setTicketDraft({ title: '', type: 'Task', priority: 'P3 - Medium', description: '' });
      setTimeout(() => { setTicketSuccess(false); setShowTicketForm(false); }, 1500);
    }, 700);
  };

  const textSec = isDark ? '#64748b' : '#94a3b8';
  const textPri = isDark ? '#f0f9ff' : '#0f172a';
  const bg = isDark ? '#060b14' : '#f8fafc';
  const cardBg = isDark ? '#0a1020' : '#ffffff';
  const border = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'stretch', justifyContent: 'flex-end' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: '100%', maxWidth: 1100, background: bg, display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>

        {/* Modal Header */}
        <div style={{ padding: '16px 24px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: isDark ? '#070c17' : '#fff', flexShrink: 0, position: 'sticky', top: 0, zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: roleColor + '15', border: `1px solid ${roleColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: roleColor, fontWeight: 800, fontSize: 12 }}>{consultant.avatar}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: textPri, fontWeight: 700, fontSize: 16 }}>{consultant.name}</span>
                <span style={{ color: roleColor, fontSize: 10, fontWeight: 700, padding: '2px 8px', background: roleColor + '12', border: `1px solid ${roleColor}20`, borderRadius: 20 }}>
                  {isBA ? 'BUSINESS ANALYST' : 'MOE CONSULTANT'}
                </span>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: assignments.length > 0 ? green : '#475569', boxShadow: assignments.length > 0 ? `0 0 6px ${green}` : 'none' }} />
              </div>
              <div style={{ color: textSec, fontSize: 11, marginTop: 2 }}>{consultant.perimeter} · {consultant.email}</div>
            </div>
          </div>
          {/* Header KPIs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {[
              { icon: Target, label: isFR ? 'Projets' : 'Projects', value: assignments.length, color: roleColor },
              isBA
                ? { icon: Upload, label: isFR ? 'Livrables' : 'Delivered', value: totalDeliverables, color: green }
                : { icon: GitBranch, label: 'JIRA', value: totalTickets, color: '#ef4444' },
              { icon: AlertCircle, label: isFR ? 'En Attente' : 'Pending', value: pendingFolders, color: '#f59e0b' },
            ].map((m, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '4px 12px', borderRadius: 8, background: m.color + '08', border: `1px solid ${m.color}15` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center', marginBottom: 2 }}>
                  <m.icon style={{ width: 12, height: 12, color: m.color }} />
                  <span style={{ color: m.color, fontSize: 16, fontWeight: 800 }}>{m.value}</span>
                </div>
                <div style={{ color: textSec, fontSize: 9, fontWeight: 600 }}>{m.label}</div>
              </div>
            ))}
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9', border: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <X style={{ width: 16, height: 16, color: textSec }} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Panel: Project List */}
          <div style={{ width: 300, flexShrink: 0, borderRight: `1px solid ${border}`, display: 'flex', flexDirection: 'column', background: isDark ? '#070c17' : '#f8fafc' }}>
            <div style={{ padding: '12px 14px', borderBottom: `1px solid ${border}` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ color: textPri, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {isFR ? 'Mes Projets' : 'My Projects'}
                </span>
                <span style={{ color: textSec, fontSize: 10 }}>{filteredProjects.length}/{assignments.length}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', border: `1px solid ${border}`, borderRadius: 8 }}>
                <Search style={{ width: 12, height: 12, color: textSec, flexShrink: 0 }} />
                <input
                  value={projectSearch}
                  onChange={e => setProjectSearch(e.target.value)}
                  placeholder={isFR ? 'Rechercher...' : 'Search projects...'}
                  style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: textPri, fontSize: 11, minWidth: 0 }}
                />
              </div>
            </div>

            {assignments.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: textSec, fontSize: 11 }}>
                {isFR ? 'Aucun projet assigné' : 'No projects assigned'}
              </div>
            ) : (
              <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
                {filteredProjects.map(ref => {
                  const p = projects[ref];
                  const subCount = Object.values(p.subfolders).filter(s => s.created).length;
                  const delivCount = Object.values(p.subfolders).filter(s => s.deliverableLink).length;
                  const pending = subCount - delivCount;
                  const isSelected = selectedProject === ref;
                  const progress = isBA ? (delivCount / Math.max(subCount, 1)) * 100 : (p.jiraTickets.filter(t => t.status === 'Done').length / Math.max(p.jiraTickets.length, 1)) * 100;

                  return (
                    <button key={ref} onClick={() => { setSelectedProject(ref); setShowTicketForm(false); setActiveProjectTab(isBA ? 'deliverables' : 'tickets'); }}
                      style={{
                        width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 10, marginBottom: 4, cursor: 'pointer', transition: 'all 0.15s ease',
                        background: isSelected ? roleColor + '12' : 'transparent',
                        border: `1px solid ${isSelected ? roleColor + '30' : 'transparent'}`,
                      }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 }}>
                        <div>
                          <span style={{ color: isSelected ? roleColor : textSec, fontSize: 10, fontWeight: 700 }}>{ref}</span>
                          {pending > 0 && (
                            <span style={{ marginLeft: 6, color: '#f59e0b', fontSize: 8, fontWeight: 700, padding: '1px 5px', background: 'rgba(245,158,11,0.12)', borderRadius: 10 }}>{pending} {isFR ? 'en attente' : 'pending'}</span>
                          )}
                        </div>
                        {isSelected && <ChevronRight style={{ width: 12, height: 12, color: roleColor }} />}
                      </div>
                      <div style={{ color: textPri, fontSize: 11, fontWeight: 600, lineHeight: 1.3, marginBottom: 5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 3, borderRadius: 2, background: isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${progress}%`, background: progress === 100 ? green : roleColor, borderRadius: 2, transition: 'width 0.3s' }} />
                        </div>
                        <span style={{ color: textSec, fontSize: 9 }}>{isBA ? `${delivCount}/${subCount}` : `${p.jiraTickets.length} JIRA`}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div style={{ padding: '10px 14px', borderTop: `1px solid ${border}` }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: green }} />
                  <span style={{ color: textSec, fontSize: 9 }}>{isFR ? 'Complet' : 'Complete'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: '#f59e0b' }} />
                  <span style={{ color: textSec, fontSize: 9 }}>{isFR ? 'En cours' : 'In progress'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }} />
                  <span style={{ color: textSec, fontSize: 9 }}>{isFR ? 'Vide' : 'Empty'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Project Detail */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {!selectedP ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: textSec }}>
                <Layers style={{ width: 40, height: 40, opacity: 0.3 }} />
                <div style={{ fontSize: 13, fontWeight: 600 }}>{isFR ? 'Sélectionnez un projet' : 'Select a project from the list'}</div>
                <div style={{ fontSize: 11 }}>{isFR ? 'Gérez les livrables et tickets JIRA' : 'Manage deliverables and JIRA tickets'}</div>
              </div>
            ) : (
              <>
                {/* Project header */}
                <div style={{ padding: '14px 20px', borderBottom: `1px solid ${border}`, background: cardBg, flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                        <span style={{ color: roleColor, fontWeight: 800, fontSize: 12 }}>{selectedProject}</span>
                        <span style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}>{selectedP.client}</span>
                        <span style={{ color: green, fontWeight: 700, fontSize: 11 }}>{selectedP.budget}</span>
                      </div>
                      <div style={{ color: textPri, fontWeight: 700, fontSize: 14 }}>{selectedP.title}</div>
                    </div>
                    <a href={selectedP.rootUrl} target="_blank" rel="noreferrer"
                      style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', background: cyan + '10', border: `1px solid ${cyan}20`, borderRadius: 8, color: cyan, fontSize: 10, fontWeight: 600, textDecoration: 'none' }}>
                      <ExternalLink style={{ width: 11, height: 11 }} /> SharePoint
                    </a>
                  </div>

                  {/* Quick stats */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    {isBA ? (() => {
                      const sub = Object.values(selectedP.subfolders).filter(s => s.created).length;
                      const del = Object.values(selectedP.subfolders).filter(s => s.deliverableLink).length;
                      const pend = sub - del;
                      return [
                        { label: isFR ? 'Dossiers' : 'Folders', value: `${sub}/8`, color: cyan },
                        { label: isFR ? 'Livrables' : 'Delivered', value: del, color: green },
                        { label: isFR ? 'En attente' : 'Pending upload', value: pend, color: pend > 0 ? '#f59e0b' : textSec },
                      ];
                    })().map((s, i) => (
                      <div key={i} style={{ padding: '4px 10px', borderRadius: 7, background: s.color + '08', border: `1px solid ${s.color}15` }}>
                        <span style={{ color: s.color, fontWeight: 800, fontSize: 13 }}>{s.value}</span>
                        <span style={{ color: textSec, fontSize: 9, marginLeft: 5 }}>{s.label}</span>
                      </div>
                    )) : [
                      { label: 'JIRA', value: selectedP.jiraTickets.length, color: '#ef4444' },
                      { label: 'In Progress', value: selectedP.jiraTickets.filter(t => t.status === 'In Progress').length, color: cyan },
                      { label: 'Done', value: selectedP.jiraTickets.filter(t => t.status === 'Done').length, color: green },
                    ].map((s, i) => (
                      <div key={i} style={{ padding: '4px 10px', borderRadius: 7, background: s.color + '08', border: `1px solid ${s.color}15` }}>
                        <span style={{ color: s.color, fontWeight: 800, fontSize: 13 }}>{s.value}</span>
                        <span style={{ color: textSec, fontSize: 9, marginLeft: 5 }}>{s.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Tab switcher (only if both roles handled) */}
                  <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
                    {isBA && (
                      <button onClick={() => setActiveProjectTab('deliverables')}
                        style={{ padding: '5px 12px', borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s', background: activeProjectTab === 'deliverables' ? cyan + '15' : 'transparent', border: `1px solid ${activeProjectTab === 'deliverables' ? cyan + '35' : 'transparent'}`, color: activeProjectTab === 'deliverables' ? cyan : textSec }}>
                        <Upload style={{ width: 11, height: 11, display: 'inline', marginRight: 4 }} />
                        {isFR ? 'Livrables' : 'Deliverables'}
                      </button>
                    )}
                    <button onClick={() => setActiveProjectTab('tickets')}
                      style={{ padding: '5px 12px', borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s', background: activeProjectTab === 'tickets' ? '#ef4444' + '15' : 'transparent', border: `1px solid ${activeProjectTab === 'tickets' ? '#ef4444' + '35' : 'transparent'}`, color: activeProjectTab === 'tickets' ? '#ef4444' : textSec }}>
                      <GitBranch style={{ width: 11, height: 11, display: 'inline', marginRight: 4 }} />
                      {isFR ? 'Tickets JIRA' : 'JIRA Tickets'} ({selectedP.jiraTickets.length})
                    </button>
                  </div>
                </div>

                {/* Tab content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>

                  {/* DELIVERABLES TAB */}
                  {activeProjectTab === 'deliverables' && isBA && (
                    <div>

                      {/* ── KRONOS Delivery Inbox — prompts received from Lead ── */}
                      {(() => {
                        const projectPrompts = consultantPrompts.filter(dp => dp.ref === selectedProject);
                        const unread = projectPrompts.filter(dp => dp.status === 'sent').length;
                        const actionable = projectPrompts.filter(dp => ['sent', 'acknowledged', 'date-change-rejected'].includes(dp.status)).length;
                        if (projectPrompts.length === 0) return null;
                        return (
                          <div style={{ marginBottom: 14, borderRadius: 12, border: `1.5px solid ${actionable > 0 ? 'rgba(245,158,11,0.4)' : 'rgba(16,185,129,0.2)'}`, background: isDark ? (actionable > 0 ? 'rgba(245,158,11,0.04)' : 'rgba(16,185,129,0.03)') : (actionable > 0 ? '#fffbeb' : '#f0fdf9'), overflow: 'hidden' }}>
                            <div style={{ padding: '10px 14px', borderBottom: inboxOpen ? `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` : 'none', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                              onClick={() => setInboxOpen(p => !p)}>
                              <div style={{ width: 28, height: 28, borderRadius: 8, background: actionable > 0 ? 'rgba(245,158,11,0.14)' : 'rgba(16,185,129,0.14)', border: `1px solid ${actionable > 0 ? 'rgba(245,158,11,0.28)' : 'rgba(16,185,129,0.28)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Inbox style={{ width: 13, height: 13, color: actionable > 0 ? '#f59e0b' : '#10b981' }} />
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ color: textPri, fontSize: 11, fontWeight: 800 }}>
                                    {isFR ? 'Boîte de Livraison KRONOS' : 'KRONOS Delivery Inbox'}
                                  </span>
                                  <span style={{ background: 'rgba(0,229,255,0.14)', border: '1px solid rgba(0,229,255,0.28)', color: '#00e5ff', fontSize: 7, fontWeight: 800, padding: '1px 5px', borderRadius: 10 }}>AI</span>
                                  {unread > 0 && <span style={{ background: '#ef4444', color: '#fff', fontSize: 8, fontWeight: 800, padding: '1px 6px', borderRadius: 10 }}>{unread} {isFR ? 'non lu' : 'unread'}</span>}
                                  {actionable > 0 && <span style={{ background: '#f59e0b', color: '#fff', fontSize: 8, fontWeight: 800, padding: '1px 6px', borderRadius: 10 }}>{actionable} {isFR ? 'action requise' : 'action required'}</span>}
                                </div>
                                <div style={{ color: textSec, fontSize: 9 }}>
                                  {isFR ? 'Rappels du chef de projet · Accuser réception · Déposer · Demander un report' : 'Reminders from your project lead · Acknowledge · Upload · Request date change'}
                                </div>
                              </div>
                              {inboxOpen ? <ChevronUp style={{ width: 13, height: 13, color: textSec }} /> : <ChevronDown style={{ width: 13, height: 13, color: textSec }} />}
                            </div>

                            {inboxOpen && (
                              <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {projectPrompts.map(dp => {
                                  const isOverdue = dp.urgency === 'overdue';
                                  const urgColor = isOverdue ? '#ef4444' : '#f59e0b';
                                  const isResolved = dp.status === 'uploaded' || dp.status === 'closed';
                                  const isActioning = promptActioning === dp.id;
                                  const linkVal = promptLinkInputs[dp.id] ?? '';
                                  const dateVal = promptDateInputs[dp.id] ?? '';
                                  const reasonVal = promptReasonInputs[dp.id] ?? '';
                                  const showDate = promptShowDateForm[dp.id] ?? false;

                                  const statusLabels: Record<DeliveryPrompt['status'], { label: string; color: string }> = {
                                    'sent': { label: isFR ? 'Non lu' : 'Unread', color: urgColor },
                                    'acknowledged': { label: isFR ? 'Accusé réception' : 'Acknowledged', color: '#f59e0b' },
                                    'date-change-requested': { label: isFR ? 'Report demandé' : 'Date change requested', color: '#f59e0b' },
                                    'date-change-approved': { label: isFR ? 'Report approuvé ✓' : 'Date approved ✓', color: '#10b981' },
                                    'date-change-rejected': { label: isFR ? 'Refusé — agir' : 'Rejected — act now', color: '#ef4444' },
                                    'uploaded': { label: isFR ? 'Livré ✓' : 'Delivered ✓', color: '#10b981' },
                                    'closed': { label: isFR ? 'Clôturé' : 'Closed', color: '#475569' },
                                  };
                                  const sm = statusLabels[dp.status];

                                  return (
                                    <div key={dp.id} style={{ borderRadius: 10, border: `1px solid ${isResolved ? '#10b98128' : urgColor + '30'}`, background: isDark ? (isResolved ? 'rgba(16,185,129,0.04)' : `${urgColor}06`) : (isResolved ? '#f0fdf9' : isOverdue ? '#fff5f5' : '#fffbeb'), overflow: 'hidden', opacity: isResolved ? 0.75 : 1 }}>
                                      {/* Row header */}
                                      <div style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{ width: 26, height: 26, borderRadius: 7, background: `${isResolved ? '#10b981' : urgColor}14`, border: `1px solid ${isResolved ? '#10b981' : urgColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                          {isResolved ? <CheckCircle2 style={{ width: 12, height: 12, color: '#10b981' }} /> : isOverdue ? <AlertTriangle style={{ width: 11, height: 11, color: urgColor }} /> : <Clock style={{ width: 11, height: 11, color: urgColor }} />}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2, flexWrap: 'wrap' }}>
                                            <span style={{ background: `${urgColor}16`, border: `1px solid ${urgColor}25`, color: urgColor, fontSize: 7, fontWeight: 800, padding: '1px 5px', borderRadius: 8 }}>{isOverdue ? (isFR ? 'EN RETARD' : 'OVERDUE') : (isFR ? 'BIENTÔT' : 'DUE SOON')}</span>
                                            <span style={{ background: `${sm.color}14`, border: `1px solid ${sm.color}22`, color: sm.color, fontSize: 7, fontWeight: 700, padding: '1px 5px', borderRadius: 8 }}>{sm.label}</span>
                                            <span style={{ color: textSec, fontSize: 8, fontWeight: 700 }}>{dp.ref}</span>
                                          </div>
                                          <div style={{ color: textPri, fontSize: 10, fontWeight: 700 }}>{dp.sfLabel}</div>
                                          <div style={{ color: textSec, fontSize: 8 }}>{isFR ? 'De :' : 'From:'} {dp.fromLeadName} · {dp.sentAt}</div>
                                        </div>
                                      </div>

                                      {/* Message body */}
                                      {!isResolved && (
                                        <div style={{ padding: '0 12px 10px' }}>
                                          <div style={{ padding: '8px 10px', borderRadius: 8, background: isDark ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.04)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`, marginBottom: 8 }}>
                                            <pre style={{ color: textPri, fontSize: 9, lineHeight: 1.7, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{dp.message}</pre>
                                          </div>

                                          {/* Acknowledge */}
                                          {dp.status === 'sent' && (
                                            <button
                                              disabled={isActioning}
                                              onClick={() => { setPromptActioning(dp.id); setTimeout(() => { acknowledgePrompt(dp.id); setPromptActioning(null); }, 600); }}
                                              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 14px', borderRadius: 7, background: `${urgColor}12`, border: `1px solid ${urgColor}28`, color: urgColor, fontSize: 9, fontWeight: 800, cursor: isActioning ? 'default' : 'pointer' }}
                                            >
                                              {isActioning ? <RefreshCw style={{ width: 10, height: 10 }} className="animate-spin" /> : <Check style={{ width: 10, height: 10 }} />}
                                              {isFR ? 'Accuser réception' : 'Acknowledge receipt'}
                                            </button>
                                          )}

                                          {/* Action choices */}
                                          {(dp.status === 'acknowledged' || dp.status === 'date-change-rejected') && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                              {/* Upload */}
                                              <div style={{ padding: '9px 11px', borderRadius: 9, background: isDark ? 'rgba(16,185,129,0.06)' : '#f0fdf9', border: '1px solid rgba(16,185,129,0.2)' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                                                  <Upload style={{ width: 11, height: 11, color: '#10b981' }} />
                                                  <span style={{ color: '#10b981', fontSize: 9, fontWeight: 800 }}>{isFR ? 'Déposer le document' : 'Upload document & submit link'}</span>
                                                </div>
                                                <div style={{ display: 'flex', gap: 5 }}>
                                                  <input value={linkVal} onChange={e => setPromptLinkInputs(p => ({ ...p, [dp.id]: e.target.value }))} placeholder="https://accenture.sharepoint.com/..." style={{ flex: 1, padding: '5px 8px', borderRadius: 6, background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${linkVal.startsWith('https://') ? '#10b98150' : isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textPri, fontSize: 9, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                                                  <button disabled={!linkVal.startsWith('https://') || isActioning} onClick={() => { if (!linkVal.startsWith('https://')) return; setPromptActioning(dp.id); setTimeout(() => { consultantUploadDeliverable(dp.id, linkVal); setPromptActioning(null); setPromptLinkInputs(p => { const n = { ...p }; delete n[dp.id]; return n; }); }, 900); }} style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '5px 10px', borderRadius: 6, background: linkVal.startsWith('https://') ? 'rgba(16,185,129,0.14)' : 'transparent', border: `1px solid ${linkVal.startsWith('https://') ? 'rgba(16,185,129,0.3)' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: linkVal.startsWith('https://') ? '#10b981' : textSec, fontSize: 9, fontWeight: 700, cursor: linkVal.startsWith('https://') ? 'pointer' : 'default', flexShrink: 0 }}>
                                                    {isActioning ? <RefreshCw style={{ width: 10, height: 10 }} className="animate-spin" /> : <><Send style={{ width: 9, height: 9 }} />{isFR ? 'Soumettre' : 'Submit'}</>}
                                                  </button>
                                                </div>
                                              </div>
                                              {/* Date change */}
                                              <div style={{ padding: '9px 11px', borderRadius: 9, background: isDark ? 'rgba(245,158,11,0.06)' : '#fffbeb', border: '1px solid rgba(245,158,11,0.2)' }}>
                                                <button onClick={() => setPromptShowDateForm(p => ({ ...p, [dp.id]: !p[dp.id] }))} style={{ display: 'flex', alignItems: 'center', gap: 5, width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: showDate ? 8 : 0 }}>
                                                  <Calendar style={{ width: 11, height: 11, color: '#f59e0b' }} />
                                                  <span style={{ color: '#f59e0b', fontSize: 9, fontWeight: 800 }}>{isFR ? 'Demander un report de délai' : 'Request a due-date extension'}</span>
                                                  {showDate ? <ChevronUp style={{ width: 11, height: 11, color: '#f59e0b', marginLeft: 'auto' }} /> : <ChevronDown style={{ width: 11, height: 11, color: '#f59e0b', marginLeft: 'auto' }} />}
                                                </button>
                                                {showDate && (
                                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                                    <input type="date" value={dateVal} onChange={e => setPromptDateInputs(p => ({ ...p, [dp.id]: e.target.value }))} style={{ width: '100%', boxSizing: 'border-box', padding: '5px 8px', borderRadius: 6, background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${dateVal ? '#f59e0b50' : isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textPri, fontSize: 9, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                                                    <input value={reasonVal} onChange={e => setPromptReasonInputs(p => ({ ...p, [dp.id]: e.target.value }))} placeholder={isFR ? 'Motif (obligatoire)...' : 'Reason (required)...'} style={{ width: '100%', boxSizing: 'border-box', padding: '5px 8px', borderRadius: 6, background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${reasonVal ? '#f59e0b50' : isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textPri, fontSize: 9, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                                                    <button disabled={!dateVal || !reasonVal || isActioning} onClick={() => { if (!dateVal || !reasonVal) return; setPromptActioning(dp.id); setTimeout(() => { requestDateChange(dp.id, dateVal, reasonVal); setPromptActioning(null); setPromptShowDateForm(p => ({ ...p, [dp.id]: false })); }, 700); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '6px', borderRadius: 6, background: (dateVal && reasonVal) ? 'rgba(245,158,11,0.14)' : 'transparent', border: `1px solid ${(dateVal && reasonVal) ? 'rgba(245,158,11,0.3)' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: (dateVal && reasonVal) ? '#f59e0b' : textSec, fontSize: 9, fontWeight: 700, cursor: (dateVal && reasonVal) ? 'pointer' : 'default' }}>
                                                      {isActioning ? <RefreshCw style={{ width: 10, height: 10 }} className="animate-spin" /> : <><Send style={{ width: 9, height: 9 }} />{isFR ? 'Envoyer la demande au Lead' : 'Send request to Lead — KRONOS will escalate'}</>}
                                                    </button>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          )}

                                          {/* Awaiting approval */}
                                          {dp.status === 'date-change-requested' && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 10px', borderRadius: 8, background: isDark ? 'rgba(245,158,11,0.08)' : '#fffbeb', border: '1px solid rgba(245,158,11,0.25)' }}>
                                              <RefreshCw style={{ width: 11, height: 11, color: '#f59e0b', animation: 'spin 3s linear infinite' }} />
                                              <div>
                                                <div style={{ color: '#f59e0b', fontSize: 9, fontWeight: 800 }}>{isFR ? 'Demande envoyée — en attente du Lead' : 'Request sent — awaiting lead decision'}</div>
                                                {dp.requestedDate && <div style={{ color: textSec, fontSize: 8 }}>{isFR ? `Proposé : ${dp.requestedDate}` : `Proposed: ${dp.requestedDate}`}{dp.requestedDateReason && ` · ${dp.requestedDateReason}`}</div>}
                                              </div>
                                            </div>
                                          )}

                                          {/* Approved */}
                                          {dp.status === 'date-change-approved' && (
                                            <div style={{ padding: '8px 10px', borderRadius: 8, background: isDark ? 'rgba(16,185,129,0.08)' : '#f0fdf9', border: '1px solid rgba(16,185,129,0.25)' }}>
                                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                                                <CheckCircle2 style={{ width: 11, height: 11, color: '#10b981' }} />
                                                <span style={{ color: '#10b981', fontSize: 9, fontWeight: 800 }}>{isFR ? `Approuvé — nouvelle échéance : ${dp.approvedDate}` : `Approved — new due date: ${dp.approvedDate}`}</span>
                                              </div>
                                              <div style={{ color: textSec, fontSize: 8, marginBottom: 7 }}>{isFR ? 'KRONOS a mis à jour le calendrier et PowerBI.' : 'KRONOS updated the schedule and PowerBI. Upload by the new date.'}</div>
                                              <div style={{ display: 'flex', gap: 5 }}>
                                                <input value={linkVal} onChange={e => setPromptLinkInputs(p => ({ ...p, [dp.id]: e.target.value }))} placeholder="https://accenture.sharepoint.com/..." style={{ flex: 1, padding: '5px 8px', borderRadius: 6, background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${linkVal.startsWith('https://') ? '#10b98150' : isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`, color: textPri, fontSize: 9, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                                                <button disabled={!linkVal.startsWith('https://')} onClick={() => { if (!linkVal.startsWith('https://')) return; consultantUploadDeliverable(dp.id, linkVal); setPromptLinkInputs(p => { const n = { ...p }; delete n[dp.id]; return n; }); }} style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '5px 9px', borderRadius: 6, background: linkVal.startsWith('https://') ? 'rgba(16,185,129,0.14)' : 'transparent', border: `1px solid ${linkVal.startsWith('https://') ? 'rgba(16,185,129,0.3)' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, color: linkVal.startsWith('https://') ? '#10b981' : textSec, fontSize: 9, fontWeight: 700, cursor: linkVal.startsWith('https://') ? 'pointer' : 'default', flexShrink: 0 }}>
                                                  <Send style={{ width: 9, height: 9 }} />
                                                </button>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* Resolved state */}
                                      {isResolved && (
                                        <div style={{ padding: '6px 12px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
                                          <CheckCircle2 style={{ width: 11, height: 11, color: '#10b981', flexShrink: 0 }} />
                                          <span style={{ color: '#10b981', fontSize: 9, fontWeight: 700 }}>{isFR ? 'Livrable déposé — KRONOS & PowerBI mis à jour ✓' : 'Deliverable uploaded — KRONOS & PowerBI updated ✓'}</span>
                                          {dp.uploadedLink && <span style={{ color: textSec, fontSize: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{dp.uploadedLink}</span>}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                      {/* ── end delivery inbox ── */}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {SUBFOLDER_STRUCTURE.map(sf => {
                          const state = selectedP.subfolders[sf.id];
                          const exists = state?.created;
                          const hasLink = !!state?.deliverableLink;
                          const key = `${selectedProject}-${sf.id}`;
                          const isUploading = uploading === key;
                          const wasUploaded = uploaded.has(key) || hasLink;
                          const linkVal = linkInputs[key] ?? '';

                          return (
                            <div key={sf.id} style={{
                              borderRadius: 12, padding: 14, transition: 'all 0.2s',
                              background: wasUploaded ? green + '06' : exists ? sf.color + '05' : isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc',
                              border: `1px solid ${wasUploaded ? green + '25' : exists ? sf.color + '20' : isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0'}`,
                            }}>
                              {/* Folder header */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                <div style={{ width: 30, height: 30, borderRadius: 8, background: (wasUploaded ? green : sf.color) + '15', border: `1px solid ${(wasUploaded ? green : sf.color)}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  {wasUploaded
                                    ? <CheckCircle2 style={{ width: 15, height: 15, color: green }} />
                                    : exists
                                      ? <FolderOpen style={{ width: 15, height: 15, color: sf.color }} />
                                      : <Circle style={{ width: 15, height: 15, color: textSec, opacity: 0.4 }} />}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ color: exists ? textPri : textSec, fontWeight: 700, fontSize: 12 }}>{sf.label}</div>
                                  <div style={{ color: textSec, fontSize: 9 }}>
                                    {wasUploaded ? (isFR ? 'Livrable soumis' : 'Deliverable submitted')
                                      : exists ? (isFR ? 'Dossier créé — en attente de livrable' : 'Folder created — awaiting deliverable')
                                      : (isFR ? 'Dossier non créé' : 'Folder not provisioned')}
                                  </div>
                                </div>
                                {wasUploaded && <div style={{ width: 8, height: 8, borderRadius: '50%', background: green, boxShadow: `0 0 6px ${green}` }} />}
                              </div>

                              {/* Link display if uploaded */}
                              {wasUploaded && state?.deliverableLink && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', background: isDark ? 'rgba(255,255,255,0.03)' : '#f1faf7', border: `1px solid ${green}15`, borderRadius: 7 }}>
                                  <Link2 style={{ width: 10, height: 10, color: green, flexShrink: 0 }} />
                                  <span style={{ color: green, fontSize: 9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{state.deliverableLink}</span>
                                </div>
                              )}

                              {/* Upload form — only if folder exists and not yet uploaded */}
                              {exists && !wasUploaded && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <input
                                    value={linkVal}
                                    onChange={e => setLinkInputs(prev => ({ ...prev, [key]: e.target.value }))}
                                    placeholder="https://accenture.sharepoint.com/..."
                                    style={{
                                      width: '100%', boxSizing: 'border-box',
                                      background: isDark ? 'rgba(255,255,255,0.04)' : '#fff',
                                      border: `1px solid ${linkVal.startsWith('https://') ? sf.color + '50' : border}`,
                                      borderRadius: 7, padding: '7px 10px', color: textPri,
                                      fontSize: 10, outline: 'none',
                                    }}
                                  />
                                  <button
                                    onClick={() => handleUpload(selectedProject!, sf.id)}
                                    disabled={!linkVal.startsWith('https://') || !!uploading}
                                    style={{
                                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                      padding: '7px', borderRadius: 7, fontSize: 10, fontWeight: 700, cursor: linkVal.startsWith('https://') ? 'pointer' : 'default',
                                      background: linkVal.startsWith('https://') ? sf.color + '15' : 'transparent',
                                      border: `1px solid ${linkVal.startsWith('https://') ? sf.color + '35' : border}`,
                                      color: linkVal.startsWith('https://') ? sf.color : textSec,
                                      transition: 'all 0.15s',
                                    }}>
                                    {isUploading
                                      ? <><RefreshCw style={{ width: 11, height: 11 }} className="animate-spin" /> {isFR ? 'Soumission...' : 'Submitting...'}</>
                                      : <><Upload style={{ width: 11, height: 11 }} /> {isFR ? 'Soumettre à PowerBI' : 'Submit to PowerBI'}</>}
                                  </button>
                                </div>
                              )}

                              {/* Not provisioned state */}
                              {!exists && (
                                <div style={{ padding: '6px 8px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${border}`, borderRadius: 7, textAlign: 'center' }}>
                                  <span style={{ color: textSec, fontSize: 9 }}>{isFR ? 'En attente du Lead pour créer ce dossier' : 'Awaiting Lead to provision this folder'}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TICKETS TAB */}
                  {activeProjectTab === 'tickets' && (
                    <div>
                      {/* Create ticket button */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <span style={{ color: textPri, fontSize: 12, fontWeight: 700 }}>{isFR ? 'Tickets JIRA' : 'JIRA Tickets'}</span>
                        <button
                          onClick={() => setShowTicketForm(!showTicketForm)}
                          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, background: '#ef4444' + '12', border: `1px solid ${'#ef4444'}30`, color: '#ef4444', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                          {showTicketForm ? <><X style={{ width: 11, height: 11 }} />{isFR ? 'Annuler' : 'Cancel'}</> : <><Plus style={{ width: 11, height: 11 }} />{isFR ? 'Créer Ticket' : 'Create Ticket'}</>}
                        </button>
                      </div>

                      {/* Ticket creation form */}
                      {showTicketForm && (
                        <div style={{ marginBottom: 14, padding: 14, borderRadius: 12, background: isDark ? 'rgba(239,68,68,0.05)' : '#fff5f5', border: '1px solid rgba(239,68,68,0.2)' }}>
                          <div style={{ color: '#ef4444', fontSize: 11, fontWeight: 700, marginBottom: 10 }}>{isFR ? 'Nouveau Ticket JIRA' : 'New JIRA Ticket'}</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {/* Workflow toggle */}
                            <div>
                              <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
                                {isFR ? 'Workflow' : 'Workflow'}
                              </div>
                              <div style={{ display: 'flex', gap: 6 }}>
                                {(['AMRP', 'AMRB', 'MAC3'] as const).map(w => {
                                  const isSel = ticketWorkflow === w;
                                  const wColor = w === 'MAC3' ? '#10b981' : w === 'AMRB' ? '#f59e0b' : '#00e5ff';
                                  return (
                                    <button
                                      key={w}
                                      type="button"
                                      onClick={e => { e.stopPropagation(); setTicketWorkflow(w); }}
                                      style={{ flex: 1, padding: '7px 0', borderRadius: 7, border: `2px solid ${isSel ? wColor : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`, background: isSel ? wColor + '18' : 'transparent', color: isSel ? wColor : isDark ? '#64748b' : '#94a3b8', fontSize: 12, fontWeight: 800, cursor: 'pointer', transition: 'all 0.15s' }}
                                    >
                                      {w}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            <input
                              value={ticketDraft.title}
                              onChange={e => setTicketDraft(p => ({ ...p, title: e.target.value }))}
                              placeholder={isFR ? 'Titre du ticket...' : 'Ticket title...'}
                              style={{ width: '100%', boxSizing: 'border-box', background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', border: `1px solid ${ticketDraft.title ? '#ef4444' + '40' : border}`, borderRadius: 8, padding: '8px 10px', color: textPri, fontSize: 11, outline: 'none' }}
                            />
                            <div style={{ display: 'flex', gap: 8 }}>
                              <select value={ticketDraft.type} onChange={e => setTicketDraft(p => ({ ...p, type: e.target.value }))}
                                style={{ flex: 1, background: isDark ? '#0d1829' : '#fff', border: `1px solid ${border}`, borderRadius: 8, padding: '7px 8px', color: textPri, fontSize: 10, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}>
                                {TICKET_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                              </select>
                              <select value={ticketDraft.priority} onChange={e => setTicketDraft(p => ({ ...p, priority: e.target.value }))}
                                style={{ flex: 1, background: isDark ? '#0d1829' : '#fff', border: `1px solid ${border}`, borderRadius: 8, padding: '7px 8px', color: textPri, fontSize: 10, outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}>
                                {TICKET_PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                            </div>
                            <textarea
                              value={ticketDraft.description}
                              onChange={e => setTicketDraft(p => ({ ...p, description: e.target.value }))}
                              placeholder={isFR ? 'Description, critères d\'acceptation, notes techniques...' : 'Description, acceptance criteria, technical notes...'}
                              rows={3}
                              style={{ width: '100%', boxSizing: 'border-box', background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', border: `1px solid ${border}`, borderRadius: 8, padding: '8px 10px', color: textPri, fontSize: 10, outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
                            />
                            <button
                              onClick={() => handleCreateTicket(selectedProject!)}
                              disabled={!ticketDraft.title.trim() || creatingTicket}
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px', borderRadius: 8, background: ticketDraft.title ? '#ef4444' + '15' : 'transparent', border: `1px solid ${ticketDraft.title ? '#ef4444' + '35' : border}`, color: ticketDraft.title ? '#ef4444' : textSec, fontSize: 11, fontWeight: 700, cursor: ticketDraft.title ? 'pointer' : 'default' }}>
                              {ticketSuccess ? <><Check style={{ width: 13, height: 13 }} />{isFR ? 'Ticket créé!' : 'Ticket created!'}</>
                                : creatingTicket ? <><RefreshCw style={{ width: 13, height: 13 }} className="animate-spin" />{isFR ? 'Création...' : 'Creating...'}</>
                                : <><Send style={{ width: 13, height: 13 }} />{isFR ? 'Créer dans JIRA' : 'Create in JIRA'}</>}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Ticket list */}
                      {selectedP.jiraTickets.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: 30, color: textSec, fontSize: 11 }}>
                          {isFR ? 'Aucun ticket JIRA pour ce projet' : 'No JIRA tickets for this project yet'}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {selectedP.jiraTickets.map(t => {
                            const status = (t.status as TicketStatus) in STATUS_META ? t.status as TicketStatus : 'To Do';
                            const meta = STATUS_META[status];
                            const prioColor = t.priority?.startsWith('P1') ? '#ef4444' : t.priority?.startsWith('P2') ? '#f59e0b' : t.priority?.startsWith('P3') ? '#00e5ff' : textSec;
                            const wColor = t.workflow === 'MAC3' ? green : t.workflow === 'AMRB' ? '#f59e0b' : '#00e5ff';
                            const isExpanded = expandedTicket === t.key;
                            const isEditingThisDesc = editingDesc === t.key;

                            return (
                              <div key={t.key} style={{ borderRadius: 12, border: `1px solid ${isExpanded ? meta.color + '35' : border}`, background: isExpanded ? (isDark ? `${meta.color}06` : `${meta.color}04`) : (isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc'), transition: 'all 0.2s', overflow: 'hidden' }}>
                                {/* Ticket header row — always visible */}
                                <button
                                  onClick={() => setExpandedTicket(isExpanded ? null : t.key)}
                                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                                >
                                  {/* Status dot */}
                                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color, boxShadow: `0 0 6px ${meta.color}60`, flexShrink: 0 }} />
                                  {/* Workflow badge */}
                                  <span style={{ fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 4, background: wColor + '15', color: wColor, border: `1px solid ${wColor}25`, flexShrink: 0 }}>{t.workflow}</span>
                                  {/* Key */}
                                  <span style={{ color: '#ef4444', fontSize: 10, fontWeight: 700, flexShrink: 0 }}>{t.key}</span>
                                  {/* Title */}
                                  <span style={{ color: textPri, fontSize: 11, fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{t.title}</span>
                                  {/* Priority + Status pill */}
                                  <span style={{ color: prioColor, fontSize: 9, fontWeight: 600, flexShrink: 0 }}>{t.priority}</span>
                                  <span style={{ padding: '2px 8px', borderRadius: 20, background: meta.color + '15', border: `1px solid ${meta.color}30`, color: meta.color, fontSize: 9, fontWeight: 700, flexShrink: 0 }}>
                                    {meta.icon} {t.status}
                                  </span>
                                  <ChevronRight style={{ width: 12, height: 12, color: textSec, transition: 'transform 0.2s', transform: isExpanded ? 'rotate(90deg)' : 'none', flexShrink: 0 }} />
                                </button>

                                {/* Expanded panel */}
                                {isExpanded && (
                                  <div style={{ borderTop: `1px solid ${border}`, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>

                                    {/* KRONOS agent hint */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 8, background: isDark ? 'rgba(0,229,255,0.05)' : '#f0fdff', border: `1px solid rgba(0,229,255,0.18)` }}>
                                      <Zap style={{ width: 11, height: 11, color: '#00e5ff', flexShrink: 0 }} />
                                      <span style={{ color: '#00e5ff', fontSize: 10, fontWeight: 600 }}>KRONOS: </span>
                                      <span style={{ color: textSec, fontSize: 10 }}>{meta.agentHint}</span>
                                    </div>

                                    {/* Status transition buttons */}
                                    <div>
                                      <div style={{ color: textSec, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                                        {isFR ? 'Changer le statut' : 'Change Status'}
                                      </div>
                                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                        {TICKET_STATUSES.map(s => {
                                          const sm = STATUS_META[s];
                                          const isCurrent = status === s;
                                          const isReachable = meta.next.includes(s);
                                          return (
                                            <button
                                              key={s}
                                              disabled={isCurrent || (!isReachable && s !== status)}
                                              onClick={() => {
                                                if (!isCurrent && isReachable) {
                                                  onUpdateJiraTicket(selectedProject!, t.key, { status: s });
                                                }
                                              }}
                                              title={!isReachable && !isCurrent ? `Cannot jump to "${s}" from "${status}"` : undefined}
                                              style={{
                                                padding: '5px 10px', borderRadius: 7, fontSize: 9, fontWeight: 700, cursor: isCurrent ? 'default' : isReachable ? 'pointer' : 'not-allowed',
                                                border: `1.5px solid ${isCurrent ? sm.color + '60' : isReachable ? sm.color + '40' : border}`,
                                                background: isCurrent ? sm.color + '20' : isReachable ? sm.color + '08' : 'transparent',
                                                color: isCurrent ? sm.color : isReachable ? sm.color : textSec,
                                                opacity: !isCurrent && !isReachable ? 0.4 : 1,
                                                transition: 'all 0.15s',
                                                display: 'flex', alignItems: 'center', gap: 4,
                                              }}
                                            >
                                              <span>{sm.icon}</span>
                                              <span>{s}</span>
                                              {isCurrent && <span style={{ fontSize: 7, opacity: 0.7 }}>✓</span>}
                                            </button>
                                          );
                                        })}
                                      </div>
                                      <div style={{ marginTop: 5, color: textSec, fontSize: 8 }}>
                                        {isFR ? 'KRONOS applique les transitions de workflow — seules les étapes valides sont actives.' : 'KRONOS enforces workflow transitions — only valid next steps are enabled.'}
                                      </div>
                                    </div>

                                    {/* Description section */}
                                    <div>
                                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                                        <div style={{ color: textSec, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                          {isFR ? 'Description' : 'Description'}
                                        </div>
                                        {!isEditingThisDesc && (
                                          <button
                                            onClick={() => { setEditingDesc(t.key); setDescDraft(t.description ?? ''); }}
                                            style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 6, background: 'transparent', border: `1px solid ${border}`, color: textSec, fontSize: 9, cursor: 'pointer' }}
                                          >
                                            <Activity style={{ width: 9, height: 9 }} />
                                            {t.description ? (isFR ? 'Modifier' : 'Edit') : (isFR ? 'Ajouter' : 'Add')}
                                          </button>
                                        )}
                                      </div>

                                      {isEditingThisDesc ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                          <textarea
                                            value={descDraft}
                                            onChange={e => setDescDraft(e.target.value)}
                                            autoFocus
                                            placeholder={isFR ? 'Critères d\'acceptation, portée technique, notes d\'implémentation...' : 'Acceptance criteria, technical scope, implementation notes...'}
                                            rows={4}
                                            style={{ width: '100%', boxSizing: 'border-box', background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', border: `1px solid rgba(0,229,255,0.3)`, borderRadius: 8, padding: '8px 10px', color: textPri, fontSize: 10, outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }}
                                          />
                                          <div style={{ display: 'flex', gap: 6 }}>
                                            <button
                                              onClick={() => {
                                                setSavingDesc(true);
                                                setTimeout(() => {
                                                  onUpdateJiraTicket(selectedProject!, t.key, { description: descDraft });
                                                  setEditingDesc(null);
                                                  setSavingDesc(false);
                                                }, 400);
                                              }}
                                              disabled={savingDesc}
                                              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7, background: 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.3)', color: '#00e5ff', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}
                                            >
                                              {savingDesc ? <RefreshCw style={{ width: 11, height: 11 }} className="animate-spin" /> : <Check style={{ width: 11, height: 11 }} />}
                                              {isFR ? 'Enregistrer' : 'Save'}
                                            </button>
                                            <button
                                              onClick={() => setEditingDesc(null)}
                                              style={{ padding: '6px 10px', borderRadius: 7, background: 'transparent', border: `1px solid ${border}`, color: textSec, fontSize: 10, cursor: 'pointer' }}
                                            >
                                              {isFR ? 'Annuler' : 'Cancel'}
                                            </button>
                                          </div>
                                        </div>
                                      ) : t.description ? (
                                        <div style={{ padding: '8px 10px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: `1px solid ${border}`, color: textPri, fontSize: 10, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                                          {t.description}
                                        </div>
                                      ) : (
                                        <div style={{ padding: '8px 10px', borderRadius: 8, background: 'transparent', border: `1px dashed ${border}`, color: textSec, fontSize: 10, fontStyle: 'italic' }}>
                                          {isFR ? 'Aucune description — cliquez Ajouter pour documenter ce ticket.' : 'No description yet — click Add to document this ticket.'}
                                        </div>
                                      )}
                                    </div>

                                    {/* External link */}
                                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                      <a href={t.url} target="_blank" rel="noreferrer"
                                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', fontSize: 10, fontWeight: 600, textDecoration: 'none' }}>
                                        <ExternalLink style={{ width: 11, height: 11 }} /> {isFR ? 'Ouvrir dans JIRA' : 'Open in JIRA'}
                                      </a>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function DeliveryWorkspacePage({ theme, language, setCurrentPage }: Props) {
  const isFR = language === 'FR';
  const isDark = theme === 'dark';
  const { projects, submitDeliverable, addJiraTicket, updateJiraTicket } = useWorkspace();

  const [animPhase, setAnimPhase] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'business-analyst' | 'moe-consultant'>('all');
  const [filterPerimeter, setFilterPerimeter] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'assigned' | 'available'>('all');
  const [activeView, setActiveView] = useState<'consultants' | 'workload'>('consultants');
  const [openWorkspace, setOpenWorkspace] = useState<string | null>(null);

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

  const allRefs = Object.keys(projects);

  const allPerimeters = useMemo(() => {
    const set = new Set(ALL_CONSULTANTS.map(c => c.perimeter));
    return Array.from(set).sort();
  }, []);

  const getConsultantAssignments = (c: typeof ALL_CONSULTANTS[0]) =>
    allRefs.filter(r => projects[r].assignedBA?.id === c.id || projects[r].assignedMOE?.id === c.id);

  const getConsultantDeliverables = (c: typeof ALL_CONSULTANTS[0]) => {
    let count = 0;
    allRefs.forEach(r => {
      if (projects[r].assignedBA?.id === c.id)
        count += Object.values(projects[r].subfolders).filter(s => s.deliverableLink).length;
    });
    return count;
  };

  const getConsultantTickets = (c: typeof ALL_CONSULTANTS[0]) => {
    let count = 0;
    allRefs.forEach(r => {
      if (projects[r].assignedMOE?.id === c.id) count += projects[r].jiraTickets.length;
    });
    return count;
  };

  const getPendingDeliverables = (c: typeof ALL_CONSULTANTS[0]) => {
    let count = 0;
    allRefs.forEach(r => {
      if (projects[r].assignedBA?.id === c.id) {
        const subs = projects[r].subfolders;
        count += Object.values(subs).filter(s => s.created && !s.deliverableLink).length;
      }
    });
    return count;
  };

  const filteredConsultants = useMemo(() => {
    return ALL_CONSULTANTS.filter(c => {
      if (filterRole !== 'all' && c.role !== filterRole) return false;
      if (filterPerimeter !== 'all' && c.perimeter !== filterPerimeter) return false;
      if (filterStatus !== 'all') {
        const isAssigned = getConsultantAssignments(c).length > 0;
        if (filterStatus === 'assigned' && !isAssigned) return false;
        if (filterStatus === 'available' && isAssigned) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.perimeter.toLowerCase().includes(q);
      }
      return true;
    });
  }, [searchQuery, filterRole, filterPerimeter, filterStatus, projects]);

  const totalAssigned = ALL_CONSULTANTS.filter(c => getConsultantAssignments(c).length > 0).length;
  const totalAvailable = ALL_CONSULTANTS.length - totalAssigned;
  const baCount = ALL_CONSULTANTS.filter(c => c.role === 'business-analyst').length;
  const moeCount = ALL_CONSULTANTS.filter(c => c.role === 'moe-consultant').length;

  const perimeterDistribution = useMemo(() => {
    const dist: Record<string, { total: number; assigned: number }> = {};
    ALL_CONSULTANTS.forEach(c => {
      if (!dist[c.perimeter]) dist[c.perimeter] = { total: 0, assigned: 0 };
      dist[c.perimeter].total++;
      if (getConsultantAssignments(c).length > 0) dist[c.perimeter].assigned++;
    });
    return Object.entries(dist).sort((a, b) => b[1].total - a[1].total);
  }, [projects]);

  const kpis = [
    { label: isFR ? 'Total Effectifs' : 'Total Workforce', value: ALL_CONSULTANTS.length, color: amber, icon: Users },
    { label: isFR ? 'Assignes' : 'Assigned', value: totalAssigned, color: green, icon: UserCheck },
    { label: isFR ? 'Disponibles' : 'Available', value: totalAvailable, color: cyan, icon: Clock },
    { label: 'BA', value: baCount, color: amber, icon: Briefcase },
    { label: 'MOE', value: moeCount, color: red, icon: Wrench },
    { label: isFR ? 'Perimetres' : 'Perimeters', value: allPerimeters.length, color: '#0891b2', icon: GitBranch },
  ];

  const aiInsights = [];
  if (totalAvailable > totalAssigned) {
    aiInsights.push({ severity: 'info' as const, text: isFR ? `${totalAvailable} consultants sont disponibles. Capacite de livraison sous-utilisee. Recommandation: equilibrer les charges.` : `${totalAvailable} consultants are available. Delivery capacity is underutilized. Recommendation: rebalance workloads.` });
  }
  const overloaded = perimeterDistribution.filter(([, d]) => d.assigned > 0 && d.assigned / d.total > 0.8);
  if (overloaded.length > 0) {
    aiInsights.push({ severity: 'warning' as const, text: isFR ? `Perimetres a charge elevee: ${overloaded.map(([p]) => p).join(', ')}.` : `High-load perimeters: ${overloaded.map(([p]) => p).join(', ')}.` });
  }
  const unassignedActive = allRefs.filter(r => projects[r].spCreated && (!projects[r].assignedBA || !projects[r].assignedMOE));
  if (unassignedActive.length > 0) {
    aiInsights.push({ severity: 'critical' as const, text: isFR ? `${unassignedActive.length} projet(s) actif(s) avec couverture incomplete.` : `${unassignedActive.length} active project(s) with incomplete coverage.` });
  }

  const openConsultant = openWorkspace ? ALL_CONSULTANTS.find(c => c.id === openWorkspace) : null;

  return (
    <div className={`min-h-screen ${sectionBg}`} style={{ paddingTop: 64 }}>
      {/* Full workspace modal */}
      {openConsultant && (
        <ConsultantWorkspace
          consultant={openConsultant}
          projects={projects}
          allRefs={allRefs}
          isDark={isDark}
          isFR={isFR}
          onClose={() => setOpenWorkspace(null)}
          onSubmitDeliverable={submitDeliverable}
          onAddJiraTicket={addJiraTicket}
          onUpdateJiraTicket={updateJiraTicket}
        />
      )}

      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {/* Breadcrumb */}
        <div className={`flex items-center gap-3 mb-2 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <button onClick={() => setCurrentPage('mac3')} className={`flex items-center gap-1.5 text-xs font-medium ${textSecondary} hover:text-[#00e5ff] transition-colors`}>
            <ArrowLeft className="w-3.5 h-3.5" />
            MAC3
          </button>
          <span className={textSecondary}>/</span>
          <span className="text-xs font-bold" style={{ color: amber }}>
            {isFR ? 'Espace Livraison' : 'Delivery Workspace'}
          </span>
        </div>

        {/* Header */}
        <div className={`flex items-start justify-between mb-6 transition-all duration-500 delay-100 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${amber}15`, border: `1px solid ${amber}25` }}>
              <Wrench className="w-5 h-5" style={{ color: amber }} />
            </div>
            <div>
              <h1 className={`text-xl font-bold ${textPrimary}`}>
                {isFR ? 'Espace Consultants Livraison' : 'Delivery Consultant Workspace'}
              </h1>
              <p className={`text-xs ${textSecondary}`}>
                {isFR ? 'Visibilite projets, soumission livrables, tickets, equilibrage des charges' : 'Project visibility, deliverable submission, tickets, workload balancing'}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
            <Shield className="w-3 h-3" />
            {ALL_CONSULTANTS.length} {isFR ? 'Effectifs' : 'Workforce'}
          </div>
        </div>

        {/* KPI Bar */}
        <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4 mb-6 transition-all duration-500 delay-200 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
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

        {/* AI Insights */}
        {aiInsights.length > 0 && (
          <div className={`mb-6 transition-all duration-500 delay-200 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4" style={{ color: cyan }} />
              <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                {isFR ? 'Intelligence KRONOS' : 'KRONOS Intelligence'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {aiInsights.map((ins, i) => (
                <div key={i} className={`rounded-xl border p-4 ${cardBg} ${ins.severity === 'critical' ? (isDark ? 'border-red-500/30' : 'border-red-200') : ins.severity === 'warning' ? (isDark ? 'border-amber-500/30' : 'border-amber-200') : (isDark ? 'border-cyan-500/20' : 'border-cyan-200')}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${ins.severity === 'critical' ? 'bg-red-500' : ins.severity === 'warning' ? 'bg-amber-500' : 'bg-cyan-500'}`} />
                    <span className={`text-[10px] font-bold uppercase ${ins.severity === 'critical' ? 'text-red-400' : ins.severity === 'warning' ? 'text-amber-400' : 'text-cyan-400'}`}>
                      {ins.severity === 'critical' ? (isFR ? 'Critique' : 'Critical') : ins.severity === 'warning' ? (isFR ? 'Attention' : 'Warning') : (isFR ? 'Recommandation' : 'Recommendation')}
                    </span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${textSecondary}`}>{ins.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* View Toggle */}
        <div className={`flex gap-2 mb-5 p-1 rounded-lg ${isDark ? 'bg-black/30' : 'bg-slate-100'}`}>
          <button onClick={() => setActiveView('consultants')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all duration-200 ${activeView === 'consultants' ? 'bg-amber-500/15 text-amber-400 shadow-sm' : `${textSecondary}`}`}
            style={activeView === 'consultants' ? { border: '1px solid rgba(245,158,11,0.25)' } : { border: '1px solid transparent' }}>
            <Users className="w-3.5 h-3.5" />
            {isFR ? 'Annuaire Consultants' : 'Consultant Directory'}
          </button>
          <button onClick={() => setActiveView('workload')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-all duration-200 ${activeView === 'workload' ? 'bg-amber-500/15 text-amber-400 shadow-sm' : `${textSecondary}`}`}
            style={activeView === 'workload' ? { border: '1px solid rgba(245,158,11,0.25)' } : { border: '1px solid transparent' }}>
            <BarChart3 className="w-3.5 h-3.5" />
            {isFR ? 'Equilibrage des Charges' : 'Workload Balancing'}
          </button>
        </div>

        {/* Consultant Directory */}
        {activeView === 'consultants' && (
          <>
            {/* Search + Filters */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-3 mb-4`}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className={`flex items-center gap-2 px-3 py-2 rounded-lg flex-1 min-w-[200px] ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` }}>
                  <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: cyan }} />
                  <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                    placeholder={isFR ? 'Rechercher par nom, email, perimetre...' : 'Search by name, email, perimeter...'}
                    className={`text-[11px] bg-transparent border-none outline-none flex-1 ${textPrimary}`} style={{ minWidth: 0 }} />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-3 h-3" style={{ color: cyan }} />
                  <select value={filterRole} onChange={e => setFilterRole(e.target.value as any)}
                    className={`text-[10px] px-2 py-1.5 rounded-md border outline-none ${textPrimary}`}
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', background: isDark ? '#0d1829' : '#fff', colorScheme: isDark ? 'dark' : 'light' }}>
                    <option value="all">{isFR ? 'Tous les roles' : 'All Roles'}</option>
                    <option value="business-analyst">BA</option>
                    <option value="moe-consultant">MOE</option>
                  </select>
                  <select value={filterPerimeter} onChange={e => setFilterPerimeter(e.target.value)}
                    className={`text-[10px] px-2 py-1.5 rounded-md border outline-none ${textPrimary}`}
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', background: isDark ? '#0d1829' : '#fff', colorScheme: isDark ? 'dark' : 'light' }}>
                    <option value="all">{isFR ? 'Tous perimetres' : 'All Perimeters'}</option>
                    {allPerimeters.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)}
                    className={`text-[10px] px-2 py-1.5 rounded-md border outline-none ${textPrimary}`}
                    style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', background: isDark ? '#0d1829' : '#fff', colorScheme: isDark ? 'dark' : 'light' }}>
                    <option value="all">{isFR ? 'Tous statuts' : 'All Status'}</option>
                    <option value="assigned">{isFR ? 'Assignes' : 'Assigned'}</option>
                    <option value="available">{isFR ? 'Disponibles' : 'Available'}</option>
                  </select>
                </div>
                <span className={`text-[10px] font-semibold ${textSecondary}`}>{filteredConsultants.length} / {ALL_CONSULTANTS.length}</span>
              </div>
            </div>

            {/* Consultant Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredConsultants.map(c => {
                const assignments = getConsultantAssignments(c);
                const deliverables = getConsultantDeliverables(c);
                const tickets = getConsultantTickets(c);
                const pending = getPendingDeliverables(c);
                const roleColor = c.role === 'business-analyst' ? amber : red;
                const isActive = assignments.length > 0;

                return (
                  <div key={c.id} className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden transition-all duration-200 hover:-translate-y-0.5`}
                    style={{ borderLeft: `3px solid ${isActive ? roleColor : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` }}>
                    <div className="p-4">
                      {/* Card header */}
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${roleColor}12`, border: `1px solid ${roleColor}20` }}>
                          <span className="text-[10px] font-bold" style={{ color: roleColor }}>{c.avatar}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <span className={`text-[13px] font-semibold ${textPrimary}`}>{c.name}</span>
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ color: roleColor, background: `${roleColor}12` }}>
                              {c.role === 'business-analyst' ? 'BA' : 'MOE'}
                            </span>
                            {isActive && <div style={{ width: 6, height: 6, borderRadius: '50%', background: green, boxShadow: `0 0 5px ${green}` }} />}
                          </div>
                          <div className={`text-[10px] ${textSecondary} truncate`}>{c.perimeter}</div>
                          <div className={`text-[9px] ${textSecondary} truncate`}>{c.email}</div>
                        </div>
                      </div>

                      {/* Metrics row */}
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                          <div className={`text-[13px] font-bold ${textPrimary}`}>{assignments.length}</div>
                          <div className={`text-[8px] ${textSecondary}`}>{isFR ? 'Projets' : 'Projects'}</div>
                        </div>
                        {c.role === 'business-analyst' ? (
                          <>
                            <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div className="text-[13px] font-bold" style={{ color: green }}>{deliverables}</div>
                              <div className={`text-[8px] ${textSecondary}`}>{isFR ? 'Livrés' : 'Delivered'}</div>
                            </div>
                            <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div className="text-[13px] font-bold" style={{ color: pending > 0 ? '#f59e0b' : textSecondary.replace('text-', '') }}>{pending}</div>
                              <div className={`text-[8px] ${textSecondary}`}>{isFR ? 'En attente' : 'Pending'}</div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div className="text-[13px] font-bold" style={{ color: red }}>{tickets}</div>
                              <div className={`text-[8px] ${textSecondary}`}>JIRA</div>
                            </div>
                            <div className={`text-center p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div className={`text-[13px] font-bold ${textPrimary}`}>{c.perimeter.split(' ')[0]}</div>
                              <div className={`text-[8px] ${textSecondary}`}>{isFR ? 'Equipe' : 'Team'}</div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Progress bar */}
                      {isActive && assignments.length > 0 && (
                        <div className="mb-3">
                          <div className="flex justify-between mb-1">
                            <span className={`text-[9px] ${textSecondary}`}>{isFR ? 'Charge de travail' : 'Workload'}</span>
                            <span className="text-[9px] font-medium" style={{ color: roleColor }}>{assignments.length} {isFR ? 'projets actifs' : 'active projects'}</span>
                          </div>
                          <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                            <div className="h-full rounded-full" style={{ width: `${Math.min(assignments.length * 25, 100)}%`, background: `linear-gradient(90deg, ${roleColor}, ${roleColor}80)` }} />
                          </div>
                        </div>
                      )}

                      {/* Open workspace button */}
                      <button onClick={() => setOpenWorkspace(c.id)}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px', borderRadius: 9, background: roleColor + '10', border: `1px solid ${roleColor}25`, color: roleColor, fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s' }}>
                        <Eye style={{ width: 13, height: 13 }} />
                        {isActive ? (isFR ? 'Ouvrir l\'Espace de Travail' : 'Open Workspace') : (isFR ? 'Disponible — Voir Détails' : 'Available — View Details')}
                        <ChevronRight style={{ width: 13, height: 13 }} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredConsultants.length === 0 && (
              <div className={`text-center py-12 ${textSecondary}`}>
                <Search className="w-8 h-8 mx-auto mb-3 opacity-40" />
                <div className="text-sm font-medium">{isFR ? 'Aucun consultant ne correspond aux filtres' : 'No consultants match the current filters'}</div>
              </div>
            )}
          </>
        )}

        {/* Workload View */}
        {activeView === 'workload' && (
          <div className="space-y-4">
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4" style={{ color: amber }} />
                <span className={`text-sm font-bold ${textPrimary}`}>{isFR ? 'Distribution par Perimetre' : 'Perimeter Distribution'}</span>
              </div>
              <div className="space-y-3">
                {perimeterDistribution.map(([perimeter, data]) => {
                  const utilization = data.total > 0 ? (data.assigned / data.total) * 100 : 0;
                  const barColor = utilization > 80 ? red : utilization > 50 ? amber : green;
                  return (
                    <div key={perimeter} className={`p-3 rounded-lg ${isDark ? 'bg-black/15' : 'bg-slate-50'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-[11px] font-semibold ${textPrimary}`}>{perimeter}</span>
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] ${textSecondary}`}>{data.assigned}/{data.total} {isFR ? 'assignes' : 'assigned'}</span>
                          <span className="text-[10px] font-bold" style={{ color: barColor }}>{Math.round(utilization)}%</span>
                        </div>
                      </div>
                      <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${utilization}%`, background: barColor }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4" style={{ color: green }} />
                <span className={`text-sm font-bold ${textPrimary}`}>{isFR ? 'Matrice de Couverture Projets' : 'Project Coverage Matrix'}</span>
              </div>
              <div className="space-y-2">
                {allRefs.map(ref => {
                  const p = projects[ref];
                  const hasBA = !!p.assignedBA;
                  const hasMOE = !!p.assignedMOE;
                  const hasSP = p.spCreated;
                  const subCount = Object.values(p.subfolders).filter(s => s.created).length;
                  return (
                    <div key={ref} className={`flex items-center gap-3 p-3 rounded-lg ${isDark ? 'bg-black/15' : 'bg-slate-50'}`}>
                      <span className="text-[10px] font-bold w-24 flex-shrink-0" style={{ color: hasSP ? green : amber }}>{ref}</span>
                      <span className={`text-[10px] ${textPrimary} flex-1 truncate font-medium`}>{p.title}</span>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="flex items-center gap-1">
                          <FolderOpen className="w-3 h-3" style={{ color: hasSP ? green : amber }} />
                          <span className={`text-[8px] font-medium ${hasSP ? 'text-emerald-400' : 'text-amber-400'}`}>SP</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <UserCheck className="w-3 h-3" style={{ color: hasBA ? green : red }} />
                          <span className="text-[8px] font-medium" style={{ color: hasBA ? green : red }}>BA</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Wrench className="w-3 h-3" style={{ color: hasMOE ? green : red }} />
                          <span className="text-[8px] font-medium" style={{ color: hasMOE ? green : red }}>MOE</span>
                        </div>
                        <span className={`text-[9px] ${textSecondary} w-12 text-right`}>{subCount}/8</span>
                        {(!hasBA || !hasMOE) && <AlertCircle className="w-3.5 h-3.5" style={{ color: red }} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
