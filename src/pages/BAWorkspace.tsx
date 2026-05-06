import { useState, useEffect, useCallback } from 'react';
import {
  FolderOpen, FolderPlus, ExternalLink, Cpu, CheckCircle2, Upload,
  Link2, ChevronRight, Bell, BellRing, BarChart2, Send, Bot, Inbox,
  AlertTriangle, Clock, Calendar, MessageSquare, Check, X, RefreshCw,
  ChevronDown, ChevronUp, Sparkles,
} from 'lucide-react';
import { Theme, Language } from '../types';
import { useWorkspace, DeliveryPrompt } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

interface Props { theme: Theme; language: Language; }

const SUBFOLDERS = [
  { id: 'cadrage',             label: 'Cadrage',             labelEN: 'Framing',           color: '#00e5ff', desc: 'Scope & business objectives' },
  { id: 'specifications',      label: 'SFD / Spécifications', labelEN: 'SFD / Specifications', color: '#0891b2', desc: 'Functional specs & use cases' },
  { id: 'test-unitaire',       label: 'Test Unitaire',        labelEN: 'Unit Test',         color: '#10b981', desc: 'Unit test plans & reports' },
  { id: 'test-homologation-it',label: 'Test Homologation IT', labelEN: 'IT Homologation',   color: '#f59e0b', desc: 'IT integration test evidence' },
  { id: 'uat',                 label: 'UAT',                  labelEN: 'UAT',               color: '#ef4444', desc: 'User acceptance test plans' },
  { id: 'test-non-regression', label: 'Test Non Régression',  labelEN: 'Non-Regression',    color: '#ef4444', desc: 'Regression test suites' },
  { id: 'pv-de-recette',       label: 'PV de Recette',        labelEN: 'Acceptance Report',  color: '#10b981', desc: 'Final acceptance PV document' },
];

function useNotificationBanner(refs: string[], projects: ReturnType<typeof useWorkspace>['projects']) {
  const [notifications, setNotifications] = useState<{ ref: string; shown: boolean }[]>([]);
  useEffect(() => {
    refs.forEach(ref => {
      if (projects[ref].spCreated && projects[ref].baNotified) {
        setNotifications(prev => prev.find(n => n.ref === ref) ? prev : [...prev, { ref, shown: true }]);
      }
    });
  }, [projects, refs]);
  const dismiss = (ref: string) => setNotifications(prev => prev.map(n => n.ref === ref ? { ...n, shown: false } : n));
  return { notifications: notifications.filter(n => n.shown), dismiss };
}

