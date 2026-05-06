import { useState, useEffect } from 'react';
import { BarChart3, AlertTriangle, FileText, ClipboardCheck, Activity, ArrowLeft, Cpu, Eye, Zap, AlertCircle, CheckCircle2, ArrowRight, Layers, Bot, ShieldCheck, GitBranch, Clock, ChevronRight, Play, UserCheck, Link2, Mail, TrendingUp, RefreshCw, Target, Radio } from 'lucide-react';
import { Theme, Language, Page, SLAStatus } from '../types';
import { mockTickets, mockDeliverables, mockAgentActivity } from '../data/mockData';
import ExecutionProfiles from '../components/mac3/ExecutionProfiles';
import { getPalette } from '../utils/theme';

interface Props {
  theme: Theme;
  language: Language;
  onNavigate: (page: Page, filter?: SLAStatus) => void;
}

interface InterventionAction {
  label: string;
  labelFR: string;
  icon: typeof Play;
  color: string;
  done: boolean;
  pending?: boolean;
}

interface InterventionAlert {
  id: string;
  severity: 'critical' | 'warning';
  title: string;
  titleFR: string;
  agentName: string;
  agentRole: string;
  rootCause: string;
  rootCauseFR: string;
  actionsExecuted: string[];
  actionsExecutedFR: string[];
  status: 'diagnosing' | 'acting' | 'monitoring';
  confidence: number;
  nextStep: string;
  nextStepFR: string;
  nextCountdown: number;
  affectedCount: number;
  metric: string;
  metricLabel: string;
  metricLabelFR: string;
  accentColor: string;
  humanActions: InterventionAction[];
}

