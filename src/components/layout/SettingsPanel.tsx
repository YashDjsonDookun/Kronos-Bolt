import { useState, useEffect } from 'react';
import { X, Settings, Shield, Bot, Workflow, Lock, Plug, Target, Sun, Moon, Languages, Bell, Accessibility, LayoutGrid as Layout, ToggleLeft, ToggleRight, ChevronRight, Zap, AlertTriangle, Activity, Database, Key, Users, BarChart3, TrendingUp, Cpu, Radio, Globe, CheckCircle, RefreshCw, Link, Sliders, Eye, EyeOff, Cloud, Layers, ArrowRight } from 'lucide-react';
import { Theme, Language } from '../../types';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  theme: Theme;
  language: Language;
  toggleTheme: () => void;
  toggleLanguage: () => void;
}

type SectionId = 'preferences' | 'agents' | 'workflow' | 'security' | 'integrations' | 'strategy';

const SECTIONS: { id: SectionId; icon: typeof Settings; label: string; labelFR: string; color: string; description: string; descriptionFR: string }[] = [
  { id: 'preferences', icon: Settings, label: 'System Preferences', labelFR: 'Préférences Système', color: '#00e5ff', description: 'Theme, language & interface', descriptionFR: 'Thème, langue & interface' },
  { id: 'agents', icon: Bot, label: 'Agent Control Center', labelFR: 'Centre de Contrôle Agents', color: '#10b981', description: 'Autonomy & escalation chains', descriptionFR: 'Autonomie & chaînes d\'escalade' },
  { id: 'workflow', icon: Workflow, label: 'Workflow Intelligence', labelFR: 'Intelligence de Workflow', color: '#f59e0b', description: 'SLA rules & automation', descriptionFR: 'Règles SLA & automatisation' },
  { id: 'security', icon: Shield, label: 'Security & Governance', labelFR: 'Sécurité & Gouvernance', color: '#ef4444', description: 'RBAC, MFA & audit', descriptionFR: 'RBAC, MFA & audit' },
  { id: 'integrations', icon: Plug, label: 'Integration Ecosystem', labelFR: 'Écosystème d\'Intégration', color: '#a78bfa', description: 'Jira, SharePoint & APIs', descriptionFR: 'Jira, SharePoint & APIs' },
  { id: 'strategy', icon: Target, label: 'Executive Strategy', labelFR: 'Stratégie Exécutive', color: '#06b6d4', description: 'KPIs, targets & forecasts', descriptionFR: 'KPIs, cibles & prévisions' },
];

function Toggle({ enabled, onChange, color = '#00e5ff' }: { enabled: boolean; onChange: () => void; color?: string }) {
  return (
    <button
      onClick={onChange}
      style={{
        width: '40px', height: '22px', borderRadius: '11px', position: 'relative', cursor: 'pointer', border: 'none',
        background: enabled ? color : 'rgba(255,255,255,0.1)',
        transition: 'background 0.25s ease',
        flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', top: '3px', left: enabled ? '21px' : '3px', width: '16px', height: '16px',
        borderRadius: '50%', background: '#fff',
        transition: 'left 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
      }} />
    </button>
  );
}