// Inline component: the prompt card visible in the BA inbox
function PromptCard({
  prompt, isDark, isEN, textPrimary, textSecondary, cardBgAlt, border,
  onAcknowledge, onRequestDateChange, onUpload,
}: {
  prompt: DeliveryPrompt;
  isDark: boolean; isEN: boolean;
  textPrimary: string; textSecondary: string; cardBgAlt: string; border: string;
  onAcknowledge: () => void;
  onRequestDateChange: (date: string, reason: string) => void;
  onUpload: (link: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [uploadLink, setUploadLink] = useState('');
  const [showDateForm, setShowDateForm] = useState(false);
  const [requestedDate, setRequestedDate] = useState('');
  const [requestReason, setRequestReason] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submittingDate, setSubmittingDate] = useState(false);

  const isOverdue = prompt.urgency === 'overdue';
  const urgColor = isOverdue ? '#ef4444' : '#f59e0b';
  const urgLabel = isOverdue ? (isEN ? 'OVERDUE' : 'EN RETARD') : (isEN ? 'DUE SOON' : 'BIENTÔT');

  const statusMap: Record<DeliveryPrompt['status'], { label: string; color: string }> = {
    'sent':                    { label: isEN ? 'Unread' : 'Non lu', color: urgColor },
    'acknowledged':            { label: isEN ? 'Acknowledged' : 'Accusé réception', color: '#f59e0b' },
    'date-change-requested':   { label: isEN ? 'Date change requested' : 'Report demandé', color: '#f59e0b' },
    'date-change-approved':    { label: isEN ? 'Date approved ✓' : 'Report approuvé ✓', color: '#10b981' },
    'date-change-rejected':    { label: isEN ? 'Date rejected — act now' : 'Refusé — agir maintenant', color: '#ef4444' },
    'uploaded':                { label: isEN ? 'Delivered ✓' : 'Livré ✓', color: '#10b981' },
    'closed':                  { label: isEN ? 'Closed' : 'Clôturé', color: '#475569' },
  };
  const sm = statusMap[prompt.status];
  const isResolved = prompt.status === 'uploaded' || prompt.status === 'closed';

  const handleUploadSubmit = () => {
    if (!uploadLink.startsWith('https://') || uploading) return;
    setUploading(true);
    setTimeout(() => {
      onUpload(uploadLink);
      setUploading(false);
    }, 900);
  };

  const handleDateSubmit = () => {
    if (!requestedDate || submittingDate) return;
    setSubmittingDate(true);
    setTimeout(() => {
      onRequestDateChange(requestedDate, requestReason);
      setSubmittingDate(false);
      setShowDateForm(false);
    }, 700);
  };

  return (
    <div style={{
      borderRadius: '12px',
      border: `1.5px solid ${isResolved ? '#10b98130' : urgColor + '35'}`,
      background: isDark
        ? (isResolved ? 'rgba(16,185,129,0.04)' : `${urgColor}08`)
        : (isResolved ? '#f0fdf9' : isOverdue ? '#fff5f5' : '#fffbeb'),
      overflow: 'hidden', transition: 'opacity 0.3s',
      opacity: isResolved ? 0.75 : 1,
    }}>
      {/* Header row */}
      <div
        style={{ padding: '10px 13px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
        onClick={() => setExpanded(e => !e)}
      >
        <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: `${isResolved ? '#10b981' : urgColor}14`, border: `1px solid ${isResolved ? '#10b981' : urgColor}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          {isResolved
            ? <CheckCircle2 size={14} style={{ color: '#10b981' }} />
            : isOverdue ? <AlertTriangle size={13} style={{ color: urgColor }} /> : <Clock size={13} style={{ color: urgColor }} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
            <span style={{ background: `${urgColor}16`, border: `1px solid ${urgColor}28`, color: urgColor, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '8px' }}>{urgLabel}</span>
            <span style={{ background: `${sm.color}14`, border: `1px solid ${sm.color}22`, color: sm.color, fontSize: '7px', fontWeight: 700, padding: '1px 5px', borderRadius: '8px' }}>{sm.label}</span>
            <span style={{ color: textSecondary, fontSize: '9px', fontWeight: 700 }}>{prompt.ref}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: '5px', height: '5px', borderRadius: '1px', background: '#0891b2', flexShrink: 0 }} />
            <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{prompt.sfLabel}</span>
            <span style={{ color: textSecondary, fontSize: '8px' }}>— {isEN ? 'from' : 'de'} {prompt.fromLeadName}</span>
            <span style={{ color: textSecondary, fontSize: '7px', marginLeft: 'auto' }}>{prompt.sentAt}</span>
          </div>
        </div>
        {expanded ? <ChevronUp size={13} style={{ color: textSecondary, flexShrink: 0 }} /> : <ChevronDown size={13} style={{ color: textSecondary, flexShrink: 0 }} />}
      </div>

      {/* Expanded content */}
      {expanded && (
        <div style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` }}>

          {/* Message body */}
          <div style={{ padding: '10px 13px' }}>
            <div style={{ background: cardBgAlt, border: `1px solid ${border}`, borderRadius: '9px', padding: '10px 12px', marginBottom: '10px' }}>
              <pre style={{ color: textPrimary, fontSize: '9px', lineHeight: 1.75, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>
                {prompt.message}
              </pre>
            </div>

            {/* Acknowledge CTA */}
            {prompt.status === 'sent' && (
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={onAcknowledge}
                  style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', background: `${urgColor}14`, border: `1px solid ${urgColor}30`, color: urgColor, fontSize: '9px', fontWeight: 800, cursor: 'pointer' }}
                >
                  <Check size={11} /> {isEN ? 'Acknowledge receipt' : 'Accuser réception'}
                </button>
                <span style={{ color: textSecondary, fontSize: '8px', alignSelf: 'center' }}>
                  {isEN ? 'Acknowledge to reveal action options' : 'Accuser réception pour voir les options'}
                </span>
              </div>
            )}

            {/* After acknowledgment — two choices */}
            {(prompt.status === 'acknowledged' || prompt.status === 'date-change-rejected') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ color: textSecondary, fontSize: '9px', fontWeight: 600 }}>
                  {isEN ? 'Choose an action:' : 'Choisissez une action :'}
                </div>

                {/* Option 1: Upload */}
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: isDark ? 'rgba(16,185,129,0.06)' : '#f0fdf9', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                    <Upload size={11} style={{ color: '#10b981' }} />
                    <span style={{ color: '#10b981', fontSize: '9px', fontWeight: 800 }}>
                      {isEN ? 'Upload document & submit link' : 'Déposer le document et soumettre le lien'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      value={uploadLink}
                      onChange={e => setUploadLink(e.target.value)}
                      placeholder="https://accenture.sharepoint.com/..."
                      style={{ flex: 1, padding: '6px 9px', borderRadius: '6px', background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${uploadLink.startsWith('https://') ? '#10b98150' : border}`, color: textPrimary, fontSize: '9px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}
                    />
                    <button
                      onClick={handleUploadSubmit}
                      disabled={!uploadLink.startsWith('https://') || uploading}
                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '6px', background: uploadLink.startsWith('https://') ? 'rgba(16,185,129,0.14)' : 'transparent', border: `1px solid ${uploadLink.startsWith('https://') ? 'rgba(16,185,129,0.3)' : border}`, color: uploadLink.startsWith('https://') ? '#10b981' : textSecondary, fontSize: '9px', fontWeight: 800, cursor: uploadLink.startsWith('https://') ? 'pointer' : 'default', flexShrink: 0 }}
                    >
                      {uploading ? <><Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} />{isEN ? 'Submitting…' : 'Soumission…'}</> : <><Send size={10} />{isEN ? 'Submit to KRONOS' : 'Soumettre à KRONOS'}</>}
                    </button>
                  </div>
                  <div style={{ marginTop: '5px', color: textSecondary, fontSize: '8px' }}>
                    {isEN ? 'Link will be synced to PowerBI and the prompt will be closed automatically.' : 'Le lien sera synchronisé avec PowerBI et le prompt sera clôturé automatiquement.'}
                  </div>
                </div>

                {/* Option 2: Request date change */}
                <div style={{ padding: '10px 12px', borderRadius: '9px', background: isDark ? 'rgba(245,158,11,0.06)' : '#fffbeb', border: '1px solid rgba(245,158,11,0.2)' }}>
                  <button
                    onClick={() => setShowDateForm(f => !f)}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginBottom: showDateForm ? '8px' : 0 }}
                  >
                    <Calendar size={11} style={{ color: '#f59e0b' }} />
                    <span style={{ color: '#f59e0b', fontSize: '9px', fontWeight: 800 }}>
                      {isEN ? 'Request a due-date extension' : 'Demander un report de délai'}
                    </span>
                    {showDateForm ? <ChevronUp size={11} style={{ color: '#f59e0b', marginLeft: 'auto' }} /> : <ChevronDown size={11} style={{ color: '#f59e0b', marginLeft: 'auto' }} />}
                  </button>
                  {showDateForm && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div>
                        <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '3px' }}>{isEN ? 'Proposed new date' : 'Nouvelle date proposée'}</div>
                        <input
                          type="date"
                          value={requestedDate}
                          onChange={e => setRequestedDate(e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '6px 9px', borderRadius: '6px', background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${requestedDate ? '#f59e0b50' : border}`, color: textPrimary, fontSize: '9px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}
                        />
                      </div>
                      <div>
                        <div style={{ color: textSecondary, fontSize: '8px', fontWeight: 600, marginBottom: '3px' }}>{isEN ? 'Reason (required)' : 'Motif (obligatoire)'}</div>
                        <input
                          value={requestReason}
                          onChange={e => setRequestReason(e.target.value)}
                          placeholder={isEN ? 'e.g. Waiting for client sign-off on scope...' : 'ex. En attente de validation client sur le périmètre...'}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '6px 9px', borderRadius: '6px', background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${requestReason ? '#f59e0b50' : border}`, color: textPrimary, fontSize: '9px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}
                        />
                      </div>
                      <button
                        onClick={handleDateSubmit}
                        disabled={!requestedDate || !requestReason || submittingDate}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', padding: '7px', borderRadius: '6px', background: (requestedDate && requestReason) ? 'rgba(245,158,11,0.14)' : 'transparent', border: `1px solid ${(requestedDate && requestReason) ? 'rgba(245,158,11,0.3)' : border}`, color: (requestedDate && requestReason) ? '#f59e0b' : textSecondary, fontSize: '9px', fontWeight: 800, cursor: (requestedDate && requestReason) ? 'pointer' : 'default' }}
                      >
                        {submittingDate ? <><Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} />{isEN ? 'Submitting…' : 'Envoi…'}</> : <><Send size={10} />{isEN ? 'Send request to Lead — KRONOS will escalate' : 'Envoyer la demande au Lead — KRONOS escalade'}</>}
                      </button>
                      <div style={{ color: textSecondary, fontSize: '8px' }}>
                        {isEN ? 'KRONOS will forward this request to the project lead for approval. You will be notified of the decision.' : 'KRONOS transmettra la demande au chef de projet. Vous serez notifié de la décision.'}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Date change sent — awaiting approval */}
            {prompt.status === 'date-change-requested' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 11px', borderRadius: '8px', background: isDark ? 'rgba(245,158,11,0.08)' : '#fffbeb', border: '1px solid rgba(245,158,11,0.25)' }}>
                <RefreshCw size={12} style={{ color: '#f59e0b', animation: 'spin 3s linear infinite' }} />
                <div>
                  <div style={{ color: '#f59e0b', fontSize: '9px', fontWeight: 800 }}>
                    {isEN ? `Date-change request sent — awaiting lead decision` : `Demande de report envoyée — en attente de décision`}
                  </div>
                  {prompt.requestedDate && (
                    <div style={{ color: textSecondary, fontSize: '8px' }}>
                      {isEN ? `Proposed: ${prompt.requestedDate}` : `Proposé : ${prompt.requestedDate}`}
                      {prompt.requestedDateReason && ` · ${prompt.requestedDateReason}`}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lead approved the date change */}
            {prompt.status === 'date-change-approved' && (
              <div style={{ padding: '8px 11px', borderRadius: '8px', background: isDark ? 'rgba(16,185,129,0.08)' : '#f0fdf9', border: '1px solid rgba(16,185,129,0.25)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <CheckCircle2 size={12} style={{ color: '#10b981' }} />
                  <span style={{ color: '#10b981', fontSize: '9px', fontWeight: 800 }}>
                    {isEN ? `Lead approved — new due date: ${prompt.approvedDate}` : `Lead a approuvé — nouvelle échéance : ${prompt.approvedDate}`}
                  </span>
                </div>
                <div style={{ color: textSecondary, fontSize: '8px' }}>
                  {isEN ? 'KRONOS has updated the deliverable schedule and PowerBI dashboard. Please upload by the new date.' : 'KRONOS a mis à jour le calendrier et PowerBI. Merci de livrer avant la nouvelle date.'}
                </div>
                {/* Still allow upload */}
                <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
                  <input
                    value={uploadLink}
                    onChange={e => setUploadLink(e.target.value)}
                    placeholder="https://accenture.sharepoint.com/..."
                    style={{ flex: 1, padding: '5px 8px', borderRadius: '6px', background: isDark ? 'rgba(255,255,255,0.05)' : '#fff', border: `1px solid ${uploadLink.startsWith('https://') ? '#10b98150' : border}`, color: textPrimary, fontSize: '9px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }}
                  />
                  <button
                    onClick={handleUploadSubmit}
                    disabled={!uploadLink.startsWith('https://') || uploading}
                    style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '5px 10px', borderRadius: '6px', background: uploadLink.startsWith('https://') ? 'rgba(16,185,129,0.14)' : 'transparent', border: `1px solid ${uploadLink.startsWith('https://') ? 'rgba(16,185,129,0.3)' : border}`, color: uploadLink.startsWith('https://') ? '#10b981' : textSecondary, fontSize: '9px', fontWeight: 700, cursor: uploadLink.startsWith('https://') ? 'pointer' : 'default', flexShrink: 0 }}
                  >
                    {uploading ? <Cpu size={10} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={10} />}
                  </button>
                </div>
              </div>
            )}

            {/* Uploaded state */}
            {prompt.status === 'uploaded' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '8px 11px', borderRadius: '8px', background: isDark ? 'rgba(16,185,129,0.08)' : '#f0fdf9', border: '1px solid rgba(16,185,129,0.25)' }}>
                <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                <div>
                  <div style={{ color: '#10b981', fontSize: '9px', fontWeight: 800 }}>{isEN ? 'Deliverable uploaded — KRONOS & PowerBI updated ✓' : 'Livrable déposé — KRONOS & PowerBI mis à jour ✓'}</div>
                  {prompt.uploadedLink && <div style={{ color: textSecondary, fontSize: '8px', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{prompt.uploadedLink}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BAWorkspace({ theme, language }: Props) {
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

  const {
    projects, createSubfolder, submitDeliverable,
    deliveryPrompts, acknowledgePrompt, requestDateChange, consultantUploadDeliverable,
  } = useWorkspace();
  const { user } = useAuth();
  const myPerimeter = user?.perimeter || '';
  const refs = Object.keys(projects).filter(r => {
    const p = projects[r];
    return p.baNotified && p.assignedBA && (p.assignedBA.perimeter === myPerimeter || p.assignedBA.email === user?.email);
  });
  const { notifications, dismiss } = useNotificationBanner(refs, projects);

  const [activeWs, setActiveWs] = useState<string | null>(null);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [delivInput, setDelivInput] = useState<Record<string, string>>({});
  const [agentLog, setAgentLog] = useState<{ msg: string; color: string; time: string }[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'folders' | 'deliverables'>('folders');
  const [inboxOpen, setInboxOpen] = useState(true);

  const ws = activeWs ? projects[activeWs] : null;

  const addLog = useCallback((msg: string, color: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setAgentLog(prev => [{ msg, color, time }, ...prev].slice(0, 15));
  }, []);

  // My inbound prompts (sent to my consultant ID or email)
  const myPrompts = deliveryPrompts.filter(dp =>
    dp.toConsultantId === user?.id ||
    dp.toConsultantEmail === user?.email ||
    // fallback for seeded data where consultantId is 'ba1' and user id may differ
    (user?.name === dp.toConsultantName)
  );

  const unreadCount = myPrompts.filter(dp => dp.status === 'sent').length;
  const actionableCount = myPrompts.filter(dp => ['sent', 'acknowledged', 'date-change-rejected'].includes(dp.status)).length;

  const handleCreate = (subId: string, subLabel: string) => {
    if (!ws || ws.subfolders[subId]?.created || creatingId) return;
    setCreatingId(subId);
    addLog(`Requesting subfolder "${subLabel}" under ${activeWs}...`, amber);
    setTimeout(() => {
      createSubfolder(activeWs!, subId, subLabel);
      setCreatingId(null);
      addLog(`"${subLabel}" — folder ready. SharePoint link available.`, green);
    }, 1100);
  };

  const handleCreateAll = () => {
    if (!ws) return;
    SUBFOLDERS.forEach((sf, i) => {
      if (!ws.subfolders[sf.id]?.created) {
        setTimeout(() => handleCreate(sf.id, isEN ? sf.labelEN : sf.label), i * 500);
      }
    });
  };

  const handleSubmitDeliverable = (subId: string, subLabel: string) => {
    const key = `${activeWs}-${subId}`;
    const link = delivInput[key];
    if (!link || !activeWs) return;
    submitDeliverable(activeWs, subId, link);
    setDelivInput(prev => ({ ...prev, [key]: '' }));
    addLog(`Deliverable for "${subLabel}" submitted to KRONOS → PowerBI feed refreshed.`, cyan);
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const wsSubfolders = ws ? ws.subfolders : {};
  const createdCount = Object.values(wsSubfolders).filter(s => s.created).length;
  const delivCount = Object.values(wsSubfolders).filter(s => s.deliverableLink).length;
  const completionPct = Math.round((createdCount / SUBFOLDERS.length) * 100);

  return (
    <div style={{ padding: '20px 24px', background: bg, minHeight: 'calc(100vh - 64px)' }}>

      {/* Notification banners */}
      {notifications.map(n => (
        <div key={n.ref} style={{ marginBottom: '10px', background: `${amber}10`, border: `1.5px solid ${amber}35`, borderRadius: '10px', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BellRing size={14} style={{ color: amber, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <span style={{ color: amber, fontSize: '9px', fontWeight: 800 }}>NEW PROJECT WORKSPACE</span>
            <span style={{ color: textPrimary, fontSize: '9px' }}> — {projects[n.ref].title} ({n.ref}) workspace created by MOA Lead. </span>
            <span style={{ color: textSecondary, fontSize: '8px' }}>Budget: {projects[n.ref].budget} · Client: {projects[n.ref].client}</span>
          </div>
          <button onClick={() => { dismiss(n.ref); setActiveWs(n.ref); }} style={{ padding: '4px 10px', borderRadius: '5px', background: `${amber}18`, border: `1px solid ${amber}35`, color: amber, fontSize: '9px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>Open</button>
          <button onClick={() => dismiss(n.ref)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', fontSize: '12px', flexShrink: 0 }}>×</button>
        </div>
      ))}

      {/* Header */}
      <div style={{ marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
          <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: amber, boxShadow: `0 0 6px ${amber}` }} />
          <span style={{ color: amber, fontSize: '9px', fontWeight: 800, letterSpacing: '0.07em' }}>BUSINESS ANALYST WORKSPACE — {myPerimeter} — KRONOS v2</span>
        </div>
        <h1 style={{ color: textPrimary, fontSize: '17px', fontWeight: 800, marginBottom: '2px' }}>
          {isEN ? 'Project Subfolders, Deliverables & PowerBI Sync' : 'Sous-dossiers, Livrables & Synchronisation PowerBI'}
        </h1>
        <p style={{ color: textSecondary, fontSize: '10px' }}>
          {isEN
            ? 'Manage your assigned project deliverables. KRONOS alerts you when action is required and syncs your submissions to PowerBI in real time.'
            : 'Gérez vos livrables. KRONOS vous alerte dès qu\'une action est requise et synchronise vos soumissions avec PowerBI en temps réel.'}
        </p>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          KRONOS DELIVERY INBOX — inbound prompts from Lead
      ═══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: '14px', background: cardBg, border: `1.5px solid ${actionableCount > 0 ? amber + '40' : isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'}`, borderRadius: '14px', overflow: 'hidden' }}>

        {/* Inbox header */}
        <div
          style={{ padding: '10px 16px', background: actionableCount > 0 ? (isDark ? `${amber}08` : '#fffbeb') : 'transparent', borderBottom: inboxOpen ? `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` : 'none', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => setInboxOpen(p => !p)}
        >
          <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: actionableCount > 0 ? `${amber}14` : `${cyan}10`, border: `1px solid ${actionableCount > 0 ? amber + '28' : cyan + '20'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Inbox size={14} style={{ color: actionableCount > 0 ? amber : cyan }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 800 }}>
                {isEN ? 'KRONOS Delivery Inbox' : 'Boîte de Livraison KRONOS'}
              </span>
              <span style={{ background: `${cyan}14`, border: `1px solid ${cyan}28`, color: cyan, fontSize: '7px', fontWeight: 800, padding: '1px 5px', borderRadius: '10px' }}>AI</span>
              {unreadCount > 0 && (
                <span style={{ background: '#ef4444', color: '#fff', fontSize: '8px', fontWeight: 800, padding: '1px 6px', borderRadius: '10px' }}>
                  {unreadCount} {isEN ? 'unread' : 'non lu(s)'}
                </span>
              )}
              {actionableCount > unreadCount && (
                <span style={{ background: amber, color: '#fff', fontSize: '8px', fontWeight: 800, padding: '1px 6px', borderRadius: '10px' }}>
                  {actionableCount} {isEN ? 'action required' : 'action requise'}
                </span>
              )}
            </div>
            <div style={{ color: textSecondary, fontSize: '9px' }}>
              {isEN
                ? 'Delivery reminders from your project lead · Acknowledge · Upload document · Request date change'
                : 'Rappels de livraison de votre chef de projet · Accuser réception · Déposer · Demander un report'}
            </div>
          </div>
          {inboxOpen ? <ChevronUp size={14} style={{ color: textSecondary }} /> : <ChevronDown size={14} style={{ color: textSecondary }} />}
        </div>

        {inboxOpen && (
          <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {myPrompts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 size={20} style={{ color: green }} />
                <span style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{isEN ? 'Inbox clear' : 'Boîte vide'}</span>
                <span style={{ color: textSecondary, fontSize: '9px' }}>
                  {isEN ? 'No delivery prompts. Your lead will notify you here when action is required.' : 'Aucun rappel. Votre chef de projet vous notifiera ici dès qu\'une action est requise.'}
                </span>
              </div>
            ) : (
              myPrompts.map(dp => (
                <PromptCard
                  key={dp.id}
                  prompt={dp}
                  isDark={isDark}
                  isEN={isEN}
                  textPrimary={textPrimary}
                  textSecondary={textSecondary}
                  cardBgAlt={cardBgAlt}
                  border={border}
                  onAcknowledge={() => {
                    acknowledgePrompt(dp.id);
                    addLog(isEN ? `Acknowledged prompt for "${dp.sfLabel}" (${dp.ref})` : `Accusé réception pour "${dp.sfLabel}" (${dp.ref})`, amber);
                  }}
                  onRequestDateChange={(date, reason) => {
                    requestDateChange(dp.id, date, reason);
                    addLog(isEN ? `Date-change request sent for "${dp.sfLabel}" — awaiting lead decision` : `Demande de report envoyée pour "${dp.sfLabel}" — en attente du lead`, amber);
                  }}
                  onUpload={(link) => {
                    consultantUploadDeliverable(dp.id, link);
                    addLog(isEN ? `"${dp.sfLabel}" uploaded → KRONOS & PowerBI updated` : `"${dp.sfLabel}" déposé → KRONOS & PowerBI mis à jour`, green);
                  }}
                />
              ))
            )}
          </div>
        )}
      </div>
      {/* ═══════════════════════════════════════════════════════════════════════ */}

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '14px', alignItems: 'start' }}>

        {/* LEFT sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ color: textSecondary, fontSize: '9px', fontWeight: 700, letterSpacing: '0.05em', marginBottom: '2px' }}>
            {isEN ? 'MY PROJECTS' : 'MES PROJETS'} ({refs.length})
          </div>

          {refs.length === 0 && (
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '10px', padding: '20px 12px', textAlign: 'center' }}>
              <Bell size={18} style={{ color: textSecondary, marginBottom: '6px' }} />
              <div style={{ color: textSecondary, fontSize: '9px' }}>{isEN ? 'Waiting for MOA Lead to create workspaces' : 'En attente de création par le Chef MOA'}</div>
            </div>
          )}

          {refs.map(ref => {
            const p = projects[ref];
            const subFolderCount = Object.values(p.subfolders).filter(s => s.created).length;
            const delivs = Object.values(p.subfolders).filter(s => s.deliverableLink).length;
            const isActive = activeWs === ref;
            const promptsForProject = myPrompts.filter(dp => dp.ref === ref && ['sent', 'acknowledged', 'date-change-rejected'].includes(dp.status)).length;
            return (
              <button
                key={ref}
                onClick={() => setActiveWs(ref)}
                style={{ background: isActive ? `${amber}10` : cardBg, border: `1.5px solid ${isActive ? amber : promptsForProject > 0 ? amber + '50' : border}`, borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                  <FolderOpen size={11} style={{ color: amber }} />
                  <span style={{ color: amber, fontSize: '9px', fontWeight: 800 }}>{ref}</span>
                  {promptsForProject > 0 && (
                    <span style={{ background: '#ef4444', color: '#fff', fontSize: '7px', fontWeight: 800, padding: '0 4px', borderRadius: '8px', marginLeft: 'auto' }}>{promptsForProject}</span>
                  )}
                  {promptsForProject === 0 && <ChevronRight size={10} style={{ color: isActive ? amber : textSecondary, marginLeft: 'auto' }} />}
                </div>
                <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 600, marginBottom: '4px' }}>{p.title}</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ color: textSecondary, fontSize: '8px' }}>{subFolderCount}/7 <span style={{ color: amber }}>folders</span></span>
                  <span style={{ color: textSecondary, fontSize: '8px' }}>{delivs} <span style={{ color: cyan }}>delivered</span></span>
                </div>
                <div style={{ marginTop: '5px', height: '3px', background: border, borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(subFolderCount / 7) * 100}%`, background: `linear-gradient(90deg, ${amber}, ${green})`, borderRadius: '2px', transition: 'width 0.4s' }} />
                </div>
              </button>
            );
          })}

          {/* Agent log */}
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
                <div key={i} style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                  <span style={{ color: textSecondary, fontSize: '7px', flexShrink: 0, marginTop: '1px' }}>{l.time}</span>
                  <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: l.color, marginTop: '4px', flexShrink: 0 }} />
                  <span style={{ color: textPrimary, fontSize: '8px', lineHeight: 1.4 }}>{l.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: main panel */}
        {!ws ? (
          <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '40px', textAlign: 'center' }}>
            <FolderOpen size={32} style={{ color: textSecondary, marginBottom: '10px' }} />
            <div style={{ color: textSecondary, fontSize: '12px' }}>{isEN ? 'Select a project from the left' : 'Sélectionnez un projet à gauche'}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>

            {/* Project header bar */}
            <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', padding: '12px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
                    <span style={{ color: amber, fontSize: '10px', fontWeight: 800 }}>{activeWs}</span>
                    <span style={{ background: `${green}14`, color: green, fontSize: '8px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px' }}>WORKSPACE ACTIVE</span>
                    <span style={{ color: textSecondary, fontSize: '8px', marginLeft: 'auto' }}>{ws.client} · {ws.budget}</span>
                  </div>
                  <div style={{ color: textPrimary, fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>{ws.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <ExternalLink size={9} style={{ color: cyan, flexShrink: 0 }} />
                    <span style={{ color: cyan, fontSize: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{ws.rootUrl}</span>
                    <button onClick={() => copyUrl(ws.rootUrl)} style={{ padding: '2px 7px', borderRadius: '4px', background: `${cyan}12`, border: `1px solid ${cyan}20`, color: cyan, fontSize: '7px', fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>{copiedUrl === ws.rootUrl ? '✓' : 'Copy'}</button>
                  </div>
                </div>
                {/* Progress mini chart */}
                <div style={{ background: cardBgAlt, border: `1px solid ${border}`, borderRadius: '8px', padding: '8px 12px', textAlign: 'center', flexShrink: 0 }}>
                  <div style={{ color: completionPct === 100 ? green : amber, fontSize: '18px', fontWeight: 800 }}>{completionPct}%</div>
                  <div style={{ color: textSecondary, fontSize: '7px' }}>{isEN ? 'Complete' : 'Avancement'}</div>
                  <div style={{ color: textSecondary, fontSize: '7px', marginTop: '2px' }}>{delivCount} / 7 <span style={{ color: cyan }}>delivered</span></div>
                </div>
              </div>
              <div style={{ marginTop: '8px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <button onClick={() => setActiveTab('folders')} style={{ padding: '5px 12px', borderRadius: '6px', background: activeTab === 'folders' ? `${amber}18` : 'transparent', border: `1px solid ${activeTab === 'folders' ? amber + '40' : border}`, color: activeTab === 'folders' ? amber : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}>
                  {isEN ? 'Subfolders' : 'Sous-dossiers'}
                </button>
                <button onClick={() => setActiveTab('deliverables')} style={{ padding: '5px 12px', borderRadius: '6px', background: activeTab === 'deliverables' ? `${cyan}18` : 'transparent', border: `1px solid ${activeTab === 'deliverables' ? cyan + '40' : border}`, color: activeTab === 'deliverables' ? cyan : textSecondary, fontSize: '9px', fontWeight: 700, cursor: 'pointer' }}>
                  {isEN ? 'Deliverables' : 'Livrables'} {delivCount > 0 && <span style={{ background: `${cyan}20`, padding: '0 4px', borderRadius: '8px', marginLeft: '4px' }}>{delivCount}</span>}
                </button>
                <div style={{ marginLeft: 'auto' }}>
                  <button onClick={handleCreateAll} style={{ padding: '5px 12px', borderRadius: '6px', background: `${amber}12`, border: `1px solid ${amber}25`, color: amber, fontSize: '9px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FolderPlus size={10} /> {isEN ? 'Create All' : 'Tout créer'}
                  </button>
                </div>
              </div>
            </div>

            {/* SUBFOLDERS tab */}
            {activeTab === 'folders' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {SUBFOLDERS.map(sf => {
                  const state = wsSubfolders[sf.id];
                  const created = state?.created;
                  const isCreatingThis = creatingId === sf.id;
                  const key = `${activeWs}-${sf.id}`;
                  const hasPrompt = myPrompts.find(dp => dp.ref === activeWs && dp.sfId === sf.id && ['sent', 'acknowledged', 'date-change-rejected'].includes(dp.status));
                  return (
                    <div key={sf.id} style={{ background: cardBg, border: `1.5px solid ${hasPrompt ? '#ef444430' : created ? sf.color + '30' : border}`, borderRadius: '10px', overflow: 'hidden' }}>
                      <div style={{ padding: '9px 11px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '22px', height: '22px', borderRadius: '6px', background: `${sf.color}12`, border: `1px solid ${sf.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FolderOpen size={10} style={{ color: sf.color }} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: textPrimary, fontSize: '9px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{isEN ? sf.labelEN : sf.label}</div>
                          <div style={{ color: textSecondary, fontSize: '7px' }}>{sf.desc}</div>
                        </div>
                        {hasPrompt && <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 5px #ef444480', flexShrink: 0 }} />}
                        {created ? <CheckCircle2 size={11} style={{ color: green, flexShrink: 0 }} /> : (
                          <button onClick={() => handleCreate(sf.id, isEN ? sf.labelEN : sf.label)} disabled={!!creatingId} style={{ padding: '2px 7px', borderRadius: '4px', background: `${sf.color}12`, border: `1px solid ${sf.color}25`, color: sf.color, fontSize: '7px', fontWeight: 700, cursor: creatingId ? 'default' : 'pointer', flexShrink: 0 }}>
                            {isCreatingThis ? <Cpu size={9} style={{ animation: 'spin 1s linear infinite' }} /> : <FolderPlus size={9} />}
                          </button>
                        )}
                      </div>
                      {created && (
                        <div style={{ padding: '7px 10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: state.deliverableLink ? '0' : '5px' }}>
                            <ExternalLink size={8} style={{ color: cyan, flexShrink: 0 }} />
                            <span style={{ color: cyan, fontSize: '7px', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{state.url}</span>
                            <button onClick={() => copyUrl(state.url)} style={{ padding: '1px 5px', borderRadius: '3px', background: `${cyan}10`, border: `1px solid ${cyan}18`, color: cyan, fontSize: '7px', cursor: 'pointer', flexShrink: 0 }}>{copiedUrl === state.url ? '✓' : 'Copy'}</button>
                          </div>
                          {!state.deliverableLink && (
                            <div style={{ display: 'flex', gap: '4px', marginTop: '5px' }}>
                              <input value={delivInput[key] || ''} onChange={e => setDelivInput(prev => ({ ...prev, [key]: e.target.value }))} placeholder={isEN ? 'Paste SP link...' : 'Lien SharePoint...'} style={{ flex: 1, padding: '3px 6px', borderRadius: '4px', background: cardBgAlt, border: `1px solid ${border}`, color: textPrimary, fontSize: '7px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                              <button onClick={() => handleSubmitDeliverable(sf.id, isEN ? sf.labelEN : sf.label)} disabled={!delivInput[key]} style={{ padding: '3px 7px', borderRadius: '4px', background: delivInput[key] ? `${green}16` : 'transparent', border: `1px solid ${delivInput[key] ? green + '30' : border}`, color: delivInput[key] ? green : textSecondary, cursor: delivInput[key] ? 'pointer' : 'default', flexShrink: 0 }}><Upload size={9} /></button>
                            </div>
                          )}
                          {state.deliverableLink && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', background: `${green}08`, border: `1px solid ${green}18`, borderRadius: '4px', padding: '3px 6px' }}>
                              <CheckCircle2 size={8} style={{ color: green, flexShrink: 0 }} />
                              <span style={{ color: green, fontSize: '7px' }}>Submitted → PowerBI</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* DELIVERABLES tab */}
            {activeTab === 'deliverables' && (
              <div style={{ background: cardBg, border: `1px solid ${border}`, borderRadius: '12px', overflow: 'hidden' }}>
                <div style={{ padding: '10px 14px', borderBottom: `1px solid rgba(255,255,255,0.04)`, display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <BarChart2 size={12} style={{ color: cyan }} />
                  <span style={{ color: textPrimary, fontSize: '11px', fontWeight: 700 }}>{isEN ? 'KRONOS Deliverables Registry → PowerBI' : 'Registre Livrables KRONOS → PowerBI'}</span>
                </div>
                <div style={{ padding: '8px 12px' }}>
                  {SUBFOLDERS.map(sf => {
                    const state = wsSubfolders[sf.id];
                    const prompt = myPrompts.find(dp => dp.ref === activeWs && dp.sfId === sf.id && ['sent', 'acknowledged', 'date-change-rejected'].includes(dp.status));
                    return (
                      <div key={sf.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 8px', borderBottom: `1px solid rgba(255,255,255,0.03)` }}>
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: state?.deliverableLink ? green : state?.created ? amber : border, flexShrink: 0 }} />
                        <div style={{ width: '130px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ color: textPrimary, fontSize: '9px', fontWeight: 600 }}>{isEN ? sf.labelEN : sf.label}</span>
                          {prompt && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }} />}
                        </div>
                        {state?.deliverableLink ? (
                          <>
                            <div style={{ flex: 1, background: cardBgAlt, borderRadius: '5px', padding: '3px 8px', border: `1px solid ${green}18`, display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden' }}>
                              <Link2 size={8} style={{ color: green, flexShrink: 0 }} />
                              <span style={{ color: cyan, fontSize: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{state.deliverableLink}</span>
                            </div>
                            <span style={{ color: green, fontSize: '7px', flexShrink: 0, whiteSpace: 'nowrap' }}>✓ Synced</span>
                            {state.uploadedAt && <span style={{ color: textSecondary, fontSize: '7px', flexShrink: 0 }}>{state.uploadedAt}</span>}
                          </>
                        ) : state?.created ? (
                          <div style={{ flex: 1, display: 'flex', gap: '5px' }}>
                            <input value={delivInput[`${activeWs}-${sf.id}`] || ''} onChange={e => setDelivInput(prev => ({ ...prev, [`${activeWs}-${sf.id}`]: e.target.value }))} placeholder={isEN ? 'Paste SharePoint document link...' : 'Collez le lien SharePoint...'} style={{ flex: 1, padding: '4px 8px', borderRadius: '5px', background: cardBgAlt, border: `1px solid ${prompt ? '#ef444430' : border}`, color: textPrimary, fontSize: '8px', outline: 'none', colorScheme: isDark ? 'dark' : 'light' }} />
                            <button onClick={() => handleSubmitDeliverable(sf.id, isEN ? sf.labelEN : sf.label)} disabled={!delivInput[`${activeWs}-${sf.id}`]} style={{ padding: '4px 10px', borderRadius: '5px', background: delivInput[`${activeWs}-${sf.id}`] ? `${green}16` : 'transparent', border: `1px solid ${delivInput[`${activeWs}-${sf.id}`] ? green + '30' : border}`, color: delivInput[`${activeWs}-${sf.id}`] ? green : textSecondary, fontSize: '9px', fontWeight: 700, cursor: delivInput[`${activeWs}-${sf.id}`] ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Send size={9} /> Submit
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: textSecondary, fontSize: '8px', opacity: 0.5 }}>{isEN ? 'Folder not yet created' : 'Dossier non créé'}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {delivCount > 0 && (
                  <div style={{ margin: '10px 12px', background: `${cyan}06`, border: `1px solid ${cyan}18`, borderRadius: '8px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BarChart2 size={12} style={{ color: cyan }} />
                    <div>
                      <div style={{ color: textPrimary, fontSize: '10px', fontWeight: 700 }}>{isEN ? 'PowerBI Feed Active' : 'Flux PowerBI Actif'}</div>
                      <div style={{ color: textSecondary, fontSize: '8px' }}>{delivCount} {isEN ? `of 7 deliverable links registered in KRONOS — PowerBI dashboard updated in real time` : `sur 7 liens livrables enregistrés — tableau de bord PowerBI mis à jour`}</div>
                    </div>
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
