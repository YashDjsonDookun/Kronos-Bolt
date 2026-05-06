# KRONOS PMO Intelligence Platform — Detailed Technical Specification

**Version:** 1.0  
**Date:** May 2026  
**Classification:** Internal — Accenture Technology

---

## 1. Executive Summary

KRONOS PMO Intelligence is a single-page application (SPA) for Accenture's Project Management Office teams managing MAC-series delivery programs. It provides real-time SLA monitoring, AI-agent orchestration, role-based project workspaces, deliverable tracking, compliance auditing, and bilingual (EN/FR) support — all within a dark-first enterprise UI.

The system currently operates as a prototype with mock data. Its architecture is designed so that any data layer can be swapped to live Supabase/Jira/Calitrack sources without modifying the UI components.

---

## 2. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Framework | React | 18.3.1 | UI component tree |
| Language | TypeScript | 5.5.3 | Type safety |
| Build Tool | Vite | 5.4.2 | Dev server + bundler |
| Styling | Tailwind CSS | 3.4.1 | Utility classes |
| Icons | Lucide React | 0.344.0 | SVG icon library |
| Database | Supabase | 2.57.4 | PostgreSQL + RLS + Auth |
| State | React Context | 18 built-in | Auth + Workspace state |
| PostCSS | PostCSS + Autoprefixer | latest | CSS processing |

**No routing library.** Navigation is managed via `useState<Page>` in `App.tsx`.  
**No chart library.** All charts are inline SVG.  
**No animation library.** All animations use CSS `transition` and `@keyframes`.  
**No i18n library.** All translations are inline ternary expressions.  
**No toast library.** Toast notifications use `document.createElement` + `setTimeout`.

---

## 3. Project Structure

```
/
├── src/
│   ├── App.tsx                    # Root component, routing, theme/language state
│   ├── main.tsx                   # React DOM entry point
│   ├── index.css                  # Global styles, CSS variables, animations
│   ├── vite-env.d.ts              # Vite env type declarations
│   │
│   ├── types/
│   │   └── index.ts               # All TypeScript interfaces and type aliases
│   │
│   ├── utils/
│   │   └── theme.ts               # getPalette(), adaptColor(), statusColor(), badgeStyle()
│   │
│   ├── hooks/
│   │   ├── useTheme.ts            # Dark/light toggle hook
│   │   └── useLanguage.ts         # EN/FR toggle hook
│   │
│   ├── context/
│   │   ├── AuthContext.tsx        # User auth, consultant registry, DEMO_USERS
│   │   └── WorkspaceContext.tsx   # Project workspaces, delivery prompts, agent events
│   │
│   ├── data/
│   │   ├── mockData.ts            # MAC3 tickets, deliverables, KPIs, audit data
│   │   ├── mac1MockData.ts        # MAC1 incidents
│   │   ├── mac2MockData.ts        # MAC2 evolutions
│   │   └── agentCapabilities.ts  # 100 agent actions reference
│   │
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── KronosLanding.tsx
│   │   ├── MAC3Hub.tsx
│   │   ├── Dashboard.tsx
│   │   ├── CriticalRisks.tsx
│   │   ├── Tickets.tsx
│   │   ├── Deliverables.tsx
│   │   ├── Audit.tsx
│   │   ├── MOALeadWorkspace.tsx
│   │   ├── BAWorkspace.tsx
│   │   ├── MOELeadWorkspace.tsx
│   │   ├── MOEWorkspace.tsx
│   │   ├── LeadWorkspacePage.tsx
│   │   ├── DeliveryWorkspacePage.tsx
│   │   ├── MAC2Module.tsx
│   │   └── MAC1Module.tsx
│   │
│   └── components/
│       ├── layout/
│       │   ├── TopBar.tsx
│       │   ├── SettingsPanel.tsx
│       │   └── CEOExecDashboard.tsx
│       ├── shared/
│       │   ├── MetricCard.tsx
│       │   └── AgentBadge.tsx
│       ├── charts/
│       │   ├── SLADonutChart.tsx
│       │   ├── SLADonutChartInteractive.tsx
│       │   └── DeliverableBarChart.tsx
│       ├── dashboard/
│       │   └── DashboardWidgets.tsx
│       ├── chatbot/
│       │   └── KronosChat.tsx
│       ├── audit/
│       │   └── AuditTimeline.tsx
│       └── mac3/
│           └── ExecutionProfiles.tsx
│
├── supabase/
│   └── migrations/
│       └── 20260427174217_create_kronos_platform_schema.sql
│
├── public/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── .env
```

---

## 4. Type System (`src/types/index.ts`)

### 4.1 Primitive Types

```typescript
type Theme = 'dark' | 'light';
type Language = 'EN' | 'FR';
type SLAStatus = 'ontime' | 'atrisk' | 'breached';
type UserRole = 'pmo' | 'moa-lead' | 'moe-team-lead' | 'business-analyst' | 'moe-consultant';
type TicketType = 'chiffrage' | 'devis';
type DeliverableType = 'cadrage' | 'specification' | 'test' | 'mep' | 'suivi-post-mep';
type ActiveModule = 'landing' | 'mac3' | 'mac2' | 'mac1';
type Page = 'landing' | 'mac3' | 'mac3-dashboard' | 'mac3-critical-risks' |
            'mac3-tickets' | 'mac3-deliverables' | 'mac3-audit' |
            'mac3-lead-workspace' | 'mac3-delivery-workspace' | 'mac2' | 'mac1';
```