function Slider({ value, onChange, min = 0, max = 100, color = '#00e5ff' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; color?: string }) {
  return (
    <div style={{ position: 'relative', height: '20px', display: 'flex', alignItems: 'center' }}>
      <div style={{ position: 'relative', flex: 1, height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${((value - min) / (max - min)) * 100}%`, background: color, borderRadius: '2px', transition: 'width 0.15s ease' }} />
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%' }}
      />
    </div>
  );
}

function StatusDot({ status }: { status: 'online' | 'offline' | 'warning' }) {
  const color = status === 'online' ? '#10b981' : status === 'warning' ? '#f59e0b' : '#ef4444';
  return <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}80`, flexShrink: 0 }} />;
}

function SectionCard({ title, children, color, isDark }: { title?: string; children: React.ReactNode; color: string; isDark: boolean }) {
  return (
    <div style={{ background: isDark ? `${color}06` : `${color}04`, border: `1px solid ${color}20`, borderRadius: '10px', padding: '16px', marginBottom: '12px' }}>
      {title && <div style={{ color, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '12px' }}>{title}</div>}
      {children}
    </div>
  );
}

function SettingRow({ label, sublabel, children, isDark }: { label: string; sublabel?: string; children: React.ReactNode; isDark: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(0,0,0,0.04)' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ color: isDark ? '#f0f9ff' : '#0f172a', fontSize: '12px', fontWeight: 500 }}>{label}</div>
        {sublabel && <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '10px', marginTop: '1px' }}>{sublabel}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function AgentStatusRow({ name, role, status, autonomy, isDark, color }: { name: string; role: string; status: 'online' | 'offline' | 'warning'; autonomy: number; isDark: boolean; color: string }) {
  const [enabled, setEnabled] = useState(status !== 'offline');
  const [level, setLevel] = useState(autonomy);
  return (
    <div style={{ padding: '10px 0', borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        <StatusDot status={enabled ? status : 'offline'} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: isDark ? '#f0f9ff' : '#0f172a', fontSize: '12px', fontWeight: 600 }}>{name}</div>
          <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '9px' }}>{role}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '9px', fontWeight: 600 }}>L{Math.round(level / 25) + 1}</span>
          <Toggle enabled={enabled} onChange={() => setEnabled(e => !e)} color={color} />
        </div>
      </div>
      {enabled && (
        <div style={{ paddingLeft: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
            <span style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '9px' }}>Autonomy Level</span>
            <span style={{ color, fontSize: '9px', fontWeight: 700 }}>{level}%</span>
          </div>
          <Slider value={level} onChange={setLevel} color={color} />
        </div>
      )}
    </div>
  );
}

