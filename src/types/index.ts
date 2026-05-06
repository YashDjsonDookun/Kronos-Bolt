export type Theme = 'dark' | 'light';
export type Language = 'EN' | 'FR';
export type Page = 'landing' | 'mac3' | 'mac3-dashboard' | 'mac3-critical-risks' | 'mac3-tickets' | 'mac3-deliverables' | 'mac3-audit' | 'mac3-lead-workspace' | 'mac3-delivery-workspace' | 'mac2' | 'mac1';
export type ActiveModule = 'landing' | 'mac3' | 'mac2' | 'mac1';
export type SLAStatus = 'ontime' | 'atrisk' | 'breached';

export type UserRole = 'pmo' | 'moa-lead' | 'moe-team-lead' | 'business-analyst' | 'moe-consultant';

export type BAPerimeter = 'INTERNATIONAL BA' | 'INTELLIMATCH MOA' | 'RDJ CRE MOA';
export type MOEPerimeter = 'BGC MOE' | 'MOTEUR MOE' | 'PARAMETRAGE MOE' | 'PSGL MOE' | 'GLE MOE' | 'CRUDIE MOE' | 'IDL MOE' | 'INTELLIMATCH MOE';

export const BA_PERIMETERS: BAPerimeter[] = ['INTERNATIONAL BA', 'INTELLIMATCH MOA', 'RDJ CRE MOA'];
export const MOE_PERIMETERS: MOEPerimeter[] = ['BGC MOE', 'MOTEUR MOE', 'PARAMETRAGE MOE', 'PSGL MOE', 'GLE MOE', 'CRUDIE MOE', 'IDL MOE', 'INTELLIMATCH MOE'];

export interface ConsultantProfile {
  id: string;
  name: string;
  email: string;
  role: 'business-analyst' | 'moe-consultant';
  perimeter: BAPerimeter | MOEPerimeter;
  avatar: string;
}

export interface KronosUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  perimeter: string;
  avatar: string;
}

export interface SharePointFolder {
  name: string;
  url: string;
  createdAt: string;
  subfolders?: SharePointSubfolder[];
}

export interface SharePointSubfolder {
  name: string;
  url: string;
  createdAt: string;
  deliverableLink?: string;
}

export interface JiraTicket {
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

export interface ProjectWorkspace {
  mac3Ref: string;
  title: string;
  sharePointRoot?: SharePointFolder;
  jiraTickets?: JiraTicket[];
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export type TicketType = 'chiffrage' | 'devis';
export type DeliverableType = 'cadrage' | 'specification' | 'test' | 'mep' | 'suivi-post-mep';

export interface MAC3Ticket {
  id: string;
  ref: string;
  type: TicketType;
  title: string;
  client: string;
  perimeter: string;
  assignee: string;
  createdAt: string;
  acknowledgedAt?: string;
  deliveredAt?: string;
  slaAcknowledge: number;
  slaDelivery: number;
  status: 'received' | 'acknowledged' | 'in-progress' | 'delivered' | 'standby' | 'validated';
  slaStatus: SLAStatus;
  daysOverdue?: number;
  comments?: string;
  linkedDevisId?: string;
}

export interface Deliverable {
  id: string;
  calitrackId: string;
  projectCode: string;
  mac3Ref: string;
  type: DeliverableType;
  project: string;
  perimeter: string;
  team: string;
  dueDate: string;
  deliveredDate?: string;
  providedDeliverableDate?: string;
  deferredDeliveryDate?: string;
  deferredDeliveryReason?: string;
  sharepointLink?: string;
  status: 'delivered' | 'not-delivered' | 'at-risk';
  rootCause?: string;
  exercise: number;
  lastUpdated: string;
}

export interface MAC2Evolution {
  id: string;
  ref: string;
  title: string;
  project: string;
  perimeter: string;
  assignee: string;
  status: 'open' | 'in-progress' | 'testing' | 'ready-deploy' | 'deployed' | 'blocked' | 'cancelled';
  targetDate?: string;
  deploymentLink?: string;
  mandaysEstimated: number;
  mandaysConsumed: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  governanceStatus: 'approved' | 'pending' | 'rejected' | 'review';
  dependencyRef?: string;
  releaseVersion?: string;
  createdAt: string;
}

export interface MAC1Incident {
  id: string;
  ref: string;
  title: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'open' | 'acknowledged' | 'investigating' | 'resolved' | 'closed' | 'escalated';
  slaStatus: SLAStatus;
  assignee: string;
  perimeter: string;
  category: 'incident' | 'service-request' | 'problem' | 'change';
  escalationLevel: number;
  rootCause?: string;
  resolution?: string;
  subtaskCreated: boolean;
  problemTicketRef?: string;
  deskActionComplete: boolean;
  provider?: string;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: string;
  agentType?: 'orchestrator' | 'sla-monitor' | 'risk-detector' | 'reminder-agent' | 'reporting-agent';
}

export interface AIInsight {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  affectedCount: number;
  actions: InsightAction[];
  timestamp: string;
}

export interface InsightAction {
  label: string;
  type: 'view-tickets' | 'send-reminder' | 'escalate' | 'download' | 'assign' | 'link' | 'report';
  data?: unknown;
}

export interface AgentActivity {
  id: string;
  timestamp: string;
  agent: 'orchestrator' | 'sla-monitor' | 'risk-detector' | 'reminder-agent' | 'reporting-agent';
  action: string;
  target: string;
  result: string;
  severity?: 'info' | 'warning' | 'critical';
}

export interface KPIMetric {
  id: string;
  label: string;
  labelFR: string;
  value: string | number;
  subtitle: string;
  subtitleFR: string;
  trend?: number;
  color: 'cyan' | 'purple' | 'green' | 'red' | 'amber';
  icon: string;
}

export interface ModuleConfig {
  id: ActiveModule;
  name: string;
  nameFR: string;
  subtitle: string;
  subtitleFR: string;
  description: string;
  descriptionFR: string;
  color: string;
  accentGlow: string;
  icon: string;
  kpis: { label: string; value: string; trend: number }[];
  agentCount: number;
  status: 'operational' | 'degraded' | 'critical';
}
