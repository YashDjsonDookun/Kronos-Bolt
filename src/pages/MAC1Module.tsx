import { useState, useEffect } from 'react';
import { ArrowLeft, AlertTriangle, Cpu, Activity, CheckCircle2, XCircle, Clock, ArrowRight, Eye, AlertCircle, Siren, ChevronDown, ChevronUp, BarChart3, Target, Phone, FileWarning, Bug, Settings, Wrench } from 'lucide-react';
import { Theme, Language, Page, MAC1Incident } from '../types';
import { mockIncidents, mac1Insights, mac1AgentActivity } from '../data/mac1MockData';

interface Props {
  theme: Theme;
  language: Language;
  onNavigate: (page: Page) => void;
}

type Tab = 'command-center' | 'incidents' | 'escalation' | 'activity';
type PriorityFilter = 'all' | 'P1' | 'P2' | 'P3' | 'P4';
type StatusFilter = 'all' | MAC1Incident['status'];

function getPriorityConfig(p: string) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    'P1': { label: 'P1 - Critical', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
    'P2': { label: 'P2 - High', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    'P3': { label: 'P3 - Medium', color: '#00e5ff', bg: 'rgba(0,229,255,0.12)' },
    'P4': { label: 'P4 - Low', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
  };
  return map[p] || map['P3'];
}

function getStatusConfig(s: string) {
  const map: Record<string, { label: string; color: string }> = {
    'open': { label: 'Open', color: '#94a3b8' },
    'acknowledged': { label: 'Acknowledged', color: '#00e5ff' },
    'investigating': { label: 'Investigating', color: '#f59e0b' },
    'resolved': { label: 'Resolved', color: '#10b981' },
    'closed': { label: 'Closed', color: '#059669' },
    'escalated': { label: 'Escalated', color: '#ef4444' },
  };
  return map[s] || map['open'];
}

function getCategoryIcon(c: string) {
  const map: Record<string, typeof Bug> = {
    'incident': Bug,
    'service-request': Settings,
    'problem': FileWarning,
    'change': Wrench,
  };
  return map[c] || Bug;
}

export default function MAC1Module({ theme, language, onNavigate }: Props) {
  const [animPhase, setAnimPhase] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('command-center');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const isFR = language === 'FR';
  const isDark = theme === 'dark';

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 100);
    const t2 = setTimeout(() => setAnimPhase(2), 300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#0d1525]/90' : 'bg-white';
  const cardBorder = isDark ? 'border-white/[0.06]' : 'border-slate-200';
  const sectionBg = isDark ? 'bg-[#080c14]' : 'bg-slate-50';
  const inputBg = isDark ? 'bg-black/30 border-white/[0.08] text-white' : 'bg-white border-slate-200 text-slate-900';

  const p1Count = mockIncidents.filter(i => i.priority === 'P1').length;
  const p2Count = mockIncidents.filter(i => i.priority === 'P2').length;
  const breached = mockIncidents.filter(i => i.slaStatus === 'breached').length;
  const atRisk = mockIncidents.filter(i => i.slaStatus === 'atrisk').length;
  const resolved = mockIncidents.filter(i => i.status === 'resolved' || i.status === 'closed').length;
  const openCount = mockIncidents.filter(i => i.status !== 'resolved' && i.status !== 'closed').length;
  const missingSubtask = mockIncidents.filter(i => !i.subtaskCreated && i.status !== 'resolved' && i.status !== 'closed').length;

  const filtered = mockIncidents.filter(inc => {
    if (priorityFilter !== 'all' && inc.priority !== priorityFilter) return false;
    if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
    if (searchQuery && !inc.ref.toLowerCase().includes(searchQuery.toLowerCase()) && !inc.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const tabs: { id: Tab; label: string; labelFR: string }[] = [
    { id: 'command-center', label: 'Command Center', labelFR: 'Centre de Commande' },
    { id: 'incidents', label: 'All Incidents', labelFR: 'Tous les Incidents' },
    { id: 'escalation', label: 'Escalation Matrix', labelFR: 'Matrice d\'Escalation' },
    { id: 'activity', label: 'Agent Activity', labelFR: 'Activite Agent' },
  ];

  return (
    <div className={`min-h-screen ${sectionBg}`} style={{ paddingTop: 64 }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {/* Breadcrumb */}
        <div className={`flex items-center gap-3 mb-2 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100' : 'opacity-0'}`}>
          <button onClick={() => onNavigate('landing')} className={`flex items-center gap-1.5 text-xs font-medium ${textSecondary} hover:text-amber-500 transition-colors`}>
            <ArrowLeft className="w-3.5 h-3.5" />
            KRONOS
          </button>
          <span className={textSecondary}>/</span>
          <span className="text-xs font-bold text-amber-500">MAC1</span>
        </div>

        {/* Header */}
        <div className={`flex items-start justify-between mb-6 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <Siren className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h1 className={`text-2xl font-bold ${textPrimary}`}>
                {isFR ? 'Intelligence des Incidents & Production' : 'Production & Incident Intelligence'}
              </h1>
              <p className={`text-sm ${textSecondary}`}>
                {isFR ? 'Centre de resilience operationnelle et de commande des incidents' : 'Operational resilience & incident command center'}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
            <Cpu className="w-3 h-3" />
            6 {isFR ? 'Agents' : 'Agents'}
          </div>
        </div>

        {/* Coming Soon Banner */}
        <div className={`relative overflow-hidden rounded-2xl mb-6 transition-all duration-700 delay-150 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{ background: isDark ? 'linear-gradient(135deg, #0d1829 0%, #111c30 50%, #0d1829 100%)' : 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #fffbeb 100%)', border: isDark ? '1px solid rgba(245,158,11,0.25)' : '1px solid rgba(245,158,11,0.4)' }}>
          {/* Animated background shimmer */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(245,158,11,0.04) 50%, transparent 70%)', animation: 'shimmer 3s ease-in-out infinite' }} />
          <div className="relative flex items-center gap-4 px-5 py-4">
            {/* Pulsing indicator */}
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)' }}>
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(245,158,11,0.8)' }} />
            </div>
            {/* Text content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <span className={`text-sm font-bold ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>
                  {isFR ? 'Module en cours de développement' : 'Module Under Active Development'}
                </span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full tracking-wider ${isDark ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-amber-100 text-amber-700 border border-amber-300'}`}>
                  COMING SOON
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-amber-800/70'}`}>
                {isFR
                  ? 'Les agents KRONOS d\'escalade P1/P2, de détection de brèche SLA et de commandement des incidents sont en intégration finale. Les données affichées sont simulées.'
                  : 'KRONOS P1/P2 escalation agents, SLA breach detection, and incident command agents are in final integration. Data shown is simulated.'}
              </p>
            </div>
            {/* Right: readiness progress */}
            <div className="flex-shrink-0 hidden sm:flex flex-col items-end gap-2">
              <div className="text-right">
                <div className={`text-lg font-black ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>78%</div>
                <div className={`text-[9px] font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-amber-600/60'}`}>{isFR ? 'Prêt' : 'Ready'}</div>
              </div>
              <div className="w-28 h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(245,158,11,0.15)' }}>
                <div className="h-full rounded-full transition-all duration-1000" style={{ width: animPhase >= 2 ? '78%' : '0%', background: 'linear-gradient(90deg, #f59e0b, #fcd34d)' }} />
              </div>
              <div className={`text-[9px] ${isDark ? 'text-slate-500' : 'text-amber-600/60'}`}>
                {isFR ? 'Lancement Q3 2026' : 'Launch Q3 2026'}
              </div>
            </div>
          </div>
          {/* Bottom feature pills */}
          <div className="flex items-center gap-2 px-5 pb-3 flex-wrap">
            {[
              { label: isFR ? 'Escalade auto P1' : 'Auto P1 Escalation', ready: true },
              { label: isFR ? 'Détection brèche SLA' : 'SLA Breach Detection', ready: true },
              { label: isFR ? 'Arbre de cause racine' : 'Root Cause Tree', ready: false },
              { label: isFR ? 'Intégration PagerDuty' : 'PagerDuty Integration', ready: false },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-semibold"
                style={{ background: f.ready ? (isDark ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.08)') : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'), border: `1px solid ${f.ready ? 'rgba(16,185,129,0.3)' : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)')}`, color: f.ready ? '#10b981' : (isDark ? '#475569' : '#94a3b8') }}>
                <span>{f.ready ? '✓' : '○'}</span>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Alert Banner for P1 */}
        {breached > 0 && (
          <div className={`rounded-xl border p-4 mb-6 flex items-center gap-4 ${isDark ? 'bg-red-500/5 border-red-500/30' : 'bg-red-50 border-red-200'}`}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500/20">
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <div className="flex-1">
              <div className={`text-xs font-bold ${isDark ? 'text-red-400' : 'text-red-700'}`}>
                {isFR ? `${breached} Incident(s) en Breche SLA` : `${breached} SLA Breach(es) Active`}
              </div>
              <div className={`text-[11px] ${isDark ? 'text-red-400/70' : 'text-red-600'}`}>
                {isFR ? 'Escalation immediate requise. Les equipes de direction ont ete notifiees.' : 'Immediate escalation required. Executive teams have been notified.'}
              </div>
            </div>
            <button className="text-[10px] px-3 py-1.5 rounded-lg font-medium bg-red-500 text-white">
              {isFR ? 'Voir Breches' : 'View Breaches'}
            </button>
          </div>
        )}

        {/* KPI Command Bar */}
        <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4 mb-6 transition-all duration-500 delay-100 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              { label: isFR ? 'Ouverts' : 'Open', value: openCount.toString(), color: '#f59e0b', icon: AlertCircle },
              { label: 'P1', value: p1Count.toString(), color: '#ef4444', icon: Siren },
              { label: 'P2', value: p2Count.toString(), color: '#f59e0b', icon: AlertTriangle },
              { label: isFR ? 'Breches SLA' : 'SLA Breached', value: breached.toString(), color: '#ef4444', icon: XCircle },
              { label: isFR ? 'A Risque' : 'At Risk', value: atRisk.toString(), color: '#f59e0b', icon: Clock },
              { label: isFR ? 'Resolus' : 'Resolved', value: resolved.toString(), color: '#10b981', icon: CheckCircle2 },
              { label: isFR ? 'Sans Sous-tache' : 'No Subtask', value: missingSubtask.toString(), color: '#f59e0b', icon: FileWarning },
              { label: 'MTTR', value: '4.2h', color: '#00e5ff', icon: BarChart3 },
            ].map((item, i) => (
              <div key={i} className={`flex items-center gap-2 p-2.5 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                <item.icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: item.color }} />
                <div>
                  <div className={`text-sm font-bold ${textPrimary}`}>{item.value}</div>
                  <div className={`text-[9px] ${textSecondary} leading-tight`}>{item.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className={`flex items-center gap-1 mb-6 border-b ${isDark ? 'border-white/[0.06]' : 'border-slate-200'}`}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2.5 text-xs font-medium transition-colors relative ${activeTab === tab.id ? 'text-amber-500' : textSecondary}`}>
              {isFR ? tab.labelFR : tab.label}
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500 rounded-t" />}
            </button>
          ))}
        </div>

        {/* Command Center Tab */}
        {activeTab === 'command-center' && (
          <div className={`space-y-6 transition-all duration-500 ${animPhase >= 2 ? 'opacity-100' : 'opacity-0'}`}>
            {/* AI Insights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mac1Insights.slice(0, 3).map(insight => (
                <div key={insight.id} className={`rounded-xl border p-4 ${cardBg} ${insight.severity === 'critical' ? (isDark ? 'border-red-500/30' : 'border-red-200') : insight.severity === 'warning' ? (isDark ? 'border-amber-500/30' : 'border-amber-200') : cardBorder}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${insight.severity === 'critical' ? 'bg-red-500' : insight.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    <span className={`text-xs font-semibold ${textPrimary}`}>{insight.title}</span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${textSecondary}`}>{insight.description}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>
                      {isFR ? 'Investiguer' : 'Investigate'}
                    </span>
                    <span className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#ef4444', background: 'rgba(239,68,68,0.1)' }}>
                      {isFR ? 'Escalader' : 'Escalate'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Priority Matrix */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-4 h-4 text-amber-500" />
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Matrice de Priorite en Direct' : 'Live Priority Matrix'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {(['P1', 'P2', 'P3', 'P4'] as const).map(p => {
                  const config = getPriorityConfig(p);
                  const items = mockIncidents.filter(i => i.priority === p);
                  const openItems = items.filter(i => i.status !== 'resolved' && i.status !== 'closed');
                  const breachedItems = items.filter(i => i.slaStatus === 'breached');
                  return (
                    <div key={p} className={`p-4 rounded-xl ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ borderLeft: `3px solid ${config.color}` }}>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-bold" style={{ color: config.color }}>{config.label}</span>
                        <span className={`text-lg font-bold ${textPrimary}`}>{items.length}</span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={textSecondary}>{isFR ? 'Ouverts' : 'Open'}</span>
                          <span className={textPrimary}>{openItems.length}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={textSecondary}>{isFR ? 'Resolus' : 'Resolved'}</span>
                          <span className="text-emerald-500">{items.length - openItems.length}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className={textSecondary}>{isFR ? 'Breches' : 'Breached'}</span>
                          <span className={breachedItems.length > 0 ? 'text-red-500 font-bold' : textSecondary}>{breachedItems.length}</span>
                        </div>
                      </div>
                      {openItems.length > 0 && (
                        <div className="mt-3 space-y-1">
                          {openItems.slice(0, 2).map(inc => (
                            <div key={inc.id} className={`text-[10px] p-1.5 rounded ${isDark ? 'bg-black/30' : 'bg-white'} ${textSecondary}`}>
                              <span className="font-mono">{inc.ref.split('-').pop()}</span> — {inc.title.substring(0, 30)}...
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active P1/P2 Feed */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
              <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                <div className="flex items-center gap-2">
                  <Siren className="w-3.5 h-3.5 text-red-500" />
                  <span className={`text-xs font-semibold ${textPrimary}`}>
                    {isFR ? 'Incidents Critiques Actifs' : 'Active Critical Incidents'}
                  </span>
                </div>
                <button onClick={() => setActiveTab('incidents')} className="text-[10px] font-medium text-amber-500 flex items-center gap-1">
                  {isFR ? 'Voir Tout' : 'View All'} <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="px-5">
                {mockIncidents.filter(i => (i.priority === 'P1' || i.priority === 'P2') && i.status !== 'resolved' && i.status !== 'closed').map((inc, i) => {
                  const prioConf = getPriorityConfig(inc.priority);
                  const statusConf = getStatusConfig(inc.status);
                  return (
                    <div key={inc.id} className={`flex items-center gap-4 py-3 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ color: prioConf.color, background: prioConf.bg }}>{inc.priority}</span>
                      <span className={`text-[10px] font-mono ${textSecondary} w-24`}>{inc.ref}</span>
                      <span className={`text-xs flex-1 font-medium ${textPrimary}`}>{inc.title}</span>
                      <span className={`text-[10px] ${textSecondary}`}>{inc.perimeter}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded font-medium" style={{ color: statusConf.color }}>{statusConf.label}</span>
                      <div className={`w-1.5 h-1.5 rounded-full ${inc.slaStatus === 'breached' ? 'bg-red-500 pulse-dot' : inc.slaStatus === 'atrisk' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Incidents Tab */}
        {activeTab === 'incidents' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <input type="text" placeholder={isFR ? 'Rechercher...' : 'Search...'} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg} w-48`} />
              <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value as PriorityFilter)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg}`} style={{ colorScheme: isDark ? 'dark' : 'light' }}>
                <option value="all">{isFR ? 'Toutes Priorites' : 'All Priority'}</option>
                {(['P1', 'P2', 'P3', 'P4'] as const).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg}`} style={{ colorScheme: isDark ? 'dark' : 'light' }}>
                <option value="all">{isFR ? 'Tous Statuts' : 'All Status'}</option>
                {(['open', 'acknowledged', 'investigating', 'resolved', 'closed', 'escalated'] as const).map(s => (
                  <option key={s} value={s}>{getStatusConfig(s).label}</option>
                ))}
              </select>
              <span className={`text-[10px] ${textSecondary} ml-auto`}>{filtered.length} {isFR ? 'resultats' : 'results'}</span>
            </div>

            <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
              <table className="w-full">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider ${textSecondary}`} style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Priorite' : 'Priority'}</th>
                    <th className="text-left px-4 py-3 font-medium">Ref</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Titre' : 'Title'}</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-left px-4 py-3 font-medium">SLA</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Categorie' : 'Category'}</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Escalation' : 'Escalation'}</th>
                    <th className="text-left px-4 py-3 font-medium w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(inc => {
                    const prioConf = getPriorityConfig(inc.priority);
                    const statusConf = getStatusConfig(inc.status);
                    const CatIcon = getCategoryIcon(inc.category);
                    const isExpanded = expandedRow === inc.id;

                    return (
                      <tr key={inc.id} className="data-row" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'}` }}>
                        <td className="px-4 py-3"><span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ color: prioConf.color, background: prioConf.bg }}>{inc.priority}</span></td>
                        <td className={`px-4 py-3 text-[11px] font-mono ${textSecondary}`}>{inc.ref}</td>
                        <td className="px-4 py-3">
                          <div className={`text-xs font-medium ${textPrimary}`}>{inc.title}</div>
                          <div className={`text-[10px] ${textSecondary}`}>{inc.perimeter} | {inc.assignee}</div>
                          {isExpanded && (
                            <div className={`mt-2 p-3 rounded-lg text-[11px] space-y-1.5 ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div><span className={textSecondary}>{isFR ? 'Fournisseur:' : 'Provider:'}</span> <span className={textPrimary}>{inc.provider || 'N/A'}</span></div>
                              <div><span className={textSecondary}>{isFR ? 'Cause Racine:' : 'Root Cause:'}</span> <span className={inc.rootCause ? textPrimary : 'text-amber-500'}>{inc.rootCause || 'Not identified'}</span></div>
                              <div><span className={textSecondary}>{isFR ? 'Resolution:' : 'Resolution:'}</span> <span className={inc.resolution ? 'text-emerald-500' : textSecondary}>{inc.resolution || 'Pending'}</span></div>
                              <div><span className={textSecondary}>{isFR ? 'Sous-tache:' : 'Subtask:'}</span> <span className={inc.subtaskCreated ? 'text-emerald-500' : 'text-amber-500'}>{inc.subtaskCreated ? 'Created' : 'Missing'}</span></div>
                              <div><span className={textSecondary}>{isFR ? 'Ticket Probleme:' : 'Problem Ticket:'}</span> <span className={inc.problemTicketRef ? 'text-emerald-500' : textSecondary}>{inc.problemTicketRef || 'None'}</span></div>
                              <div><span className={textSecondary}>{isFR ? 'Action Desk:' : 'Desk Action:'}</span> <span className={inc.deskActionComplete ? 'text-emerald-500' : 'text-amber-500'}>{inc.deskActionComplete ? 'Complete' : 'Pending'}</span></div>
                              <div className="flex gap-2 mt-2">
                                <button className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>{isFR ? 'Escalader' : 'Escalate'}</button>
                                <button className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#00e5ff', background: 'rgba(0,229,255,0.1)' }}>{isFR ? 'Rappeler' : 'Remind'}</button>
                                {!inc.subtaskCreated && <button className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)' }}>{isFR ? 'Creer Sous-tache' : 'Create Subtask'}</button>}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3"><span className="text-[10px] font-medium" style={{ color: statusConf.color }}>{statusConf.label}</span></td>
                        <td className="px-4 py-3">
                          <div className={`w-1.5 h-1.5 rounded-full inline-block ${inc.slaStatus === 'breached' ? 'bg-red-500' : inc.slaStatus === 'atrisk' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                        </td>
                        <td className="px-4 py-3"><div className="flex items-center gap-1"><CatIcon className="w-3 h-3" style={{ color: '#94a3b8' }} /><span className={`text-[10px] ${textSecondary} capitalize`}>{inc.category}</span></div></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 4 }).map((_, i) => (
                              <div key={i} className={`w-2 h-2 rounded-sm ${i < inc.escalationLevel ? 'bg-red-500' : isDark ? 'bg-white/[0.06]' : 'bg-slate-100'}`} />
                            ))}
                            <span className={`text-[10px] ml-1 ${textSecondary}`}>L{inc.escalationLevel}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => setExpandedRow(isExpanded ? null : inc.id)}>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-amber-500" /> : <ChevronDown className={`w-3.5 h-3.5 ${textSecondary}`} />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Escalation Matrix Tab */}
        {activeTab === 'escalation' && (
          <div className="space-y-6">
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <Phone className="w-4 h-4 text-amber-500" />
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Protocole d\'Escalation' : 'Escalation Protocol'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[
                  { level: 'L1', title: isFR ? 'Support Initial' : 'Initial Support', time: '< 15 min', assignee: isFR ? 'Equipe Desk' : 'Desk Team', color: '#94a3b8' },
                  { level: 'L2', title: isFR ? 'Equipe Technique' : 'Technical Team', time: '< 1 hour', assignee: isFR ? 'Chef d\'equipe MOE' : 'MOE Team Lead', color: '#f59e0b' },
                  { level: 'L3', title: isFR ? 'Management' : 'Management', time: '< 4 hours', assignee: isFR ? 'Responsable PMO' : 'PMO Manager', color: '#ef4444' },
                  { level: 'L4', title: isFR ? 'Direction' : 'Executive', time: isFR ? 'Immediat' : 'Immediate', assignee: 'VP Operations', color: '#dc2626' },
                ].map(level => {
                  const escalated = mockIncidents.filter(i => i.escalationLevel >= parseInt(level.level.substring(1)) && i.status !== 'resolved' && i.status !== 'closed');
                  return (
                    <div key={level.level} className={`p-4 rounded-xl ${isDark ? 'bg-black/20' : 'bg-slate-50'}`} style={{ borderTop: `3px solid ${level.color}` }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold" style={{ color: level.color }}>{level.level}</span>
                        <span className={`text-lg font-bold ${textPrimary}`}>{escalated.length}</span>
                      </div>
                      <div className={`text-xs font-medium mb-1 ${textPrimary}`}>{level.title}</div>
                      <div className={`text-[10px] ${textSecondary} mb-1`}>SLA: {level.time}</div>
                      <div className={`text-[10px] ${textSecondary}`}>{level.assignee}</div>
                      {escalated.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {escalated.slice(0, 3).map(inc => (
                            <div key={inc.id} className={`text-[10px] ${textSecondary}`}>
                              <span className="font-mono">{inc.ref.split('-').pop()}</span> — {inc.priority}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Root Cause Analysis */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-4 h-4 text-amber-500" />
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Analyse des Causes Racines' : 'Root Cause Analysis'}
                </span>
              </div>
              <div className="space-y-2">
                {mockIncidents.filter(i => i.rootCause).map(inc => {
                  const prioConf = getPriorityConfig(inc.priority);
                  return (
                    <div key={inc.id} className={`flex items-center gap-4 p-3 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ color: prioConf.color, background: prioConf.bg }}>{inc.priority}</span>
                      <span className={`text-[10px] font-mono ${textSecondary} w-24`}>{inc.ref}</span>
                      <span className={`text-xs flex-1 ${textPrimary}`}>{inc.rootCause}</span>
                      <span className={`text-[10px] ${inc.resolution ? 'text-emerald-500' : 'text-amber-500'}`}>{inc.resolution ? (isFR ? 'Resolu' : 'Resolved') : (isFR ? 'En cours' : 'Pending')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
            <div className="px-5 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
              <Activity className="w-3.5 h-3.5 text-amber-500" />
              <span className={`text-xs font-semibold ${textPrimary}`}>
                {isFR ? 'Journal d\'Activite Agent' : 'Agent Activity Log'}
              </span>
            </div>
            <div className="px-5 py-2">
              {mac1AgentActivity.map((activity, i) => (
                <div key={activity.id} className={`flex items-center gap-4 py-3 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                  <span className={`text-[10px] font-mono w-12 ${textSecondary}`}>
                    {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}>
                    {activity.agent.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </span>
                  <div className="flex-1">
                    <div className={`text-xs ${textPrimary}`}>{activity.action}</div>
                    <div className={`text-[10px] ${textSecondary}`}>{activity.target} — {activity.result}</div>
                  </div>
                  <div className={`w-1.5 h-1.5 rounded-full ${activity.severity === 'critical' ? 'bg-red-500' : activity.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