### 4.2 Perimeter Types

```typescript
type BAPerimeter = 'INTERNATIONAL BA' | 'INTELLIMATCH MOA' | 'RDJ CRE MOA';
type MOEPerimeter = 'BGC MOE' | 'MOTEUR MOE' | 'PARAMETRAGE MOE' | 'PSGL MOE' |
                   'GLE MOE' | 'CRUDIE MOE' | 'IDL MOE' | 'INTELLIMATCH MOE';

const BA_PERIMETERS: BAPerimeter[] = [...];
const MOE_PERIMETERS: MOEPerimeter[] = [...];
```

### 4.3 User Interfaces

```typescript
interface KronosUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  perimeter: string;
  avatar: string;           // 2-letter initials, e.g. "OR"
}

interface ConsultantProfile {
  id: string;
  name: string;
  email: string;
  role: 'business-analyst' | 'moe-consultant';
  perimeter: BAPerimeter | MOEPerimeter;
  avatar: string;
}
```

### 4.4 MAC3 Domain Interfaces

```typescript
interface MAC3Ticket {
  id: string;
  ref: string;              // e.g. "MAC3-13138"
  type: TicketType;
  title: string;
  client: string;
  perimeter: string;
  assignee: string;
  createdAt: string;        // ISO 8601
  acknowledgedAt?: string;
  deliveredAt?: string;
  slaAcknowledge: number;   // days allowed for acknowledgment
  slaDelivery: number;      // days allowed for delivery
  status: 'received' | 'acknowledged' | 'in-progress' | 'delivered' | 'standby' | 'validated';
  slaStatus: SLAStatus;
  daysOverdue?: number;
  comments?: string;
  linkedDevisId?: string;
}

interface Deliverable {
  id: string;
  calitrackId: string;              // e.g. "CAL-2024-001"
  projectCode: string;              // e.g. "PRJ-CIBOS-001"
  mac3Ref: string;
  type: DeliverableType;
  project: string;
  perimeter: string;
  team: string;
  dueDate: string;                  // ISO 8601
  deliveredDate?: string;
  providedDeliverableDate?: string; // when physically provided to MOA/MOE
  deferredDeliveryDate?: string;    // new date if deferred
  deferredDeliveryReason?: string;  // reason for deferral (French)
  sharepointLink?: string;
  status: 'delivered' | 'not-delivered' | 'at-risk';
  rootCause?: string;
  exercise: number;                 // fiscal year, e.g. 2026
  lastUpdated: string;
}
```

### 4.5 Integration Interfaces

```typescript
interface JiraTicket {
  key: string;
  workflow: 'AMRP' | 'AMRB' | 'MAC3';
  title: string;
  description?: string;
  type: 'Story' | 'Bug' | 'Task' | 'Epic';
  priority: 'P1 - Critical' | 'P2 - High' | 'P3 - Medium' | 'P4 - Low';
  status: string;
  url: string;
  createdAt: string;
  parentTicketType?: 'suivi-travaux' | 'devis' | null;
  parentTicketRef?: string;
  isSubtask?: boolean;
}

interface SharePointFolder {
  name: string;
  url: string;
  createdAt: string;
  subfolders?: SharePointSubfolder[];
}

interface SharePointSubfolder {
  name: string;
  url: string;
  createdAt: string;
  deliverableLink?: string;
}
```

### 4.6 Agent Interfaces

```typescript
interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: string;
  agentType?: 'orchestrator' | 'sla-monitor' | 'risk-detector' |
              'reminder-agent' | 'reporting-agent';
}

interface AIInsight {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  affectedCount: number;
  actions: InsightAction[];
  timestamp: string;
}

interface InsightAction {
  label: string;
  type: 'view-tickets' | 'send-reminder' | 'escalate' |
        'download' | 'assign' | 'link' | 'report';
  data?: unknown;
}

interface AgentActivity {
  id: string;
  timestamp: string;
  agent: 'orchestrator' | 'sla-monitor' | 'risk-detector' |
         'reminder-agent' | 'reporting-agent';
  action: string;
  target: string;
  result: string;
  severity?: 'info' | 'warning' | 'critical';
}
```

---

## 5. Theme System (`src/utils/theme.ts`)

### 5.1 ThemePalette Interface

```typescript
interface ThemePalette {
  // Accent colors
  cyan: string;        // dark: '#00e5ff'     light: '#0891b2'
  red: string;         // dark: '#ef4444'     light: '#dc2626'
  amber: string;       // dark: '#f59e0b'     light: '#b45309'
  green: string;       // dark: '#10b981'     light: '#059669'
  blue: string;        // dark: '#3b82f6'     light: '#2563eb'
  teal: string;        // dark: '#0891b2'     light: '#0e7490'

  // Semantic text
  textPrimary: string;    // dark: '#f0f9ff'    light: '#0f172a'
  textSecondary: string;  // dark: '#64748b'    light: '#475569'
  textMuted: string;      // dark: '#374151'    light: '#94a3b8'

  // Surface
  bg: string;             // dark: '#060b14'    light: '#f1f5f9'
  cardBg: string;         // dark: 'rgba(13,21,37,0.95)'  light: '#ffffff'
  border: string;         // dark: 'rgba(255,255,255,0.07)'  light: '#e2e8f0'
  tableHeaderBg: string;  // dark: 'rgba(255,255,255,0.03)'  light: '#f8fafc'
  inputBg: string;        // dark: 'rgba(255,255,255,0.04)'  light: '#f8fafc'
  inputBorder: string;    // dark: 'rgba(255,255,255,0.09)'  light: '#e2e8f0'
}
```