function IntegrationCard({ icon: Icon, name, description, status, color, isDark }: { icon: typeof Globe; name: string; description: string; status: 'connected' | 'disconnected' | 'error'; color: string; isDark: boolean }) {
  const [connected, setConnected] = useState(status === 'connected');
  const statusColor = connected ? '#10b981' : '#64748b';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: `1px solid ${connected ? color + '25' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', marginBottom: '8px' }}>
      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: `${color}14`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} style={{ color }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ color: isDark ? '#f0f9ff' : '#0f172a', fontSize: '12px', fontWeight: 600 }}>{name}</span>
          <StatusDot status={connected ? 'online' : 'offline'} />
        </div>
        <div style={{ color: isDark ? '#64748b' : '#94a3b8', fontSize: '10px' }}>{description}</div>
      </div>
      <button
        onClick={() => setConnected(c => !c)}
        style={{ padding: '5px 12px', borderRadius: '6px', background: connected ? 'rgba(239,68,68,0.08)' : `${color}14`, border: `1px solid ${connected ? 'rgba(239,68,68,0.2)' : color + '30'}`, color: connected ? '#ef4444' : color, fontSize: '10px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
      >
        {connected ? 'Disconnect' : 'Connect'}
      </button>
    </div>
  );
}

export default function SettingsPanel({ open, onClose, theme, language, toggleTheme, toggleLanguage }: SettingsPanelProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [activeSection, setActiveSection] = useState<SectionId>('preferences');

  // Preferences state
  const [notifications, setNotifications] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [animations, setAnimations] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30);

  // Workflow state
  const [slaWarningThreshold, setSlaWarningThreshold] = useState(72);
  const [slaBreachThreshold, setSlaBreachThreshold] = useState(96);
  const [autoEscalate, setAutoEscalate] = useState(true);
  const [autoReminder, setAutoReminder] = useState(true);
  const [reminderFrequency, setReminderFrequency] = useState(24);
  const [criticalScore, setCriticalScore] = useState(75);

  // Security state
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [auditLog, setAuditLog] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState(60);

  // Strategy state
  const [slaTarget, setSlaTarget] = useState(90);
  const [deliverableTarget, setDeliverableTarget] = useState(85);
  const [complianceTarget, setComplianceTarget] = useState(85);
  const [predictiveAlerts, setPredictiveAlerts] = useState(true);

  // Dashboard layout toggles
  const [showFeed, setShowFeed] = useState(true);
  const [showDonut, setShowDonut] = useState(true);
  const [showKPI, setShowKPI] = useState(true);
  const [showBottleneck, setShowBottleneck] = useState(true);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const panelBg = isDark ? '#07090f' : '#f8fafc';
  const navBg = isDark ? '#0a0f1a' : '#ffffff';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#64748b' : '#94a3b8';
  const border = isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const activeSection_ = SECTIONS.find(s => s.id === activeSection)!;

  const renderContent = () => {
    const color = activeSection_.color;

    if (activeSection === 'preferences') return (
      <>
        <SectionCard title="Appearance" color={color} isDark={isDark}>
          <SettingRow label="Theme" sublabel={isDark ? 'Dark mode active' : 'Light mode active'} isDark={isDark}>
            <button
              onClick={toggleTheme}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '8px', background: isDark ? 'rgba(245,158,11,0.1)' : 'rgba(8,145,178,0.1)', border: isDark ? '1px solid rgba(245,158,11,0.25)' : '1px solid rgba(8,145,178,0.25)', color: isDark ? '#f59e0b' : '#0891b2', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
            >
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
              {isDark ? 'Switch Light' : 'Switch Dark'}
            </button>
          </SettingRow>
          <SettingRow label="Language" sublabel={`Currently: ${language === 'EN' ? 'English' : 'Français'}`} isDark={isDark}>
            <button
              onClick={toggleLanguage}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '8px', background: `${color}10`, border: `1px solid ${color}25`, color, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
            >
              <Languages size={13} />
              {language === 'EN' ? 'Switch FR' : 'Switch EN'}
            </button>
          </SettingRow>
          <SettingRow label="Compact Mode" sublabel="Reduce spacing and card sizes" isDark={isDark}>
            <Toggle enabled={compactMode} onChange={() => setCompactMode(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Animations" sublabel="Micro-interactions and transitions" isDark={isDark}>
            <Toggle enabled={animations} onChange={() => setAnimations(v => !v)} color={color} />
          </SettingRow>
        </SectionCard>

        <SectionCard title="Notifications & Data" color={color} isDark={isDark}>
          <SettingRow label="Push Notifications" sublabel="Critical alerts & SLA breaches" isDark={isDark}>
            <Toggle enabled={notifications} onChange={() => setNotifications(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Auto-Refresh Dashboard" sublabel="Live data polling" isDark={isDark}>
            <Toggle enabled={autoRefresh} onChange={() => setAutoRefresh(v => !v)} color={color} />
          </SettingRow>
          {autoRefresh && (
            <SettingRow label="Refresh Interval" sublabel={`Every ${refreshInterval}s`} isDark={isDark}>
              <div style={{ width: '120px' }}>
                <Slider value={refreshInterval} onChange={setRefreshInterval} min={10} max={120} color={color} />
              </div>
            </SettingRow>
          )}
        </SectionCard>

        <SectionCard title="Dashboard Layout" color={color} isDark={isDark}>
          <SettingRow label="Show Agent Activity Feed" isDark={isDark}>
            <Toggle enabled={showFeed} onChange={() => setShowFeed(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Show SLA Donut Chart" isDark={isDark}>
            <Toggle enabled={showDonut} onChange={() => setShowDonut(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Show KPI Metric Cards" isDark={isDark}>
            <Toggle enabled={showKPI} onChange={() => setShowKPI(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Show Bottleneck Alerts" isDark={isDark}>
            <Toggle enabled={showBottleneck} onChange={() => setShowBottleneck(v => !v)} color={color} />
          </SettingRow>
        </SectionCard>
      </>
    );

    if (activeSection === 'agents') return (
      <>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', background: `${color}08`, border: `1px solid ${color}20`, borderRadius: '10px', marginBottom: '14px' }}>
          <Radio size={14} style={{ color, flexShrink: 0 }} />
          <span style={{ color: textPrimary, fontSize: '11px' }}><span style={{ color, fontWeight: 700 }}>18 agents</span> active across MAC1, MAC2, MAC3 — all within governance thresholds.</span>
        </div>

        <SectionCard title="MAC3 Project Agents" color={color} isDark={isDark}>
          {[
            { name: 'Orchestrator', role: 'MAC3 · Dispatch & routing', status: 'online' as const, autonomy: 85 },
            { name: 'SLA Monitor', role: 'MAC3 · Real-time breach detection', status: 'online' as const, autonomy: 90 },
            { name: 'Reminder Agent', role: 'MAC3 · Automated follow-ups', status: 'online' as const, autonomy: 60 },
            { name: 'Deliverable Validator', role: 'MAC3 · SharePoint link checks', status: 'warning' as const, autonomy: 45 },
          ].map((agent, i) => <AgentStatusRow key={i} {...agent} isDark={isDark} color={color} />)}
        </SectionCard>

        <SectionCard title="Escalation & Approval Chain" color={color} isDark={isDark}>
          <SettingRow label="Auto-approve Low-risk Actions" sublabel="Score < 30 — no human approval needed" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Require Approval: Critical Escalations" sublabel="PMO Lead must confirm P1 escalations" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Require Approval: Mass Assignments" sublabel="> 5 tickets assigned at once" isDark={isDark}>
            <Toggle enabled={false} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Max Autonomous Actions / Hour" sublabel="Current: 2,400" isDark={isDark}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color, fontSize: '12px', fontWeight: 700 }}>2400</span>
              <ChevronRight size={12} style={{ color: textSecondary }} />
            </div>
          </SettingRow>
        </SectionCard>

        <SectionCard title="Agent Intelligence Mode" color={color} isDark={isDark}>
          {(['Reactive', 'Balanced', 'Proactive', 'Autonomous'] as const).map((mode, i) => {
            const active = mode === 'Proactive';
            return (
              <button key={i} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', marginBottom: '4px', borderRadius: '8px', background: active ? `${color}12` : 'transparent', border: `1px solid ${active ? color + '30' : 'rgba(255,255,255,0.04)'}`, cursor: 'pointer', textAlign: 'left' }}>
                <div>
                  <div style={{ color: active ? color : textPrimary, fontSize: '11px', fontWeight: active ? 700 : 500 }}>{mode}</div>
                  <div style={{ color: textSecondary, fontSize: '9px', marginTop: '1px' }}>
                    {mode === 'Reactive' ? 'Act only when triggered' : mode === 'Balanced' ? 'Moderate automation' : mode === 'Proactive' ? 'Anticipate and act early' : 'Full agent autonomy'}
                  </div>
                </div>
                {active && <CheckCircle size={14} style={{ color }} />}
              </button>
            );
          })}
        </SectionCard>
      </>
    );

    if (activeSection === 'workflow') return (
      <>
        <SectionCard title="SLA Thresholds" color={color} isDark={isDark}>
          <SettingRow label="Warning Threshold" sublabel={`Alert at ${slaWarningThreshold}h remaining`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{slaWarningThreshold}h</span>
              </div>
              <Slider value={slaWarningThreshold} onChange={setSlaWarningThreshold} min={12} max={120} color={color} />
            </div>
          </SettingRow>
          <SettingRow label="Breach Threshold" sublabel={`Critical at ${slaBreachThreshold}h`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color: '#ef4444', fontSize: '11px', fontWeight: 700 }}>{slaBreachThreshold}h</span>
              </div>
              <Slider value={slaBreachThreshold} onChange={setSlaBreachThreshold} min={24} max={168} color="#ef4444" />
            </div>
          </SettingRow>
          <SettingRow label="Critical Severity Score" sublabel={`Score ≥ ${criticalScore} triggers immediate action`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{criticalScore}</span>
              </div>
              <Slider value={criticalScore} onChange={setCriticalScore} color={color} />
            </div>
          </SettingRow>
        </SectionCard>

        <SectionCard title="Automation Triggers" color={color} isDark={isDark}>
          <SettingRow label="Auto-Escalate on Breach" sublabel="Notify PMO Lead immediately" isDark={isDark}>
            <Toggle enabled={autoEscalate} onChange={() => setAutoEscalate(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Auto-Send Reminders" sublabel="Email consultants before SLA breach" isDark={isDark}>
            <Toggle enabled={autoReminder} onChange={() => setAutoReminder(v => !v)} color={color} />
          </SettingRow>
          {autoReminder && (
            <SettingRow label="Reminder Frequency" sublabel={`Send every ${reminderFrequency}h`} isDark={isDark}>
              <div style={{ width: '120px' }}>
                <Slider value={reminderFrequency} onChange={setReminderFrequency} min={4} max={72} color={color} />
              </div>
            </SettingRow>
          )}
          <SettingRow label="Auto-Create JIRA Tickets" sublabel="On SLA breach detection" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="AI-Suggested Routing" sublabel="KRONOS picks optimal assignee" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
        </SectionCard>

        <SectionCard title="Routing Logic" color={color} isDark={isDark}>
          {([
            { label: 'Route by Workload', sublabel: 'Assign to least-loaded consultant' },
            { label: 'Route by Perimeter Match', sublabel: 'Match consultant specialization' },
            { label: 'Route by Historical Performance', sublabel: 'Prefer high-SLA consultants' },
          ] as const).map((rule, i) => (
            <SettingRow key={i} label={rule.label} sublabel={rule.sublabel} isDark={isDark}>
              <Toggle enabled={i < 2} onChange={() => {}} color={color} />
            </SettingRow>
          ))}
        </SectionCard>
      </>
    );

    if (activeSection === 'security') return (
      <>
        <SectionCard title="Authentication & Access" color={color} isDark={isDark}>
          <SettingRow label="Multi-Factor Authentication" sublabel="TOTP enforced for all PMO users" isDark={isDark}>
            <Toggle enabled={mfaEnabled} onChange={() => setMfaEnabled(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="Session Timeout" sublabel={`Auto-logout after ${sessionTimeout} min`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{sessionTimeout}m</span>
              </div>
              <Slider value={sessionTimeout} onChange={setSessionTimeout} min={15} max={240} color={color} />
            </div>
          </SettingRow>
          <SettingRow label="Single Sign-On (SSO)" sublabel="Azure AD integration" isDark={isDark}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <StatusDot status="online" />
              <span style={{ color: '#10b981', fontSize: '10px', fontWeight: 600 }}>Active</span>
            </div>
          </SettingRow>
        </SectionCard>

        <SectionCard title="Role-Based Access Control" color={color} isDark={isDark}>
          {[
            { role: 'PMO Lead', perms: 'Full access — all modules', color: color },
            { role: 'MOA Lead', perms: 'MAC3 workspace + reports', color: '#10b981' },
            { role: 'MOE Team Lead', perms: 'MOE workspace + JIRA', color: '#f59e0b' },
            { role: 'Business Analyst', perms: 'BA workspace + deliverables', color: '#f59e0b' },
            { role: 'MOE Consultant', perms: 'MOE workspace only', color: '#64748b' },
          ].map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(0,0,0,0.04)' }}>
              <div>
                <div style={{ color: r.color, fontSize: '11px', fontWeight: 600 }}>{r.role}</div>
                <div style={{ color: textSecondary, fontSize: '9px' }}>{r.perms}</div>
              </div>
              <button style={{ padding: '3px 8px', borderRadius: '5px', background: `${r.color}10`, border: `1px solid ${r.color}25`, color: r.color, fontSize: '9px', fontWeight: 600, cursor: 'pointer' }}>Edit</button>
            </div>
          ))}
        </SectionCard>

        <SectionCard title="Audit & Compliance" color={color} isDark={isDark}>
          <SettingRow label="Full Audit Trail" sublabel="Log all agent & user actions" isDark={isDark}>
            <Toggle enabled={auditLog} onChange={() => setAuditLog(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="GDPR Data Retention" sublabel="Logs retained for 90 days" isDark={isDark}>
            <span style={{ color, fontSize: '11px', fontWeight: 700 }}>90d</span>
          </SettingRow>
          <SettingRow label="API Rate Limiting" sublabel="Max 1,000 req/min per tenant" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Compliance Template" sublabel="ISO 27001 / SOC 2 Type II" isDark={isDark}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <StatusDot status="online" />
              <span style={{ color: '#10b981', fontSize: '10px', fontWeight: 600 }}>Active</span>
            </div>
          </SettingRow>
        </SectionCard>
      </>
    );

    if (activeSection === 'integrations') return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
          {[
            { label: 'Connected', value: '3', color: '#10b981' },
            { label: 'Pending', value: '2', color: '#f59e0b' },
            { label: 'API Calls Today', value: '14.2K', color },
            { label: 'Uptime', value: '99.97%', color: '#10b981' },
          ].map((kpi, i) => (
            <div key={i} style={{ background: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc', border: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', textAlign: 'center' }}>
              <div style={{ color: kpi.color, fontSize: '18px', fontWeight: 800 }}>{kpi.value}</div>
              <div style={{ color: textSecondary, fontSize: '9px' }}>{kpi.label}</div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: '12px' }}>
          <div style={{ color, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>Connected Services</div>
          <IntegrationCard icon={Database} name="Jira" description="Issue tracking & ticket sync" status="connected" color="#0052cc" isDark={isDark} />
          <IntegrationCard icon={Cloud} name="SharePoint" description="Deliverable link storage" status="connected" color="#0078d4" isDark={isDark} />
          <IntegrationCard icon={BarChart3} name="PowerBI" description="KPI dashboards & reports" status="connected" color="#f2c811" isDark={isDark} />
        </div>

        <div>
          <div style={{ color, fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>Available Integrations</div>
          <IntegrationCard icon={Layers} name="ServiceNow" description="ITSM & change management" status="disconnected" color="#81b5a1" isDark={isDark} />
          <IntegrationCard icon={Globe} name="Slack" description="Team notifications & alerts" status="disconnected" color="#4a154b" isDark={isDark} />
        </div>
      </>
    );

    if (activeSection === 'strategy') return (
      <>
        <SectionCard title="Strategic KPI Targets" color={color} isDark={isDark}>
          <SettingRow label="SLA Compliance Target" sublabel={`Q2 2026 goal: ${slaTarget}%`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{slaTarget}%</span>
              </div>
              <Slider value={slaTarget} onChange={setSlaTarget} min={70} max={100} color={color} />
            </div>
          </SettingRow>
          <SettingRow label="Deliverable Delivery Rate" sublabel={`Target: ${deliverableTarget}%`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{deliverableTarget}%</span>
              </div>
              <Slider value={deliverableTarget} onChange={setDeliverableTarget} min={60} max={100} color={color} />
            </div>
          </SettingRow>
          <SettingRow label="Audit Compliance Target" sublabel={`Current: 73% → Target: ${complianceTarget}%`} isDark={isDark}>
            <div style={{ width: '120px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '4px' }}>
                <span style={{ color, fontSize: '11px', fontWeight: 700 }}>{complianceTarget}%</span>
              </div>
              <Slider value={complianceTarget} onChange={setComplianceTarget} min={70} max={100} color={color} />
            </div>
          </SettingRow>
        </SectionCard>

        <SectionCard title="Predictive Intelligence" color={color} isDark={isDark}>
          <SettingRow label="Predictive SLA Alerts" sublabel="48h breach forecast" isDark={isDark}>
            <Toggle enabled={predictiveAlerts} onChange={() => setPredictiveAlerts(v => !v)} color={color} />
          </SettingRow>
          <SettingRow label="AI Portfolio Risk Score" sublabel="Daily risk calculation across all perimeters" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Burndown Forecasting" sublabel="Q2 velocity projection" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
        </SectionCard>

        <SectionCard title="Portfolio Prioritization" color={color} isDark={isDark}>
          {[
            { label: 'Prioritize by Financial Risk', sublabel: '€ exposure first', active: true },
            { label: 'Prioritize by SLA Urgency', sublabel: 'Hours remaining', active: true },
            { label: 'Prioritize by Strategic Impact', sublabel: 'Business criticality score', active: false },
            { label: 'Prioritize by Consultant Load', sublabel: 'Balance team workload', active: false },
          ].map((item, i) => (
            <SettingRow key={i} label={item.label} sublabel={item.sublabel} isDark={isDark}>
              <Toggle enabled={item.active} onChange={() => {}} color={color} />
            </SettingRow>
          ))}
        </SectionCard>

        <SectionCard title="Executive Reporting" color={color} isDark={isDark}>
          <SettingRow label="Weekly C-Suite Report" sublabel="Auto-generated PDF every Monday" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
          <SettingRow label="Real-time Board Dashboard" sublabel="Live KPI feed for executives" isDark={isDark}>
            <Toggle enabled={true} onChange={() => {}} color={color} />
          </SettingRow>
        </SectionCard>
      </>
    );

    return null;
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 998,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'all' : 'none',
          transition: 'opacity 0.3s ease',
        }}
      />

      {/* Panel */}
      <div
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 999,
          width: '720px', maxWidth: '95vw',
          background: panelBg,
          borderLeft: `1px solid ${border}`,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${border}`, background: isDark ? '#070c17' : '#ffffff', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Settings size={16} style={{ color: '#00e5ff' }} />
              </div>
              <div>
                <div style={{ color: textPrimary, fontSize: '15px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                  {isEN ? 'Command & Governance Hub' : 'Hub Commande & Gouvernance'}
                </div>
                <div style={{ color: textSecondary, fontSize: '10px', marginTop: '1px' }}>
                  {isEN ? 'KRONOS Platform Configuration' : 'Configuration de la plateforme KRONOS'}
                </div>
              </div>
            </div>
            <button onClick={onClose} style={{ width: '28px', height: '28px', borderRadius: '7px', background: 'rgba(255,255,255,0.06)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: textSecondary }}>
              <X size={14} />
            </button>
          </div>

          {/* Status bar */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '10px', flexWrap: 'wrap' }}>
            {[
              { label: 'System', status: 'online' as const, value: 'Operational' },
              { label: 'Agents', status: 'online' as const, value: '18 Active' },
              { label: 'Integrations', status: 'online' as const, value: '3 / 5' },
              { label: 'Compliance', status: 'warning' as const, value: '73%' },
            ].map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <StatusDot status={s.status} />
                <span style={{ color: textSecondary, fontSize: '9px' }}>{s.label}:</span>
                <span style={{ color: textPrimary, fontSize: '9px', fontWeight: 600 }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Navigation */}
          <div style={{ width: '190px', background: navBg, borderRight: `1px solid ${border}`, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0, overflowY: 'auto' }}>
            {SECTIONS.map(section => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '9px', padding: '9px 10px', borderRadius: '8px', border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%',
                    background: isActive ? `${section.color}12` : 'transparent',
                    transition: 'background 0.2s ease',
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                >
                  <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: isActive ? `${section.color}18` : 'rgba(255,255,255,0.04)', border: `1px solid ${isActive ? section.color + '30' : 'rgba(255,255,255,0.06)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <section.icon size={14} style={{ color: isActive ? section.color : textSecondary }} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: isActive ? section.color : textPrimary, fontSize: '11px', fontWeight: isActive ? 700 : 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {isEN ? section.label.split(' ').slice(0, 2).join(' ') : section.labelFR.split(' ').slice(0, 2).join(' ')}
                    </div>
                    <div style={{ color: textSecondary, fontSize: '8.5px', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {isEN ? section.description : section.descriptionFR}
                    </div>
                  </div>
                  {isActive && <div style={{ width: '2px', height: '18px', background: section.color, borderRadius: '1px', marginLeft: 'auto', flexShrink: 0 }} />}
                </button>
              );
            })}

            <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: `1px solid ${border}` }}>
              <button style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '8px 10px', borderRadius: '7px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', cursor: 'pointer', width: '100%', color: '#ef4444', fontSize: '10px', fontWeight: 600 }}>
                <RefreshCw size={11} />
                {isEN ? 'Reset All' : 'Réinitialiser'}
              </button>
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
            {/* Section header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${activeSection_.color}12`, border: `1px solid ${activeSection_.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <activeSection_.icon size={16} style={{ color: activeSection_.color }} />
              </div>
              <div>
                <div style={{ color: textPrimary, fontSize: '14px', fontWeight: 700 }}>
                  {isEN ? activeSection_.label : activeSection_.labelFR}
                </div>
                <div style={{ color: textSecondary, fontSize: '10px' }}>
                  {isEN ? activeSection_.description : activeSection_.descriptionFR}
                </div>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                <button style={{ padding: '5px 10px', borderRadius: '6px', background: `${activeSection_.color}10`, border: `1px solid ${activeSection_.color}25`, color: activeSection_.color, fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}>
                  {isEN ? 'Save' : 'Sauv.'}
                </button>
              </div>
            </div>

            {renderContent()}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 20px', borderTop: `1px solid ${border}`, background: isDark ? '#070c17' : '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ color: textSecondary, fontSize: '10px' }}>
            KRONOS v4.2.1 · {isEN ? 'Last sync: 09:47 today' : 'Dernière sync : 09h47 aujourd\'hui'}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={onClose} style={{ padding: '7px 16px', borderRadius: '7px', background: 'rgba(255,255,255,0.05)', border: `1px solid ${border}`, color: textSecondary, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
              {isEN ? 'Close' : 'Fermer'}
            </button>
            <button style={{ padding: '7px 16px', borderRadius: '7px', background: '#00e5ff', border: 'none', color: '#050810', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
              {isEN ? 'Apply Changes' : 'Appliquer'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
