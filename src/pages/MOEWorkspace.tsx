import { useState, useEffect } from 'react';
import {
  FolderOpen, FolderPlus, ExternalLink, Cpu, CheckCircle2,
  GitBranch, Plus, Activity, Bell, BellRing, BarChart2,
  Link2, Upload, Send, ChevronRight, X, Zap, Shield,
} from 'lucide-react';
import { Theme, Language, JiraTicket } from '../types';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

interface Props { theme: Theme; language: Language; }

const WORKFLOWS = ['AMRP', 'AMRB', 'MAC3'] as const;
const JIRA_TYPES = ['Story', 'Bug', 'Task', 'Epic'] as const;
const PRIORITIES = ['P1 - Critical', 'P2 - High', 'P3 - Medium', 'P4 - Low'] as const;

const TYPE_COLORS: Record<string, string> = {
  Story: '#10b981', Bug: '#ef4444', Task: '#00e5ff', Epic: '#f59e0b',
};
const PRIORITY_COLORS: Record<string, string> = {
  'P1 - Critical': '#ef4444', 'P2 - High': '#f59e0b',
  'P3 - Medium': '#00e5ff', 'P4 - Low': '#94a3b8',
};

const MOE_SUBFOLDERS = [
  { id: 'conception', label: 'Conception Technique', labelEN: 'Technical Design', color: '#00e5ff', desc: 'Technical design & architecture' },
  { id: 'dev', label: 'Développement', labelEN: 'Development', color: '#10b981', desc: 'Source code & changelogs' },
  { id: 'tests', label: 'Tests & Recette', labelEN: 'Tests & QA', color: '#f59e0b', desc: 'Test evidence & reports' },
  { id: 'mep', label: 'Mise en Production', labelEN: 'Go-Live', color: '#ef4444', desc: 'Deployment runbooks & go-live' },
  { id: 'suivi-post-mep', label: 'Suivi Post-MEP', labelEN: 'Post-MEP Monitoring', color: '#10b981', desc: 'Post-production monitoring' },
];