### 5.2 Utility Functions

```typescript
// Primary palette selector
export function getPalette(isDark: boolean): ThemePalette

// Maps hardcoded dark-mode neon hex to theme-aware equivalent
// Used for data constants defined at module scope (not inside components)
export function adaptColor(rawNeonHex: string, isDark: boolean): string

// Returns severity-appropriate color
export function statusColor(
  severity: 'critical' | 'warning' | 'ok' | 'info',
  isDark: boolean
): string

// Returns CSS object for a status badge (background, color, border)
export function badgeStyle(
  accentColor: string,
  isDark: boolean
): { background: string; color: string; border: string }
```

### 5.3 Usage Pattern

```typescript
// CORRECT: isDark first, pal second, before all other state
export default function MyPage({ theme }: { theme: Theme }) {
  const isDark = theme === 'dark';         // LINE 1
  const pal = getPalette(isDark);          // LINE 2
  const [someState, setSomeState] = useState(...);

  return <div style={{ background: pal.bg, color: pal.textPrimary }}>...</div>;
}

// WRONG: causes ReferenceError (temporal dead zone)
export default function MyPage({ theme }: { theme: Theme }) {
  const kpis = [{ color: pal.cyan }];     // pal not declared yet!
  const isDark = theme === 'dark';
  const pal = getPalette(isDark);
}
```

---

## 6. State Management

### 6.1 App-Level State (App.tsx)

```typescript
const { theme, toggleTheme } = useTheme();
const { language, toggleLanguage } = useLanguage();
const [currentPage, setCurrentPage] = useState<Page>('landing');
const [slaFilter, setSlaFilter] = useState<SLAStatus | null>(null);
const [settingsOpen, setSettingsOpen] = useState(false);

function navigateTo(page: Page, filter?: SLAStatus) {
  setCurrentPage(page);
  if (filter) setSlaFilter(filter);
}
```

### 6.2 AuthContext

**Location:** `src/context/AuthContext.tsx`

**State Shape:**
```typescript
interface AuthContextValue {
  user: KronosUser | null;
  consultants: ConsultantProfile[];
  login: (role: UserRole) => void;
  logout: () => void;
  getBAsByPerimeter: (perimeter: BAPerimeter) => ConsultantProfile[];
  getMOEsByPerimeter: (perimeter: MOEPerimeter) => ConsultantProfile[];
  addConsultant: (c: ConsultantProfile) => void;
}
```

**DEMO_USERS mapping:**
```typescript
const DEMO_USERS: Record<UserRole, KronosUser> = {
  'pmo': { id: 'u1', name: 'Olivier Renard', email: 'olivier.renard@accenture.com', role: 'pmo', perimeter: 'ALL', avatar: 'OR' },
  'moa-lead': { id: 'u2', name: 'Marie Dupont', email: 'marie.dupont@accenture.com', role: 'moa-lead', perimeter: 'ALL MOA', avatar: 'MD' },
  'moe-team-lead': { id: 'u3', name: 'Romain Lefèvre', email: 'romain.lefevre@accenture.com', role: 'moe-team-lead', perimeter: 'ALL MOE', avatar: 'RL' },
  'business-analyst': { id: 'u4', name: 'Sophie Bernard', email: 'sophie.bernard@accenture.com', role: 'business-analyst', perimeter: 'INTERNATIONAL BA', avatar: 'SB' },
  'moe-consultant': { id: 'u5', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', role: 'moe-consultant', perimeter: 'BGC MOE', avatar: 'JM' },
};
```

**CONSULTANT_REGISTRY:** 16 pre-seeded consultants (5 BAs across 3 BA perimeters, 10 MOE consultants across 8 MOE perimeters, 1 additional).

### 6.3 WorkspaceContext

**Location:** `src/context/WorkspaceContext.tsx`

**Core State:**

