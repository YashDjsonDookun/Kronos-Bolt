import { useState } from 'react';
import { GitBranch, Users, CheckCircle2, Cpu, AlertCircle, ChevronRight, Activity, UserPlus, TrendingUp, Clock } from 'lucide-react';
import { Theme, Language, MOEPerimeter, MOE_PERIMETERS, ConsultantProfile } from '../types';
import { useWorkspace, AssignedConsultant } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

interface Props { theme: Theme; language: Language; }

const ROLE_LABELS: Record<string, string> = { 'moa-lead': 'MOA Lead', 'moe-team-lead': 'MOE Lead', 'business-analyst': 'BA', 'moe-consultant': 'MOE', 'orchestrator': 'KRONOS' };

function ConsultantCard({ c, selected, onSelect, color, isDark, border, textPrimary, textSecondary }: {
  c: ConsultantProfile; selected: boolean; onSelect: () => void;
  color: string; isDark: boolean; border: string; textPrimary: string; textSecondary: string;
}) {
  const cardBg = isDark ? '#0d1829' : '#ffffff';
  return (
    <button onClick={onSelect} style={{ background: selected ? `${color}10` : cardBg, border: `1.5px solid ${selected ? color : border}`, borderRadius: '8px', padding: '8px 10px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.2s' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
        <div style={{ width: '26px', height: '26px', borderRadius: '6px', background: `${color}15`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ color, fontSize: '8px', fontWeight: 800 }}>{c.avatar}</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
          <div style={{ color: textSecondary, fontSize: '7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.email}</div>
        </div>
        {selected && <CheckCircle2 size={11} style={{ color, flexShrink: 0 }} />}
      </div>
    </button>
  );
}

export default function MOELeadWorkspace({ theme, language }: Props) {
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
  const teal = '#14b8a6';

  const { projects, assignMOE } = useWorkspace();
  const { getMOEsByPerimeter, user } = useAuth();

  const myPerimeter = (user?.perimeter || 'GLE MOE') as MOEPerimeter;

  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [selectedPerimeter] = useState<MOEPerimeter>(myPerimeter);
  const [pickedConsultantId, setPickedConsultantId] = useState<Record<string, string>>({});
  const [assigning, setAssigning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'assign' | 'overview' | 'activity'>('assign');

  const allRefs = Object.keys(projects).filter(r => projects[r].spCreated);
  const myPerimeterRefs = allRefs.filter(r => projects[r].perimeter === myPerimeter);
  const unassignedRefs = myPerimeterRefs.filter(r => !projects[r].assignedMOE);
  const assignedRefs = myPerimeterRefs.filter(r => projects[r].assignedMOE);

  const consultantsForPerimeter = getMOEsByPerimeter(selectedPerimeter);

  const kpis = [
    { label: 'My Projects', value: myPerimeterRefs.length, color: teal, icon: <TrendingUp size={13} /> },
    { label: 'Awaiting Assignment', value: unassignedRefs.length, color: amber, icon: <Clock size={13} /> },
    { label: 'MOE Assigned', value: assignedRefs.length, color: green, icon: <Users size={13} /> },
    { label: 'JIRA Tickets', value: myPerimeterRefs.reduce((a, r) => a + projects[r].jiraTickets.length, 0), color: cyan, icon: <Activity size={13} /> },
  ];

  const handleAssign = (ref: string) => {
    const cid = pickedConsultantId[ref];
    if (!cid || assigning) return;
    const found = consultantsForPerimeter.find(c => c.id === cid) || getMOEsByPerimeter(projects[ref].perimeter as MOEPerimeter).find(c => c.id === cid);
    if (!found) return;
    setAssigning(ref);
    const consultant: AssignedConsultant = {
      id: found.id, name: found.name, email: found.email,
      avatar: found.avatar, perimeter: found.perimeter,
      assignedAt: new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
    };
    setTimeout(() => {
      assignMOE(ref, consultant);
      setAssigning(null);
    }, 900);
  };

  const allEvents = allRefs
    .flatMap(r => projects[r].agentEvents.filter(e => e.role === 'moe-team-lead' || e.role === 'orchestrator').map(e => ({ ...e, projRef: r })))
    .sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 15);

  return (
    <div style={{ padding: '20px 24px', background: bg, minHeight: 'calc(100vh - 64px)' }}>

      {/* Header */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: teal, boxShadow: `0 0 6px ${teal}` }} />
          <span style={{ color: teal, fontSize: '9px', fontWeight: 800, letterSpacing: '0.07em' }}>MOE TEAM LEAD — {myPerimeter} — KRONOS v2</span>
        </div>
        <h1 style={{ color: textPrimary, fontSize: '17px', fontWeight: 800, marginBottom: '2px' }}>
          {isEN ? 'MOE Consultant Assignment & Perimeter Control' : 'Assignation MOE & Contrôle Périmètre'}
        </h1>
        <p style={{ color: textSecondary, fontSize: '10px' }}>
          {isEN
            ? `You manage the ${myPerimeter} perimeter. Assign MOE consultants to projects — KRONOS notifies only the assigned consultant. No consultant can see another's workload.`
            : `Vous gérez le périmètre ${myPerimeter}. Assignez des consultants MOE — KRONOS notifie uniquement le consultant désigné. Chaque consultant ne voit que ses projets.`}
        </p>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
        {kpis.map((k, i) => (
          <div key={i} style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <div style={{ color: k.color }}>{k.icon}</div>
              <span style={{ color: textSecondary, fontSize: '9px', fontWeight: 600 }}>{k.label}</span>
            </div>
            <div style={{ color: k.color, fontSize: '20px', fontWeight: 800 }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '14px', alignItems: 'start' }}>

        {/* MAIN PANEL */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

          {/* Tab bar */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '8px 12px', display: 'flex', gap: '6px' }}>
            {[
              { id: 'assign', label: isEN ? `Assign Consultants (${unassignedRefs.length} pending)` : `Assigner Consultants (${unassignedRefs.length} en attente)`, color: amber },
              { id: 'overview', label: isEN ? `Active Assignments (${assignedRefs.length})` : `Assignations actives (${assignedRefs.length})`, color: green },
              { id: 'activity', label: isEN ? 'KRONOS Activity' : 'Activité KRONOS', color: cyan },
            ].map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id as any)} style={{ padding: '5px 12px', borderRadius: '6px', background: activeTab === t.id ? `${t.color}18` : 'transparent', border: `1px solid ${activeTab === t.id ? t.color + '40' : border}`, color: activeTab === t.id ? t.color : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* ASSIGN TAB */}
          {activeTab === 'assign' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {unassignedRefs.length === 0 && (
                <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '30px', textAlign: 'center' }}>
                  <CheckCircle2 size={28} style={{ color: green, marginBottom: '8px' }} />
                  <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>{isEN ? 'All projects assigned' : 'Tous les projets sont assignés'}</div>
                  <div style={{ color: textSecondary, fontSize: '10px' }}>{isEN ? 'No pending assignments in your perimeter' : 'Aucune assignation en attente dans votre périmètre'}</div>
                </div>
              )}
              {unassignedRefs.map(ref => {
                const p = projects[ref];
                const isExpanded = selectedRef === ref;
                const localConsultants = getMOEsByPerimeter(p.perimeter as MOEPerimeter);
                const availableConsultants = localConsultants.length > 0 ? localConsultants : consultantsForPerimeter;
                const picked = pickedConsultantId[ref];
                const isAssigning = assigning === ref;

                return (
                  <div key={ref} style={{ background: cardBg, border: `1.5px solid ${isExpanded ? amber + '40' : border}`, borderRadius: '12px', overflow: 'hidden', transition: 'border-color 0.2s' }}>
                    <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer' }} onClick={() => setSelectedRef(isExpanded ? null : ref)}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
                          <span style={{ color: amber, fontSize: '10px', fontWeight: 800 }}>{ref}</span>
                          <span style={{ background: `${amber}14`, color: amber, fontSize: '8px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>AWAITING MOE</span>
                          <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>{p.client} · {p.perimeter}</span>
                        </div>
                        <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '3px' }}>{p.title}</div>
                        <div style={{ color: textSecondary, fontSize: '8px' }}>
                          {isEN ? 'Budget:' : 'Budget :'} <span style={{ color: green }}>{p.budget}</span>
                          {p.assignedBA && <> · BA: <span style={{ color: amber }}>{p.assignedBA.name}</span></>}
                          {!p.assignedBA && <> · <span style={{ color: red, opacity: 0.8 }}>{isEN ? 'No BA assigned' : 'Aucun BA assigné'}</span></>}
                        </div>
                      </div>
                      <ChevronRight size={12} style={{ color: textSecondary, transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0, marginTop: '3px' }} />
                    </div>

                    {isExpanded && (
                      <div style={{ padding: '10px 16px 14px', borderTop: `1px solid rgba(255,255,255,0.04)`, background: `${amber}04` }}>
                        <div style={{ color: teal, fontSize: '9px', fontWeight: 800, marginBottom: '8px', letterSpacing: '0.04em' }}>
                          {isEN ? 'SELECT MOE CONSULTANT' : 'SÉLECTIONNER CONSULTANT MOE'}
                          {availableConsultants.length === 0 && <span style={{ color: red, marginLeft: '8px', fontWeight: 400 }}>{isEN ? '— No consultants in this perimeter' : '— Aucun consultant dans ce périmètre'}</span>}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                          {availableConsultants.map(c => (
                            <ConsultantCard
                              key={c.id} c={c}
                              selected={picked === c.id}
                              onSelect={() => setPickedConsultantId(prev => ({ ...prev, [ref]: c.id }))}
                              color={teal} isDark={isDark} border={border}
                              textPrimary={textPrimary} textSecondary={textSecondary}
                            />
                          ))}
                        </div>
                        {picked && (
                          <div style={{ background: `${teal}08`, border: `1px solid ${teal}20`, borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <AlertCircle size={11} style={{ color: teal, flexShrink: 0 }} />
                            <div style={{ color: textSecondary, fontSize: '8px', lineHeight: 1.5 }}>
                              {isEN
                                ? `KRONOS will notify only ${availableConsultants.find(c => c.id === picked)?.name} for project ${ref}. No other consultant will see this project.`
                                : `KRONOS notifiera uniquement ${availableConsultants.find(c => c.id === picked)?.name} pour le projet ${ref}. Aucun autre consultant ne verra ce projet.`}
                            </div>
                          </div>
                        )}
                        <button
                          onClick={() => handleAssign(ref)}
                          disabled={!picked || isAssigning}
                          style={{ padding: '7px 16px', borderRadius: '7px', background: picked && !isAssigning ? `${teal}18` : 'transparent', border: `1px solid ${picked && !isAssigning ? teal + '40' : border}`, color: picked && !isAssigning ? teal : textSecondary, fontSize: '10px', fontWeight: 700, cursor: picked && !isAssigning ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          {isAssigning ? <><Cpu size={11} style={{ animation: 'spin 1s linear infinite' }} /> Assigning...</> : <><UserPlus size={11} /> {isEN ? 'Assign & Notify via KRONOS' : 'Assigner & Notifier via KRONOS'}</>}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {assignedRefs.length === 0 && (
                <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '30px', textAlign: 'center' }}>
                  <Users size={28} style={{ color: textSecondary, marginBottom: '8px' }} />
                  <div style={{ color: textSecondary, fontSize: '11px' }}>{isEN ? 'No active assignments yet' : 'Aucune assignation active'}</div>
                </div>
              )}
              {assignedRefs.map(ref => {
                const p = projects[ref];
                const moe = p.assignedMOE!;
                const folderCount = Object.values(p.moeSubfolders).filter(Boolean).length;
                const ticketCount = p.jiraTickets.length;
                return (
                  <div key={ref} style={{ background: cardBg, border: `1px solid ${green}18`, borderRadius: '12px', overflow: 'hidden' }}>
                    <div style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
                            <span style={{ color: teal, fontSize: '10px', fontWeight: 800 }}>{ref}</span>
                            <span style={{ background: `${green}12`, color: green, fontSize: '8px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>MOE ASSIGNED</span>
                            <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>{p.client} · {p.budget}</span>
                          </div>
                          <div style={{ color: textPrimary, fontSize: '11px', fontWeight: 700, marginBottom: '6px' }}>{p.title}</div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: `${teal}10`, border: `1px solid ${teal}20`, borderRadius: '6px', padding: '4px 8px' }}>
                              <div style={{ width: '18px', height: '18px', borderRadius: '4px', background: `${teal}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ color: teal, fontSize: '7px', fontWeight: 800 }}>{moe.avatar}</span>
                              </div>
                              <div>
                                <div style={{ color: teal, fontSize: '8px', fontWeight: 700 }}>{moe.name}</div>
                                <div style={{ color: textSecondary, fontSize: '7px' }}>{moe.perimeter}</div>
                              </div>
                            </div>
                            {p.assignedBA && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', background: `${amber}10`, border: `1px solid ${amber}20`, borderRadius: '6px', padding: '4px 8px' }}>
                                <div style={{ width: '18px', height: '18px', borderRadius: '4px', background: `${amber}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <span style={{ color: amber, fontSize: '7px', fontWeight: 800 }}>{p.assignedBA.avatar}</span>
                                </div>
                                <div>
                                  <div style={{ color: amber, fontSize: '8px', fontWeight: 700 }}>{p.assignedBA.name}</div>
                                  <div style={{ color: textSecondary, fontSize: '7px' }}>{p.assignedBA.perimeter}</div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <div style={{ background: cardBgAlt, border: `1px solid ${red}18`, borderRadius: '7px', padding: '7px 10px', textAlign: 'center', minWidth: '50px' }}>
                            <div style={{ color: red, fontSize: '14px', fontWeight: 800 }}>{ticketCount}</div>
                            <div style={{ color: textSecondary, fontSize: '7px' }}>JIRA</div>
                          </div>
                          <div style={{ background: cardBgAlt, border: `1px solid ${amber}18`, borderRadius: '7px', padding: '7px 10px', textAlign: 'center', minWidth: '50px' }}>
                            <div style={{ color: amber, fontSize: '14px', fontWeight: 800 }}>{folderCount}</div>
                            <div style={{ color: textSecondary, fontSize: '7px' }}>Folders</div>
                          </div>
                        </div>
                      </div>
                      {/* Progress bar */}
                      <div style={{ marginTop: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                          <span style={{ color: textSecondary, fontSize: '7px' }}>Technical folders</span>
                          <span style={{ color: teal, fontSize: '7px', fontWeight: 700 }}>{folderCount}/5</span>
                        </div>
                        <div style={{ height: '3px', background: border, borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${(folderCount / 5) * 100}%`, background: `linear-gradient(90deg, ${teal}, ${green})`, borderRadius: '2px', transition: 'width 0.4s' }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ACTIVITY TAB */}
          {activeTab === 'activity' && (
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Activity size={12} style={{ color: cyan }} />
                <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>{isEN ? 'KRONOS Dispatch Log' : 'Journal de Distribution KRONOS'}</span>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: green, boxShadow: `0 0 4px ${green}` }} />
                  <span style={{ color: green, fontSize: '7px', fontWeight: 700 }}>LIVE</span>
                </div>
              </div>
              <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '0' }}>
                {allEvents.length === 0 ? (
                  <div style={{ color: textSecondary, fontSize: '10px', textAlign: 'center', padding: '20px 0' }}>{isEN ? 'No dispatch events yet' : 'Aucun événement de dispatch'}</div>
                ) : allEvents.map((e, i) => (
                  <div key={e.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', paddingBottom: '10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                      <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: e.color, boxShadow: `0 0 5px ${e.color}40`, marginTop: '2px' }} />
                      {i < allEvents.length - 1 && <div style={{ width: '1px', height: '20px', background: border, marginTop: '2px' }} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'center', marginBottom: '2px' }}>
                        <span style={{ background: `${e.color}14`, color: e.color, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '3px' }}>{ROLE_LABELS[e.role]}</span>
                        <span style={{ color: textPrimary, fontSize: '9px', fontWeight: 700 }}>{e.action}</span>
                        <span style={{ color: textSecondary, fontSize: '7px', marginLeft: 'auto' }}>{(e as any).projRef} · {e.ts}</span>
                      </div>
                      <div style={{ color: textSecondary, fontSize: '8px' }}>{e.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', position: 'sticky', top: '80px' }}>

          {/* Perimeter scope */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '9px 12px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <GitBranch size={11} style={{ color: teal }} />
              <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{isEN ? 'Perimeter Scope' : 'Périmètre de Gestion'}</span>
            </div>
            <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {MOE_PERIMETERS.map(p => {
                const isMine = p === myPerimeter;
                const projectsInP = Object.values(projects).filter(pr => pr.perimeter === p);
                return (
                  <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '5px 7px', borderRadius: '6px', background: isMine ? `${teal}08` : 'transparent', border: `1px solid ${isMine ? teal + '25' : 'transparent'}` }}>
                    <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: isMine ? teal : border, flexShrink: 0 }} />
                    <span style={{ color: isMine ? teal : textSecondary, fontSize: '8px', fontWeight: isMine ? 700 : 400, flex: 1 }}>{p}</span>
                    {isMine && <span style={{ color: teal, fontSize: '7px', fontWeight: 700 }}>MINE</span>}
                    {projectsInP.length > 0 && <span style={{ color: textSecondary, fontSize: '7px' }}>{projectsInP.length}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Consultant directory for my perimeter */}
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '9px 12px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={11} style={{ color: teal }} />
              <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{isEN ? 'My Team' : 'Mon Équipe'} — {myPerimeter}</span>
            </div>
            <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {getMOEsByPerimeter(myPerimeter).map(c => {
                const activeProjects = Object.values(projects).filter(p => p.assignedMOE?.id === c.id);
                return (
                  <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '5px 7px', background: cardBgAlt, borderRadius: '6px' }}>
                    <div style={{ width: '24px', height: '24px', borderRadius: '5px', background: `${teal}12`, border: `1px solid ${teal}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ color: teal, fontSize: '7px', fontWeight: 800 }}>{c.avatar}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: textPrimary, fontSize: '8px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                      <div style={{ color: textSecondary, fontSize: '7px' }}>{activeProjects.length} {isEN ? 'project(s)' : 'projet(s)'}</div>
                    </div>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: activeProjects.length > 0 ? green : amber, flexShrink: 0 }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Privacy notice */}
          <div style={{ background: `${cyan}06`, border: `1px solid ${cyan}18`, borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
              <AlertCircle size={11} style={{ color: cyan, flexShrink: 0, marginTop: '1px' }} />
              <div>
                <div style={{ color: cyan, fontSize: '9px', fontWeight: 800, marginBottom: '3px' }}>KRONOS ISOLATION</div>
                <div style={{ color: textSecondary, fontSize: '8px', lineHeight: 1.6 }}>
                  {isEN
                    ? 'Each consultant is notified only for their assigned project. Peer consultants cannot see each other\'s workload or project details.'
                    : 'Chaque consultant est notifié uniquement pour son projet assigné. Les consultants ne voient pas les projets de leurs pairs.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