const ALERTS: InterventionAlert[] = [
  {
    id: 'sla-breach',
    severity: 'critical',
    title: '8 SLA Breaches in Next 48h',
    titleFR: '8 Violations SLA dans 48h',
    agentName: 'SLA Monitor',
    agentRole: 'Autonomous SLA Enforcer',
    rootCause: 'Tickets MAC3-13138, MAC3-13215 stalled due to missing BA sign-off. Resource contention detected on MOA IMATCH perimeter (1 BA, 7 active tickets).',
    rootCauseFR: 'Tickets bloqués par signature BA manquante. Contention ressources sur périmètre MOA IMATCH.',
    actionsExecuted: [
      '3 reminder emails dispatched to assignees',
      'Task priority escalated to P1 in JIRA',
      'Manager alert queued (Antoine Dubois)',
    ],
    actionsExecutedFR: [
      '3 emails de rappel envoyés aux assignés',
      'Priorité tickets élevée à P1 dans JIRA',
      'Alerte manager en file (Antoine Dubois)',
    ],
    status: 'acting',
    confidence: 87,
    nextStep: 'Auto-reassign 2 tickets to available BA in 8 min',
    nextStepFR: 'Réassignation automatique dans 8 min',
    nextCountdown: 8,
    affectedCount: 8,
    metric: '48h',
    metricLabel: 'Until Breach',
    metricLabelFR: 'Avant Violation',
    accentColor: '#ef4444',
    humanActions: [
      { label: 'Approve Reassignment', labelFR: 'Approuver Réassignation', icon: UserCheck, color: '#10b981', done: false },
      { label: 'View Tickets', labelFR: 'Voir Tickets', icon: ClipboardCheck, color: '#00e5ff', done: false },
      { label: 'Escalate Now', labelFR: 'Escalader Maintenant', icon: AlertTriangle, color: '#ef4444', done: false },
      { label: 'Send Reminder', labelFR: 'Envoyer Rappel', icon: Mail, color: '#f59e0b', done: false },
    ],
  },
  {
    id: 'devis-unack',
    severity: 'critical',
    title: '5 Devis Unacknowledged >24h',
    titleFR: '5 Devis Non Accusés >24h',
    agentName: 'Risk Detector',
    agentRole: 'Compliance Enforcement Agent',
    rootCause: 'Primary approvers unreachable. 3 tickets belong to consultants currently on leave with no substitute set in system. Escalation chain incomplete.',
    rootCauseFR: 'Approbateurs primaires injoignables. 3 tickets assignés à des consultants en congé sans substitut configuré.',
    actionsExecuted: [
      'Substitute approvers identified (2 available)',
      'Manager escalation queued for remaining 3',
      'Non-compliance flag added to audit log',
    ],
    actionsExecutedFR: [
      'Substituts identifiés (2 disponibles)',
      'Escalade manager en file pour 3 restants',
      'Flag non-conformité ajouté au journal d\'audit',
    ],
    status: 'acting',
    confidence: 92,
    nextStep: 'Route 2 tickets to substitute approvers in 3 min',
    nextStepFR: 'Routage vers substituts dans 3 min',
    nextCountdown: 3,
    affectedCount: 5,
    metric: '>24h',
    metricLabel: 'SLA Exceeded',
    metricLabelFR: 'SLA Dépassé',
    accentColor: '#ef4444',
    humanActions: [
      { label: 'Confirm Substitutes', labelFR: 'Confirmer Substituts', icon: UserCheck, color: '#10b981', done: false },
      { label: 'View Devis', labelFR: 'Voir Devis', icon: FileText, color: '#00e5ff', done: false },
      { label: 'Escalate to Director', labelFR: 'Escalader au Directeur', icon: AlertTriangle, color: '#ef4444', done: false },
    ],
  },
  {
    id: 'sharepoint',
    severity: 'warning',
    title: '79 Missing SharePoint Links',
    titleFR: '79 Liens SharePoint Manquants',
    agentName: 'Deliverable Tracker',
    agentRole: 'Evidence & Compliance Agent',
    rootCause: 'Batch upload to SharePoint failed for MOA INTERNATIONAL folder on Apr 12. 23 additional links never created. Audit readiness at 50% — below 80% threshold.',
    rootCauseFR: 'Échec d\'upload batch SharePoint le 12 Avr. 23 liens supplémentaires jamais créés. Conformité audit à 50%.',
    actionsExecuted: [
      '56 files auto-matched via document naming convention',
      'Owners notified by email (17 consultants)',
      'Compliance score recalculated: 50% → 71%',
    ],
    actionsExecutedFR: [
      '56 fichiers auto-associés par convention de nommage',
      'Propriétaires notifiés (17 consultants)',
      'Score conformité recalculé : 50% → 71%',
    ],
    status: 'monitoring',
    confidence: 78,
    nextStep: 'Re-scan SharePoint folder for new uploads in 15 min',
    nextStepFR: 'Nouveau scan dossier SharePoint dans 15 min',
    nextCountdown: 15,
    affectedCount: 79,
    metric: '71%',
    metricLabel: 'Compliance (↑21%)',
    metricLabelFR: 'Conformité (↑21%)',
    accentColor: '#f59e0b',
    humanActions: [
      { label: 'Download Missing List', labelFR: 'Télécharger Liste', icon: FileText, color: '#00e5ff', done: false },
      { label: 'Request Links', labelFR: 'Demander Liens', icon: Link2, color: '#f59e0b', done: false },
      { label: 'View Deliverables', labelFR: 'Voir Livrables', icon: Eye, color: '#0891b2', done: false },
    ],
  },
];

const STATUS_CONFIG = {
  diagnosing: { label: 'Diagnosing', labelFR: 'Diagnostic', color: '#f59e0b', icon: Zap },
  acting: { label: 'Intervening', labelFR: 'Intervention', color: '#ef4444', icon: Radio },
  monitoring: { label: 'Monitoring', labelFR: 'Surveillance', color: '#10b981', icon: Activity },
};

const PHASE_STEPS = [
  { key: 'detect', label: 'Detect', labelFR: 'Détecter' },
  { key: 'diagnose', label: 'Diagnose', labelFR: 'Diagnostiquer' },
  { key: 'act', label: 'Act', labelFR: 'Agir' },
  { key: 'monitor', label: 'Monitor', labelFR: 'Surveiller' },
] as const;