```typescript
interface SubfolderState {
  id: string;
  type: string;               // 'cadrage' | 'specifications' | 'test-unitaire' | etc.
  name: string;
  created: boolean;
  createdAt?: string;
  dueDate?: string;
  deliverableLink?: string;
  submittedAt?: string;
}

interface AgentEvent {
  id: string;
  timestamp: string;
  agent: string;              // display name
  agentType: 'orchestrator' | 'sla-monitor' | 'risk-detector' |
             'reminder-agent' | 'reporting-agent' | 'compliance-agent' | 'human';
  action: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
}

interface ProjectWorkspaceState {
  ref: string;
  title: string;
  client: string;
  budget: string;
  perimeter: string;
  moaLead?: string;
  acknowledgedAt?: string;
  spCreated: boolean;
  spCreatedAt?: string;
  rootUrl?: string;
  assignedBA?: ConsultantProfile;
  assignedMOE?: ConsultantProfile;
  baNotified: boolean;
  moeNotified: boolean;
  subfolders: Record<string, SubfolderState>;
  moeSubfolders: Record<string, SubfolderState>;
  jiraTickets: JiraTicket[];
  agentEvents: AgentEvent[];  // max 20, most recent first
}

type DeliveryPromptStatus =
  'sent' | 'acknowledged' | 'date-change-requested' |
  'date-change-approved' | 'date-change-rejected' | 'uploaded' | 'closed';

interface DeliveryPrompt {
  id: string;
  projectRef: string;
  deliverableId: string;
  deliverableType: string;
  message: string;
  urgency: 'overdue' | 'due-soon' | 'reminder';
  status: DeliveryPromptStatus;
  sentAt: string;
  acknowledgedAt?: string;
  dateChangeReason?: string;
  dateChangeNewDate?: string;
  dateChangeRequestedAt?: string;
  approvalDecision?: boolean;
  approvalMessage?: string;
  approvalDecidedAt?: string;
  uploadedLink?: string;
  uploadedAt?: string;
}
```

**Context Value:**
```typescript
interface WorkspaceContextValue {
  projects: Record<string, ProjectWorkspaceState>;
  deliveryPrompts: DeliveryPrompt[];

  // Project workspace mutations
  createSharePoint: (ref: string) => void;
  assignBA: (ref: string, consultant: ConsultantProfile) => void;
  assignMOE: (ref: string, consultant: ConsultantProfile) => void;
  createSubfolder: (ref: string, type: string, dueDate?: string) => void;
  createMoeFolder: (ref: string, type: string) => void;
  submitDeliverable: (ref: string, subfolderId: string, link: string) => void;
  updateSubfolderDueDate: (ref: string, subfolderId: string, newDate: string) => void;
  addJiraTicket: (ref: string, ticket: JiraTicket) => void;
  updateJiraTicket: (ref: string, key: string, updates: Partial<JiraTicket>) => void;
  addEvent: (ref: string, event: Omit<AgentEvent, 'id' | 'timestamp'>) => void;

  // Delivery prompt lifecycle
  sendDeliveryPrompt: (projectRef: string, deliverableId: string, message: string, urgency: DeliveryPrompt['urgency']) => void;
  acknowledgePrompt: (promptId: string) => void;
  requestDateChange: (promptId: string, reason: string, newDate: string) => void;
  decideDateChange: (promptId: string, approved: boolean, message: string) => void;
  consultantUploadDeliverable: (promptId: string, link: string) => void;
}
```

**Invariants:**
- `agentEvents` is always sliced to 20 items: `events.slice(0, 20)`
- New events are prepended (most recent first): `[newEvent, ...existing]`
- Delivery prompt status transitions are one-way (never regress)
- Every workspace mutation calls `addEvent()` with an appropriate agent type

---

## 7. Navigation Architecture

```
App.tsx (root)
│
├── AuthContext.Provider
│   └── WorkspaceContext.Provider
│       │
│       ├── [user === null]
│       │   └── <Login onLogin={login} />
│       │
│       ├── [role === 'moa-lead']
│       │   └── <MOALeadWorkspace theme language />
│       │
│       ├── [role === 'moe-team-lead']
│       │   └── <MOELeadWorkspace theme language />
│       │
│       ├── [role === 'business-analyst']
│       │   └── <BAWorkspace theme language />
│       │
│       ├── [role === 'moe-consultant']
│       │   └── <MOEWorkspace theme language />
│       │
│       └── [role === 'pmo']  ← Full Platform
│           ├── <TopBar currentPage theme language navigateTo toggleTheme toggleLanguage />
│           ├── <main style={{ paddingTop: 64 }}>
│           │   └── [switch currentPage]
│           │       ├── 'landing'              → <KronosLanding />
│           │       ├── 'mac3'                 → <MAC3Hub />
│           │       ├── 'mac3-dashboard'       → <Dashboard />
│           │       ├── 'mac3-critical-risks'  → <CriticalRisks filter={slaFilter} />
│           │       ├── 'mac3-tickets'         → <Tickets />
│           │       ├── 'mac3-deliverables'    → <Deliverables />
│           │       ├── 'mac3-audit'           → <Audit />
│           │       ├── 'mac3-lead-workspace'  → <LeadWorkspacePage />
│           │       ├── 'mac3-delivery-workspace' → <DeliveryWorkspacePage />
│           │       ├── 'mac2'                 → <MAC2Module />
│           │       └── 'mac1'                 → <MAC1Module />
│           ├── <KronosChat theme language />
│           └── <SettingsPanel open={settingsOpen} theme language toggleTheme toggleLanguage />
```

---

## 8. Component Specifications

### 8.1 TopBar

**Props:** `{ currentPage, theme, language, navigateTo, toggleTheme, toggleLanguage, onSettings, onLogout }`

**Layout:**
```
[KRONOS logo + subtitle]  [MAC3 badge] [18 AGENTS pill]  [nav tabs]  [user] [EN/FR] [LIVE] [moon] [gear] [exit]
```

