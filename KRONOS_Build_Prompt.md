# KRONOS PMO Intelligence Platform — Full Build Prompt

## Project Identity

Build **KRONOS PMO Intelligence** — a production-grade, AI-powered Project Management Office (PMO) platform for Accenture's MAC project delivery operations. The platform must be visually stunning, functionally complete, and ready for live CEO-level demonstration. It runs on React 18 + TypeScript + Vite, styled with Tailwind CSS, uses Lucide React for icons, and Supabase for persistence.

---

## Design Mandate

- The visual language is **dark-first enterprise intelligence** — think Bloomberg Terminal meets Palantir Gotham. Near-black backgrounds (#060b14), cyan neon accents (#00e5ff), with vivid status colors (red, amber, green).
- **Light mode** must be equally polished — white cards, muted mid-tone colors (no harsh neons), readable at all times.
- All text must be **legible on both themes** with sufficient contrast at all times, including during transitions.
- Use an **8px spacing grid** consistently. Typography: 3 weights max (400, 600, 800).
- Every interactive element must have hover states, transitions (150ms), and micro-interactions (glow pulses on live indicators, animated status badges, skeleton states).
- Use `position: fixed` for the TopBar (64px tall). All page content must have `paddingTop: 80px+` to avoid overlap.
- **Never use purple/indigo/violet** unless explicitly instructed. Use cyan, slate, green, amber, and red as the primary palette.
- All stock photos via Pexels URLs only — never download or embed locally.
- NEVER use emojis anywhere in the UI.

---

## Theme System

Create `src/utils/theme.ts` with a `getPalette(isDark: boolean)` function returning a `ThemePalette` object containing:

```typescript
{
  cyan, red, amber, green, blue, teal,
  textPrimary, textSecondary, textMuted,
  bg, cardBg, border,
  tableHeaderBg, inputBg, inputBorder
}
```

Dark palette uses vivid neons (cyan: `#00e5ff`, red: `#ef4444`, amber: `#f59e0b`, green: `#10b981`).  
Light palette uses muted mid-tones (cyan: `#0891b2`, red: `#dc2626`, amber: `#b45309`, green: `#059669`).

All pages must call `getPalette(isDark)` at the top of the component and use `pal.*` variables — never hardcode hex values inline.

For data-constant colors (agent config objects defined at module level), create an `adaptColor(rawNeonHex, isDark)` helper that maps vivid dark-mode colors to their light-mode equivalents.

---

## TypeScript Type System

Define all interfaces in `src/types/index.ts`:

### Navigation & UI
```typescript
type Theme = 'dark' | 'light';
type Language = 'EN' | 'FR';
type Page = 'landing' | 'mac3' | 'mac3-dashboard' | 'mac3-critical-risks' |
            'mac3-tickets' | 'mac3-deliverables' | 'mac3-audit' |
            'mac3-lead-workspace' | 'mac3-delivery-workspace' | 'mac2' | 'mac1';
type ActiveModule = 'landing' | 'mac3' | 'mac2' | 'mac1';
type SLAStatus = 'ontime' | 'atrisk' | 'breached';
```

### Users & Roles
```typescript
type UserRole = 'pmo' | 'moa-lead' | 'moe-team-lead' | 'business-analyst' | 'moe-consultant';
type BAPerimeter = 'INTERNATIONAL BA' | 'INTELLIMATCH MOA' | 'RDJ CRE MOA';
type MOEPerimeter = 'BGC MOE' | 'MOTEUR MOE' | 'PARAMETRAGE MOE' | 'PSGL MOE' |
                   'GLE MOE' | 'CRUDIE MOE' | 'IDL MOE' | 'INTELLIMATCH MOE';
interface KronosUser { id, name, email, role: UserRole, perimeter, avatar }
interface ConsultantProfile { id, name, email, role, perimeter, avatar }
```

### MAC3 Domain
```typescript
type TicketType = 'chiffrage' | 'devis';
type DeliverableType = 'cadrage' | 'specification' | 'test' | 'mep' | 'suivi-post-mep';

interface MAC3Ticket {
  id, ref, type: TicketType, title, client, perimeter, assignee,
  status: 'received' | 'acknowledged' | 'in-progress' | 'delivered' | 'standby' | 'validated',
  slaStatus: SLAStatus, slaAcknowledge: number, slaDelivery: number,
  daysOverdue?, comments?, linkedDevisId?,
  createdAt, acknowledgedAt?, deliveredAt?
}

interface Deliverable {
  id, calitrackId, projectCode, mac3Ref,
  type: DeliverableType, project, perimeter, team,
  dueDate, deliveredDate?, providedDeliverableDate?,
  deferredDeliveryDate?, deferredDeliveryReason?,
  sharepointLink?, status: 'delivered' | 'not-delivered' | 'at-risk',
  rootCause?, exercise: number, lastUpdated
}
```

### Agent Types
```typescript
interface AgentMessage { id, role: 'user' | 'agent', content, timestamp, agentType? }
interface AIInsight { id, severity: 'critical' | 'warning' | 'info', title, description, affectedCount, actions: InsightAction[], timestamp }
interface AgentActivity { id, timestamp, agent, action, target, result, severity? }
```

---

## Context Architecture

### AuthContext (`src/context/AuthContext.tsx`)
- Store `user: KronosUser | null` and `consultants: ConsultantProfile[]`
- Pre-seed a `CONSULTANT_REGISTRY` with 16 consultants across all perimeters
- Pre-seed `DEMO_USERS` for each role:
  - PMO: Olivier Renard
  - MOA Lead: Marie Dupont
  - MOE Team Lead: Romain Lefèvre
  - Business Analyst: Sophie Bernard
  - MOE Consultant: Jean-Pierre Martin
- Expose: `login(role)`, `logout()`, `getBAsByPerimeter(p)`, `getMOEsByPerimeter(p)`, `addConsultant(c)`

### WorkspaceContext (`src/context/WorkspaceContext.tsx`)
This is the most complex context. It must manage:

**Per-project state** (`ProjectWorkspaceState`):
- Basic info: ref, title, client, budget, perimeter, timestamps
- SharePoint: `spCreated: boolean`, `spCreatedAt?`, `rootUrl?`
- Assignments: `assignedBA?`, `assignedMOE?`, `baNotified: boolean`, `moeNotified: boolean`
- Subfolders: `subfolders: Record<id, SubfolderState>` (MOA) and `moeSubfolders` (MOE)
- JIRA: `jiraTickets: JiraTicket[]`
- Events: `agentEvents: AgentEvent[]` — max 20 per project, most recent first

**Delivery Prompts** (`DeliveryPrompt[]`):
- Status lifecycle: `sent → acknowledged → date-change-requested → date-change-approved/rejected → uploaded → closed`
- Fields: projectRef, deliverableId, message, urgency (overdue/due-soon/reminder), timestamps, reason, approvalDecision

**Methods to expose**:
- `createSharePoint(ref)`, `assignBA(ref, consultant)`, `assignMOE(ref, consultant)`
- `createSubfolder(ref, type, dueDate)`, `createMoeFolder(ref, type)`
- `submitDeliverable(ref, subfolderId, link)`, `addJiraTicket(ref, ticket)`, `updateJiraTicket(ref, key, updates)`
- `sendDeliveryPrompt(projectRef, deliverableId, message, urgency)`
- `acknowledgePrompt(promptId)`, `requestDateChange(promptId, reason, newDate)`, `decideDateChange(promptId, approved, message)`
- `consultantUploadDeliverable(promptId, link)`
- `addEvent(ref, event)` — called by all mutations to create an audit trail

Seed 10 initial projects (MAC3-13205 through MAC3-13295) with realistic scenarios showing all possible states. Seed 7 initial delivery prompts showing all lifecycle states.

---

## Hooks

### `src/hooks/useTheme.ts`
```typescript
export function useTheme() {
  const [theme, setTheme] = useState<Theme>('dark');
  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');
  return { theme, toggleTheme };
}
```

### `src/hooks/useLanguage.ts`
```typescript
export function useLanguage() {
  const [language, setLanguage] = useState<Language>('EN');
  const toggleLanguage = () => setLanguage(l => l === 'EN' ? 'FR' : 'EN');
  return { language, toggleLanguage };
}
```

---

## App.tsx — Routing Logic

The app has NO router library. All navigation is via `useState<Page>`. Structure:

1. If not authenticated → Show `<Login />`
2. If authenticated:
   - `moa-lead` → `<MOALeadWorkspace />`
   - `moe-team-lead` → `<MOELeadWorkspace />`
   - `business-analyst` → `<BAWorkspace />`
   - `moe-consultant` → `<MOEWorkspace />`
   - `pmo` → Full KRONOS platform

3. Full KRONOS platform renders:
   ```
   div.{theme-class}
   ├── <TopBar /> (fixed, 64px)
   ├── <main style={{ paddingTop: 64 }}>
   │    ├── landing → <KronosLanding />
   │    ├── mac3 → <MAC3Hub />
   │    ├── mac3-dashboard → <Dashboard />
   │    ├── mac3-critical-risks → <CriticalRisks filter={slaFilter} />
   │    ├── mac3-tickets → <Tickets />
   │    ├── mac3-deliverables → <Deliverables />
   │    ├── mac3-audit → <Audit />
   │    ├── mac3-lead-workspace → <LeadWorkspacePage />
   │    ├── mac3-delivery-workspace → <DeliveryWorkspacePage />
   │    ├── mac2 → <MAC2Module />
   │    └── mac1 → <MAC1Module />
   ├── <KronosChat />
   └── <SettingsPanel />
   ```

Pass `navigateTo(page, filter?)`, `theme`, `language`, `toggleTheme`, `toggleLanguage` as props to all page components.

---

## Components

### TopBar (`src/components/layout/TopBar.tsx`)
- Fixed 64px header, full width
- Left: KRONOS logo (clock/shield icon) + "SMART AGENT ORCHESTRATION" subtitle
- Center: Module badge (MAC3/MAC2/MAC1) + live agent count pill (green dot + "18 AGENTS")
- Center-right: Navigation tabs for active module (Overview, Dashboard, Critical Risks, Tickets, Deliverables, Audit)
- Right: User avatar pill, EN/FR toggle, live indicator (pulsing red dot), moon/sun theme toggle, settings gear, logout
- Active tab highlighted with cyan underline/background
- Background: dark glass (backdrop-blur, border-bottom) — white/solid in light mode

### KronosChat (`src/components/chatbot/KronosChat.tsx`)
- Floating button: bottom-right, 48px circle, cyan, pulsing glow animation
- Chat panel: 380px wide, 520px tall, slides up from button
- Header: "KRONOS ORCHESTRATOR" with agent type badge
- Message list: user messages right-aligned (cyan tint), agent messages left (dark card)
- Agent responses include agentType badge (e.g., "SLA Monitor", "Risk Detector")
- Quick-action chips below input for common queries
- Understands 25+ natural language patterns including:
  - "Who should I remind today?" / "Qui dois-je relancer aujourd'hui ?"
  - "Forecast SLA breaches" / "Prévision des dépassements SLA"
  - "Show audit readiness" / "Niveau de préparation audit"
  - "Which consultant is overloaded?"
  - "48h/72h forecast", "critical risks", "workload", "help"
  - YES/NO variants in EN and FR
- Each response includes actionable buttons (View Tickets, Send Reminders, Export, Escalate)
- Fully bilingual — responses switch based on language prop

### AgentBadge (`src/components/shared/AgentBadge.tsx`)
7 agent types, each with a distinct icon and color:
- `orchestrator`: Zap icon, cyan
- `sla-monitor`: Clock icon, amber  
- `risk-detector`: AlertTriangle icon, red
- `reminder-agent`: Bell icon, blue
- `reporting-agent`: BarChart2 icon, green
- `compliance-agent`: Shield icon, teal
- `human`: User icon, gray (for PMO-logged events)

Sizes: `sm` (badge only) and `md` (badge + label).

### MetricCard (`src/components/shared/MetricCard.tsx`)
- Shows: large numeric value, label, subtitle, optional trend arrow
- Colors: cyan, green, amber, red
- Dark: glowing border. Light: subtle shadow.

### SLADonutChart & SLADonutChartInteractive
- SVG donut showing 3 segments: on-time (cyan), at-risk (amber), breached (red)
- Center text shows dominant percentage
- Interactive version shows tooltip on hover with count and percentage

### DeliverableBarChart
- SVG grouped bars by month
- Colors: delivered (green), at-risk (amber), not-delivered (red)
- X-axis labels, Y-axis grid lines, legend

---

## Pages

### Login (`src/pages/Login.tsx`)
- Clean centered card, dark background
- KRONOS logo at top
- 5 role selector buttons (PMO, MOA Lead, MOE Lead, BA, Consultant)
- Each shows role description and perimeter scope
- Selected role highlighted in cyan
- "Enter KRONOS" button triggers `login(role)` from AuthContext

### KronosLanding (`src/pages/KronosLanding.tsx`)
- Hero: full-width gradient banner, KRONOS logo, tagline
- 3 module cards (MAC3, MAC2, MAC1) in a grid:
  - MAC3: "Project Delivery Orchestration" — 18 agents, 1,287 tickets
  - MAC2: "Evolution Lifecycle Management" — coming Q4 2026
  - MAC1: "Incident Intelligence" — coming Q1 2027
- Each card: icon, name, subtitle, description, KPI previews, agent count badge, status indicator
- Click MAC3 card → navigateTo('mac3')

### MAC3Hub (`src/pages/MAC3Hub.tsx`)
- Module entry point
- Banner: MAC3 title + live KPI snapshot (4 metrics)
- 5 quick-action cards: Dashboard, Critical Risks, Tickets, Deliverables, Audit
- Each card: icon, name, description, key metric
- Agent status panel on right

### Dashboard (`src/pages/Dashboard.tsx`)
- 4 KPI metric cards across the top
- 2-column main layout:
  - Left: SLA donut chart + 5 AI insight cards
  - Right: Deliverable trend bar chart + live agent feed
- AI insight cards: severity badge, title, count, 2-3 action buttons each
- Agent feed: real-time log with agent badges, timestamps, action descriptions
- Bulk action buttons in header: "Send All Reminders", "Auto-Escalate Breached", "Generate Report"
- Refresh every 5 seconds (simulated with useState counter)

### CriticalRisks (`src/pages/CriticalRisks.tsx`)
10 risk category cards in a scrollable list. Each card:
- Header: risk category name (EN/FR), item count, severity badge
- Expandable table: ref, title, consultant, client, SLA info, days overdue, actions
- Per-row actions: View, Remind, Escalate, Link
- Card-level actions: "Send Reminders to All", "Escalate All"
- Color-coded severity (red=critical, amber=warning)
- Export buttons: PDF, Excel, PowerPoint

Risk categories:
1. Chiffrage not acknowledged (0-7 days)
2. Chiffrage nearing SLA breach (3-7 days remaining)
3. Chiffrage standby breached (on hold + SLA exceeded)
4. Chiffrage standby inactive (no activity 2+ days)
5. Devis received (newly arrived)
6. Devis not acknowledged (1-4 days)
7. Devis acknowledgment breached
8. Devis delivered not assigned
9. Livrable nearing SLA deadline
10. Livrable missing documentation (no link / no root cause)

### Tickets (`src/pages/Tickets.tsx`)
- Header: search bar, 3 type tabs (All / Chiffrage / Devis), filter dropdowns
- Filters: Perimeter (9 options), Assignee (14 options), Status (7 options), SLA Status (4 options)
- Table columns: Ref, Type, Title, Client, Budget Code, Perimeter, Assignee, Status, SLA, Days Overdue, Created
- SLA status shown as colored pill (on-time/at-risk/breached)
- Row click → detail modal with timeline
- Per-row actions: View, Remind, Escalate
- Agent event feed (right sidebar): SEED_EVENTS array with 8+ initial events using agent badges
- Agent command panel: "Run SLA Scan", "Send Batch Reminders", "Auto-Escalate All Breached"
- SLA agent config: theme-aware colors from `getSLAAgentConfig(isDark)` function

### Deliverables (`src/pages/Deliverables.tsx`)
- 5 KPI cards: Total, Delivered, Not Delivered, At Risk, Deferred (orange)
- Filter bar: date range, search (project code / calitrack ID), team, status, link status
- 12-column table:
  - Project Code | Calitrack ID | MAC3 Ref | Type | Project | Perimeter | Due Date | Provided Date | Deferred Date | SharePoint | Status | Actions
- Deferred Date column: shows date + CalendarClock + "AGENT" badge if set; "Set" button if not set
- Row click → detail modal showing all fields
- Deferred delivery modal:
  - Human → Agent → MOA/MOE workflow stepper
  - 3-column current status grid
  - Date picker + reason textarea
  - "Save & Propagate" button fires 2 agent events
- `DeferredOverride` state: runtime PMO-entered dates that override mock data
- `getEffectiveDeferred(d)` helper resolves override vs. original mock data
- CSV export includes all new fields
- All colors from `getPalette(isDark)`

### Audit (`src/pages/Audit.tsx`)
4 tabs:
1. **Compliance**: Overall score gauge (73%) + 8 compliance dimension progress bars + priority actions grid
2. **KPIs/Perimeter**: 9-column table per perimeter (total, delivered, missing links, on-time %, at-risk, breached, compliance, agent status)
3. **Activity Log**: Searchable agent activity table with AgentBadge, severity colors, export to CSV
4. **Agent FAQ**: KRONOS platform description — sections overview + chatbot interaction guide + sample prompt chips

### Role-Based Workspaces

#### MOALeadWorkspace (`src/pages/MOALeadWorkspace.tsx`)
- Left panel: project list (10 items), click to select
- Right panel (project detail):
  - Header: MAC3 ref, title, client, budget, perimeter, acknowledged date
  - **SharePoint Tab:** Create workspace button → shows folder tree with subfolder creation
  - **BA Assignment Tab:** Dropdown of BAs by perimeter → Assign → notification logged
  - **MOE Assignment Tab:** Dropdown of MOEs by perimeter → Assign → notification logged
  - **Delivery Prompts Tab:** List of prompts sent, each showing status, due date, urgency badge
    - Per-prompt: View, Send Reminder, Approve Date Change, Reject Date Change
  - **Agent Timeline:** Right sidebar with color-coded event feed
- Fully bilingual with typing animation on agent responses

#### BAWorkspace (`src/pages/BAWorkspace.tsx`)
- Shows assigned projects (filtered from workspace context)
- Per-project: subfolder creation buttons (cadrage, specifications, test-unitaire, uat, test-hom-it, test-non-regression, pv-de-recette)
- Delivery prompts inbox: incoming reminders from Lead
  - Per-prompt actions: Acknowledge, Request Date Change (with reason input), Upload Deliverable (SharePoint link input)
- Notification banner for new assignments

#### MOELeadWorkspace and MOEWorkspace
Similar patterns to MOA equivalents but for MOE perimeters and technical deliverables.

---

## Mock Data Requirements

### `src/data/mockData.ts`
- `mockTickets`: 30 MAC3 tickets. Mix of statuses, SLA states, perimeters, assignees
- `mockDeliverables`: 50 deliverables. Add `projectCode` (PRJ-{PERIMETER}-{###}), `providedDeliverableDate`, `deferredDeliveryDate`, `deferredDeliveryReason` fields
- `mockInsights`: 5 AI insights with severity: critical (2), warning (2), info (1)
- `mockAgentActivity`: 12 entries, one per agent type
- `mockKPIs`: 4 KPI metrics
- `deliverablesByMonth`: 6-month data (Jan–Jun 2026) with delivered/at-risk/not-delivered counts
- `perimeterKPIs`: 8 rows covering all MOA/MOE perimeters
- `criticalRisksData`: All 10 categories, 5-8 tickets each

### `src/data/agentCapabilities.ts`
7 agents × 100 total capabilities, organized as `AgentCapability[]` with fields: agentType, name, description, trigger, output, hasEmailTemplate.

---

## Supabase Database Schema

Create migration `supabase/migrations/{timestamp}_create_kronos_platform_schema.sql`:

```sql
-- mac3_tickets table
CREATE TABLE IF NOT EXISTS mac3_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('chiffrage', 'devis')),
  title text NOT NULL,
  client text,
  perimeter text,
  assignee text,
  status text NOT NULL,
  sla_status text NOT NULL CHECK (sla_status IN ('ontime', 'atrisk', 'breached')),
  days_overdue integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  acknowledged_at timestamptz,
  delivered_at timestamptz
);
ALTER TABLE mac3_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read tickets" ON mac3_tickets FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can insert tickets" ON mac3_tickets FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can update tickets" ON mac3_tickets FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- mac3_deliverables table
CREATE TABLE IF NOT EXISTS mac3_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calitrack_id text UNIQUE,
  project_code text,
  mac3_ref text,
  type text,
  project text,
  perimeter text,
  team text,
  due_date date,
  delivered_date date,
  provided_deliverable_date date,
  deferred_delivery_date date,
  deferred_delivery_reason text,
  sharepoint_link text,
  status text NOT NULL CHECK (status IN ('delivered', 'not-delivered', 'at-risk')),
  root_cause text,
  exercise integer DEFAULT 2026,
  last_updated timestamptz DEFAULT now()
);
ALTER TABLE mac3_deliverables ENABLE ROW LEVEL SECURITY;
-- (same policies pattern)

-- agent_events table
CREATE TABLE IF NOT EXISTS agent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_ref text,
  agent text NOT NULL,
  agent_type text,
  action text NOT NULL,
  target text,
  result text,
  severity text DEFAULT 'info',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE agent_events ENABLE ROW LEVEL SECURITY;
-- (same policies pattern)

-- mac2_evolutions and mac1_incidents tables follow same pattern
```

---

## Agent FAQ Content

The Agent FAQ tab should contain:
1. **KRONOS PMO Intelligence hero banner** — platform description with Brain icon
2. **6 section cards** in a 3-column grid (Dashboard, Critical Risks, Tickets, Deliverables, Audit & Governance, Workspaces) — each describing what the section does
3. **Chatbot interaction guide** — KRONOS Orchestrator vs. Workspace Agents, where each lives, how to use each
4. **Sample prompt chips** — 9 clickable chips showing common queries (clicking shows a toast "Opening chat with: [prompt]")

---

## Key Implementation Rules

1. **Never hardcode palette hex values inline** — always use `const pal = getPalette(isDark)` and reference `pal.*`
2. **`const isDark = theme === 'dark'` must be the FIRST line of every component body** — before `getPalette`, before any computed values, before hooks that depend on it
3. **`const pal = getPalette(isDark)` must come immediately after `isDark`** — temporal dead zone errors will crash the app
4. **Module-level constants that use colors** must become functions: `function getConfig(isDark)` called inside the component, not at module scope
5. **Every page needs `paddingTop: 80px+`** for the fixed TopBar
6. **AgentBadge uses `theme` prop**, not `isDark` — keep the interface consistent
7. **WorkspaceContext `addEvent()` must prepend** new events and slice to 20 max
8. **Delivery prompt status transitions are one-way**: never go backwards
9. **Export functions** use `URL.createObjectURL(blob)` + programmatic `<a>` click — never require a library
10. **Toast notifications** use `document.createElement('div')` + `document.body.appendChild` — no toast library
11. **Mailto actions** use `window.location.href = 'mailto:...'` with pre-filled subject/body
12. **All table rows** must have `className="data-row"` and `hover:opacity-90` for consistent hover behavior
13. **Language toggle** is `isEN ? 'English text' : 'Texte français'` inline — no i18n library
14. **Agent events fired on all mutations**: assignment, SharePoint creation, subfolder creation, deliverable submission, prompt state changes — always log who did what, when

---

## Bilingual Requirements

Every user-facing string must have an EN/FR version. Key patterns:
- Labels: `{isEN ? 'Total Tickets' : 'Total Tickets'}`
- Button text: `{isEN ? 'Send Reminder' : 'Envoyer relance'}`
- Status labels: `{isEN ? 'On Time' : 'Dans les délais'}`
- Agent messages: respond in the current language
- Export filenames: always in English
- Dates: formatted as `new Date(d).toLocaleDateString(isEN ? 'en-GB' : 'fr-FR')`

---

## Performance Requirements

- Build size: under 400KB JS (gzipped)
- No external chart libraries — all SVG charts built inline
- No external date libraries — use native `Date` objects
- No CSS-in-JS library — use inline styles + Tailwind utility classes
- No icon library beyond Lucide React
- No animation library — use CSS `transition` and `animation` only

---

## Final Checklist Before Delivery

- [ ] `npm run build` passes with zero TypeScript errors
- [ ] Both dark and light themes render correctly on all pages
- [ ] EN/FR toggle works on all pages
- [ ] Login → role-based routing works for all 5 roles
- [ ] MAC3 navigation tabs route correctly
- [ ] CriticalRisks expands all 10 categories
- [ ] Tickets filtering works (perimeter, assignee, status, SLA)
- [ ] Deliverables deferred date modal opens, saves, fires agent events
- [ ] Audit compliance gauge renders
- [ ] KronosChat opens, responds to 10+ queries, supports bilingual input
- [ ] WorkspaceContext: SharePoint creation, BA/MOE assignment, subfolder creation, delivery prompts work
- [ ] Agent events log for all mutations
- [ ] PDF/CSV export works on Deliverables, Audit pages
- [ ] TopBar fixed at 64px, no content overlap