function InterventionDetail({ alert, isFR, isDark }: { alert: InterventionAlert; isFR: boolean; isDark: boolean }) {
  const [actions, setActions] = useState(alert.humanActions.map(a => ({ ...a })));
  const [countdown, setCountdown] = useState(alert.nextCountdown * 60);

  useEffect(() => {
    setActions(alert.humanActions.map(a => ({ ...a })));
    setCountdown(alert.nextCountdown * 60);
  }, [alert.id]);

  useEffect(() => {
    const t = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 0), 1000);
    return () => clearInterval(t);
  }, [alert.id]);

  const mins = Math.floor(countdown / 60);
  const secs = countdown % 60;

  const activePhaseIndex = alert.status === 'diagnosing' ? 1 : alert.status === 'acting' ? 2 : 3;

  const c = alert.accentColor;
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#94a3b8';
  const textSub = isDark ? '#94a3b8' : '#64748b';
  const dividerColor = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';

  return (
    <div style={{
      background: isDark ? '#0a0f1a' : '#fff',
      border: `1px solid ${c}25`,
      borderRadius: 14,
      overflow: 'hidden',
    }}>
      {/* Top accent line */}
      <div style={{ height: 3, background: `linear-gradient(90deg, ${c}, ${c}40)` }} />

      <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Row 1: Agent identity + phase progress + countdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Agent */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: c + '14', border: `1px solid ${c}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Bot style={{ width: 16, height: 16, color: c }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: textPrimary, fontSize: 12, fontWeight: 700 }}>{alert.agentName}</div>
              <div style={{ color: textMuted, fontSize: 10 }}>{alert.agentRole}</div>
            </div>
          </div>

          {/* Phase stepper */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
            {PHASE_STEPS.map((step, i) => {
              const done = i < activePhaseIndex;
              const active = i === activePhaseIndex;
              return (
                <div key={step.key} style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <div style={{
                      width: 20, height: 20, borderRadius: '50%',
                      background: done ? c : active ? c + '20' : isDark ? 'rgba(255,255,255,0.04)' : '#f1f5f9',
                      border: `1.5px solid ${done || active ? c : isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.3s',
                    }}>
                      {done
                        ? <CheckCircle2 style={{ width: 11, height: 11, color: '#fff' }} />
                        : active
                          ? <div style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />
                          : <div style={{ width: 5, height: 5, borderRadius: '50%', background: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1' }} />
                      }
                    </div>
                    <span style={{ fontSize: 8, fontWeight: 700, color: done || active ? c : textMuted, textTransform: 'uppercase', letterSpacing: '0.4px', whiteSpace: 'nowrap' }}>
                      {isFR ? step.labelFR : step.label}
                    </span>
                  </div>
                  {i < PHASE_STEPS.length - 1 && (
                    <div style={{ width: 18, height: 1.5, background: i < activePhaseIndex ? c : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', marginBottom: 14, transition: 'background 0.3s' }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Confidence + countdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: c, fontSize: 18, fontWeight: 800, lineHeight: 1 }}>{alert.confidence}%</div>
              <div style={{ color: textMuted, fontSize: 8, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{isFR ? 'Confiance' : 'Confidence'}</div>
            </div>
            <div style={{ width: 1, height: 32, background: dividerColor }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ color: c, fontSize: 18, fontWeight: 800, fontFamily: 'monospace', lineHeight: 1 }}>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
              <div style={{ color: textMuted, fontSize: 8, marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{isFR ? 'Prochaine action' : 'Next action'}</div>
            </div>
          </div>
        </div>

        <div style={{ height: 1, background: dividerColor }} />

        {/* Row 2: Root cause + actions executed side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {/* Root Cause */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
              <GitBranch style={{ width: 11, height: 11, color: getPalette(isDark).cyan }} />
              <span style={{ color: getPalette(isDark).cyan, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {isFR ? 'Analyse Causes' : 'Root Cause'}
              </span>
            </div>
            <p style={{ color: textSub, fontSize: 11, lineHeight: 1.6, margin: 0 }}>
              {isFR ? alert.rootCauseFR : alert.rootCause}
            </p>
          </div>

          {/* Actions Executed */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 7 }}>
              <ShieldCheck style={{ width: 11, height: 11, color: getPalette(isDark).green }} />
              <span style={{ color: getPalette(isDark).green, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {isFR ? 'Actions Effectuées' : 'Agent Actions'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {(isFR ? alert.actionsExecutedFR : alert.actionsExecuted).map((action, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <CheckCircle2 style={{ width: 11, height: 11, color: getPalette(isDark).green, flexShrink: 0, marginTop: 1 }} />
                  <span style={{ color: isDark ? '#cbd5e1' : '#334155', fontSize: 11, lineHeight: 1.4 }}>{action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ height: 1, background: dividerColor }} />

        {/* Row 3: Next step + human actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Next automated step */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, padding: '8px 12px', background: c + '07', border: `1px solid ${c}18`, borderRadius: 8 }}>
            <Clock style={{ width: 13, height: 13, color: c, flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ color: textMuted, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 2 }}>
                {isFR ? 'Prochaine étape automatisée' : 'Next automated step'}
              </div>
              <div style={{ color: isDark ? '#e2e8f0' : '#1e293b', fontSize: 11, fontWeight: 600 }}>
                {isFR ? alert.nextStepFR : alert.nextStep}
              </div>
            </div>
          </div>

          {/* Human actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {actions.map((action, i) => {
              const Icon = action.icon;
              return (
                <button
                  key={i}
                  onClick={() => setActions(prev => prev.map((a, idx) => idx === i ? { ...a, done: true } : a))}
                  disabled={action.done}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 8,
                    background: action.done ? 'rgba(16,185,129,0.08)' : action.color + '0f',
                    border: `1px solid ${action.done ? 'rgba(16,185,129,0.25)' : action.color + '28'}`,
                    color: action.done ? '#10b981' : action.color,
                    fontSize: 10, fontWeight: 600, cursor: action.done ? 'default' : 'pointer',
                    transition: 'all 0.2s',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {action.done
                    ? <CheckCircle2 style={{ width: 11, height: 11 }} />
                    : <Icon style={{ width: 11, height: 11 }} />
                  }
                  {action.done ? (isFR ? 'Fait' : 'Done') : (isFR ? action.labelFR : action.label)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MAC3Hub({ theme, language, onNavigate }: Props) {
  const [animPhase, setAnimPhase] = useState(0);
  const [selectedAlertId, setSelectedAlertId] = useState<string>(ALERTS[0].id);
  const isFR = language === 'FR';
  const isDark = theme === 'dark';

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 100);
    const t2 = setTimeout(() => setAnimPhase(2), 300);
    const t3 = setTimeout(() => setAnimPhase(3), 500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#0d1525]/90' : 'bg-white';
  const cardBorder = isDark ? 'border-white/[0.06]' : 'border-slate-200';
  const sectionBg = isDark ? 'bg-[#080c14]' : 'bg-slate-50';

  const totalTickets = mockTickets.length;
  const breachedTickets = mockTickets.filter(t => t.slaStatus === 'breached').length;
  const atRiskTickets = mockTickets.filter(t => t.slaStatus === 'atrisk').length;
  const deliveredDeliverables = mockDeliverables.filter(d => d.status === 'delivered').length;

  const subPages: { id: Page; label: string; labelFR: string; icon: typeof BarChart3; count: string; color: string; description: string; descriptionFR: string }[] = [
    { id: 'mac3-dashboard', label: 'Executive Dashboard', labelFR: 'Tableau de Bord Executif', icon: BarChart3, count: '4 KPIs', color: '#00e5ff', description: 'SLA overview, AI insights, performance metrics, and agent activity', descriptionFR: 'Apercu SLA, insights IA, metriques de performance et activite des agents' },
    { id: 'mac3-critical-risks', label: 'Critical Risks', labelFR: 'Risques Critiques', icon: AlertTriangle, count: `${breachedTickets + atRiskTickets} Alerts`, color: '#ef4444', description: 'Chiffrage, devis, and deliverable risk categories with actions', descriptionFR: 'Categories de risques chiffrage, devis et livrables avec actions' },
    { id: 'mac3-tickets', label: 'Ticket Intelligence', labelFR: 'Intelligence Tickets', icon: ClipboardCheck, count: `${totalTickets} Active`, color: '#f59e0b', description: 'JIRA-driven ticket management with SLA tracking and filters', descriptionFR: 'Gestion des tickets JIRA avec suivi SLA et filtres' },
    { id: 'mac3-deliverables', label: 'Deliverables', labelFR: 'Livrables', icon: FileText, count: `${mockDeliverables.length} Items`, color: '#10b981', description: 'PowerBI-style deliverable tracking across all perimeters', descriptionFR: 'Suivi des livrables style PowerBI a travers tous les perimetres' },
    { id: 'mac3-audit', label: 'Audit & Compliance', labelFR: 'Audit & Conformite', icon: Eye, count: '73%', color: '#0891b2', description: 'Compliance scores, KPIs, lifecycle, and agent activity logs', descriptionFR: 'Scores de conformite, KPIs, cycle de vie et journaux d\'activite' },
  ];

  const activeInterventions = ALERTS.filter(a => a.status === 'acting').length;
  const avgConfidence = Math.round(ALERTS.reduce((s, a) => s + a.confidence, 0) / ALERTS.length);

  return (
    <div className={`min-h-screen ${sectionBg}`} style={{ paddingTop: 64 }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8">
        {/* Back Navigation */}
        <div className={`flex items-center gap-3 mb-2 transition-all duration-500 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <button onClick={() => onNavigate('landing')} className={`flex items-center gap-1.5 text-xs font-medium ${textSecondary} hover:text-[#00e5ff] transition-colors`}>
            <ArrowLeft className="w-3.5 h-3.5" />
            KRONOS
          </button>
          <span className={textSecondary}>/</span>
          <span className="text-xs font-bold" style={{ color: '#00e5ff' }}>MAC3</span>
        </div>

        {/* Header */}
        <div className={`flex items-start justify-between mb-8 transition-all duration-500 delay-100 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)' }}>
                <BarChart3 className="w-5 h-5" style={{ color: '#00e5ff' }} />
              </div>
              <div>
                <h1 className={`text-2xl font-bold ${textPrimary}`}>
                  {isFR ? 'Intelligence de Livraison Projet' : 'Project Delivery Intelligence'}
                </h1>
                <p className={`text-sm ${textSecondary}`}>
                  {isFR ? 'Centre de controle executif alimente par IA pour la livraison PMO' : 'AI-powered executive control center for PMO delivery'}
                </p>
              </div>
            </div>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
            <Cpu className="w-3 h-3" />
            7 {isFR ? 'Agents' : 'Agents'}
          </div>
        </div>

        {/* Agent Intervention Center */}
        <div className={`mb-8 transition-all duration-500 delay-200 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {/* Section header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot style={{ width: 14, height: 14, color: '#ef4444' }} />
              </div>
              <div>
                <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                  {isFR ? 'Centre d\'Intervention Agents' : 'Agent Intervention Center'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 6px #ef4444' }} />
                  <span style={{ color: '#ef4444', fontSize: 9, fontWeight: 700 }}>
                    {activeInterventions} ACTIVE INTERVENTIONS
                  </span>
                </div>
              </div>
            </div>
            {/* Live metrics strip */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {[
                { icon: Target, label: isFR ? 'Moy. Confiance' : 'Avg Confidence', value: `${avgConfidence}%`, color: '#00e5ff' },
                { icon: TrendingUp, label: isFR ? 'En Cours' : 'Remediating', value: `${ALERTS.length}`, color: '#f59e0b' },
                { icon: RefreshCw, label: isFR ? 'Terminées' : 'Resolved Today', value: '12', color: '#10b981' },
              ].map((m, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 8, background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc', border: `1px solid ${m.color}20` }}>
                  <m.icon style={{ width: 10, height: 10, color: m.color }} />
                  <div>
                    <div style={{ color: m.color, fontSize: 11, fontWeight: 800, lineHeight: 1 }}>{m.value}</div>
                    <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 8 }}>{m.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Selector tiles */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 12 }}>
            {ALERTS.map(alert => {
              const isSelected = selectedAlertId === alert.id;
              const StatusIcon = STATUS_CONFIG[alert.status].icon;
              const statusColor = STATUS_CONFIG[alert.status].color;
              return (
                <button
                  key={alert.id}
                  onClick={() => setSelectedAlertId(alert.id)}
                  style={{
                    textAlign: 'left', padding: '12px 14px', borderRadius: 12, cursor: 'pointer',
                    background: isSelected ? alert.accentColor + '12' : isDark ? '#0a0f1a' : '#fff',
                    border: `1.5px solid ${isSelected ? alert.accentColor + '50' : isDark ? 'rgba(255,255,255,0.07)' : '#e2e8f0'}`,
                    transition: 'all 0.2s',
                    outline: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: alert.accentColor, boxShadow: isSelected ? `0 0 8px ${alert.accentColor}` : 'none', flexShrink: 0, marginTop: 1 }} />
                      <span style={{ color: isDark ? '#f0f9ff' : '#0f172a', fontSize: 12, fontWeight: 700, lineHeight: 1.3 }}>
                        {isFR ? alert.titleFR : alert.title}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 7px', borderRadius: 20, background: statusColor + '12', border: `1px solid ${statusColor}25` }}>
                      <StatusIcon style={{ width: 9, height: 9, color: statusColor }} />
                      <span style={{ color: statusColor, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                        {isFR ? STATUS_CONFIG[alert.status].labelFR : STATUS_CONFIG[alert.status].label}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                      <span style={{ color: alert.accentColor, fontSize: 14, fontWeight: 800 }}>{alert.metric}</span>
                      <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: 9 }}>{isFR ? alert.metricLabelFR : alert.metricLabel}</span>
                    </div>
                  </div>
                  {isSelected && (
                    <div style={{ marginTop: 8, height: 2, borderRadius: 2, background: `linear-gradient(90deg, ${alert.accentColor}, transparent)` }} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Detail panel for selected alert */}
          {(() => {
            const selected = ALERTS.find(a => a.id === selectedAlertId)!;
            return <InterventionDetail key={selected.id} alert={selected} isFR={isFR} isDark={isDark} />;
          })()}
        </div>

        {/* Sub-Page Navigation Cards */}
        <div className={`transition-all duration-500 delay-400 ${animPhase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4" style={{ color: '#00e5ff' }} />
            <span className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
              {isFR ? 'Modules d\'Intelligence' : 'Intelligence Modules'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subPages.map((page) => {
              const Icon = page.icon;
              return (
                <button
                  key={page.id}
                  onClick={() => onNavigate(page.id)}
                  className={`group relative text-left rounded-xl border ${cardBorder} ${cardBg} p-5 transition-all duration-300 hover:-translate-y-1`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: page.color + '15', border: `1px solid ${page.color}25` }}>
                      <Icon className="w-4 h-4" style={{ color: page.color }} />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: page.color, background: page.color + '12' }}>
                      {page.count}
                    </span>
                  </div>
                  <div className={`text-sm font-semibold mb-1 ${textPrimary}`}>
                    {isFR ? page.labelFR : page.label}
                  </div>
                  <p className={`text-[11px] leading-relaxed ${textSecondary} mb-3`}>
                    {isFR ? page.descriptionFR : page.description}
                  </p>
                  <div className="flex items-center gap-1 text-[11px] font-medium transition-transform duration-300 group-hover:translate-x-1" style={{ color: page.color }}>
                    {isFR ? 'Ouvrir' : 'Open'}
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Operational Ecosystem */}
        <div className={`mt-8 transition-all duration-500 delay-400 ${animPhase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <ExecutionProfiles theme={theme} language={language} onNavigate={onNavigate} />
        </div>

        {/* Recent Agent Activity */}
        <div className={`mt-8 rounded-xl border ${cardBorder} ${cardBg} overflow-hidden transition-all duration-500 delay-500 ${animPhase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" style={{ color: '#00e5ff' }} />
              <span className={`text-xs font-semibold ${textPrimary}`}>
                {isFR ? 'Derniere Activite Agent' : 'Latest Agent Activity'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
              <span className={`text-[10px] ${textSecondary}`}>{isFR ? 'En direct' : 'Live'}</span>
            </div>
          </div>
          <div className="px-5 py-2">
            {mockAgentActivity.slice(0, 5).map((activity, i) => (
              <div key={activity.id} className={`flex items-center gap-3 py-2 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                <span className={`text-[10px] font-mono w-12 ${textSecondary}`}>
                  {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isDark ? 'bg-cyan-500/10 text-cyan-400' : 'bg-cyan-50 text-cyan-700'}`}>
                  {activity.agent.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </span>
                <span className={`text-xs flex-1 ${textSecondary}`}>{activity.action}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${activity.severity === 'critical' ? 'bg-red-500' : activity.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