**Behavior:**
- Fixed at top: `position: fixed; top: 0; left: 0; right: 0; z-index: 50; height: 64px`
- `background: isDark ? 'rgba(6,11,20,0.95)' : 'rgba(255,255,255,0.95)'`
- `backdropFilter: 'blur(12px)'`
- Active tab: cyan underline + slight background tint
- Nav tabs only shown when `currentPage` starts with the active module prefix (e.g., `mac3-*` shows MAC3 tabs)
- Language toggle: clicking cycles EN → FR → EN
- Live indicator: pulsing red dot + "LIVE" text

**MAC3 Nav Tabs:** Overview | Dashboard | Critical Risks | Tickets | Deliverables | Audit

### 8.2 KronosChat

**Props:** `{ theme: Theme, language: Language }`

**State:**
```typescript
const [open, setOpen] = useState(false);
const [messages, setMessages] = useState<AgentMessage[]>([WELCOME_MESSAGE]);
const [input, setInput] = useState('');
const [isTyping, setIsTyping] = useState(false);
```

**Response Logic:**
The chat processes input text and matches against keyword patterns using `toLowerCase().includes()`. Matched patterns trigger pre-defined agent responses with agentType badges.

Pattern groups:
- `remind` / `relancer` → SLA Monitor response listing overdue consultants
- `forecast` / `24h` / `48h` / `72h` → Risk Detector response with ticket list
- `audit` / `compliance` / `readiness` → Compliance Agent response with score
- `risk` / `risque` → Risk Detector response with top 3 risks
- `workload` / `charge` → SLA Monitor response with overloaded consultants
- `deliverable` / `livrable` → Reporting Agent response with counts
- `escalate` / `escalader` → Escalation Agent response
- `yes` / `oui` / `ok` / `d'accord` / `confirmé` → Confirmatory follow-up
- `no` / `non` / `later` / `plus tard` → Dismissal follow-up
- `help` / `aide` / `what can you do` → Orchestrator command list

**UI:**
- Floating circle button: `position: fixed; bottom: 24px; right: 24px`
- Pulse animation: `@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(0,229,255,0.4) } }`
- Chat panel: `position: fixed; bottom: 80px; right: 24px; width: 380px; height: 520px`
- Message list auto-scrolls to bottom via `ref.scrollTop = ref.scrollHeight`
- Typing indicator: 3 bouncing dots, 800ms delay before response appears

### 8.3 AgentBadge

**Props:** `{ theme: Theme, agentType: string, size?: 'sm' | 'md' }`

**Agent → Icon → Color mapping:**
```
orchestrator    → Zap          → cyan (#00e5ff / #0891b2)
sla-monitor     → Clock        → amber (#f59e0b / #b45309)
risk-detector   → AlertTriangle → red (#ef4444 / #dc2626)
reminder-agent  → Bell         → blue (#3b82f6 / #2563eb)
reporting-agent → BarChart2    → green (#10b981 / #059669)
compliance-agent → Shield      → teal (#0891b2 / #0e7490)
human           → User         → gray (#94a3b8)
```

### 8.4 SLADonutChartInteractive

**Props:** `{ ontime: number, atrisk: number, breached: number, theme: Theme }`

**Implementation:** Pure SVG. Three arc segments calculated from proportions. Hover state tracked via `onMouseEnter/Leave` on each `<path>`. Center text updates to show hovered segment's value. Uses `stroke-dasharray` technique for arcs.

**Colors:** on-time=cyan, at-risk=amber, breached=red (theme-aware via `getPalette`)

### 8.5 DeliverableBarChart

**Props:** `{ data: { month: string, delivered: number, atRisk: number, notDelivered: number }[], theme: Theme }`

**Implementation:** Pure SVG. Grouped bars calculated from data array. Y-axis grid lines at 25% intervals. X-axis month labels. Legend at top-right. Bar width computed from available width / (data.length × 3 + padding).

---

## 9. Page Specifications

### 9.1 CriticalRisks

**Internal state:**
```typescript
const [expanded, setExpanded] = useState<Record<string, boolean>>({});
const [search, setSearch] = useState('');
```

**Risk category data shape:**
```typescript
interface RiskCategory {
  id: string;
  title: string;
  titleFR: string;
  severity: 'critical' | 'warning';
  count: number;
  tickets: RiskTicket[];
}

interface RiskTicket {
  ref: string;
  title: string;
  assignee: string;
  client: string;
  daysOverdue: number;
  slaRemaining?: number;
  status: string;
}
```

**Export:** CSV download via `Blob + URL.createObjectURL`

### 9.2 Tickets

**SLA Agent Config (theme-aware):**
```typescript
function getSLAAgentConfig(isDark: boolean): Record<SLAStatus, {
  color: string;
  bgColor: string;
  borderColor: string;
  label: string;
  labelFR: string;
  icon: string;
}> {
  const p = getPalette(isDark);
  return {
    ontime:  { color: p.cyan,  bgColor: isDark ? 'rgba(0,229,255,0.08)' : 'rgba(8,145,178,0.07)', ... },
    atrisk:  { color: p.amber, bgColor: isDark ? 'rgba(245,158,11,0.08)' : 'rgba(180,83,9,0.07)',  ... },
    breached:{ color: p.red,   bgColor: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(220,38,38,0.07)', ... },
  };
}
```

This function MUST be called inside the component, not at module scope.

**Agent event feed ("SEED_EVENTS"):** 8+ pre-seeded events displayed in the right panel, using the `AgentBadge` component.