function useNotificationBanner(
  refs: string[],
  projects: ReturnType<typeof useWorkspace>['projects'],
) {
  const [notifications, setNotifications] = useState<{ ref: string; shown: boolean }[]>([]);
  const refsKey = refs.join(',');
  useEffect(() => {
    refs.forEach(ref => {
      if (projects[ref]?.moeNotified) {
        setNotifications(prev =>
          prev.find(n => n.ref === ref) ? prev : [...prev, { ref, shown: true }],
        );
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refsKey]);
  const dismiss = (ref: string) =>
    setNotifications(prev => prev.map(n => n.ref === ref ? { ...n, shown: false } : n));
  return { notifications: notifications.filter(n => n.shown), dismiss };
}

const EMPTY_FORM = {
  workflow: 'AMRP' as typeof WORKFLOWS[number],
  type: 'Task' as typeof JIRA_TYPES[number],
  priority: 'P3 - Medium' as typeof PRIORITIES[number],
  title: '',
  description: '',
  attachSubtask: false,
  parentTicketType: 'suivi-travaux' as 'suivi-travaux' | 'devis',
  open: false,
};

export default function MOEWorkspace({ theme, language }: Props) {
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

  const { projects, createMoeFolder, addJiraTicket } = useWorkspace();
  const { user } = useAuth();
  const myPerimeter = user?.perimeter ?? '';

  // Show all assigned MOE projects. When logged in as moe-consultant, filter to own projects.
  // PMO / team-lead / unauth users see all for testing purposes.
  const refs = Object.keys(projects).filter(r => {
    const p = projects[r];
    if (!p.moeNotified || !p.assignedMOE) return false;
    if (!user || user.role === 'pmo' || user.role === 'moe-team-lead' || user.role === 'moa-lead') return true;
    return p.assignedMOE.email === user.email || p.assignedMOE.perimeter === user.perimeter;
  });

  const { notifications, dismiss } = useNotificationBanner(refs, projects);

  const [activeProj, setActiveProj] = useState<string | null>(null);
  const [creatingFolder, setCreatingFolder] = useState<string | null>(null);
  const [agentLog, setAgentLog] = useState<{ msg: string; color: string }[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'folders' | 'jira' | 'activity'>('folders');
  const [jiraForm, setJiraForm] = useState(EMPTY_FORM);
  const [editingTicket, setEditingTicket] = useState<string | null>(null);

  const proj = activeProj ? projects[activeProj] : null;

  const addLog = (msg: string, color: string) =>
    setAgentLog(prev => [{ msg, color }, ...prev].slice(0, 15));

  const handleCreateFolder = (folderId: string, folderLabel: string) => {
    if (!proj || proj.moeSubfolders[folderId] || creatingFolder) return;
    setCreatingFolder(folderId);
    addLog(`Creating technical folder "${folderLabel}"...`, amber);
    setTimeout(() => {
      createMoeFolder(activeProj!, folderId, folderLabel);
      setCreatingFolder(null);
      addLog(`"${folderLabel}" — folder ready at SharePoint.`, green);
    }, 1000);
  };

  const handleCreateAll = () => {
    if (!proj) return;
    MOE_SUBFOLDERS.forEach((sf, i) => {
      if (!proj.moeSubfolders[sf.id])
        setTimeout(() => handleCreateFolder(sf.id, isEN ? sf.labelEN : sf.label), i * 450);
    });
  };

  const handleSubmitJira = () => {
    if (!proj || !jiraForm.title.trim()) return;
    const ticketNum = Math.floor(1000 + Math.random() * 9000);
    const parentRef = jiraForm.attachSubtask
      ? `${activeProj}-${jiraForm.parentTicketType === 'suivi-travaux' ? 'SUIVI' : 'DEVIS'}`
      : undefined;

    const ticket: JiraTicket = {
      key: `${jiraForm.workflow}-${ticketNum}`,
      workflow: jiraForm.workflow,
      title: jiraForm.title,
      description: jiraForm.description,
      type: jiraForm.type,
      priority: jiraForm.priority,
      status: 'To Do',
      url: `https://jira.accenture.com/browse/${jiraForm.workflow}-${ticketNum}`,
      createdAt: new Date().toISOString(),
      isSubtask: jiraForm.attachSubtask,
      parentTicketType: jiraForm.attachSubtask ? jiraForm.parentTicketType : null,
      parentTicketRef: parentRef,
    };
    addJiraTicket(activeProj!, ticket);
    addLog(
      `JIRA ${ticket.key} (${ticket.type} · ${ticket.priority}) raised via ${ticket.workflow}: "${ticket.title}"${jiraForm.attachSubtask ? ` — linked to ${parentRef}` : ''}`,
      cyan,
    );
    if (jiraForm.attachSubtask) {
      setTimeout(() =>
        addLog(`Agent attached ${ticket.key} as subtask of ${parentRef} (${jiraForm.parentTicketType === 'suivi-travaux' ? 'Suivi des Travaux' : 'Devis'})`, green),
        700,
      );
    }
    setJiraForm(EMPTY_FORM);
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const projFolderCount = proj ? Object.values(proj.moeSubfolders).filter(Boolean).length : 0;
  const projTickets = proj ? proj.jiraTickets : [];
  const projEvents = proj ? proj.agentEvents : [];
  const folderPct = Math.round((projFolderCount / MOE_SUBFOLDERS.length) * 100);

  const baProgress = proj ? Object.values(proj.subfolders).filter(s => s.created).length : 0;
  const baDeliverables = proj ? Object.values(proj.subfolders).filter(s => s.deliverableLink).length : 0;

  return (
    <div style={{ padding: '20px 24px', background: bg, minHeight: 'calc(100vh - 64px)' }}>

      {/* Notification banners */}
      {notifications.map(n => (
        <div key={n.ref} style={{ marginBottom: '10px', background: `${red}10`, border: `1.5px solid ${red}35`, borderRadius: '10px', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BellRing size={14} style={{ color: red, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <span style={{ color: red, fontSize: '9px', fontWeight: 800 }}>NEW PROJECT ASSIGNED</span>
            <span style={{ color: textPrimary, fontSize: '9px' }}> — {projects[n.ref].title} ({n.ref}) workspace created by MOA Lead. </span>
            <span style={{ color: textSecondary, fontSize: '8px' }}>Budget: {projects[n.ref].budget} · Client: {projects[n.ref].client}</span>
          </div>
          <button onClick={() => { dismiss(n.ref); setActiveProj(n.ref); }} style={{ padding: '4px 10px', borderRadius: '5px', background: `${red}18`, border: `1px solid ${red}35`, color: red, fontSize: '9px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>Open</button>
          <button onClick={() => dismiss(n.ref)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', fontSize: '12px', flexShrink: 0 }}>×</button>
        </div>
      ))}

      {/* Header */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: red, boxShadow: `0 0 6px ${red}` }} />
          <span style={{ color: red, fontSize: '9px', fontWeight: 800, letterSpacing: '0.07em' }}>
            MOE CONSULTANT — {myPerimeter} — KRONOS v2
          </span>
        </div>
        <h1 style={{ color: textPrimary, fontSize: '17px', fontWeight: 800, marginBottom: '2px' }}>
          {isEN ? 'Technical Delivery, SharePoint & JIRA' : 'Livraison Technique, SharePoint & JIRA'}
        </h1>
        <p style={{ color: textSecondary, fontSize: '10px' }}>
          {isEN
            ? 'Manage technical SharePoint folders, raise JIRA tickets (MAC3, AMRP, AMRB) with subtask attachment, and monitor cross-team delivery.'
            : 'Gérez dossiers SharePoint techniques, créez tickets JIRA (MAC3, AMRP, AMRB) avec liaison sous-tâche, et suivez la livraison cross-équipes.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '14px', alignItems: 'start' }}>

        {/* LEFT sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ color: textSecondary, fontSize: '9px', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '2px' }}>
            {isEN ? 'ASSIGNED PROJECTS' : 'PROJETS ASSIGNÉS'} ({refs.length})
          </div>

          {refs.length === 0 && (
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '20px 12px', textAlign: 'center' }}>
              <Bell size={18} style={{ color: textSecondary, marginBottom: '6px' }} />
              <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'No projects assigned yet' : 'Aucun projet assigné'}</div>
            </div>
          )}

          {refs.map(ref => {
            const p = projects[ref];
            const folderCount = Object.values(p.moeSubfolders).filter(Boolean).length;
            const tickets = p.jiraTickets.length;
            const isActive = activeProj === ref;
            return (
              <button
                key={ref}
                onClick={() => { setActiveProj(ref); setActiveTab('folders'); }}
                style={{ background: isActive ? `${red}10` : cardBg, border: `1.5px solid ${isActive ? red : border}`, borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                  <GitBranch size={10} style={{ color: red }} />
                  <span style={{ color: red, fontSize: '9px', fontWeight: 800 }}>{ref}</span>
                  <ChevronRight size={10} style={{ color: isActive ? red : textSecondary, marginLeft: 'auto' }} />
                </div>
                <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 600, marginBottom: '4px' }}>{p.title}</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ color: textSecondary, fontSize: '8px' }}>{folderCount}/5 <span style={{ color: amber }}>folders</span></span>
                  <span style={{ color: textSecondary, fontSize: '8px' }}>{tickets} <span style={{ color: cyan }}>JIRA</span></span>
                </div>
                <div style={{ marginTop: '5px', height: '3px', background: border, borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(folderCount / 5) * 100}%`, background: `linear-gradient(90deg, ${red}, ${amber})`, borderRadius: '2px', transition: 'width 0.4s' }} />
                </div>
              </button>
            );
          })}

          {/* Agent Log */}
          <div style={{ marginTop: '4px', background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{ padding: '7px 10px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Cpu size={10} style={{ color: cyan }} />
              <span style={{ color: textPrimary, fontSize: '9px', fontWeight: 700 }}>KRONOS Agent</span>
              <div style={{ marginLeft: 'auto', width: '4px', height: '4px', borderRadius: '50%', background: green }} />
            </div>
            <div style={{ padding: '6px 8px', maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {agentLog.length === 0 ? (
                <div style={{ color: textSecondary, fontSize: '8px', textAlign: 'center', padding: '10px 0' }}>No activity</div>
              ) : agentLog.map((l, i) => (
                <div key={i} style={{ display: 'flex', gap: '4px', alignItems: 'flex-start' }}>
                  <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: l.color, marginTop: '4px', flexShrink: 0 }} />
                  <span style={{ color: textPrimary, fontSize: '8px', lineHeight: 1.4 }}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT main panel */}
        {!proj ? (
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '40px', textAlign: 'center' }}>
            <GitBranch size={32} style={{ color: textSecondary, marginBottom: '10px' }} />
            <div style={{ color: textSecondary, fontSize: '12px' }}>{isEN ? 'Select a project from the left' : 'Sélectionnez un projet à gauche'}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

            {/* Project header */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '12px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
                    <span style={{ color: red, fontSize: '10px', fontWeight: 800 }}>{activeProj}</span>
                    <span style={{ background: `${green}14`, color: green, fontSize: '8px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>ACTIVE</span>
                    <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>{proj.client} · {proj.budget}</span>
                  </div>
                  <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>{proj.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ExternalLink size={9} style={{ color: cyan, flexShrink: 0 }} />
                    <span style={{ color: cyan, fontSize: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{proj.rootUrl}</span>
                    <button onClick={() => copyUrl(proj.rootUrl)} style={{ padding: '2px 7px', borderRadius: '4px', background: `${cyan}12`, border: `1px solid ${cyan}20`, color: cyan, fontSize: '7px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>
                      {copiedUrl === proj.rootUrl ? '✓' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Stats cards */}
                <div style={{ display: 'flex', gap: '6px' }}>
                  <div style={{ background: cardBgAlt, border: `1px solid ${red}18`, borderRadius: '7px', padding: '7px 12px', textAlign: 'center' }}>
                    <div style={{ color: folderPct === 100 ? green : red, fontSize: '18px', fontWeight: 800 }}>{folderPct}%</div>
                    <div style={{ color: textSecondary, fontSize: '7px' }}>{isEN ? 'Folders' : 'Dossiers'}</div>
                    <div style={{ color: textSecondary, fontSize: '7px', marginTop: '1px' }}>{projFolderCount}/5 <span style={{ color: amber }}>done</span></div>
                  </div>
                  <div style={{ background: cardBgAlt, border: `1px solid ${cyan}18`, borderRadius: '7px', padding: '7px 12px', textAlign: 'center' }}>
                    <div style={{ color: cyan, fontSize: '18px', fontWeight: 800 }}>{projTickets.length}</div>
                    <div style={{ color: textSecondary, fontSize: '7px' }}>JIRA</div>
                    <div style={{ color: textSecondary, fontSize: '7px', marginTop: '1px' }}>{projTickets.filter(t => t.isSubtask).length} <span style={{ color: green }}>subtasks</span></div>
                  </div>
                  <div style={{ background: cardBgAlt, border: `1px solid ${amber}18`, borderRadius: '7px', padding: '7px 12px', textAlign: 'center' }}>
                    <div style={{ color: amber, fontSize: '18px', fontWeight: 800 }}>{baProgress}</div>
                    <div style={{ color: textSecondary, fontSize: '7px' }}>BA Folders</div>
                    <div style={{ color: textSecondary, fontSize: '7px', marginTop: '1px' }}>{baDeliverables} <span style={{ color: cyan }}>delivs</span></div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div style={{ marginTop: '10px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                {[
                  { id: 'folders', label: isEN ? 'Technical Folders' : 'Dossiers Techniques', color: amber },
                  { id: 'jira', label: `JIRA (${projTickets.length})`, color: cyan },
                  { id: 'activity', label: isEN ? 'Team Activity' : 'Activité Équipe', color: green },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    style={{ padding: '5px 12px', borderRadius: '6px', background: activeTab === tab.id ? `${tab.color}18` : 'transparent', border: `1px solid ${activeTab === tab.id ? tab.color + '40' : border}`, color: activeTab === tab.id ? tab.color : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {tab.label}
                  </button>
                ))}
                {activeTab === 'folders' && (
                  <button onClick={handleCreateAll} style={{ marginLeft: 'auto', padding: '5px 12px', borderRadius: '6px', background: `${amber}12`, border: `1px solid ${amber}25`, color: amber, fontSize: '9px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FolderPlus size={10} /> {isEN ? 'Create All' : 'Tout créer'}
                  </button>
                )}
                {activeTab === 'jira' && (
                  <button
                    onClick={() => setJiraForm(f => ({ ...f, open: !f.open }))}
                    style={{ marginLeft: 'auto', padding: '5px 12px', borderRadius: '6px', background: `${cyan}14`, border: `1px solid ${cyan}30`, color: cyan, fontSize: '9px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Plus size={10} /> {isEN ? 'New Ticket' : 'Nouveau Ticket'}
                  </button>
                )}
              </div>
            </div>

            {/* ─── FOLDERS TAB ─── */}
            {activeTab === 'folders' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {MOE_SUBFOLDERS.map(sf => {
                  const created = proj.moeSubfolders[sf.id];
                  const isCreatingThis = creatingFolder === sf.id;
                  const folderUrl = `${proj.rootUrl}/moe-${sf.id}`;
                  return (
                    <div key={sf.id} style={{ background: cardBg, border: `1.5px solid ${created ? sf.color + '30' : border}`, borderRadius: '10px', overflow: 'hidden', transition: 'border-color 0.3s' }}>
                      <div style={{ padding: '9px 11px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '22px', height: '22px', borderRadius: '6px', background: `${sf.color}12`, border: `1px solid ${sf.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FolderOpen size={10} style={{ color: sf.color }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{isEN ? sf.labelEN : sf.label}</div>
                          <div style={{ color: textSecondary, fontSize: '7px' }}>{sf.desc}</div>
                        </div>
                        {created ? (
                          <CheckCircle2 size={11} style={{ color: green, flexShrink: 0 }} />
                        ) : (
                          <button onClick={() => handleCreateFolder(sf.id, isEN ? sf.labelEN : sf.label)} disabled={!!creatingFolder} style={{ padding: '2px 7px', borderRadius: '4px', background: `${sf.color}12`, border: `1px solid ${sf.color}25`, color: sf.color, fontSize: '7px', fontWeight: 700, cursor: creatingFolder ? 'default' : 'pointer', flexShrink: 0 }}>
                            {isCreatingThis ? <Cpu size={9} style={{ animation: 'spin 1s linear infinite' }} /> : <Plus size={9} />}
                          </button>
                        )}
                      </div>
                      {created && (
                        <div style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <ExternalLink size={8} style={{ color: cyan, flexShrink: 0 }} />
                          <span style={{ color: cyan, fontSize: '7px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folderUrl}</span>
                          <button onClick={() => copyUrl(folderUrl)} style={{ padding: '1px 5px', borderRadius: '3px', background: `${cyan}10`, border: `1px solid ${cyan}18`, color: cyan, fontSize: '7px', cursor: 'pointer', flexShrink: 0 }}>
                            {copiedUrl === folderUrl ? '✓' : 'Copy'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* ─── JIRA TAB ─── */}
            {activeTab === 'jira' && (
              <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>

                {/* Persistent workflow toggle — always visible */}
                <div style={{ padding: '12px 16px', borderBottom: `1px solid ${border}`, background: isDark ? 'rgba(0,229,255,0.02)' : '#f8fffe' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>
                      {isEN ? 'Workflow' : 'Workflow'}
                    </div>
                    <div style={{ display: 'flex', gap: '5px', flex: 1 }}>
                      {WORKFLOWS.map(w => {
                        const isSelected = jiraForm.workflow === w;
                        const wColor = w === 'MAC3' ? green : w === 'AMRB' ? amber : cyan;
                        return (
                          <button
                            key={w}
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setJiraForm(prev => ({ ...prev, workflow: w })); }}
                            style={{ flex: 1, padding: '8px 0', borderRadius: '7px', border: `2px solid ${isSelected ? wColor : border}`, background: isSelected ? `${wColor}18` : 'transparent', color: isSelected ? wColor : textSecondary, fontSize: '12px', fontWeight: 800, cursor: 'pointer', transition: 'all 0.15s', letterSpacing: '0.02em', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}
                          >
                            <span>{w}</span>
                            {isSelected && (
                              <span style={{ fontSize: '7px', fontWeight: 600, opacity: 0.8 }}>
                                {w === 'MAC3' ? 'Container' : w === 'AMRB' ? 'Container' : 'Container'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: jiraForm.workflow === 'MAC3' ? green : jiraForm.workflow === 'AMRB' ? amber : cyan }} />
                      <span style={{ color: jiraForm.workflow === 'MAC3' ? green : jiraForm.workflow === 'AMRB' ? amber : cyan, fontSize: '9px', fontWeight: 800 }}>
                        {jiraForm.workflow} {isEN ? 'selected' : 'sélectionné'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Create form */}
                {jiraForm.open && (
                  <div style={{ padding: '14px 16px', borderBottom: `1px solid ${cyan}15`, background: isDark ? 'rgba(0,229,255,0.03)' : '#f0fdff' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Zap size={13} style={{ color: cyan }} />
                        <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>
                          {isEN ? 'Create JIRA Ticket' : 'Créer Ticket JIRA'}
                        </span>
                        <span style={{ background: `${cyan}14`, color: cyan, fontSize: '8px', fontWeight: 700, padding: '1px 6px', borderRadius: '3px' }}>
                          {activeProj}
                        </span>
                      </div>
                      <button onClick={() => setJiraForm(EMPTY_FORM)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer' }}>
                        <X size={14} />
                      </button>
                    </div>

                    {/* Type + Priority row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                      <div>
                        <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Type</div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {JIRA_TYPES.map(t => {
                            const isSel = jiraForm.type === t;
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setJiraForm(prev => ({ ...prev, type: t })); }}
                                style={{ flex: 1, padding: '6px 0', borderRadius: '5px', border: `1.5px solid ${isSel ? TYPE_COLORS[t] : border}`, background: isSel ? `${TYPE_COLORS[t]}18` : cardBgAlt, color: isSel ? TYPE_COLORS[t] : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}
                              >
                                {t}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Priority</div>
                        <select
                          value={jiraForm.priority}
                          onChange={e => setJiraForm(f => ({ ...f, priority: e.target.value as typeof PRIORITIES[number] }))}
                          style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', background: cardBgAlt, border: `1px solid ${PRIORITY_COLORS[jiraForm.priority]}35`, color: PRIORITY_COLORS[jiraForm.priority], fontSize: '10px', fontWeight: 700, outline: 'none', cursor: 'pointer', colorScheme: isDark ? 'dark' : 'light' }}
                        >
                          {PRIORITIES.map(p => <option key={p} value={p} style={{ color: PRIORITY_COLORS[p] }}>{p}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Title */}
                    <div style={{ marginBottom: '8px' }}>
                      <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {isEN ? 'Title *' : 'Titre *'}
                      </div>
                      <input
                        value={jiraForm.title}
                        onChange={e => setJiraForm(f => ({ ...f, title: e.target.value }))}
                        placeholder={isEN ? 'Short, descriptive ticket title...' : 'Titre court et descriptif du ticket...'}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', background: cardBgAlt, border: `1px solid ${border}`, color: textPrimary, fontSize: '11px', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>

                    {/* Description */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {isEN ? 'Description' : 'Description'}
                      </div>
                      <textarea
                        value={jiraForm.description}
                        onChange={e => setJiraForm(f => ({ ...f, description: e.target.value }))}
                        placeholder={isEN ? 'Describe acceptance criteria, technical scope, or implementation notes...' : 'Décrivez les critères d\'acceptation, le périmètre technique ou les notes d\'implémentation...'}
                        rows={3}
                        style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', background: cardBgAlt, border: `1px solid ${border}`, color: textPrimary, fontSize: '10px', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.5 }}
                      />
                    </div>

                    {/* Subtask attachment */}
                    <div style={{ marginBottom: '12px', padding: '10px 12px', borderRadius: '8px', background: jiraForm.attachSubtask ? `${green}08` : cardBgAlt, border: `1px solid ${jiraForm.attachSubtask ? green + '30' : border}`, transition: 'all 0.2s' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: jiraForm.attachSubtask ? '10px' : '0' }}>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setJiraForm(prev => ({ ...prev, attachSubtask: !prev.attachSubtask })); }}
                          style={{ width: '16px', height: '16px', borderRadius: '4px', border: `1.5px solid ${jiraForm.attachSubtask ? green : border}`, background: jiraForm.attachSubtask ? green : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                        >
                          {jiraForm.attachSubtask && <span style={{ color: '#000', fontSize: '10px', fontWeight: 800 }}>✓</span>}
                        </button>
                        <div style={{ flex: 1 }}>
                          <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>
                            {isEN ? 'Attach as subtask to MAC3 parent ticket' : 'Attacher comme sous-tâche d\'un ticket MAC3 parent'}
                          </div>
                          <div style={{ color: textSecondary, fontSize: '8px' }}>
                            {isEN ? 'Agent will link this ticket under a MAC3 Suivi des Travaux or Devis ticket' : 'L\'agent liera ce ticket sous un ticket MAC3 Suivi des Travaux ou Devis'}
                          </div>
                        </div>
                        <Shield size={12} style={{ color: jiraForm.attachSubtask ? green : textSecondary, flexShrink: 0 }} />
                      </div>

                      {jiraForm.attachSubtask && (
                        <div>
                          <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            {isEN ? 'Parent ticket type' : 'Type de ticket parent'}
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {[
                              { id: 'suivi-travaux', labelEN: 'MAC3 Suivi des Travaux', labelFR: 'MAC3 Suivi des Travaux', color: amber },
                              { id: 'devis', labelEN: 'MAC3 Devis', labelFR: 'MAC3 Devis', color: red },
                            ].map(opt => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setJiraForm(prev => ({ ...prev, parentTicketType: opt.id as 'suivi-travaux' | 'devis' })); }}
                                style={{ flex: 1, padding: '8px 10px', borderRadius: '7px', border: `1.5px solid ${jiraForm.parentTicketType === opt.id ? opt.color + '60' : border}`, background: jiraForm.parentTicketType === opt.id ? `${opt.color}14` : 'transparent', color: jiraForm.parentTicketType === opt.id ? opt.color : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s', textAlign: 'center' }}
                              >
                                <div style={{ marginBottom: '2px' }}>{isEN ? opt.labelEN : opt.labelFR}</div>
                                <div style={{ fontSize: '7px', fontWeight: 500, opacity: 0.8 }}>
                                  {jiraForm.parentTicketType === opt.id ? (isEN ? '← Selected' : '← Sélectionné') : (isEN ? 'Click to select' : 'Cliquer pour choisir')}
                                </div>
                              </button>
                            ))}
                          </div>
                          <div style={{ marginTop: '8px', padding: '6px 10px', borderRadius: '5px', background: `${cyan}08`, border: `1px solid ${cyan}18`, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Cpu size={10} style={{ color: cyan, flexShrink: 0 }} />
                            <span style={{ color: cyan, fontSize: '8px' }}>
                              {isEN
                                ? `Agent will attach this ticket as subtask of ${activeProj}-${jiraForm.parentTicketType === 'suivi-travaux' ? 'SUIVI' : 'DEVIS'}`
                                : `L'agent attachera ce ticket comme sous-tâche de ${activeProj}-${jiraForm.parentTicketType === 'suivi-travaux' ? 'SUIVI' : 'DEVIS'}`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        onClick={handleSubmitJira}
                        disabled={!jiraForm.title.trim()}
                        style={{ padding: '8px 18px', borderRadius: '7px', background: jiraForm.title.trim() ? `linear-gradient(135deg, ${cyan}30, ${green}20)` : 'transparent', border: `1.5px solid ${jiraForm.title.trim() ? cyan + '50' : border}`, color: jiraForm.title.trim() ? cyan : textSecondary, fontSize: '10px', fontWeight: 700, cursor: jiraForm.title.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Send size={11} /> {isEN ? 'Create in JIRA' : 'Créer dans JIRA'}
                      </button>
                      <button onClick={() => setJiraForm(EMPTY_FORM)} style={{ padding: '8px 12px', borderRadius: '7px', background: 'transparent', border: `1px solid ${border}`, color: textSecondary, fontSize: '9px', cursor: 'pointer' }}>
                        {isEN ? 'Cancel' : 'Annuler'}
                      </button>
                      <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>
                        {jiraForm.workflow} · {jiraForm.type} · {jiraForm.priority}
                      </span>
                    </div>
                  </div>
                )}

                {/* Ticket list */}
                <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '6px', minHeight: '80px' }}>
                  {projTickets.length === 0 ? (
                    <div style={{ color: textSecondary, fontSize: '10px', textAlign: 'center', padding: '24px 0' }}>
                      {isEN ? 'No JIRA tickets yet — click New Ticket above' : 'Aucun ticket — cliquez Nouveau Ticket ci-dessus'}
                    </div>
                  ) : projTickets.map(t => (
                    <div
                      key={t.key}
                      style={{ background: editingTicket === t.key ? `${cyan}06` : cardBgAlt, border: `1px solid ${editingTicket === t.key ? cyan + '25' : border}`, borderRadius: '9px', padding: '9px 12px', cursor: 'pointer', transition: 'all 0.15s' }}
                      onClick={() => setEditingTicket(editingTicket === t.key ? null : t.key)}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                        {/* Badges */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flexShrink: 0 }}>
                          <div style={{ background: `${TYPE_COLORS[t.type] || cyan}14`, border: `1px solid ${TYPE_COLORS[t.type] || cyan}25`, borderRadius: '4px', padding: '2px 6px' }}>
                            <span style={{ color: TYPE_COLORS[t.type] || cyan, fontSize: '8px', fontWeight: 800 }}>{t.key}</span>
                          </div>
                          <div style={{ background: `${cyan}10`, border: `1px solid ${cyan}20`, borderRadius: '3px', padding: '1px 5px' }}>
                            <span style={{ color: cyan, fontSize: '7px', fontWeight: 700 }}>{t.workflow}</span>
                          </div>
                        </div>
                        {/* Content */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 600, marginBottom: '3px' }}>{t.title}</div>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ color: TYPE_COLORS[t.type] || cyan, fontSize: '8px', fontWeight: 600 }}>{t.type}</span>
                            <span style={{ color: PRIORITY_COLORS[t.priority] || '#94a3b8', fontSize: '8px', fontWeight: 600 }}>{t.priority}</span>
                            <span style={{ background: t.status === 'In Progress' ? `${amber}14` : `${border}`, color: t.status === 'In Progress' ? amber : textSecondary, fontSize: '7px', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>{t.status}</span>
                            {t.isSubtask && t.parentTicketRef && (
                              <span style={{ background: `${green}10`, border: `1px solid ${green}20`, color: green, fontSize: '7px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                <Link2 size={7} /> {t.parentTicketRef}
                              </span>
                            )}
                          </div>
                        </div>
                        <a href={t.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: '3px', color: cyan, fontSize: '8px', textDecoration: 'none', flexShrink: 0 }}>
                          <ExternalLink size={10} /> Jira
                        </a>
                      </div>
                      {/* Expanded description */}
                      {editingTicket === t.key && t.description && (
                        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: `1px solid ${border}` }}>
                          <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '3px', textTransform: 'uppercase' }}>Description</div>
                          <div style={{ color: textPrimary, fontSize: '9px', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{t.description}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ─── ACTIVITY TAB ─── */}
            {activeTab === 'activity' && (
              <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ padding: '10px 14px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Activity size={12} style={{ color: green }} />
                  <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>{isEN ? 'Cross-Team Activity Timeline' : 'Chronologie Activité Cross-Équipe'}</span>
                </div>
                <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '0' }}>
                  {projEvents.length === 0 ? (
                    <div style={{ color: textSecondary, fontSize: '10px', textAlign: 'center', padding: '20px 0' }}>
                      {isEN ? 'No activity recorded yet' : 'Aucune activité enregistrée'}
                    </div>
                  ) : projEvents.map((e, i) => (
                    <div key={e.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', paddingBottom: '10px', position: 'relative' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: e.color, border: `2px solid ${e.color}40`, boxShadow: `0 0 6px ${e.color}40`, flexShrink: 0, marginTop: '1px' }} />
                        {i < projEvents.length - 1 && <div style={{ width: '1px', flex: 1, background: border, marginTop: '2px', minHeight: '20px' }} />}
                      </div>
                      <div style={{ flex: 1, paddingBottom: '4px' }}>
                        <div style={{ display: 'flex', gap: '5px', alignItems: 'center', marginBottom: '2px' }}>
                          <span style={{ background: `${e.color}14`, color: e.color, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '3px' }}>
                            {e.role === 'moa-lead' ? 'MOA Lead' : e.role === 'business-analyst' ? 'BA' : e.role === 'moe-consultant' ? 'MOE' : 'KRONOS'}
                          </span>
                          <span style={{ color: textPrimary, fontSize: '9px', fontWeight: 700 }}>{e.action}</span>
                          <span style={{ color: textSecondary, fontSize: '7px', marginLeft: 'auto' }}>{e.ts}</span>
                        </div>
                        <div style={{ color: textSecondary, fontSize: '8px' }}>{e.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* BA progress read-only */}
                {baProgress > 0 && (
                  <div style={{ margin: '4px 12px 12px', background: `${amber}06`, border: `1px solid ${amber}18`, borderRadius: '8px', padding: '10px 12px' }}>
                    <div style={{ color: amber, fontSize: '9px', fontWeight: 700, marginBottom: '6px' }}>
                      {isEN ? 'BA Deliverable Status (read-only)' : 'Statut Livrables BA (lecture seule)'}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                      {['Cadrage', 'Specs', 'TU', 'TH-IT', 'UAT', 'TNR', 'PV'].map((label, i) => {
                        const subId = ['cadrage', 'specifications', 'test-unitaire', 'test-homologation-it', 'uat', 'test-non-regression', 'pv-de-recette'][i];
                        const state = proj.subfolders[subId];
                        const color = state?.deliverableLink ? green : state?.created ? amber : border;
                        return (
                          <div key={label} style={{ textAlign: 'center' }}>
                            <div style={{ width: '100%', height: '4px', background: color, borderRadius: '2px', marginBottom: '3px' }} />
                            <div style={{ color: textSecondary, fontSize: '7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* JIRA subtask summary */}
                {projTickets.filter(t => t.isSubtask).length > 0 && (
                  <div style={{ margin: '0 12px 12px', background: `${green}06`, border: `1px solid ${green}18`, borderRadius: '8px', padding: '10px 12px' }}>
                    <div style={{ color: green, fontSize: '9px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Link2 size={10} /> {isEN ? 'KRONOS Subtask Attachments' : 'Liaisons Sous-Tâches KRONOS'}
                    </div>
                    {projTickets.filter(t => t.isSubtask).map(t => (
                      <div key={t.key} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '4px 0', borderBottom: `1px solid rgba(255,255,255,0.04)` }}>
                        <span style={{ color: TYPE_COLORS[t.type] || cyan, fontSize: '8px', fontWeight: 800 }}>{t.key}</span>
                        <span style={{ color: textPrimary, fontSize: '8px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
                        <span style={{ color: green, fontSize: '7px', fontWeight: 700, flexShrink: 0 }}>→ {t.parentTicketRef}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
}
