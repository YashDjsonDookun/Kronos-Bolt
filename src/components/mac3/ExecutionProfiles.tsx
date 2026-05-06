import {
  Users, Wrench, ArrowRight, CheckCircle2, Clock, AlertCircle,
  Zap, Layers, UserPlus, GitBranch, FolderOpen, TrendingUp
} from 'lucide-react';
import { Theme, Language, Page } from '../../types';
import { useWorkspace } from '../../context/WorkspaceContext';
import { CONSULTANT_REGISTRY } from '../../context/AuthContext';

interface Props {
  theme: Theme;
  language: Language;
  onNavigate: (page: Page) => void;
}

const DELIVERY_CONSULTANTS_COUNT = CONSULTANT_REGISTRY.length + 10;

export default function ExecutionProfiles({ theme, language, onNavigate }: Props) {
  const isFR = language === 'FR';
  const isDark = theme === 'dark';
  const { projects } = useWorkspace();

  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#0d1525]/90' : 'bg-white';
  const cardBorder = isDark ? 'border-white/[0.06]' : 'border-slate-200';

  const refs = Object.keys(projects);
  const activeProjects = refs.filter(r => projects[r].spCreated).length;
  const pendingSetup = refs.length - activeProjects;
  const assignedBAs = refs.filter(r => projects[r].assignedBA).length;
  const assignedMOEs = refs.filter(r => projects[r].assignedMOE).length;
  const totalFolders = refs.reduce((sum, r) => sum + Object.values(projects[r].subfolders).filter(s => s.created).length, 0);
  const totalDeliverables = refs.reduce((sum, r) => sum + Object.values(projects[r].subfolders).filter(s => s.deliverableLink).length, 0);
  const totalJira = refs.reduce((sum, r) => sum + projects[r].jiraTickets.length, 0);

  const assignedConsultants = CONSULTANT_REGISTRY.filter(c => {
    return refs.some(r => projects[r].assignedBA?.id === c.id || projects[r].assignedMOE?.id === c.id);
  }).length;

  const leadMetrics = [
    { label: isFR ? 'Actifs' : 'Active', value: activeProjects, color: '#10b981', icon: CheckCircle2 },
    { label: isFR ? 'En Attente' : 'Pending', value: pendingSetup, color: '#f59e0b', icon: Clock },
    { label: isFR ? 'BA Assignes' : 'BA Assigned', value: assignedBAs, color: '#f59e0b', icon: UserPlus },
    { label: isFR ? 'MOE Assignes' : 'MOE Assigned', value: assignedMOEs, color: '#ef4444', icon: GitBranch },
  ];

  const deliveryMetrics = [
    { label: isFR ? 'Effectifs' : 'Workforce', value: DELIVERY_CONSULTANTS_COUNT, color: '#f59e0b', icon: Users },
    { label: isFR ? 'Assignes' : 'Assigned', value: assignedConsultants, color: '#10b981', icon: CheckCircle2 },
    { label: isFR ? 'Livrables' : 'Deliverables', value: totalDeliverables, color: '#0891b2', icon: FolderOpen },
    { label: isFR ? 'JIRA' : 'JIRA', value: totalJira, color: '#ef4444', icon: GitBranch },
  ];

  const leadAlerts: string[] = [];
  if (pendingSetup > 0) leadAlerts.push(isFR ? `${pendingSetup} projet(s) en attente de provisionnement SharePoint` : `${pendingSetup} project(s) awaiting SharePoint provisioning`);
  if (refs.length - assignedBAs > 0) leadAlerts.push(isFR ? `${refs.length - assignedBAs} projet(s) sans BA assigne` : `${refs.length - assignedBAs} project(s) without BA assigned`);
  if (refs.length - assignedMOEs > 0) leadAlerts.push(isFR ? `${refs.length - assignedMOEs} projet(s) sans MOE assigne` : `${refs.length - assignedMOEs} project(s) without MOE assigned`);

  const deliveryAlerts: string[] = [];
  const availableCount = DELIVERY_CONSULTANTS_COUNT - assignedConsultants;
  if (availableCount > 0) deliveryAlerts.push(isFR ? `${availableCount} consultants disponibles pour assignation` : `${availableCount} consultants available for assignment`);
  if (totalFolders < refs.length * 8) deliveryAlerts.push(isFR ? `Structure de dossiers incomplete sur ${refs.length - refs.filter(r => Object.values(projects[r].subfolders).filter(s => s.created).length === 8).length} projet(s)` : `Incomplete folder structures on ${refs.length - refs.filter(r => Object.values(projects[r].subfolders).filter(s => s.created).length === 8).length} project(s)`);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4" style={{ color: '#00e5ff' }} />
          <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
            {isFR ? 'Ecosysteme Operationnel' : 'Operational Ecosystem'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
          <span className={`text-[10px] ${textSecondary}`}>{isFR ? 'En direct' : 'Live'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Lead Layer Card */}
        <button
          onClick={() => onNavigate('mac3-lead-workspace')}
          className={`group relative text-left rounded-xl border ${cardBorder} ${cardBg} p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}
          style={{ borderLeft: '3px solid #10b981' }}
        >
          <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.03), transparent)' }} />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <Users className="w-5 h-5" style={{ color: '#10b981' }} />
                </div>
                <div>
                  <div className={`text-sm font-bold ${textPrimary}`}>
                    {isFR ? 'Couche Leadership' : 'Lead Layer'}
                  </div>
                  <div className={`text-[10px] ${textSecondary}`}>
                    {isFR ? 'MOA Lead + MOE Lead' : 'MOA Lead + MOE Lead'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-[9px] font-bold" style={{ color: '#10b981' }}>{refs.length} {isFR ? 'Projets' : 'Projects'}</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {leadMetrics.map((m, i) => (
                <div key={i} className={`p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                  <m.icon className="w-3 h-3 mb-1" style={{ color: m.color }} />
                  <div className={`text-sm font-bold ${textPrimary}`}>{m.value}</div>
                  <div className={`text-[8px] ${textSecondary} leading-tight`}>{m.label}</div>
                </div>
              ))}
            </div>

            {leadAlerts.length > 0 && (
              <div className={`rounded-lg p-2.5 mb-4 ${isDark ? 'bg-amber-500/5' : 'bg-amber-50/60'}`} style={{ border: '1px solid rgba(245,158,11,0.15)' }}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Zap className="w-3 h-3" style={{ color: '#f59e0b' }} />
                  <span className="text-[9px] font-bold" style={{ color: '#f59e0b' }}>
                    {isFR ? 'ACTIONS REQUISES' : 'ACTIONS REQUIRED'}
                  </span>
                </div>
                <div className="space-y-1">
                  {leadAlerts.map((alert, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <AlertCircle className="w-2.5 h-2.5 flex-shrink-0" style={{ color: '#f59e0b' }} />
                      <span className={`text-[9px] ${textSecondary}`}>{alert}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className={`text-[9px] font-semibold ${textSecondary}`}>{isFR ? 'Progression Globale' : 'Overall Progress'}</span>
                <span className="text-[9px] font-bold" style={{ color: '#10b981' }}>{totalFolders}/{refs.length * 8} {isFR ? 'dossiers' : 'folders'}</span>
              </div>
              <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${refs.length > 0 ? (totalFolders / (refs.length * 8)) * 100 : 0}%`, background: 'linear-gradient(90deg, #10b981, #00e5ff)' }} />
              </div>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-medium transition-transform duration-300 group-hover:translate-x-1" style={{ color: '#10b981' }}>
              <TrendingUp className="w-3.5 h-3.5" />
              {isFR ? 'Ouvrir l\'espace Leadership' : 'Open Leadership Workspace'}
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </button>

        {/* Delivery Layer Card */}
        <button
          onClick={() => onNavigate('mac3-delivery-workspace')}
          className={`group relative text-left rounded-xl border ${cardBorder} ${cardBg} p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}
          style={{ borderLeft: '3px solid #f59e0b' }}
        >
          <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.03), transparent)' }} />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
                  <Wrench className="w-5 h-5" style={{ color: '#f59e0b' }} />
                </div>
                <div>
                  <div className={`text-sm font-bold ${textPrimary}`}>
                    {isFR ? 'Couche Livraison' : 'Delivery Layer'}
                  </div>
                  <div className={`text-[10px] ${textSecondary}`}>
                    {isFR ? 'BA + MOE Consultants' : 'BA + MOE Consultants'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#f59e0b' }} />
                <span className="text-[9px] font-bold" style={{ color: '#f59e0b' }}>{DELIVERY_CONSULTANTS_COUNT} {isFR ? 'Effectifs' : 'Workforce'}</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {deliveryMetrics.map((m, i) => (
                <div key={i} className={`p-2 rounded-lg ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}>
                  <m.icon className="w-3 h-3 mb-1" style={{ color: m.color }} />
                  <div className={`text-sm font-bold ${textPrimary}`}>{m.value}</div>
                  <div className={`text-[8px] ${textSecondary} leading-tight`}>{m.label}</div>
                </div>
              ))}
            </div>

            {deliveryAlerts.length > 0 && (
              <div className={`rounded-lg p-2.5 mb-4 ${isDark ? 'bg-cyan-500/5' : 'bg-cyan-50/60'}`} style={{ border: '1px solid rgba(0,229,255,0.15)' }}>
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Zap className="w-3 h-3" style={{ color: '#00e5ff' }} />
                  <span className="text-[9px] font-bold" style={{ color: '#00e5ff' }}>
                    {isFR ? 'INTELLIGENCE KRONOS' : 'KRONOS INTELLIGENCE'}
                  </span>
                </div>
                <div className="space-y-1">
                  {deliveryAlerts.map((alert, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                      <AlertCircle className="w-2.5 h-2.5 flex-shrink-0" style={{ color: '#00e5ff' }} />
                      <span className={`text-[9px] ${textSecondary}`}>{alert}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Workload distribution mini chart */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className={`text-[9px] font-semibold ${textSecondary}`}>{isFR ? 'Distribution des Charges' : 'Workload Distribution'}</span>
                <span className="text-[9px] font-bold" style={{ color: '#f59e0b' }}>{assignedConsultants}/{DELIVERY_CONSULTANTS_COUNT}</span>
              </div>
              <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/5' : 'bg-slate-200'}`}>
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(assignedConsultants / DELIVERY_CONSULTANTS_COUNT) * 100}%`, background: 'linear-gradient(90deg, #f59e0b, #ef4444)' }} />
              </div>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-medium transition-transform duration-300 group-hover:translate-x-1" style={{ color: '#f59e0b' }}>
              <TrendingUp className="w-3.5 h-3.5" />
              {isFR ? 'Ouvrir l\'espace Livraison' : 'Open Delivery Workspace'}
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