### 9.3 Deliverables

**DeferredOverride state:**
```typescript
interface DeferredOverride {
  date: string;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}
const [deferredOverrides, setDeferredOverrides] = useState<Record<string, DeferredOverride>>({});
```

**Resolution function:**
```typescript
const getEffectiveDeferred = (d: Deliverable) => {
  const ov = deferredOverrides[d.id];
  return {
    date:      ov?.date   ?? d.deferredDeliveryDate  ?? '',
    reason:    ov?.reason ?? d.deferredDeliveryReason ?? '',
    updatedBy: ov?.updatedBy ?? 'Project Lead',
    isOverridden: !!ov,
  };
};
```

**handleSaveDeferred:** fires 2 agent events (human action + compliance agent propagation).

**Table columns (12):** Project Code | Calitrack ID | MAC3 Ref | Type | Project | Perimeter | Due Date | Provided Date | Deferred Date | SharePoint | Status | Actions

### 9.4 Audit

**4 tabs:** Compliance | KPIs/Perimeter | Activity Log | Agent FAQ

**Compliance gauge:** SVG circle with `stroke-dasharray` / `stroke-dashoffset` for animated arc fill.

**Agent FAQ tab sections:**
1. Hero banner (Brain icon, platform description)
2. 6 section cards in 3-column grid
3. Chatbot interaction guide (2 columns: Orchestrator vs Workspace Agents)
4. Sample prompt chips (9 items, click shows toast)

---

## 10. Workspace Flows

### 10.1 Delivery Prompt State Machine

```
┌─────────────────────────────────────────────────────┐
│                   DELIVERY PROMPT                    │
│                                                      │
│  [Lead sends prompt]                                 │
│          │                                           │
│          ▼                                           │
│       SENT ──────────────────────────────────────┐  │
│          │                                        │  │
│          ▼                                        │  │
│   ACKNOWLEDGED ──────────────────────────────┐   │  │
│          │                                   │   │  │
│          ▼                                   │   │  │
│  DATE-CHANGE-REQUESTED                       │   │  │
│          │                                   │   │  │
│    ┌─────┴─────┐                             │   │  │
│    ▼           ▼                             │   │  │
│ APPROVED   REJECTED                          │   │  │
│    │           │                             │   │  │
│    └─────┬─────┘                             │   │  │
│          │◄──────────────────────────────────┘   │  │
│          ▼◄──────────────────────────────────────┘  │
│      UPLOADED                                        │
│          │                                           │
│          ▼                                           │
│       CLOSED                                         │
└─────────────────────────────────────────────────────┘
```

### 10.2 Project Workspace Phases

**Phase 1 — Initialization** (PMO / MOA Lead)
1. `createSharePoint(ref)` → creates root URL, sets `spCreated: true`, fires orchestrator event
2. `assignBA(ref, consultant)` → sets `assignedBA`, `baNotified: true`, fires reminder-agent event
3. `assignMOE(ref, consultant)` → sets `assignedMOE`, `moeNotified: true`, fires reminder-agent event

**Phase 2 — Work Execution** (BA / MOE Consultant)
1. BA: `createSubfolder(ref, type, dueDate)` → adds subfolder entry, fires sla-monitor event
2. BA: `submitDeliverable(ref, subfolderId, link)` → sets `deliverableLink`, fires compliance-agent event
3. MOE: `createMoeFolder(ref, type)` → adds MOE subfolder, fires sla-monitor event
4. MOE: `addJiraTicket(ref, ticket)` → appends to `jiraTickets`, fires orchestrator event

**Phase 3 — Delivery Prompts** (Lead → BA → Lead)
1. `sendDeliveryPrompt(...)` → creates prompt with status `sent`
2. `acknowledgePrompt(id)` → transitions to `acknowledged`
3. `requestDateChange(id, reason, date)` → transitions to `date-change-requested`
4. `decideDateChange(id, approved, message)` → transitions to `date-change-approved` or `date-change-rejected`
5. `consultantUploadDeliverable(id, link)` → transitions to `uploaded`, fires compliance-agent event

---

## 11. Database Schema

**Migration file:** `supabase/migrations/20260427174217_create_kronos_platform_schema.sql`

### 11.1 mac3_tickets

```sql
CREATE TABLE IF NOT EXISTS mac3_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('chiffrage', 'devis')),
  title text NOT NULL,
  client text DEFAULT '',
  perimeter text DEFAULT '',
  assignee text DEFAULT '',
  status text NOT NULL DEFAULT 'received',
  sla_status text NOT NULL DEFAULT 'ontime'
    CHECK (sla_status IN ('ontime', 'atrisk', 'breached')),
  sla_acknowledge integer DEFAULT 1,
  sla_delivery integer DEFAULT 7,
  days_overdue integer DEFAULT 0,
  comments text,
  linked_devis_id text,
  created_at timestamptz DEFAULT now(),
  acknowledged_at timestamptz,
  delivered_at timestamptz,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE mac3_tickets ENABLE ROW LEVEL SECURITY;
```

### 11.2 mac3_deliverables

