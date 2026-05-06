import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown, ChevronUp, AlertCircle, Clock, Mail, Zap, Eye,
  CheckCircle, Link, UserCheck, Send, X, RefreshCw, Cpu,
  Users, FileText, AlertTriangle
} from 'lucide-react';
import { Theme, Language, SLAStatus, Page } from '../types';
import { criticalRisksData } from '../data/mockData';
import { getPalette } from '../utils/theme';

interface CriticalRisksProps {
  theme: Theme;
  language: Language;
  initialSLAFilter?: SLAStatus | null;
  setCurrentPage?: (page: Page, filter?: SLAStatus) => void;
}

const CONSULTANTS = [
  'Marie Dupont', 'Jean-Pierre Martin', 'Sophie Bernard',
  'Pierre Leroy', 'Claire Fontaine', 'Camille Blanc',
  'Isabelle Rousseau', 'François Petit', 'Thomas Moreau',
];

type ModalKind =
  | 'assign' | 'reassign'
  | 'alert-consultant' | 'escalate-lead' | 'send-reminder'
  | 'force-update' | 'notify-client' | 'request-both'
  | 'jira-log' | 'mail-sent';

interface ModalState {
  kind: ModalKind;
  row: Record<string, any>;
  ticketId: string;
  jiraSteps: string[];
  jiraTitle: string;
  mailTo: string;
  mailSubject: string;
}

function useOutsideClick(ref: React.RefObject<HTMLElement>, cb: () => void) {
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, cb]);
}

function showToast(msg: string, color = '#10b981') {
  const existing = document.querySelector('#cr-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.id = 'cr-toast';
  el.textContent = msg;
  el.style.cssText = `position:fixed;bottom:28px;right:28px;background:${color};color:white;padding:10px 18px;border-radius:8px;font-size:12px;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.4);transition:opacity 0.3s`;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2800);
}

function AnimatedStep({ step, delay, textPrimary }: { step: string; delay: number; textPrimary: string }) {
  const [vis, setVis] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVis(true), delay); return () => clearTimeout(t); }, [delay]);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', opacity: vis ? 1 : 0, transition: 'opacity 0.3s', minHeight: '20px' }}>
      {vis && <><RefreshCw size={9} style={{ color: '#00e5ff', flexShrink: 0 }} /><span style={{ color: textPrimary, fontSize: '11px' }}>{step}</span></>}
    </div>
  );
}

