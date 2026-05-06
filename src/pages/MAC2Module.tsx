import { useState, useEffect } from 'react';
import { ArrowLeft, Layers, Cpu, Activity, CheckCircle2, XCircle, Clock, ArrowRight, GitBranch, Rocket, Eye, Calendar, BarChart3, ChevronDown, ChevronUp, Link2, Gauge } from 'lucide-react';
import { Theme, Language, Page, MAC2Evolution } from '../types';
import { mockEvolutions, mac2Insights, mac2AgentActivity } from '../data/mac2MockData';

interface Props {
  theme: Theme;
  language: Language;
  onNavigate: (page: Page) => void;
}

type StatusFilter = 'all' | MAC2Evolution['status'];
type PriorityFilter = 'all' | MAC2Evolution['priority'];
type Tab = 'overview' | 'evolutions' | 'governance' | 'timeline';

function getStatusConfig(status: MAC2Evolution['status']) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    'open': { label: 'Open', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
    'in-progress': { label: 'In Progress', color: '#00e5ff', bg: 'rgba(0,229,255,0.12)' },
    'testing': { label: 'Testing', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
    'ready-deploy': { label: 'Ready to Deploy', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
    'deployed': { label: 'Deployed', color: '#059669', bg: 'rgba(5,150,105,0.12)' },
    'blocked': { label: 'Blocked', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
    'cancelled': { label: 'Cancelled', color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
  };
  return map[status] || map['open'];
}

function getPriorityConfig(priority: MAC2Evolution['priority']) {
  const map: Record<string, { label: string; color: string }> = {
    'critical': { label: 'Critical', color: '#ef4444' },
    'high': { label: 'High', color: '#f59e0b' },
    'medium': { label: 'Medium', color: '#00e5ff' },
    'low': { label: 'Low', color: '#94a3b8' },
  };
  return map[priority] || map['medium'];
}

function getGovernanceConfig(status: MAC2Evolution['governanceStatus']) {
  const map: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
    'approved': { label: 'Approved', color: '#10b981', icon: CheckCircle2 },
    'pending': { label: 'Pending', color: '#f59e0b', icon: Clock },
    'rejected': { label: 'Rejected', color: '#ef4444', icon: XCircle },
    'review': { label: 'In Review', color: '#00e5ff', icon: Eye },
  };
  return map[status] || map['pending'];
}

export default function MAC2Module({ theme, language, onNavigate }: Props) {
  const [animPhase, setAnimPhase] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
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

  const filtered = mockEvolutions.filter(e => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && e.priority !== priorityFilter) return false;
    if (searchQuery && !e.ref.toLowerCase().includes(searchQuery.toLowerCase()) && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const totalMandays = mockEvolutions.reduce((s, e) => s + e.mandaysEstimated, 0);
  const consumedMandays = mockEvolutions.reduce((s, e) => s + e.mandaysConsumed, 0);
  const noTargetDate = mockEvolutions.filter(e => !e.targetDate).length;
  const noDeployLink = mockEvolutions.filter(e => e.status === 'in-progress' && !e.deploymentLink).length;
  const blocked = mockEvolutions.filter(e => e.status === 'blocked').length;
  const readyDeploy = mockEvolutions.filter(e => e.status === 'ready-deploy').length;

  const tabs: { id: Tab; label: string; labelFR: string }[] = [
    { id: 'overview', label: 'Overview', labelFR: 'Vue d\'ensemble' },
    { id: 'evolutions', label: 'Evolutions', labelFR: 'Evolutions' },
    { id: 'governance', label: 'Governance', labelFR: 'Gouvernance' },
    { id: 'timeline', label: 'Activity', labelFR: 'Activite' },
  ];

  return (
    <div className={`min-h-screen ${sectionBg}`} style={{ paddingTop: 64 }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {/* Breadcrumb */}
        <div className={`flex items-center gap-3 mb-2 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100' : 'opacity-0'}`}>
          <button onClick={() => onNavigate('landing')} className={`flex items-center gap-1.5 text-xs font-medium ${textSecondary} hover:text-emerald-500 transition-colors`}>
            <ArrowLeft className="w-3.5 h-3.5" />
            KRONOS
          </button>
          <span className={textSecondary}>/</span>
          <span className="text-xs font-bold text-emerald-500">MAC2</span>
        </div>

        {/* Header */}
        <div className={`flex items-start justify-between mb-6 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <Layers className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h1 className={`text-2xl font-bold ${textPrimary}`}>
                {isFR ? 'Intelligence d\'Evolution' : 'Evolution Intelligence'}
              </h1>
              <p className={`text-sm ${textSecondary}`}>
                {isFR ? 'Hub d\'assurance evolution et preparation au deploiement' : 'Evolution assurance hub & deployment readiness'}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
            <Cpu className="w-3 h-3" />
            5 {isFR ? 'Agents' : 'Agents'}
          </div>
        </div>

        {/* Coming Soon Banner */}
        <div className={`relative overflow-hidden rounded-2xl mb-6 transition-all duration-700 delay-150 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{ background: isDark ? 'linear-gradient(135deg, #071812 0%, #0b1f18 50%, #071812 100%)' : 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 50%, #f0fdf4 100%)', border: isDark ? '1px solid rgba(16,185,129,0.22)' : '1px solid rgba(16,185,129,0.35)' }}>
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(16,185,129,0.04) 50%, transparent 70%)', animation: 'shimmer 3.5s ease-in-out infinite' }} />
          <div className="relative flex items-center gap-4 px-5 py-4">
            {/* Pulsing indicator */}
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)' }}>
                <Rocket className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-pulse" style={{ boxShadow: '0 0 8px rgba(16,185,129,0.8)' }} />
            </div>
            {/* Text content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <span className={`text-sm font-bold ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                  {isFR ? 'Module en cours de développement' : 'Module Under Active Development'}
                </span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full tracking-wider ${isDark ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-emerald-100 text-emerald-700 border border-emerald-300'}`}>
                  COMING SOON
                </span>
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-emerald-800/70'}`}>
                {isFR
                  ? 'Les agents KRONOS de suivi des évolutions, de détection des blocages et de gouvernance sont en phase d\'intégration. Les données affichées sont simulées.'
                  : 'KRONOS evolution tracking, blocker detection, and governance agents are in integration phase. Data shown is simulated.'}
              </p>
            </div>
            {/* Right: readiness progress */}
            <div className="flex-shrink-0 hidden sm:flex flex-col items-end gap-2">
              <div className="text-right">
                <div className={`text-lg font-black ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>65%</div>
                <div className={`text-[9px] font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-emerald-600/60'}`}>{isFR ? 'Prêt' : 'Ready'}</div>
              </div>
              <div className="w-28 h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(16,185,129,0.15)' }}>
                <div className="h-full rounded-full transition-all duration-1000" style={{ width: animPhase >= 2 ? '65%' : '0%', background: 'linear-gradient(90deg, #10b981, #6ee7b7)' }} />
              </div>
              <div className={`text-[9px] ${isDark ? 'text-slate-500' : 'text-emerald-600/60'}`}>
                {isFR ? 'Lancement Q4 2026' : 'Launch Q4 2026'}
              </div>
            </div>
          </div>
          {/* Bottom feature pills */}
          <div className="flex items-center gap-2 px-5 pb-3 flex-wrap">
            {[
              { label: isFR ? 'Suivi lifecycle évolutions' : 'Evolution Lifecycle Tracking', ready: true },
              { label: isFR ? 'Détection des blocages' : 'Blocker Detection', ready: true },
              { label: isFR ? 'Gouvernance multi-périmètre' : 'Multi-Perimeter Governance', ready: false },
              { label: isFR ? 'Burn rate mandays' : 'Mandays Burn Rate', ready: false },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-semibold"
                style={{ background: f.ready ? (isDark ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.08)') : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'), border: `1px solid ${f.ready ? 'rgba(16,185,129,0.3)' : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)')}`, color: f.ready ? '#10b981' : (isDark ? '#475569' : '#94a3b8') }}>
                <span>{f.ready ? '✓' : '○'}</span>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* KPI Command Bar */}
        <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4 mb-6 transition-all duration-500 delay-100 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: isFR ? 'Total Evolutions' : 'Total Evolutions', value: mockEvolutions.length.toString(), color: '#10b981', icon: Layers },
              { label: isFR ? 'Pret a Deployer' : 'Ready to Deploy', value: readyDeploy.toString(), color: '#059669', icon: Rocket },
              { label: isFR ? 'Bloques' : 'Blocked', value: blocked.toString(), color: '#ef4444', icon: XCircle },
              { label: isFR ? 'Sans Date Cible' : 'No Target Date', value: noTargetDate.toString(), color: '#f59e0b', icon: Calendar },
              { label: isFR ? 'Sans Lien Deploy' : 'No Deploy Link', value: noDeployLink.toString(), color: '#f59e0b', icon: Link2 },
              { label: isFR ? 'Jours-Homme Total' : 'Total Mandays', value: totalMandays.toString(), color: '#00e5ff', icon: BarChart3 },
              { label: isFR ? 'Consommes' : 'Consumed', value: `${Math.round(consumedMandays / totalMandays * 100)}%`, color: '#0891b2', icon: Gauge },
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
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-4 py-2.5 text-xs font-medium transition-colors relative ${activeTab === tab.id ? 'text-emerald-500' : textSecondary}`}>
              {isFR ? tab.labelFR : tab.label}
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-t" />}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className={`space-y-6 transition-all duration-500 ${animPhase >= 2 ? 'opacity-100' : 'opacity-0'}`}>
            {/* Insights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mac2Insights.slice(0, 3).map(insight => (
                <div key={insight.id} className={`rounded-xl border p-4 ${cardBg} ${insight.severity === 'critical' ? (isDark ? 'border-red-500/30' : 'border-red-200') : insight.severity === 'warning' ? (isDark ? 'border-amber-500/30' : 'border-amber-200') : cardBorder}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${insight.severity === 'critical' ? 'bg-red-500' : insight.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    <span className={`text-xs font-semibold ${textPrimary}`}>{insight.title}</span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${textSecondary}`}>{insight.description}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)' }}>
                      {isFR ? 'Voir Details' : 'View Details'}
                    </span>
                    <span className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>
                      {isFR ? 'Escalader' : 'Escalate'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Evolution Pipeline */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
              <div className="flex items-center gap-2 mb-4">
                <GitBranch className="w-4 h-4 text-emerald-500" />
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Pipeline d\'Evolution' : 'Evolution Pipeline'}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {(['open', 'in-progress', 'testing', 'ready-deploy', 'deployed', 'blocked', 'cancelled'] as const).map(status => {
                  const count = mockEvolutions.filter(e => e.status === status).length;
                  const config = getStatusConfig(status);
                  return (
                    <div key={status} className={`p-3 rounded-lg text-center ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                      <div className="text-lg font-bold" style={{ color: config.color }}>{count}</div>
                      <div className={`text-[9px] ${textSecondary}`}>{config.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top 5 Evolutions */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
              <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                <span className={`text-xs font-semibold ${textPrimary}`}>
                  {isFR ? 'Evolutions Prioritaires' : 'Priority Evolutions'}
                </span>
                <button onClick={() => setActiveTab('evolutions')} className="text-[10px] font-medium text-emerald-500 flex items-center gap-1">
                  {isFR ? 'Voir Tout' : 'View All'} <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="px-5">
                {mockEvolutions.filter(e => e.priority === 'critical' || e.priority === 'high').slice(0, 5).map((evo, i) => {
                  const statusConf = getStatusConfig(evo.status);
                  const prioConf = getPriorityConfig(evo.priority);
                  const burnPct = evo.mandaysEstimated > 0 ? Math.round(evo.mandaysConsumed / evo.mandaysEstimated * 100) : 0;
                  return (
                    <div key={evo.id} className={`flex items-center gap-4 py-3 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                      <span className={`text-[10px] font-mono ${textSecondary} w-28`}>{evo.ref}</span>
                      <span className={`text-xs flex-1 font-medium ${textPrimary}`}>{evo.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ color: prioConf.color, background: prioConf.color + '15' }}>{prioConf.label}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded font-medium" style={{ color: statusConf.color, background: statusConf.bg }}>{statusConf.label}</span>
                      <div className={`w-16 text-right text-[10px] font-mono ${burnPct > 85 ? 'text-red-500' : burnPct > 60 ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {burnPct}% burn
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Evolutions Tab */}
        {activeTab === 'evolutions' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex items-center gap-3 flex-wrap">
              <input type="text" placeholder={isFR ? 'Rechercher...' : 'Search...'} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg} w-48`} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg}`} style={{ colorScheme: isDark ? 'dark' : 'light' }}>
                <option value="all">{isFR ? 'Tous les statuts' : 'All Status'}</option>
                {['open', 'in-progress', 'testing', 'ready-deploy', 'deployed', 'blocked', 'cancelled'].map(s => (
                  <option key={s} value={s}>{getStatusConfig(s as MAC2Evolution['status']).label}</option>
                ))}
              </select>
              <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value as PriorityFilter)} className={`text-xs px-3 py-2 rounded-lg border ${inputBg}`} style={{ colorScheme: isDark ? 'dark' : 'light' }}>
                <option value="all">{isFR ? 'Toutes les priorites' : 'All Priority'}</option>
                {(['critical', 'high', 'medium', 'low'] as const).map(p => (
                  <option key={p} value={p}>{getPriorityConfig(p).label}</option>
                ))}
              </select>
              <span className={`text-[10px] ${textSecondary} ml-auto`}>{filtered.length} {isFR ? 'resultats' : 'results'}</span>
            </div>

            {/* Table */}
            <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
              <table className="w-full">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider ${textSecondary}`} style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
                    <th className="text-left px-4 py-3 font-medium">Ref</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Titre' : 'Title'}</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Priorite' : 'Priority'}</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Date Cible' : 'Target'}</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'JH Burn' : 'MD Burn'}</th>
                    <th className="text-left px-4 py-3 font-medium">{isFR ? 'Gouvernance' : 'Governance'}</th>
                    <th className="text-left px-4 py-3 font-medium w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(evo => {
                    const statusConf = getStatusConfig(evo.status);
                    const prioConf = getPriorityConfig(evo.priority);
                    const govConf = getGovernanceConfig(evo.governanceStatus);
                    const GovIcon = govConf.icon;
                    const burnPct = evo.mandaysEstimated > 0 ? Math.round(evo.mandaysConsumed / evo.mandaysEstimated * 100) : 0;
                    const isExpanded = expandedRow === evo.id;

                    return (
                      <tr key={evo.id} className="data-row" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9'}` }}>
                        <td className={`px-4 py-3 text-[11px] font-mono ${textSecondary}`}>{evo.ref}</td>
                        <td className={`px-4 py-3`}>
                          <div className={`text-xs font-medium ${textPrimary}`}>{evo.title}</div>
                          <div className={`text-[10px] ${textSecondary}`}>{evo.perimeter} | {evo.assignee}</div>
                          {isExpanded && (
                            <div className={`mt-2 p-3 rounded-lg text-[11px] space-y-1 ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                              <div><span className={textSecondary}>Project:</span> <span className={textPrimary}>{evo.project}</span></div>
                              <div><span className={textSecondary}>Release:</span> <span className={textPrimary}>{evo.releaseVersion || 'Not assigned'}</span></div>
                              <div><span className={textSecondary}>Deploy Link:</span> <span className={evo.deploymentLink ? 'text-emerald-500' : 'text-amber-500'}>{evo.deploymentLink || 'Not available'}</span></div>
                              {evo.dependencyRef && <div><span className={textSecondary}>Depends on:</span> <span className="text-amber-500">{evo.dependencyRef}</span></div>}
                              <div className="flex gap-2 mt-2">
                                <button className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)' }}>{isFR ? 'Envoyer Rappel' : 'Send Reminder'}</button>
                                <button className="text-[10px] px-2 py-1 rounded font-medium" style={{ color: '#f59e0b', background: 'rgba(245,158,11,0.1)' }}>{isFR ? 'Escalader' : 'Escalate'}</button>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3"><span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ color: prioConf.color, background: prioConf.color + '15' }}>{prioConf.label}</span></td>
                        <td className="px-4 py-3"><span className="text-[10px] px-2 py-0.5 rounded font-medium" style={{ color: statusConf.color, background: statusConf.bg }}>{statusConf.label}</span></td>
                        <td className={`px-4 py-3 text-[11px] ${evo.targetDate ? textSecondary : 'text-amber-500 font-medium'}`}>{evo.targetDate || 'Not set'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-14 h-1.5 rounded-full ${isDark ? 'bg-white/[0.06]' : 'bg-slate-100'}`}>
                              <div className="h-full rounded-full" style={{ width: `${Math.min(burnPct, 100)}%`, background: burnPct > 85 ? '#ef4444' : burnPct > 60 ? '#f59e0b' : '#10b981' }} />
                            </div>
                            <span className={`text-[10px] font-mono ${textSecondary}`}>{burnPct}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <GovIcon className="w-3 h-3" style={{ color: govConf.color }} />
                            <span className="text-[10px] font-medium" style={{ color: govConf.color }}>{govConf.label}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => setExpandedRow(isExpanded ? null : evo.id)}>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" style={{ color: '#10b981' }} /> : <ChevronDown className={`w-3.5 h-3.5 ${textSecondary}`} />}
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

        {/* Governance Tab */}
        {activeTab === 'governance' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {(['approved', 'pending', 'review', 'rejected'] as const).map(status => {
                const config = getGovernanceConfig(status);
                const Icon = config.icon;
                const items = mockEvolutions.filter(e => e.governanceStatus === status);
                return (
                  <div key={status} className={`rounded-xl border ${cardBorder} ${cardBg} p-5`}>
                    <div className="flex items-center gap-2 mb-4">
                      <Icon className="w-4 h-4" style={{ color: config.color }} />
                      <span className={`text-xs font-bold ${textPrimary}`}>{config.label}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-auto" style={{ color: config.color, background: config.color + '15' }}>{items.length}</span>
                    </div>
                    <div className="space-y-2">
                      {items.map(evo => (
                        <div key={evo.id} className={`p-2.5 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                          <div className={`text-[11px] font-medium ${textPrimary}`}>{evo.ref}</div>
                          <div className={`text-[10px] ${textSecondary}`}>{evo.title}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[9px] font-medium" style={{ color: getPriorityConfig(evo.priority).color }}>{evo.priority.toUpperCase()}</span>
                            <span className={`text-[9px] ${textSecondary}`}>{evo.perimeter}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'timeline' && (
          <div className={`rounded-xl border ${cardBorder} ${cardBg} overflow-hidden`}>
            <div className="px-5 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              <span className={`text-xs font-semibold ${textPrimary}`}>
                {isFR ? 'Journal d\'Activite Agent' : 'Agent Activity Log'}
              </span>
            </div>
            <div className="px-5 py-2">
              {mac2AgentActivity.map((activity, i) => (
                <div key={activity.id} className={`flex items-center gap-4 py-3 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                  <span className={`text-[10px] font-mono w-12 ${textSecondary}`}>
                    {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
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