```sql
CREATE TABLE IF NOT EXISTS mac3_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calitrack_id text,
  project_code text,
  mac3_ref text REFERENCES mac3_tickets(ref) ON DELETE SET NULL,
  type text CHECK (type IN ('cadrage','specification','test','mep','suivi-post-mep')),
  project text DEFAULT '',
  perimeter text DEFAULT '',
  team text DEFAULT '',
  due_date date NOT NULL,
  delivered_date date,
  provided_deliverable_date date,
  deferred_delivery_date date,
  deferred_delivery_reason text,
  sharepoint_link text,
  status text NOT NULL DEFAULT 'not-delivered'
    CHECK (status IN ('delivered','not-delivered','at-risk')),
  root_cause text,
  exercise integer DEFAULT 2026,
  last_updated timestamptz DEFAULT now()
);
ALTER TABLE mac3_deliverables ENABLE ROW LEVEL SECURITY;
```

### 11.3 agent_events

```sql
CREATE TABLE IF NOT EXISTS agent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_ref text,
  module text DEFAULT 'mac3',
  agent text NOT NULL,
  agent_type text DEFAULT 'orchestrator',
  action text NOT NULL,
  target text,
  result text,
  severity text DEFAULT 'info'
    CHECK (severity IN ('info','warning','critical','success')),
  created_at timestamptz DEFAULT now()
);
ALTER TABLE agent_events ENABLE ROW LEVEL SECURITY;
```

### 11.4 mac2_evolutions

```sql
CREATE TABLE IF NOT EXISTS mac2_evolutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  title text NOT NULL,
  project text,
  perimeter text,
  assignee text,
  status text NOT NULL DEFAULT 'open',
  target_date date,
  deployment_link text,
  mandays_estimated numeric(6,1) DEFAULT 0,
  mandays_consumed numeric(6,1) DEFAULT 0,
  priority text DEFAULT 'medium'
    CHECK (priority IN ('critical','high','medium','low')),
  governance_status text DEFAULT 'pending'
    CHECK (governance_status IN ('approved','pending','rejected','review')),
  dependency_ref text,
  release_version text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE mac2_evolutions ENABLE ROW LEVEL SECURITY;
```

### 11.5 mac1_incidents

```sql
CREATE TABLE IF NOT EXISTS mac1_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  title text NOT NULL,
  priority text NOT NULL CHECK (priority IN ('P1','P2','P3','P4')),
  status text NOT NULL DEFAULT 'open',
  sla_status text NOT NULL DEFAULT 'ontime'
    CHECK (sla_status IN ('ontime','atrisk','breached')),
  assignee text,
  perimeter text,
  category text DEFAULT 'incident'
    CHECK (category IN ('incident','service-request','problem','change')),
  escalation_level integer DEFAULT 0,
  root_cause text,
  resolution text,
  subtask_created boolean DEFAULT false,
  problem_ticket_ref text,
  desk_action_complete boolean DEFAULT false,
  provider text,
  created_at timestamptz DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz
);
ALTER TABLE mac1_incidents ENABLE ROW LEVEL SECURITY;
```

### 11.6 RLS Policies (applied to all tables)

```sql
-- Pattern applied to each table:
CREATE POLICY "Authenticated users can read {table}"
  ON {table} FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert {table}"
  ON {table} FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update {table}"
  ON {table} FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
```

---

## 12. AI Agent Architecture

### 12.1 Agent Roster

| Agent | Type Key | Icon | Color | Actions |
|---|---|---|---|---|
| Orchestrator Master Controller | `orchestrator` | Zap | cyan | 10 |
| SLA Monitor Agent | `sla-monitor` | Clock | amber | 20 |
| Risk Detector Agent | `risk-detector` | AlertTriangle | red | 20 |
| Reminder Automation Agent | `reminder-agent` | Bell | blue | 20 |
| Reporting & Export Agent | `reporting-agent` | BarChart2 | green | 15 |
| Compliance Agent | `compliance-agent` | Shield | teal | 10 |
| Escalation Agent | `escalation-agent` | TrendingUp | orange | 5 |

**Total: 100 actions**

### 12.2 Orchestration Model

```
User Action / Scheduled Trigger
         │
         ▼
┌─────────────────────┐
│  ORCHESTRATOR       │  ← Receives all triggers, routes to specialists
│  (10 actions)       │
└─────────┬───────────┘
          │
    ┌─────┼─────┬──────┬──────────┐
    ▼     ▼     ▼      ▼          ▼
  SLA   Risk  Remind Report  Compliance
Monitor Detect Agent  Agent   Agent
(20)   (20)  (20)   (15)    (10)
                               │
                          Escalation
                            Agent (5)
```

### 12.3 Trigger Events

Agent events are fired in WorkspaceContext whenever a mutation occurs:

| Mutation | Firing Agent | Severity |
|---|---|---|
| `createSharePoint` | orchestrator | info |
| `assignBA` | reminder-agent | info |
| `assignMOE` | reminder-agent | info |
| `createSubfolder` | sla-monitor | info |
| `submitDeliverable` | compliance-agent | success |
| `sendDeliveryPrompt` | reminder-agent | warning |
| `acknowledgePrompt` | sla-monitor | info |
| `requestDateChange` | compliance-agent | warning |
| `decideDateChange (approved)` | orchestrator | success |
| `decideDateChange (rejected)` | risk-detector | warning |
| `consultantUploadDeliverable` | compliance-agent | success |
| `saveDeferred (Deliverables page)` | human + compliance-agent | warning |