function AssignDropdown({ consultants, value, onChange, color, isDark }: { consultants: string[]; value: string; onChange: (v: string) => void; color: string; isDark: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClick(ref as React.RefObject<HTMLElement>, () => setOpen(false));
  const pal = getPalette(isDark);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 12px', background: `${color}14`, border: `1px solid ${color}45`, borderRadius: '8px', color, fontSize: '12px', fontWeight: 600, cursor: 'pointer', minWidth: '200px', justifyContent: 'space-between' }}
      >
        <span>{value || 'Select consultant…'}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: pal.cardBg, border: `1px solid ${color}30`, borderRadius: '10px', zIndex: 600, minWidth: '220px', boxShadow: isDark ? '0 12px 40px rgba(0,0,0,0.7)' : '0 8px 30px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
          {consultants.map(c => (
            <button
              key={c}
              onClick={() => { onChange(c); setOpen(false); }}
              style={{ width: '100%', padding: '9px 14px', background: 'none', border: 'none', color: value === c ? color : pal.textPrimary, fontSize: '12px', cursor: 'pointer', textAlign: 'left', fontWeight: value === c ? 700 : 400, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              onMouseEnter={e => (e.currentTarget.style.background = `${color}15`)}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >
              <span>{c}</span>
              {value === c && <CheckCircle size={11} style={{ color }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CriticalRisks({ theme, language }: CriticalRisksProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set([0]));

  const [modalKind, setModalKind] = useState<ModalKind | null>(null);
  const [modalState, setModalState] = useState<ModalState>({
    kind: 'assign', row: {}, ticketId: '', jiraSteps: [], jiraTitle: '',
    mailTo: '', mailSubject: '',
  });

  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());

  const [assignSel, setAssignSel] = useState(CONSULTANTS[0]);
  const [outlookTo, setOutlookTo] = useState('');
  const [outlookSubject, setOutlookSubject] = useState('');
  const [outlookBody, setOutlookBody] = useState('');
  const [forceReporter, setForceReporter] = useState('');
  const [forceComment, setForceComment] = useState('');

  const pal = getPalette(isDark);
  const bg = pal.bg;
  const cardBg = pal.cardBg;
  const textPrimary = pal.textPrimary;
  const textSecondary = pal.textSecondary;
  const tableHeaderBg = pal.tableHeaderBg;
  const cyan = pal.cyan;
  const red = pal.red;
  const amber = pal.amber;
  const green = pal.green;
  const purple = isDark ? '#a855f7' : '#7c3aed';

  const closeModal = () => setModalKind(null);

  const toggleCard = (idx: number) => {
    const next = new Set(expandedCards);
    if (next.has(idx)) next.delete(idx); else next.add(idx);
    setExpandedCards(next);
  };

  const openJiraLog = (title: string, steps: string[]) => {
    setModalState(s => ({ ...s, jiraTitle: title, jiraSteps: steps }));
    setModalKind('jira-log');
  };

  const openOutlookModal = (kind: ModalKind, to: string, subject: string, body: string) => {
    setOutlookTo(to);
    setOutlookSubject(subject);
    setOutlookBody(body);
    setModalKind(kind);
  };

  const sendViaOutlook = () => {
    window.open(`mailto:${outlookTo}?subject=${encodeURIComponent(outlookSubject)}&body=${encodeURIComponent(outlookBody)}`, '_blank');
    setModalState(s => ({ ...s, mailTo: outlookTo, mailSubject: outlookSubject }));
    setModalKind('mail-sent');
  };

  const handleAcknowledge = (ticketId: string) => {
    setAcknowledged(prev => { const n = new Set(prev); n.add(ticketId); return n; });
    openJiraLog(`Acknowledging ${ticketId}`, [
      `✓ Connecting to JIRA via REST API...`,
      `✓ Fetching ticket ${ticketId}...`,
      `✓ Updating status: Received → Acknowledged`,
      `✓ Setting ACK timestamp: ${new Date().toISOString().replace('T', ' ').slice(0, 19)}`,
      `✓ Adding KRONOS comment: "Auto-acknowledged by PMO Agent"`,
      `✓ Notifying assignee via JIRA notification`,
      `✓ SLA clock started — 7 business days`,
      `✓ ${ticketId} acknowledged successfully`,
    ]);
    showToast(`${ticketId} acknowledged in JIRA`, green);
  };

  const openAssignModal = (row: Record<string, any>, ticketId: string, kind: 'assign' | 'reassign') => {
    setModalState(s => ({ ...s, row, ticketId }));
    setAssignSel(assignments[ticketId] || CONSULTANTS[0]);
    setModalKind(kind);
  };

  const handleAssignConfirm = () => {
    const { ticketId } = modalState;
    const consultant = assignSel;
    setAssignments(prev => ({ ...prev, [ticketId]: consultant }));
    closeModal();
    openJiraLog(`Assigning ${ticketId}`, [
      `✓ Connecting to JIRA REST API...`,
      `✓ Resolving user account: ${consultant}`,
      `✓ Updating assignee on ${ticketId} → ${consultant}`,
      `✓ Sending assignment notification to ${consultant}`,
      `✓ Updating workload tracker for ${consultant}`,
      `✓ Adding KRONOS audit comment to ticket`,
      `✓ Assignment complete — JIRA updated`,
    ]);
    showToast(`${ticketId} assigned to ${consultant}`, purple);
  };

  const openAlertConsultant = (row: Record<string, any>) => {
    const name = row.consultant || row.assignee || 'Consultant';
    const to = `${name.toLowerCase().replace(/\s+/g, '.')}@accenture.com`;
    const subject = `[KRONOS ALERT] Inactive on ticket — Action Required`;
    const body = `Bonjour ${name},\n\nKRONOS PMO Intelligence a détecté que le ticket ${row.id || ''} est en standby depuis ${row.daysInactive || 'N/A'} jours sans activité de votre part.\n\nStatut commentaire : ${row.commentStatus || 'No response'}\n\nMerci de mettre à jour le statut dans JIRA et de répondre au commentaire client avant fin de journée.\n\nSi un blocage persiste, veuillez l'indiquer avec la raison.\n\nCordialement,\nKRONOS PMO Intelligence — Accenture`;
    setModalState(s => ({ ...s, row }));
    openOutlookModal('alert-consultant', to, subject, body);
  };

  const openEscalateLead = (row: Record<string, any>) => {
    const to = 'pmo-lead@accenture.com; manager@accenture.com';
    const subject = `[ESCALATION] SLA Breach — ${row.id || 'Multiple Tickets'}`;
    const body = `Dear PMO Lead,\n\nKRONOS has automatically detected a critical situation requiring escalation.\n\nTicket: ${row.id || 'Multiple'}\nConsultant: ${row.consultant || row.assignee || 'N/A'}\nIssue: SLA breach / inactivity\n\nROOT CAUSE ANALYSIS (KRONOS AI):\n• Likely consultant overload or unresolved blocker\n• Client input missing since ${new Date(Date.now() - 3 * 864e5).toLocaleDateString()}\n\nREQUESTED ACTION:\n• Immediate follow-up with consultant\n• Consider reassignment if unresolved within 4h\n• Client should be notified of potential delay\n\nGenerated by: KRONOS SLA-Monitor Agent v2.1\nAccenture PMO Intelligence`;
    setModalState(s => ({ ...s, row }));
    openOutlookModal('escalate-lead', to, subject, body);
  };

  const openSendReminder = (row: Record<string, any>) => {
    const target = row.consultant || row.assignee || row.responsible || 'consultant';
    const to = `${target.toLowerCase().replace(/\s+/g, '.')}@accenture.com`;
    const subject = `[KRONOS REMINDER] SLA Action Required — ${row.id || 'Multiple Tickets'}`;
    const body = `Bonjour ${target},\n\nCe message est une relance automatique générée par KRONOS PMO Intelligence.\n\nTicket(s) concerné(s) : ${row.id || 'Multiple'}\nClient : ${row.client || 'N/A'}\nJours sans action : ${row.daysWithoutAck || row.daysInactive || 'N/A'}\n\nAction requise :\n1. Mettre à jour le statut dans JIRA\n2. Accuser réception si non fait\n3. Indiquer un ETA de livraison\n\nSi un blocage persiste, merci de le signaler avec la raison.\n\nCordialement,\nKRONOS PMO Intelligence\nAccenture Operations`;
    setModalState(s => ({ ...s, row }));
    openOutlookModal('send-reminder', to, subject, body);
  };

  const openNotifyClient = (row: Record<string, any>) => {
    const to = `contact@${(row.client || 'client').toLowerCase().replace(/\s+/g, '-')}.com`;
    const subject = `[Accenture] Devis ${row.id} — Livraison et Prochaines Étapes`;
    const body = `Bonjour,\n\nNous avons le plaisir de vous informer que le devis ${row.id} a été livré le ${row.deliveredDate || new Date().toLocaleDateString()}.\n\nRéférence Devis : ${row.id}\nClient : ${row.client || 'N/A'}\nStatut : Livré — En attente d'assignation côté client\n\nProchaines étapes :\n1. Veuillez valider le devis dans votre espace client\n2. Désigner le responsable de suivi de votre côté\n3. Confirmer le démarrage des travaux\n\nNous restons disponibles pour toute question.\n\nCordialement,\n${row.responsible || 'PMO Accenture'}\nAccenture Operations`;
    setModalState(s => ({ ...s, row }));
    openOutlookModal('notify-client', to, subject, body);
  };

  const openRequestBoth = (row: Record<string, any>) => {
    const to = `${(row.team || row.perimeter || 'team').toLowerCase().replace(/\s+/g, '.')}@accenture.com`;
    const subject = `[KRONOS] Missing Proof Link & Root Cause — ${row.id}`;
    const body = `Bonjour,\n\nKRONOS PMO Intelligence a détecté que le livrable ${row.id} est en retard et présente les éléments manquants suivants :\n\n❌ LIEN SHAREPOINT manquant\n   → Veuillez fournir le lien SharePoint de la preuve de livraison\n   → Format attendu : https://accenture.sharepoint.com/...\n\n❌ CAUSE RACINE manquante\n   → Décrivez la cause du retard (ex: blocage client, ressource insuffisante, dépendance technique)\n   → Format attendu : 1-2 phrases dans le champ Root Cause de JIRA\n\nDétails du livrable :\n• Type : ${row.type || 'N/A'}\n• Date limite : ${row.dueDate || 'N/A'}\n• Équipe : ${row.team || row.perimeter || 'N/A'}\n\nCes deux éléments doivent être complétés dans JIRA avant 17h aujourd'hui.\n\nEn l'absence de réponse, une escalade automatique sera déclenchée par KRONOS.\n\nCordialement,\nKRONOS PMO Intelligence\nAccenture Operations`;
    setModalState(s => ({ ...s, row }));
    openOutlookModal('request-both', to, subject, body);
  };

  const openForceUpdate = (row: Record<string, any>) => {
    setForceReporter('');
    setForceComment(`[KRONOS FORCE UPDATE]\n\nTicket ${row.id} has been on standby for ${row.daysOverdue || 'N/A'} days with SLA breached.\n\nReason: ${row.reason || 'N/A'}\n\nThis comment has been automatically generated by KRONOS PMO Intelligence Agent.\n\nReporter: [ENTER NAME]\nAction taken: Status forced to "In Progress"\nNext review: ${new Date(Date.now() + 2 * 864e5).toLocaleDateString()}`);
    setModalState(s => ({ ...s, row, ticketId: row.id }));
    setModalKind('force-update');
  };

  const submitForceUpdate = () => {
    const { row } = modalState;
    const finalComment = forceComment.replace('[ENTER NAME]', forceReporter || 'PMO');
    openJiraLog(`Force Update: ${row.id}`, [
      `✓ Connecting to JIRA API...`,
      `✓ Fetching ticket ${row.id}...`,
      `✓ Changing status: Standby → In Progress`,
      `✓ Tagging reporter: ${forceReporter || 'PMO'}`,
      `✓ Posting JIRA comment (${finalComment.length} chars)`,
      `✓ Notifying assignee and reporter`,
      `✓ Force update logged in KRONOS audit trail`,
      `✓ ${row.id} successfully updated in JIRA`,
    ]);
    showToast(`Force update posted to JIRA for ${row.id}`, amber);
  };

  type Severity = 'critical' | 'warning' | 'info';

  const riskCategories: {
    id: string;
    title: string; titleFR: string; count: number; severity: Severity;
    icon: React.ReactNode; description: string; descriptionFR: string;
    data: Record<string, any>[]; columns: string[]; columnsFR: string[];
    renderRow: (row: Record<string, any>) => React.ReactNode;
    rowActions: (row: Record<string, any>) => React.ReactNode;
    bulkActions: React.ReactNode;
  }[] = [

    {
      id: 'chiffrage-nak',
      title: 'MAC3 Chiffrage Not Acknowledged',
      titleFR: 'MAC3 Chiffrage Non Accusés',
      count: criticalRisksData.chiffrageNotAcknowledged.length,
      severity: 'critical',
      icon: <AlertCircle size={18} />,
      description: 'Chiffrage tickets with no acknowledgment received within SLA',
      descriptionFR: 'Tickets chiffrage sans accusé de réception dans le délai SLA',
      data: criticalRisksData.chiffrageNotAcknowledged as Record<string, any>[],
      columns: ['Ticket ID', 'Title', 'Client', 'Assignee', 'Received', 'Days w/o ACK', 'Priority'],
      columnsFR: ['ID Ticket', 'Titre', 'Client', 'Consultant', 'Reçu le', 'Jours sans ACK', 'Priorité'],
      renderRow: (r) => {
        const pColor = r.priority === 'Critical' ? red : r.priority === 'High' ? amber : cyan;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px', maxWidth: '200px' }}><span title={r.title}>{r.title?.slice(0, 35)}{(r.title?.length || 0) > 35 ? '…' : ''}</span></td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.client}</td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{assignments[r.id] || r.assignee}</td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.receivedDate}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${pColor}20`, color: pColor, border: `1px solid ${pColor}40`, borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>{r.daysWithoutAck}d</span></td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${pColor}15`, color: pColor, border: `1px solid ${pColor}30`, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{isEN ? r.priority : r.priority === 'Critical' ? 'Critique' : r.priority === 'High' ? 'Haute' : 'Moyenne'}</span></td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => handleAcknowledge(r.id)} style={acknowledged.has(r.id) ? btnStyleDone(green) : btnStyle(green)}>
            <CheckCircle size={10} />{acknowledged.has(r.id) ? "ACK'd" : 'Acknowledge'}
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'assign')} style={btnStyle(purple)}>
            <UserCheck size={10} />Assign
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}>
            <Users size={10} />Re-assign
          </button>
          <button onClick={() => openSendReminder(r)} style={btnStyle(amber)}>
            <Mail size={10} />Send Reminder
          </button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={green} icon={<CheckCircle size={11} />} label="Acknowledge All" onClick={() => { criticalRisksData.chiffrageNotAcknowledged.forEach((r: Record<string, any>) => handleAcknowledge(r.id)); showToast('All chiffrage acknowledged', green); }} />
          <BulkBtn color={amber} icon={<Mail size={11} />} label="Send All Reminders" onClick={() => openSendReminder({ id: 'ALL', consultant: 'team' })} />
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ consultant: 'pmo-lead@accenture.com', id: 'ALL-CHIFFRAGE' })} />
        </>
      ),
    },

    {
      id: 'chiffrage-nearing',
      title: 'Chiffrage Acknowledged, SLA Nearing/Breached',
      titleFR: 'Chiffrage Accusés, SLA Proche/Dépassé',
      count: criticalRisksData.chiffrageNearingBreached.length,
      severity: 'warning',
      icon: <Clock size={18} />,
      description: 'Acknowledged chiffrages approaching or past SLA delivery deadline',
      descriptionFR: 'Chiffrages accusés approchant ou dépassant le délai SLA',
      data: criticalRisksData.chiffrageNearingBreached as Record<string, any>[],
      columns: ['Ticket ID', 'Acknowledged', 'SLA Deadline', 'Days Remaining', 'Consultant', 'Status'],
      columnsFR: ['ID Ticket', 'Date ACK', 'Deadline SLA', 'Jours restants', 'Consultant', 'Statut'],
      renderRow: (r) => {
        const days = Number(r.daysRemaining);
        const color = r.status === 'Breached' ? red : days <= 2 ? amber : cyan;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.acknowledgedDate}</td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{r.slaDeadline}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${color}20`, color, border: `1px solid ${color}40`, borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>{days >= 0 ? `+${days}d` : `${days}d`}</span></td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{assignments[r.id] || r.consultant}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: r.status === 'Breached' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.12)', color: r.status === 'Breached' ? red : amber, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600, border: `1px solid ${r.status === 'Breached' ? red : amber}30` }}>{isEN ? r.status : r.status === 'Breached' ? 'Dépassé' : 'À risque'}</span></td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}><Users size={10} />Re-assign</button>
          <button onClick={() => openSendReminder(r)} style={btnStyle(amber)}><Mail size={10} />Send Reminder</button>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}><Zap size={10} />Escalate</button>
          <button onClick={() => showToast(`Opening ${r.id} details…`, cyan)} style={btnStyle(cyan)}><Eye size={10} />View</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={amber} icon={<Mail size={11} />} label="Chase All Consultants" onClick={() => openSendReminder({ id: 'ALL', consultant: 'team' })} />
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL', consultant: 'team' })} />
        </>
      ),
    },

    {
      id: 'chiffrage-standby',
      title: 'Chiffrage on Standby, SLA Breached',
      titleFR: 'Chiffrage en Standby, SLA Dépassé',
      count: criticalRisksData.chiffrageStandbyBreached.length,
      severity: 'critical',
      icon: <AlertCircle size={18} />,
      description: 'Tickets frozen in standby while SLA has already been breached',
      descriptionFR: 'Tickets bloqués en standby avec SLA dépassé',
      data: criticalRisksData.chiffrageStandbyBreached as Record<string, any>[],
      columns: ['Ticket', 'Standby Since', 'SLA Breach Date', 'Days Overdue', 'Reason', 'Impact'],
      columnsFR: ['Ticket', 'Standby depuis', 'Date dépassement', 'Jours de retard', 'Raison', 'Impact'],
      renderRow: (r) => {
        const impColor = r.impact === 'High' ? red : amber;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.standbySince}</td>
          <td style={{ padding: '8px 12px', color: red, fontWeight: 600, fontSize: '12px' }}>{r.slaBreachDate}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(239,68,68,0.15)', color: red, border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>+{r.daysOverdue}d</span></td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.reason}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${impColor}15`, color: impColor, border: `1px solid ${impColor}30`, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{isEN ? r.impact : r.impact === 'High' ? 'Élevé' : 'Moyen'}</span></td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}><Zap size={10} />Escalate</button>
          <button onClick={() => openForceUpdate(r)} style={btnStyle(amber)}><FileText size={10} />Force Update</button>
          <button onClick={() => openSendReminder(r)} style={btnStyle(amber)}><Mail size={10} />Send Reminder</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL-STANDBY', consultant: 'team-lead' })} />
          <BulkBtn color={amber} icon={<FileText size={11} />} label="Force Update All" onClick={() => openForceUpdate({ id: 'ALL', reason: 'Multiple standby breach', daysOverdue: 'N/A' })} />
        </>
      ),
    },

    {
      id: 'chiffrage-inactive',
      title: 'Chiffrage Standby — Consultant Inactive',
      titleFR: 'Chiffrage Standby — Consultant Inactif',
      count: criticalRisksData.chiffrageStandbyInactive.length,
      severity: 'warning',
      icon: <Clock size={18} />,
      description: 'Standby tickets where consultant has not responded to comments',
      descriptionFR: 'Tickets standby sans réponse du consultant aux commentaires',
      data: criticalRisksData.chiffrageStandbyInactive as Record<string, any>[],
      columns: ['Ticket', 'Last Activity', 'Consultant', 'Days Inactive', 'Comment Status'],
      columnsFR: ['Ticket', 'Dernière activité', 'Consultant', 'Jours inactif', 'Statut commentaire'],
      renderRow: (r) => (<>
        <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.lastActivity}</td>
        <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{assignments[r.id] || r.consultant}</td>
        <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(245,158,11,0.15)', color: amber, border: '1px solid rgba(245,158,11,0.3)', borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>{r.daysInactive}d</span></td>
        <td style={{ padding: '8px 12px', color: amber, fontSize: '11px' }}>{r.commentStatus}</td>
      </>),
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openAlertConsultant(r)} style={btnStyle(amber)}><Mail size={10} />Alert Consultant</button>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}><Users size={10} />Re-assign</button>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}><Zap size={10} />Escalate to Lead</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={amber} icon={<Mail size={11} />} label="Alert All Consultants" onClick={() => openAlertConsultant({ consultant: 'all inactive consultants', id: 'ALL' })} />
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL', consultant: 'team-lead' })} />
        </>
      ),
    },

    {
      id: 'devis-received',
      title: 'MAC3 Devis Received',
      titleFR: 'MAC3 Devis Reçus',
      count: criticalRisksData.devisReceived.length,
      severity: 'info',
      icon: <CheckCircle size={18} />,
      description: 'New Devis tickets received and awaiting acknowledgment',
      descriptionFR: "Nouveaux devis reçus en attente d'accusé de réception",
      data: criticalRisksData.devisReceived as Record<string, any>[],
      columns: ['Devis ID', 'MAC3 Ref', 'Client', 'Received', 'Due Date', 'Assigned To'],
      columnsFR: ['ID Devis', 'Réf MAC3', 'Client', 'Reçu le', 'Date limite', 'Assigné à'],
      renderRow: (r) => (<>
        <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
        <td style={{ padding: '8px 12px', color: purple, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.mac3Ref}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.client}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.receivedDate}</td>
        <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{r.dueDate}</td>
        <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{assignments[r.id] || r.assignedTo}</td>
      </>),
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => handleAcknowledge(r.id)} style={acknowledged.has(r.id) ? btnStyleDone(green) : btnStyle(green)}>
            <CheckCircle size={10} />{acknowledged.has(r.id) ? "ACK'd" : 'Acknowledge'}
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'assign')} style={btnStyle(purple)}>
            <UserCheck size={10} />Assign
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}>
            <Users size={10} />Re-assign
          </button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={green} icon={<CheckCircle size={11} />} label="Acknowledge All" onClick={() => { criticalRisksData.devisReceived.forEach((r: Record<string, any>) => handleAcknowledge(r.id)); showToast('All devis acknowledged', green); }} />
          <BulkBtn color={purple} icon={<UserCheck size={11} />} label="Assign All" onClick={() => openAssignModal({}, 'ALL-DEVIS', 'assign')} />
        </>
      ),
    },

    {
      id: 'devis-nak',
      title: 'MAC3 Devis Not Acknowledged',
      titleFR: 'MAC3 Devis Non Accusés',
      count: criticalRisksData.devisNotAcknowledged.length,
      severity: 'critical',
      icon: <AlertCircle size={18} />,
      description: 'Devis tickets without acknowledgment — SLA breach risk',
      descriptionFR: 'Devis sans accusé de réception — risque de dépassement SLA',
      data: criticalRisksData.devisNotAcknowledged as Record<string, any>[],
      columns: ['Devis ID', 'Received', 'Days w/o ACK', 'Client', 'Urgency'],
      columnsFR: ['ID Devis', 'Reçu le', 'Jours sans ACK', 'Client', 'Urgence'],
      renderRow: (r) => {
        const urgColor = r.urgency === 'Critical' ? red : r.urgency === 'High' ? amber : cyan;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.receivedDate}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${urgColor}20`, color: urgColor, border: `1px solid ${urgColor}40`, borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>{r.daysWithoutAck}d</span></td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.client}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${urgColor}15`, color: urgColor, border: `1px solid ${urgColor}30`, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{isEN ? r.urgency : r.urgency === 'Critical' ? 'Critique' : r.urgency === 'High' ? 'Haute' : 'Moyenne'}</span></td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => handleAcknowledge(r.id)} style={acknowledged.has(r.id) ? btnStyleDone(green) : btnStyle(green)}>
            <CheckCircle size={10} />{acknowledged.has(r.id) ? "ACK'd" : 'Acknowledge'}
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'assign')} style={btnStyle(purple)}>
            <UserCheck size={10} />Assign
          </button>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}>
            <Users size={10} />Re-assign
          </button>
          <button onClick={() => openSendReminder(r)} style={btnStyle(amber)}>
            <Mail size={10} />Send Alert
          </button>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}>
            <Zap size={10} />Escalate
          </button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={green} icon={<CheckCircle size={11} />} label="Acknowledge All" onClick={() => { criticalRisksData.devisNotAcknowledged.forEach((r: Record<string, any>) => handleAcknowledge(r.id)); }} />
          <BulkBtn color={amber} icon={<Mail size={11} />} label="Send Alerts" onClick={() => openSendReminder({ id: 'ALL' })} />
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL', consultant: 'pmo' })} />
        </>
      ),
    },

    {
      id: 'devis-ack-breached',
      title: 'Devis Acknowledged, SLA Breached',
      titleFR: 'Devis Accusés, SLA Dépassé',
      count: criticalRisksData.devisAckBreached.length,
      severity: 'critical',
      icon: <AlertCircle size={18} />,
      description: 'Acknowledged devis that have missed the delivery SLA',
      descriptionFR: 'Devis accusés ayant dépassé le délai de livraison',
      data: criticalRisksData.devisAckBreached as Record<string, any>[],
      columns: ['Devis ID', 'ACK Date', 'SLA Deadline', 'Days Overdue', 'Consultant', 'Status'],
      columnsFR: ['ID Devis', 'Date ACK', 'Deadline SLA', 'Jours de retard', 'Consultant', 'Statut'],
      renderRow: (r) => (<>
        <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.ackDate}</td>
        <td style={{ padding: '8px 12px', color: red, fontWeight: 600, fontSize: '12px' }}>{r.slaDeadline}</td>
        <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(239,68,68,0.15)', color: red, border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>+{r.daysOverdue}d</span></td>
        <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{assignments[r.id] || r.consultant}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{isEN ? r.status : r.status === 'Delivered Late' ? 'Livré en retard' : 'En cours'}</td>
      </>),
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}><Zap size={10} />Escalate</button>
          <button onClick={() => openAssignModal(r, r.id, 'reassign')} style={btnStyle(cyan)}><Users size={10} />Re-assign</button>
          <button onClick={() => openSendReminder(r)} style={btnStyle(amber)}><Mail size={10} />Request Update</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={red} icon={<Zap size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL', consultant: 'pmo-lead' })} />
          <BulkBtn color={amber} icon={<Mail size={11} />} label="Request All Updates" onClick={() => openSendReminder({ id: 'ALL' })} />
        </>
      ),
    },

    {
      id: 'devis-not-assigned',
      title: 'Devis Delivered, Not Assigned to Client',
      titleFR: 'Devis Livrés, Non Assignés au Client',
      count: criticalRisksData.devisDeliveredNotAssigned.length,
      severity: 'warning',
      icon: <Clock size={18} />,
      description: 'Delivered devis awaiting client assignment',
      descriptionFR: "Devis livrés en attente d'assignation au client",
      data: criticalRisksData.devisDeliveredNotAssigned as Record<string, any>[],
      columns: ['Devis ID', 'Delivered', 'Client', 'Assignment Status', 'Responsible'],
      columnsFR: ['ID Devis', 'Livré le', 'Client', 'Statut assignation', 'Responsable'],
      renderRow: (r) => {
        const stColor = r.assignmentStatus === 'Pending' ? amber : cyan;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px', color: green, fontSize: '12px' }}>{r.deliveredDate}</td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.client}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${stColor}15`, color: stColor, border: `1px solid ${stColor}30`, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{isEN ? r.assignmentStatus : r.assignmentStatus === 'Pending' ? 'En attente' : 'Brouillon'}</span></td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{r.responsible}</td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openAssignModal(r, r.id, 'assign')} style={btnStyle(green)}><UserCheck size={10} />Assign Now</button>
          <button onClick={() => openNotifyClient(r)} style={btnStyle(cyan)}><Mail size={10} />Notify Client</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={cyan} icon={<Mail size={11} />} label="Notify All Clients" onClick={() => openNotifyClient({ client: 'All Clients', id: 'ALL', responsible: 'PMO Team', deliveredDate: new Date().toLocaleDateString() })} />
        </>
      ),
    },

    {
      id: 'livrable-nearing',
      title: 'Livrable Nearing SLA, No Link',
      titleFR: 'Livrable Proche SLA, Lien Manquant',
      count: criticalRisksData.livrableNearingSLA.length,
      severity: 'warning',
      icon: <Link size={18} />,
      description: 'Deliverables approaching SLA with no SharePoint proof link',
      descriptionFR: 'Livrables approchant le SLA sans lien SharePoint',
      data: criticalRisksData.livrableNearingSLA as Record<string, any>[],
      columns: ['Livrable ID', 'Type', 'Due Date', 'Days Left', 'Perimeter', 'Proof Status'],
      columnsFR: ['ID Livrable', 'Type', 'Date limite', 'Jours restants', 'Périmètre', 'Statut preuve'],
      renderRow: (r) => {
        const dColor = Number(r.daysLeft) <= 2 ? red : Number(r.daysLeft) <= 4 ? amber : cyan;
        return (<>
          <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(168,85,247,0.12)', color: purple, borderRadius: '6px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{r.type}</span></td>
          <td style={{ padding: '8px 12px', color: textPrimary, fontSize: '12px' }}>{r.dueDate}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: `${dColor}20`, color: dColor, border: `1px solid ${dColor}40`, borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 700 }}>{r.daysLeft}d</span></td>
          <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.perimeter}</td>
          <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(239,68,68,0.12)', color: red, border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{r.proofStatus}</span></td>
        </>);
      },
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openRequestBoth(r)} style={btnStyle(amber)}><Link size={10} />Request Proof</button>
          <button onClick={() => openSendReminder({ ...r, consultant: r.perimeter })} style={btnStyle(red)}><Mail size={10} />Send Alert</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={amber} icon={<Link size={11} />} label="Request All Proofs" onClick={() => openRequestBoth({ id: 'ALL', type: 'Multiple', perimeter: 'All perimeters', team: 'PMO', dueDate: 'N/A' })} />
        </>
      ),
    },

    {
      id: 'livrable-no-link',
      title: 'Livrable — No Link & Missing Root Cause',
      titleFR: 'Livrable — Lien & Cause Racine Manquants',
      count: criticalRisksData.livrableNoLinkNoRootCause.length,
      severity: 'critical',
      icon: <AlertCircle size={18} />,
      description: 'Overdue deliverables missing both SharePoint link and root cause',
      descriptionFR: 'Livrables en retard sans lien SharePoint ni cause racine',
      data: criticalRisksData.livrableNoLinkNoRootCause as Record<string, any>[],
      columns: ['Livrable ID', 'Type', 'Due Date', 'Team', 'Link Status', 'Root Cause Status'],
      columnsFR: ['ID Livrable', 'Type', 'Date limite', 'Équipe', 'Lien', 'Cause racine'],
      renderRow: (r) => (<>
        <td style={{ padding: '8px 12px', color: cyan, fontWeight: 600, fontSize: '12px', fontFamily: 'monospace' }}>{r.id}</td>
        <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(168,85,247,0.12)', color: purple, borderRadius: '6px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{r.type}</span></td>
        <td style={{ padding: '8px 12px', color: red, fontWeight: 600, fontSize: '12px' }}>{r.dueDate}</td>
        <td style={{ padding: '8px 12px', color: textSecondary, fontSize: '12px' }}>{r.team}</td>
        <td style={{ padding: '8px 12px' }}><span style={{ background: 'rgba(239,68,68,0.12)', color: red, border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{r.linkStatus}</span></td>
        <td style={{ padding: '8px 12px' }}><span style={{ background: r.rootCauseStatus === 'Missing' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)', color: r.rootCauseStatus === 'Missing' ? red : amber, border: `1px solid ${r.rootCauseStatus === 'Missing' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`, borderRadius: '8px', padding: '2px 8px', fontSize: '10px', fontWeight: 600 }}>{r.rootCauseStatus}</span></td>
      </>),
      rowActions: (r) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <button onClick={() => openRequestBoth(r)} style={btnStyle(red)}><Zap size={10} />Request Both</button>
          <button onClick={() => openEscalateLead(r)} style={btnStyle(red)}><AlertTriangle size={10} />Escalate</button>
        </div>
      ),
      bulkActions: (
        <>
          <BulkBtn color={red} icon={<Zap size={11} />} label="Request Both — All" onClick={() => openRequestBoth({ id: 'ALL', type: 'Multiple', team: 'All teams', perimeter: 'All', dueDate: 'N/A' })} />
          <BulkBtn color={red} icon={<AlertTriangle size={11} />} label="Escalate All" onClick={() => openEscalateLead({ id: 'ALL', consultant: 'perimeter-lead' })} />
        </>
      ),
    },
  ];

  const severityColors = {
    critical: { color: red, bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)', lightBg: '#fff5f5', lightBorder: '#fca5a5' },
    warning: { color: amber, bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)', lightBg: '#fffbeb', lightBorder: '#fde68a' },
    info: { color: cyan, bg: 'rgba(0,229,255,0.07)', border: 'rgba(0,229,255,0.2)', lightBg: '#f0f9ff', lightBorder: '#bae6fd' },
  };

  const renderModal = () => {
    if (!modalKind) return null;

    if (modalKind === 'jira-log') {
      return (
        <ModalShell title={modalState.jiraTitle} accent={cyan} onClose={closeModal} isDark={isDark}>
          <div style={{ background: cyan + '07', border: `1px solid ${cyan}18`, borderRadius: '8px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '12px' }}>
            {modalState.jiraSteps.map((step, i) => <AnimatedStep key={i} step={step} delay={i * 260} textPrimary={textPrimary} />)}
          </div>
          <div style={{ display: 'flex', gap: '6px', padding: '8px 10px', background: `${green}07`, border: `1px solid ${green}15`, borderRadius: '6px', alignItems: 'center', marginBottom: '12px' }}>
            <CheckCircle size={12} style={{ color: green, flexShrink: 0 }} />
            <span style={{ color: green, fontSize: '11px', fontWeight: 600 }}>KRONOS JIRA Agent executed all actions successfully.</span>
          </div>
          <ModalFooter onCancel={closeModal} confirmLabel="Done" confirmColor={cyan} onConfirm={closeModal} isDark={isDark} />
        </ModalShell>
      );
    }

    if (modalKind === 'mail-sent') {
      return (
        <ModalShell title="Email Sent via Outlook" accent={amber} onClose={closeModal} isDark={isDark}>
          <div style={{ display: 'flex', gap: '10px', padding: '12px', background: `${green}07`, border: `1px solid ${green}20`, borderRadius: '8px', alignItems: 'flex-start', marginBottom: '12px' }}>
            <CheckCircle size={16} style={{ color: green, flexShrink: 0, marginTop: '1px' }} />
            <div>
              <div style={{ color: green, fontSize: '12px', fontWeight: 700, marginBottom: '3px' }}>Email dispatched successfully</div>
              <div style={{ color: textSecondary, fontSize: '11px' }}>To: <span style={{ color: textPrimary }}>{modalState.mailTo}</span></div>
              <div style={{ color: textSecondary, fontSize: '11px' }}>Subject: <span style={{ color: textPrimary }}>{modalState.mailSubject}</span></div>
              <div style={{ color: textSecondary, fontSize: '10px', marginTop: '5px' }}>Logged in KRONOS audit trail at {new Date().toLocaleTimeString()}</div>
            </div>
          </div>
          <ModalFooter onCancel={closeModal} confirmLabel="Close" confirmColor={green} onConfirm={closeModal} isDark={isDark} />
        </ModalShell>
      );
    }

    if (modalKind === 'assign' || modalKind === 'reassign') {
      const isReassign = modalKind === 'reassign';
      const { ticketId } = modalState;
      return (
        <ModalShell title={isReassign ? `Re-assign ${ticketId}` : `Assign ${ticketId}`} accent={isReassign ? cyan : purple} onClose={closeModal} isDark={isDark}>
          <div style={{ marginBottom: '14px' }}>
            <div style={{ color: textSecondary, fontSize: '11px', marginBottom: '8px', fontWeight: 500 }}>
              {isReassign ? 'Select new assignee:' : 'Select consultant to assign:'}
            </div>
            <AssignDropdown consultants={CONSULTANTS} value={assignSel} onChange={setAssignSel} color={isReassign ? cyan : purple} isDark={isDark} />
          </div>
          {isReassign && assignments[ticketId] && (
            <div style={{ color: textSecondary, fontSize: '11px', marginBottom: '12px', padding: '6px 10px', background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '6px' }}>
              Current assignee: <span style={{ color: amber, fontWeight: 600 }}>{assignments[ticketId]}</span>
            </div>
          )}
          <div style={{ background: `${cyan}05`, border: `1px solid ${cyan}15`, borderRadius: '6px', padding: '8px 10px', marginBottom: '14px', display: 'flex', gap: '6px', alignItems: 'center' }}>
            <Cpu size={10} style={{ color: cyan, flexShrink: 0 }} />
            <span style={{ color: cyan, fontSize: '10px' }}>KRONOS Agent will update JIRA assignment, notify the consultant, and log this change.</span>
          </div>
          <ModalFooter
            onCancel={closeModal}
            confirmLabel={isReassign ? 'Re-assign & Update JIRA' : 'Assign & Update JIRA'}
            confirmColor={isReassign ? cyan : purple}
            onConfirm={handleAssignConfirm}
            isDark={isDark}
          />
        </ModalShell>
      );
    }

    if (modalKind === 'force-update') {
      const { row } = modalState;
      return (
        <ModalShell title={`Force Update — ${row.id}`} accent={amber} onClose={closeModal} wide isDark={isDark}>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: textSecondary, fontSize: '10px', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>Tag Reporter (will be notified in JIRA)</div>
            <input
              value={forceReporter}
              onChange={e => setForceReporter(e.target.value)}
              placeholder="Enter reporter name or @mention…"
              style={{ width: '100%', padding: '8px 11px', background: pal.inputBg, border: `1px solid ${amber}35`, borderRadius: '7px', color: textPrimary, fontSize: '12px', boxSizing: 'border-box', outline: 'none' }}
            />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ color: textSecondary, fontSize: '10px', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
              <span>JIRA Comment (editable)</span>
              <span style={{ background: `${cyan}15`, color: cyan, padding: '1px 7px', borderRadius: '4px', fontSize: '9px', fontWeight: 700 }}>AI-DRAFTED</span>
            </div>
            <textarea
              value={forceComment}
              onChange={e => setForceComment(e.target.value)}
              rows={8}
              style={{ width: '100%', padding: '8px 11px', background: pal.inputBg, border: `1px solid ${amber}25`, borderRadius: '7px', color: textPrimary, fontSize: '11px', lineHeight: 1.65, resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', padding: '8px 10px', background: `${amber}06`, border: `1px solid ${amber}18`, borderRadius: '6px', alignItems: 'center', marginBottom: '14px' }}>
            <Cpu size={10} style={{ color: amber, flexShrink: 0 }} />
            <span style={{ color: amber, fontSize: '10px' }}>KRONOS Agent will post this comment to JIRA and change ticket status to In Progress.</span>
          </div>
          <ModalFooter onCancel={closeModal} confirmLabel="Post to JIRA via Agent" confirmColor={amber} onConfirm={submitForceUpdate} isDark={isDark} />
        </ModalShell>
      );
    }

    const outlookTitles: Record<string, string> = {
      'alert-consultant': 'Alert Consultant',
      'escalate-lead': 'Escalate to Lead',
      'send-reminder': 'Send Reminder',
      'notify-client': 'Notify Client',
      'request-both': 'Request Proof Link & Root Cause',
    };

    if (modalKind in outlookTitles) {
      return (
        <OutlookModal
          title={outlookTitles[modalKind]}
          to={outlookTo} setTo={setOutlookTo}
          subject={outlookSubject} setSubject={setOutlookSubject}
          body={outlookBody} setBody={setOutlookBody}
          onClose={closeModal}
          onSend={sendViaOutlook}
          textPrimary={textPrimary}
          textSecondary={textSecondary}
          isEscalation={modalKind === 'escalate-lead'}
          isDark={isDark}
        />
      );
    }

    return null;
  };

  return (
    <div style={{ background: bg, minHeight: '100vh', padding: '20px 24px', paddingTop: '84px' }}>
      <div style={{ marginBottom: '18px' }}>
        <h1 style={{ color: textPrimary, fontSize: '20px', fontWeight: 800, marginBottom: '3px' }}>
          {isEN ? 'Critical Risks — PMO Radar' : 'Risques Critiques — Radar PMO'}
        </h1>
        <div style={{ color: textSecondary, fontSize: '11px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isEN ? '10 risk categories monitored by KRONOS agents' : '10 catégories de risques surveillées par les agents KRONOS'}
          <span style={{ background: `${cyan}14`, border: `1px solid ${cyan}25`, color: cyan, fontSize: '9px', fontWeight: 700, padding: '1px 7px', borderRadius: '8px' }}>LIVE</span>
        </div>
      </div>

      <AgentActivityBar riskCategories={riskCategories} isDark={isDark} isEN={isEN} textPrimary={textPrimary} textSecondary={textSecondary} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {riskCategories.map((cat, idx) => {
          const sc = severityColors[cat.severity];
          const isExpanded = expandedCards.has(idx);
          return (
            <div key={cat.id} style={{ background: cardBg, border: `1px solid ${isDark ? sc.border : sc.lightBorder}`, borderRadius: '12px', overflow: 'hidden' }}>
              <div onClick={() => toggleCard(idx)} style={{ display: 'flex', alignItems: 'center', gap: '11px', padding: '13px 18px', cursor: 'pointer', background: isDark ? (isExpanded ? sc.bg : 'transparent') : (isExpanded ? sc.lightBg : 'transparent'), transition: 'background 0.2s' }}>
                <span style={{ color: sc.color }}>{cat.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: textPrimary, fontSize: '13px', fontWeight: 700 }}>{isEN ? cat.title : cat.titleFR}</div>
                  <div style={{ color: textSecondary, fontSize: '11px', marginTop: '1px' }}>{isEN ? cat.description : cat.descriptionFR}</div>
                </div>
                <span style={{ background: `${sc.color}18`, color: sc.color, border: `1px solid ${sc.color}35`, borderRadius: '18px', padding: '2px 9px', fontSize: '11px', fontWeight: 700 }}>{cat.count} {isEN ? 'items' : 'éléments'}</span>
                <span style={{ background: `${sc.color}12`, color: sc.color, border: `1px solid ${sc.color}28`, borderRadius: '5px', padding: '2px 7px', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase' }}>{cat.severity === 'critical' ? (isEN ? 'CRITICAL' : 'CRITIQUE') : cat.severity === 'warning' ? (isEN ? 'WARNING' : 'ALERTE') : 'INFO'}</span>
                {isExpanded ? <ChevronUp size={15} style={{ color: textSecondary }} /> : <ChevronDown size={15} style={{ color: textSecondary }} />}
              </div>

              {isExpanded && (
                <div style={{ borderTop: isDark ? `1px solid ${sc.border}` : `1px solid ${sc.lightBorder}` }}>
                  <div style={{ display: 'flex', gap: '7px', padding: '9px 18px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ color: textSecondary, fontSize: '10px' }}>{isEN ? 'Bulk actions:' : 'Actions groupées :'}</span>
                    {cat.bulkActions}
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: tableHeaderBg }}>
                          {(isEN ? cat.columns : cat.columnsFR).map((col, ci) => (
                            <th key={ci} style={{ padding: '7px 12px', textAlign: 'left', color: textSecondary, fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0' }}>{col}</th>
                          ))}
                          <th style={{ padding: '7px 12px', color: textSecondary, fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', borderBottom: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cat.data.map((row, ri) => (
                          <tr key={ri} style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.03)' : '1px solid #f1f5f9' }}
                            onMouseEnter={e => (e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.015)' : '#f8fafc')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                          >
                            {cat.renderRow(row)}
                            <td style={{ padding: '7px 12px' }}>{cat.rowActions(row)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {renderModal()}
    </div>
  );
}

interface AgentActivityBarProps {
  riskCategories: { severity: string; count: number }[];
  isDark: boolean;
  isEN: boolean;
  textPrimary: string;
  textSecondary: string;
}

function AgentActivityBar({ riskCategories, isDark, isEN, textPrimary, textSecondary }: AgentActivityBarProps) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 2800);
    return () => clearInterval(t);
  }, []);

  const pal = getPalette(isDark);
  const cyan = pal.cyan;
  const red = pal.red;
  const amber = pal.amber;
  const green = pal.green;

  const criticalCount = riskCategories.filter(c => c.severity === 'critical').reduce((s, c) => s + c.count, 0);
  const warningCount = riskCategories.filter(c => c.severity === 'warning').reduce((s, c) => s + c.count, 0);

  const agentStreams = [
    {
      agent: 'SLA-Monitor',
      color: red,
      icon: <AlertCircle size={11} />,
      actions: isEN
        ? [
            `Scanning ${criticalCount} critical tickets for SLA breach…`,
            `Flagging 3 chiffrage tickets — deadline T-0`,
            `Auto-escalation triggered for CHF-2291`,
            `SLA breach confirmed — alerting PMO Lead`,
          ]
        : [
            `Analyse de ${criticalCount} tickets critiques en retard SLA…`,
            `3 tickets chiffrage marqués — échéance T-0`,
            `Escalade automatique déclenchée pour CHF-2291`,
            `Dépassement SLA confirmé — PMO Lead notifié`,
          ],
    },
    {
      agent: 'ACK-Tracker',
      color: amber,
      icon: <Clock size={11} />,
      actions: isEN
        ? [
            `Polling JIRA for unacknowledged devis…`,
            `${warningCount} tickets without ACK detected`,
            `Sending automated reminder to 4 consultants`,
            `JIRA audit log updated — ACK pending flags set`,
          ]
        : [
            `Interrogation JIRA pour devis non accusés…`,
            `${warningCount} tickets sans accusé détectés`,
            `Relance automatique envoyée à 4 consultants`,
            `Journal JIRA mis à jour — flags ACK en attente`,
          ],
    },
    {
      agent: 'Proof-Validator',
      color: cyan,
      icon: <Link size={11} />,
      actions: isEN
        ? [
            `Crawling SharePoint for proof links…`,
            `79 livrables missing SharePoint URL`,
            `Root cause analysis incomplete on 12 tickets`,
            `Drafting request emails via Outlook agent`,
          ]
        : [
            `Exploration SharePoint pour liens de preuve…`,
            `79 livrables sans URL SharePoint`,
            `Analyse cause racine incomplète sur 12 tickets`,
            `Rédaction emails de demande via agent Outlook`,
          ],
    },
    {
      agent: 'Risk-Assessor',
      color: green,
      icon: <Zap size={11} />,
      actions: isEN
        ? [
            `Running risk scoring model on all open items…`,
            `Penalty exposure calculated: €2.3M`,
            `Priority queue updated — 5 items promoted`,
            `Weekly PMO risk digest ready for distribution`,
          ]
        : [
            `Modèle de scoring des risques sur tous les éléments…`,
            `Exposition aux pénalités calculée : 2,3M€`,
            `File de priorité mise à jour — 5 éléments promus`,
            `Synthèse hebdomadaire PMO prête à distribuer`,
          ],
    },
  ];

  return (
    <div style={{ marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
      {agentStreams.map((agent) => {
        const msg = agent.actions[tick % agent.actions.length];
        return (
          <div
            key={agent.agent}
            style={{
              background: isDark ? `${agent.color}07` : `${agent.color}06`,
              border: `1px solid ${agent.color}28`,
              borderRadius: '10px',
              padding: '11px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              minHeight: '90px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '22px', height: '22px', borderRadius: '6px',
                background: `${agent.color}18`, border: `1px solid ${agent.color}35`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: agent.color, flexShrink: 0,
              }}>
                {agent.icon}
              </div>
              <span style={{ color: agent.color, fontSize: '10px', fontWeight: 800, letterSpacing: '0.4px' }}>
                KRONOS {agent.agent}
              </span>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <div style={{
                  width: '5px', height: '5px', borderRadius: '50%',
                  background: agent.color,
                  boxShadow: `0 0 5px ${agent.color}`,
                  animation: 'pulse 1.4s infinite',
                }} />
                <span style={{ color: agent.color, fontSize: '8px', fontWeight: 700 }}>
                  {isEN ? 'RUNNING' : 'ACTIF'}
                </span>
              </div>
            </div>

            <div style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: `${agent.color}06`,
              border: `1px solid ${agent.color}18`,
              borderRadius: '6px',
              padding: '6px 9px',
              minHeight: '34px',
            }}>
              <RefreshCw size={8} style={{ color: agent.color, flexShrink: 0, opacity: 0.7 }} />
              <span style={{
                color: isDark ? 'rgba(240,249,255,0.82)' : textPrimary,
                fontSize: '10px',
                lineHeight: 1.45,
                fontFamily: 'monospace',
              }}>
                {msg}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: textSecondary, fontSize: '9px' }}>
                {isEN ? 'Last run' : 'Dernière exéc.'}{' '}
                <span style={{ color: agent.color, fontWeight: 600 }}>
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </span>
              <span style={{
                background: `${agent.color}14`,
                border: `1px solid ${agent.color}30`,
                color: agent.color,
                fontSize: '8px',
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: '4px',
              }}>
                AUTO
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function btnStyle(color: string) {
  return {
    display: 'flex' as const, alignItems: 'center' as const, gap: '3px',
    background: `${color}12`, border: `1px solid ${color}32`,
    borderRadius: '5px', padding: '3px 7px', fontSize: '10px',
    color, cursor: 'pointer', fontWeight: 500,
    whiteSpace: 'nowrap' as const,
  };
}
function btnStyleDone(color: string) {
  return { ...btnStyle(color), background: `${color}22`, fontWeight: 700 as const };
}

function BulkBtn({ color, icon, label, onClick }: { color: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{ display: 'flex', alignItems: 'center', gap: '4px', background: `${color}14`, border: `1px solid ${color}38`, borderRadius: '6px', padding: '4px 10px', fontSize: '10px', color, cursor: 'pointer', fontWeight: 600 }}
      onMouseEnter={e => (e.currentTarget.style.background = `${color}26`)}
      onMouseLeave={e => (e.currentTarget.style.background = `${color}14`)}
    >
      {icon}{label}
    </button>
  );
}

function ModalShell({ title, accent, onClose, children, wide, isDark }: { title: string; accent: string; onClose: () => void; children: React.ReactNode; wide?: boolean; isDark: boolean }) {
  const pal = getPalette(isDark);
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: pal.cardBg, border: `1px solid ${accent}25`, borderRadius: '14px', width: wide ? '560px' : '480px', maxWidth: '95vw', boxShadow: isDark ? '0 24px 80px rgba(0,0,0,0.7)' : '0 16px 60px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
        <div style={{ padding: '13px 16px', borderBottom: `1px solid ${pal.border}`, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: accent }} />
          <span style={{ color: pal.textPrimary, fontSize: '13px', fontWeight: 700 }}>{title}</span>
          <button onClick={onClose} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: pal.textSecondary, cursor: 'pointer' }}><X size={14} /></button>
        </div>
        <div style={{ padding: '16px 18px' }}>{children}</div>
      </div>
    </div>
  );
}

function ModalFooter({ onCancel, confirmLabel, confirmColor, onConfirm, isDark }: { onCancel: () => void; confirmLabel: string; confirmColor: string; onConfirm: () => void; isDark: boolean }) {
  const pal = getPalette(isDark);
  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
      <button onClick={onCancel} style={{ padding: '7px 14px', borderRadius: '7px', border: `1px solid ${pal.border}`, background: 'none', color: pal.textSecondary, cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
      <button onClick={onConfirm} style={{ padding: '7px 16px', borderRadius: '7px', border: 'none', background: confirmColor, color: 'white', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}>{confirmLabel}</button>
    </div>
  );
}

function OutlookModal({ title, to, setTo, subject, setSubject, body, setBody, onClose, onSend, textPrimary, textSecondary, isEscalation, isDark }: {
  title: string; to: string; setTo: (v: string) => void;
  subject: string; setSubject: (v: string) => void;
  body: string; setBody: (v: string) => void;
  onClose: () => void; onSend: () => void;
  textPrimary: string; textSecondary: string;
  isEscalation?: boolean; isDark: boolean;
}) {
  const pal = getPalette(isDark);
  const accent = isEscalation ? pal.red : pal.amber;
  const outlookHeaderBg = isDark ? '#0a4ebc' : '#1e40af';
  const outlookMenuBg = isDark ? '#112244' : '#1e3a8a';
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ background: pal.cardBg, border: `1px solid ${pal.border}`, borderRadius: '14px', width: '580px', maxWidth: '96vw', boxShadow: isDark ? '0 24px 80px rgba(0,0,0,0.8)' : '0 16px 60px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
        <div style={{ background: outlookHeaderBg, padding: '11px 15px', display: 'flex', alignItems: 'center', gap: '9px' }}>
          <div style={{ display: 'flex', gap: '4px' }}>
            <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#ef4444' }} />
            <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#f59e0b' }} />
            <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#10b981' }} />
          </div>
          <Mail size={13} style={{ color: 'white' }} />
          <span style={{ color: 'white', fontSize: '11px', fontWeight: 700 }}>Microsoft Outlook — {title}</span>
          <div style={{ marginLeft: 'auto', background: `${accent}22`, border: `1px solid ${accent}40`, color: 'white', fontSize: '8px', fontWeight: 700, padding: '1px 7px', borderRadius: '4px' }}>AI-DRAFTED BY KRONOS</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}><X size={13} /></button>
        </div>
        <div style={{ background: outlookMenuBg, padding: '5px 14px', display: 'flex', gap: '10px', borderBottom: `1px solid ${pal.border}` }}>
          {['File', 'Message', 'Insert', 'Options'].map(t => <span key={t} style={{ color: 'rgba(255,255,255,0.5)', fontSize: '10px', cursor: 'pointer' }}>{t}</span>)}
        </div>
        <div style={{ padding: '13px 15px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <MailField label="To:" value={to} onChange={setTo} textPrimary={textPrimary} textSecondary={textSecondary} isDark={isDark} />
          <MailField label="Subject:" value={subject} onChange={setSubject} textPrimary={textPrimary} textSecondary={textSecondary} isDark={isDark} />
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ color: textSecondary, fontSize: '10px' }}>Body (editable):</span>
              <span style={{ background: pal.cyan + '18', color: pal.cyan, fontSize: '8px', fontWeight: 700, padding: '1px 6px', borderRadius: '3px' }}>KRONOS AI-WRITTEN</span>
            </div>
            <textarea value={body} onChange={e => setBody(e.target.value)} rows={9} style={{ width: '100%', padding: '8px 10px', background: pal.inputBg, border: `1px solid ${pal.inputBorder}`, borderRadius: '6px', color: textPrimary, fontSize: '11px', lineHeight: 1.65, resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none' }} />
          </div>
          <div style={{ borderTop: `1px solid ${pal.border}`, paddingTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '22px', height: '22px', borderRadius: '5px', background: pal.cyan + '18', border: `1px solid ${pal.cyan}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Cpu size={11} style={{ color: pal.cyan }} /></div>
            <div>
              <div style={{ color: pal.cyan, fontSize: '9px', fontWeight: 700 }}>KRONOS PMO Intelligence Agent</div>
              <div style={{ color: textSecondary, fontSize: '8px' }}>AI-drafted & reviewed — Accenture Operations</div>
            </div>
          </div>
        </div>
        <div style={{ padding: '11px 15px', borderTop: `1px solid ${pal.border}`, display: 'flex', gap: '7px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '6px 13px', borderRadius: '6px', border: `1px solid ${pal.border}`, background: 'none', color: textSecondary, cursor: 'pointer', fontSize: '11px' }}>Cancel</button>
          <button
            onClick={onSend}
            style={{ padding: '6px 15px', borderRadius: '6px', border: 'none', background: outlookHeaderBg, color: 'white', cursor: 'pointer', fontSize: '11px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          >
            <Send size={11} />Send via Outlook
          </button>
        </div>
      </div>
    </div>
  );
}

function MailField({ label, value, onChange, textPrimary, textSecondary, isDark }: { label: string; value: string; onChange: (v: string) => void; textPrimary: string; textSecondary: string; isDark: boolean }) {
  const pal = getPalette(isDark);
  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', borderBottom: `1px solid ${pal.border}`, paddingBottom: '7px' }}>
      <span style={{ color: textSecondary, fontSize: '11px', width: '55px', flexShrink: 0 }}>{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} style={{ flex: 1, background: pal.inputBg, border: 'none', outline: 'none', color: textPrimary, fontSize: '11px', padding: '3px 6px', borderRadius: '4px' }} />
    </div>
  );
}