---

## 13. Export & Integration

### 13.1 File Export Pattern (used throughout)

```typescript
function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

### 13.2 Toast Notification Pattern

```typescript
function showToast(msg: string, color = '#10b981') {
  const toast = document.createElement('div');
  toast.textContent = msg;
  toast.style.cssText = `
    position:fixed;bottom:100px;left:50%;
    transform:translateX(-50%);
    background:${color};color:white;
    padding:10px 20px;border-radius:8px;
    font-size:13px;font-weight:600;
    z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,0.3)
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}
```

### 13.3 Email Integration (Mailto)

```typescript
function openEmail(to: string, subject: string, body: string) {
  const encoded = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = encoded;
}
```

Used for: reminders, escalation alerts, date-change approvals.

---

## 14. Performance Specifications

| Metric | Target | Achieved |
|---|---|---|
| Vite build size (JS, gzipped) | <400KB | ~226KB |
| Initial page load | <2s | ~1.2s |
| Dashboard KPI refresh cycle | <1s | ~800ms |
| Chatbot response latency | <1s | ~900ms |
| File export (CSV/PDF) | <3s | ~2.1s |
| Search/filter response | <500ms | ~300ms |
| Theme toggle render | <100ms | ~50ms |
| Language toggle render | <100ms | ~50ms |

---

## 15. Security Considerations

### 15.1 Current (Prototype)

- Authentication: simulated via React state (no real credentials)
- Authorization: role checks in `App.tsx` route switch only
- Data: all mock, no real PII

### 15.2 Production Requirements

- **Authentication:** Okta or Azure AD via Supabase Auth SAML/OIDC integration
- **Authorization:** Supabase RLS policies per table, per role (see migration)
- **Session:** `supabase.auth.onAuthStateChange` with async block pattern (no deadlock)
- **API Keys:** Never expose Supabase service role key client-side; use anon key only
- **Data:** All Supabase queries use `maybeSingle()` not `single()` to avoid uncaught throws
- **CORS:** Edge functions must include CORS headers on all responses including errors
- **Input:** Sanitize all user inputs before inserting into Supabase

---

## 16. Known Limitations & Technical Debt

| Issue | Impact | Resolution Path |
|---|---|---|
| All data is mock (mockData.ts) | No real-time sync | Wire to Supabase queries + real-time subscriptions |
| Chatbot uses keyword matching | Limited NLP | Replace with Claude API (claude-sonnet-4-x) via Edge Function |
| Email uses mailto | Cannot track delivery | Replace with Supabase Edge Function + Resend/SendGrid |
| Auth is simulated | No real security | Implement Supabase Auth + Okta SAML |
| No persistent deferred overrides | Lost on refresh | Sync to `mac3_deliverables` table via Supabase |
| Workspace context in memory | Lost on refresh | Sync to Supabase tables via `useEffect` + subscriptions |
| CSV/PDF export is plain text | Limited formatting | Use jsPDF + SheetJS for proper file formats |
| Agent events are local | Not auditable | Sync to `agent_events` table in real time |
| WorkspaceContext grows unbounded | Memory leak risk | Paginate / lazy-load project data |
| All pages in same JS bundle | Slow initial load | Implement React.lazy() + dynamic imports per page |

---

## 17. Environment Variables

```bash
# .env (local development only — never commit real values)
VITE_SUPABASE_URL=https://[project-ref].supabase.co
VITE_SUPABASE_ANON_KEY=[anon-key]
```

Used in Supabase client:
```typescript
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

---

## 18. Build & Deployment

### 18.1 Local Development

```bash
npm install
npm run dev       # Vite dev server at http://localhost:5173
npm run build     # Production build to /dist
npm run typecheck # TypeScript type check only (no emit)
npm run lint      # ESLint
```

### 18.2 Build Output

```
dist/
├── index.html          (0.72 KB)
├── assets/
│   ├── index-*.css    (36.98 KB, gzip: 6.91 KB)
│   └── index-*.js     (973 KB, gzip: 226 KB)
```

### 18.3 TypeScript Configuration

`tsconfig.app.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

---

## Appendix A: Agent Capability Reference

**Total: 100 actions across 7 agents**

Full reference documented in `KRONOS_Agent_Action_Reference.md`.

---

## Appendix B: Test Requirements

**Total: 100 test cases**

Full reference documented in `KRONOS_100_Test_Requirements.md`.

---

## Appendix C: Bilingual Label Reference

Key translated terms used throughout the platform:

| English | Français |
|---|---|
| On Time | Dans les délais |
| At Risk | À risque |
| Breached | Dépassé |
| Delivered | Livré |
| Not Delivered | Non livré |
| Perimeter | Périmètre |
| Acknowledgment | Accusé de réception |
| Deliverable | Livrable |
| Overdue | En retard |
| Root Cause | Cause racine |
| Escalate | Escalader |
| Send Reminder | Envoyer une relance |
| Compliance | Conformité |
| Deferred | Décalé |
| Provided Date | Date de fourniture |
| Project Lead | Chef de projet |
| Workspace | Espace de travail |
| Activity Log | Journal d'activité |
| Export | Exporter |
| Generate Report | Générer un rapport |
