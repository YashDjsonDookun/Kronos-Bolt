import { createContext, useContext, useState, ReactNode } from 'react';
import { JiraTicket } from '../types';

export interface SubfolderState {
  created: boolean;
  url: string;
  deliverableLink?: string;
  uploadedAt?: string;
  dueDate?: string;         // ISO date string for due date
}

export interface AssignedConsultant {
  id: string;
  name: string;
  email: string;
  avatar: string;
  perimeter: string;
  assignedAt: string;
}

// ─── Delivery Prompt — the core agentic message passing between Lead ↔ Consultant ───
export type PromptStatus =
  | 'sent'            // Lead sent prompt, consultant hasn't seen it yet
  | 'acknowledged'    // Consultant acknowledged receipt
  | 'date-change-requested'  // Consultant asked for a new due date
  | 'date-change-approved'   // Lead approved the new date
  | 'date-change-rejected'   // Lead rejected; original deadline stands
  | 'uploaded'        // Consultant uploaded the deliverable
  | 'closed';         // Resolved (uploaded or overridden)

export interface DeliveryPrompt {
  id: string;
  ref: string;              // Project ref
  sfId: string;             // Subfolder ID (cadrage, specifications …)
  sfLabel: string;
  toConsultantId: string;
  toConsultantName: string;
  toConsultantEmail: string;
  fromLeadName: string;
  sentAt: string;
  status: PromptStatus;
  urgency: 'overdue' | 'due-soon' | 'reminder';
  message: string;          // The prompt text
  acknowledgedAt?: string;
  // Date change request
  requestedDate?: string;   // ISO date the consultant proposes
  requestedDateReason?: string;
  dateDecidedAt?: string;
  approvedDate?: string;    // Final agreed date (if approved)
  // Upload confirmation
  uploadedAt?: string;
  uploadedLink?: string;
}

export interface AgentEvent {
  id: string;
  ts: string;
  role: 'moa-lead' | 'moe-team-lead' | 'business-analyst' | 'moe-consultant' | 'orchestrator';
  action: string;
  detail: string;
  color: string;
}

export interface ProjectWorkspaceState {
  ref: string;
  title: string;
  client: string;
  budget: string;
  perimeter: string;
  acknowledgedAt: string;
  moaLead: string;
  rootUrl: string;
  spCreated: boolean;
  spCreatedAt?: string;
  assignedBA: AssignedConsultant | null;
  assignedMOE: AssignedConsultant | null;
  baNotified: boolean;
  moeNotified: boolean;
  subfolders: Record<string, SubfolderState>;
  moeSubfolders: Record<string, boolean>;
  jiraTickets: JiraTicket[];
  agentEvents: AgentEvent[];
}

interface WorkspaceContextValue {
  projects: Record<string, ProjectWorkspaceState>;
  deliveryPrompts: DeliveryPrompt[];
  assignBA: (ref: string, consultant: AssignedConsultant) => void;
  assignMOE: (ref: string, consultant: AssignedConsultant) => void;
  createSharePoint: (ref: string) => void;
  createSubfolder: (ref: string, subId: string, subLabel: string) => void;
  submitDeliverable: (ref: string, subId: string, link: string) => void;
  createMoeFolder: (ref: string, folderId: string, folderLabel: string) => void;
  addJiraTicket: (ref: string, ticket: JiraTicket) => void;
  updateJiraTicket: (ref: string, key: string, patch: Partial<Pick<JiraTicket, 'description' | 'status' | 'priority' | 'title'>>) => void;
  // Delivery prompt actions
  sendDeliveryPrompt: (prompt: Omit<DeliveryPrompt, 'id' | 'sentAt' | 'status'>) => void;
  acknowledgePrompt: (promptId: string) => void;
  requestDateChange: (promptId: string, newDate: string, reason: string) => void;
  decideDateChange: (promptId: string, approve: boolean) => void;
  consultantUploadDeliverable: (promptId: string, link: string) => void;
  updateSubfolderDueDate: (ref: string, sfId: string, dueDate: string) => void;
}

const INITIAL_PROJECTS: Record<string, ProjectWorkspaceState> = {
  'MAC3-13205': {
    ref: 'MAC3-13205', title: 'IMATCH - Migration vers plateforme cloud AWS',
    client: 'INSURANCE', budget: '€ 142 000', perimeter: 'MOA INTERNATIONAL',
    acknowledgedAt: '2026-04-06', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13205',
    spCreated: false, assignedBA: null, assignedMOE: null, baNotified: false, moeNotified: false,
    subfolders: {}, moeSubfolders: {}, jiraTickets: [], agentEvents: [],
  },
  'MAC3-13230': {
    ref: 'MAC3-13230', title: 'INTERNATIONAL - SEPA Instant Payment EPC',
    client: 'PAYMENTS', budget: '€ 87 500', perimeter: 'MOA INTERNATIONAL',
    acknowledgedAt: '2026-04-10', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13230',
    spCreated: false, assignedBA: null, assignedMOE: null, baNotified: false, moeNotified: false,
    subfolders: {}, moeSubfolders: {}, jiraTickets: [], agentEvents: [],
  },
  'MAC3-13215': {
    ref: 'MAC3-13215', title: 'CONSO - Consolidation données prudentielles T2',
    client: 'FINANCE', budget: '€ 210 000', perimeter: 'CONSO',
    acknowledgedAt: '2026-04-09', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13215',
    spCreated: false, assignedBA: null, assignedMOE: null, baNotified: false, moeNotified: false,
    subfolders: {}, moeSubfolders: {}, jiraTickets: [], agentEvents: [],
  },
  'MAC3-13225': {
    ref: 'MAC3-13225', title: 'JAVA/NET - API Gateway Spring Boot 3.x',
    client: 'IT', budget: '€ 54 000', perimeter: 'GLE MOE',
    acknowledgedAt: '2026-04-08', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225',
    spCreated: true,
    assignedBA: { id: 'ba1', name: 'Sophie Bernard', email: 's.bernard@accenture.com', avatar: 'SB', perimeter: 'INTERNATIONAL BA', assignedAt: '2026-04-08 14:45' },
    assignedMOE: { id: 'moe1', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', avatar: 'JP', perimeter: 'GLE MOE', assignedAt: '2026-04-08 14:50' },
    baNotified: true, moeNotified: true,
    subfolders: {
      'cadrage': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/cadrage', deliverableLink: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/cadrage/Cadrage_v1.docx', uploadedAt: '2026-04-10', dueDate: '2026-04-30' },
      'specifications': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/specifications', dueDate: '2026-05-02' },
      'test-unitaire': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/test-unitaire', dueDate: '2026-05-06' },
      'uat': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/uat', dueDate: '2026-05-08' },
    },
    moeSubfolders: { 'conception': true, 'dev': true },
    jiraTickets: [
      { key: 'AMRP-4821', workflow: 'AMRP', title: 'Setup AWS ECS cluster for IMATCH workloads', type: 'Epic', priority: 'P2 - High', status: 'In Progress', url: 'https://jira.accenture.com/browse/AMRP-4821', createdAt: '2026-04-09T08:00:00Z' },
      { key: 'AMRP-4822', workflow: 'AMRP', title: 'Migrate existing DB schemas to RDS PostgreSQL', type: 'Story', priority: 'P3 - Medium', status: 'To Do', url: 'https://jira.accenture.com/browse/AMRP-4822', createdAt: '2026-04-09T09:15:00Z' },
    ],
    agentEvents: [
      { id: 'e1', ts: '2026-04-08 14:32', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13225', color: '#10b981' },
      { id: 'e2', ts: '2026-04-08 14:45', role: 'moa-lead', action: 'BA Assigned', detail: 'Sophie Bernard (INTERNATIONAL BA) assigned as Business Analyst', color: '#f59e0b' },
      { id: 'e3', ts: '2026-04-08 14:50', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Jean-Pierre Martin (GLE MOE) assigned as MOE Consultant', color: '#ef4444' },
      { id: 'e4', ts: '2026-04-08 14:51', role: 'orchestrator', action: 'Notifications Sent', detail: 'KRONOS dispatched workspace links to assigned consultants only', color: '#00e5ff' },
      { id: 'e5', ts: '2026-04-09 09:00', role: 'business-analyst', action: 'Subfolder Created', detail: 'Cadrage folder created and link posted', color: '#f59e0b' },
      { id: 'e6', ts: '2026-04-09 09:45', role: 'moe-consultant', action: 'JIRA Raised', detail: 'AMRP-4821 — Epic created in JIRA', color: '#ef4444' },
    ],
  },
  'MAC3-13240': {
    ref: 'MAC3-13240', title: 'GLE - Reporting prudentiel FINREP T3',
    client: 'REGULATORY', budget: '€ 98 000', perimeter: 'GLE MOE',
    acknowledgedAt: '2026-04-12', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13240',
    spCreated: true,
    assignedBA: null,
    assignedMOE: { id: 'moe2', name: 'Fatou Diallo', email: 'f.diallo@accenture.com', avatar: 'FD', perimeter: 'GLE MOE', assignedAt: '2026-04-12 10:15' },
    baNotified: false, moeNotified: true,
    subfolders: {}, moeSubfolders: {},
    jiraTickets: [],
    agentEvents: [
      { id: 'e10', ts: '2026-04-12 10:00', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13240', color: '#10b981' },
      { id: 'e11', ts: '2026-04-12 10:15', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Fatou Diallo (GLE MOE) assigned as MOE Consultant', color: '#ef4444' },
      { id: 'e12', ts: '2026-04-12 10:16', role: 'orchestrator', action: 'MOE Notified', detail: 'KRONOS sent workspace access to Fatou Diallo only', color: '#00e5ff' },
    ],
  },
  'MAC3-13255': {
    ref: 'MAC3-13255', title: 'BGC - Core Banking Swift MT→MX Migration',
    client: 'CIB', budget: '€ 175 000', perimeter: 'BGC MOE',
    acknowledgedAt: '2026-04-14', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13255',
    spCreated: true,
    assignedBA: { id: 'ba2', name: 'Camille Moreau', email: 'c.moreau@accenture.com', avatar: 'CM', perimeter: 'INTERNATIONAL BA', assignedAt: '2026-04-14 09:00' },
    assignedMOE: { id: 'moe1', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', avatar: 'JP', perimeter: 'GLE MOE', assignedAt: '2026-04-14 09:10' },
    baNotified: true, moeNotified: true,
    subfolders: {
      'cadrage': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13255/cadrage', dueDate: '2026-04-28' },
      'specifications': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13255/specifications', deliverableLink: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13255/specifications/SFD_MAC3-13255_v1.docx', uploadedAt: '2026-04-30 16:22', dueDate: '2026-05-03' },
    },
    moeSubfolders: {},
    jiraTickets: [
      { key: 'MAC3-5510', workflow: 'MAC3', title: 'Define Swift MX message mapping rules', type: 'Story', priority: 'P2 - High', status: 'To Do', url: 'https://jira.accenture.com/browse/MAC3-5510', createdAt: '2026-04-14T10:00:00Z' },
    ],
    agentEvents: [
      { id: 'e20', ts: '2026-04-14 09:00', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13255', color: '#10b981' },
      { id: 'e21', ts: '2026-04-14 09:10', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Jean-Pierre Martin (GLE MOE) assigned', color: '#ef4444' },
    ],
  },
  'MAC3-13260': {
    ref: 'MAC3-13260', title: 'MOTEUR - Payment Engine API Refactoring v3',
    client: 'PAYMENTS', budget: '€ 63 000', perimeter: 'MOTEUR MOE',
    acknowledgedAt: '2026-04-15', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13260',
    spCreated: true,
    assignedBA: null,
    assignedMOE: { id: 'moe1', name: 'Jean-Pierre Martin', email: 'jp.martin@accenture.com', avatar: 'JP', perimeter: 'GLE MOE', assignedAt: '2026-04-15 14:00' },
    baNotified: false, moeNotified: true,
    subfolders: {},
    moeSubfolders: { 'conception': true },
    jiraTickets: [],
    agentEvents: [
      { id: 'e30', ts: '2026-04-15 14:00', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Jean-Pierre Martin assigned to Payment Engine refactoring', color: '#ef4444' },
    ],
  },
  'MAC3-13270': {
    ref: 'MAC3-13270', title: 'GLE - FINREP T4 Consolidation & Reporting',
    client: 'REGULATORY', budget: '€ 112 000', perimeter: 'GLE MOE',
    acknowledgedAt: '2026-04-16', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270',
    spCreated: true,
    assignedBA: { id: 'ba1', name: 'Sophie Bernard', email: 's.bernard@accenture.com', avatar: 'SB', perimeter: 'INTERNATIONAL BA', assignedAt: '2026-04-16 10:00' },
    assignedMOE: { id: 'moe2', name: 'Fatou Diallo', email: 'f.diallo@accenture.com', avatar: 'FD', perimeter: 'GLE MOE', assignedAt: '2026-04-16 10:30' },
    baNotified: true, moeNotified: true,
    subfolders: {
      'cadrage': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270/cadrage', deliverableLink: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270/cadrage/Cadrage_v1.docx', uploadedAt: '2026-04-17', dueDate: '2026-04-20' },
      'specifications': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270/specifications', dueDate: '2026-05-01' },
      'test-unitaire': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270/test-unitaire', dueDate: '2026-05-07' },
      'uat': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13270/uat', dueDate: '2026-05-09' },
    },
    moeSubfolders: { 'conception': true, 'dev': true, 'tests': true },
    jiraTickets: [
      { key: 'AMRB-2201', workflow: 'AMRB', title: 'Implement FINREP T4 consolidation logic', type: 'Epic', priority: 'P1 - Critical', status: 'In Progress', url: 'https://jira.accenture.com/browse/AMRB-2201', createdAt: '2026-04-17T08:00:00Z', isSubtask: false },
      { key: 'AMRB-2202', workflow: 'AMRB', title: 'Unit tests for consolidation rules', type: 'Task', priority: 'P3 - Medium', status: 'To Do', url: 'https://jira.accenture.com/browse/AMRB-2202', createdAt: '2026-04-17T09:00:00Z', isSubtask: true, parentTicketType: 'suivi-travaux', parentTicketRef: 'MAC3-13270-SUIVI' },
    ],
    agentEvents: [
      { id: 'e40', ts: '2026-04-16 10:00', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13270', color: '#10b981' },
      { id: 'e41', ts: '2026-04-16 10:30', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Fatou Diallo (GLE MOE) assigned', color: '#ef4444' },
      { id: 'e42', ts: '2026-04-17 08:30', role: 'moe-consultant', action: 'JIRA Raised: AMRB-2201', detail: 'Epic created for FINREP T4 consolidation', color: '#ef4444' },
      { id: 'e43', ts: '2026-04-17 09:00', role: 'orchestrator', action: 'Subtask Linked', detail: 'KRONOS attached AMRB-2202 as subtask of MAC3-13270-SUIVI', color: '#00e5ff' },
    ],
  },
  'MAC3-13280': {
    ref: 'MAC3-13280', title: 'IDL - Data Lake ETL Pipeline Modernisation',
    client: 'IT', budget: '€ 89 000', perimeter: 'IDL MOE',
    acknowledgedAt: '2026-04-17', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13280',
    spCreated: true,
    assignedBA: null,
    assignedMOE: { id: 'moe2', name: 'Fatou Diallo', email: 'f.diallo@accenture.com', avatar: 'FD', perimeter: 'GLE MOE', assignedAt: '2026-04-17 15:00' },
    baNotified: false, moeNotified: true,
    subfolders: {},
    moeSubfolders: {},
    jiraTickets: [],
    agentEvents: [
      { id: 'e50', ts: '2026-04-17 15:00', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Fatou Diallo assigned to IDL ETL pipeline project', color: '#ef4444' },
      { id: 'e51', ts: '2026-04-17 15:01', role: 'orchestrator', action: 'MOE Notified', detail: 'KRONOS sent workspace access to Fatou Diallo', color: '#00e5ff' },
    ],
  },
  // ── Scenario-rich project: BA assigned, multiple overdue subfolders, no prompts yet ──
  'MAC3-13290': {
    ref: 'MAC3-13290', title: 'BGC - PSD2 Open Banking Compliance v2',
    client: 'BANKING', budget: '€ 127 000', perimeter: 'BGC MOE',
    acknowledgedAt: '2026-04-18', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13290',
    spCreated: true,
    assignedBA: { id: 'ba3', name: 'Lucas Petit', email: 'l.petit@accenture.com', avatar: 'LP', perimeter: 'INTELLIMATCH MOA', assignedAt: '2026-04-18 10:00' },
    assignedMOE: { id: 'moe3', name: 'Nicolas Blanc', email: 'n.blanc@accenture.com', avatar: 'NB', perimeter: 'BGC MOE', assignedAt: '2026-04-18 10:30' },
    baNotified: true, moeNotified: true,
    subfolders: {
      'cadrage': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13290/cadrage', dueDate: '2026-04-20' },
      'specifications': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13290/specifications', dueDate: '2026-05-03' },
      'test-unitaire': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13290/test-unitaire', dueDate: '2026-05-07' },
    },
    moeSubfolders: { 'conception': true },
    jiraTickets: [
      { key: 'BGC-9901', workflow: 'BGC', title: 'Implement PSD2 consent management API', type: 'Epic', priority: 'P1 - Critical', status: 'In Progress', url: 'https://jira.accenture.com/browse/BGC-9901', createdAt: '2026-04-19T08:00:00Z' },
    ],
    agentEvents: [
      { id: 'e60', ts: '2026-04-18 10:00', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13290', color: '#10b981' },
      { id: 'e61', ts: '2026-04-18 10:30', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Nicolas Blanc (BGC MOE) assigned', color: '#ef4444' },
      { id: 'e62', ts: '2026-04-18 10:35', role: 'orchestrator', action: 'BA Notified', detail: 'Lucas Petit notified of workspace access', color: '#00e5ff' },
    ],
  },
  // ── Second scenario project: BA2 Camille, fresh cadrage overdue ──
  'MAC3-13295': {
    ref: 'MAC3-13295', title: 'MOTEUR - Real-time Settlement Engine v4',
    client: 'PAYMENTS', budget: '€ 93 500', perimeter: 'MOTEUR MOE',
    acknowledgedAt: '2026-04-20', moaLead: 'Marie Dupont',
    rootUrl: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13295',
    spCreated: true,
    assignedBA: { id: 'ba2', name: 'Camille Moreau', email: 'c.moreau@accenture.com', avatar: 'CM', perimeter: 'INTERNATIONAL BA', assignedAt: '2026-04-20 09:00' },
    assignedMOE: { id: 'moe5', name: 'Mehdi Azoulay', email: 'm.azoulay@accenture.com', avatar: 'MA', perimeter: 'MOTEUR MOE', assignedAt: '2026-04-20 09:30' },
    baNotified: true, moeNotified: true,
    subfolders: {
      'cadrage': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13295/cadrage', dueDate: '2026-04-25' },
      'specifications': { created: true, url: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13295/specifications', dueDate: '2026-05-04' },
    },
    moeSubfolders: {},
    jiraTickets: [],
    agentEvents: [
      { id: 'e70', ts: '2026-04-20 09:00', role: 'moa-lead', action: 'SharePoint Created', detail: 'Root workspace provisioned for MAC3-13295', color: '#10b981' },
      { id: 'e71', ts: '2026-04-20 09:30', role: 'moe-team-lead', action: 'MOE Assigned', detail: 'Mehdi Azoulay (MOTEUR MOE) assigned', color: '#ef4444' },
    ],
  },
};

// Seeded initial prompts — one for each PromptStatus state so all scenarios are immediately visible
const INITIAL_PROMPTS: DeliveryPrompt[] = [
  // ── State 1: SENT (unread) — Sophie, MAC3-13225 specifications overdue ──
  {
    id: 'p1',
    ref: 'MAC3-13225',
    sfId: 'specifications',
    sfLabel: 'SFD / Spécifications',
    toConsultantId: 'ba1',
    toConsultantName: 'Sophie Bernard',
    toConsultantEmail: 's.bernard@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-05-03 09:15',
    status: 'sent',
    urgency: 'overdue',
    message: 'Hi Sophie,\n\nThis is an automated reminder from KRONOS on behalf of Marie Dupont.\n\nThe deliverable "SFD / Spécifications" for project MAC3-13225 — JAVA/NET - API Gateway Spring Boot 3.x is OVERDUE.\n\nPlease:\n1. Upload the document to the SharePoint folder\n2. Submit the SharePoint link in KRONOS\n\nAlternatively, if you need more time, you can request a due-date change directly in your KRONOS workspace.\n\nThis action will update the PowerBI delivery dashboard.\n\nKRONOS Delivery Agent',
  },
  // ── State 2: ACKNOWLEDGED — Sophie, MAC3-13270 specifications due-soon ──
  {
    id: 'p2',
    ref: 'MAC3-13270',
    sfId: 'specifications',
    sfLabel: 'SFD / Spécifications',
    toConsultantId: 'ba1',
    toConsultantName: 'Sophie Bernard',
    toConsultantEmail: 's.bernard@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-05-03 09:20',
    status: 'acknowledged',
    urgency: 'due-soon',
    message: 'Hi Sophie,\n\nThis is an automated reminder from KRONOS on behalf of Marie Dupont.\n\nThe deliverable "SFD / Spécifications" for project MAC3-13270 — GLE - FINREP T4 is due soon.\n\nPlease upload the document and submit the SharePoint link in KRONOS.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-05-03 10:02',
  },
  // ── State 3: DATE-CHANGE-REQUESTED — Sophie, MAC3-13225 test-unitaire ──
  {
    id: 'p3',
    ref: 'MAC3-13225',
    sfId: 'test-unitaire',
    sfLabel: 'Test Unitaire',
    toConsultantId: 'ba1',
    toConsultantName: 'Sophie Bernard',
    toConsultantEmail: 's.bernard@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-05-02 14:30',
    status: 'date-change-requested',
    urgency: 'due-soon',
    message: 'Hi Sophie,\n\nThe "Test Unitaire" deliverable for MAC3-13225 is due soon.\n\nPlease upload or request a date extension if needed.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-05-02 15:10',
    requestedDate: '2026-05-15',
    requestedDateReason: 'Unit test plan blocked pending MOE confirmation of API contract — awaiting Jean-Pierre sign-off.',
  },
  // ── State 4: DATE-CHANGE-APPROVED — Sophie, MAC3-13270 test-unitaire ──
  {
    id: 'p4',
    ref: 'MAC3-13270',
    sfId: 'test-unitaire',
    sfLabel: 'Test Unitaire',
    toConsultantId: 'ba1',
    toConsultantName: 'Sophie Bernard',
    toConsultantEmail: 's.bernard@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-04-30 11:00',
    status: 'date-change-approved',
    urgency: 'due-soon',
    message: 'Hi Sophie,\n\nThe "Test Unitaire" deliverable for MAC3-13270 is due soon.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-04-30 11:45',
    requestedDate: '2026-05-18',
    requestedDateReason: 'Waiting for FINREP consolidation rules to be finalised before writing test cases.',
    dateDecidedAt: '2026-05-01 09:30',
    approvedDate: '2026-05-18',
  },
  // ── State 5: DATE-CHANGE-REJECTED — Camille, MAC3-13255 cadrage overdue ──
  {
    id: 'p5',
    ref: 'MAC3-13255',
    sfId: 'cadrage',
    sfLabel: 'Cadrage',
    toConsultantId: 'ba2',
    toConsultantName: 'Camille Moreau',
    toConsultantEmail: 'c.moreau@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-05-01 10:00',
    status: 'date-change-rejected',
    urgency: 'overdue',
    message: 'Hi Camille,\n\nThe "Cadrage" deliverable for MAC3-13255 — BGC Core Banking Swift MT→MX Migration is OVERDUE.\n\nPlease upload immediately.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-05-01 10:30',
    requestedDate: '2026-05-20',
    requestedDateReason: 'Client scope review meeting delayed the Cadrage sign-off.',
    dateDecidedAt: '2026-05-02 08:15',
  },
  // ── State 6: UPLOADED — Camille, MAC3-13255 specifications ──
  {
    id: 'p6',
    ref: 'MAC3-13255',
    sfId: 'specifications',
    sfLabel: 'SFD / Spécifications',
    toConsultantId: 'ba2',
    toConsultantName: 'Camille Moreau',
    toConsultantEmail: 'c.moreau@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-04-29 14:00',
    status: 'uploaded',
    urgency: 'overdue',
    message: 'Hi Camille,\n\nThe "SFD / Spécifications" deliverable for MAC3-13255 is overdue.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-04-29 14:45',
    uploadedAt: '2026-04-30 16:22',
    uploadedLink: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13255/specifications/SFD_MAC3-13255_v1.docx',
  },
  // ── State 7: CLOSED — Sophie, MAC3-13225 cadrage (already had deliverable) ──
  {
    id: 'p7',
    ref: 'MAC3-13225',
    sfId: 'cadrage',
    sfLabel: 'Cadrage',
    toConsultantId: 'ba1',
    toConsultantName: 'Sophie Bernard',
    toConsultantEmail: 's.bernard@accenture.com',
    fromLeadName: 'Marie Dupont',
    sentAt: '2026-04-08 10:00',
    status: 'closed',
    urgency: 'overdue',
    message: 'Hi Sophie,\n\nCadrage deliverable for MAC3-13225 was due on 2026-04-30.\n\nKRONOS Delivery Agent',
    acknowledgedAt: '2026-04-08 10:30',
    uploadedAt: '2026-04-10',
    uploadedLink: 'https://accenture.sharepoint.com/sites/MAC3-Projects/MAC3-13225/cadrage/Cadrage_v1.docx',
  },
];

function nowTs() { return new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }

const WorkspaceContext = createContext<WorkspaceContextValue>({
  projects: INITIAL_PROJECTS,
  deliveryPrompts: INITIAL_PROMPTS,
  assignBA: () => {}, assignMOE: () => {},
  createSharePoint: () => {}, createSubfolder: () => {},
  submitDeliverable: () => {}, createMoeFolder: () => {}, addJiraTicket: () => {},
  updateJiraTicket: () => {},
  sendDeliveryPrompt: () => {}, acknowledgePrompt: () => {},
  requestDateChange: () => {}, decideDateChange: () => {},
  consultantUploadDeliverable: () => {}, updateSubfolderDueDate: () => {},
});

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Record<string, ProjectWorkspaceState>>(INITIAL_PROJECTS);
  const [deliveryPrompts, setDeliveryPrompts] = useState<DeliveryPrompt[]>(INITIAL_PROMPTS);

  const addEvent = (ref: string, event: Omit<AgentEvent, 'id' | 'ts'>) => {
    setProjects(prev => ({
      ...prev,
      [ref]: {
        ...prev[ref],
        agentEvents: [{ ...event, id: Math.random().toString(36).slice(2), ts: nowTs() }, ...prev[ref].agentEvents].slice(0, 20),
      },
    }));
  };

  const assignBA = (ref: string, consultant: AssignedConsultant) => {
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], assignedBA: consultant, baNotified: true } }));
    addEvent(ref, { role: 'moa-lead', action: 'BA Assigned', detail: `${consultant.name} (${consultant.perimeter}) assigned as Business Analyst`, color: '#f59e0b' });
    setTimeout(() => addEvent(ref, { role: 'orchestrator', action: 'BA Notified', detail: `KRONOS sent workspace access to ${consultant.name} only`, color: '#00e5ff' }), 400);
  };

  const assignMOE = (ref: string, consultant: AssignedConsultant) => {
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], assignedMOE: consultant, moeNotified: true } }));
    addEvent(ref, { role: 'moe-team-lead', action: 'MOE Assigned', detail: `${consultant.name} (${consultant.perimeter}) assigned as MOE Consultant`, color: '#ef4444' });
    setTimeout(() => addEvent(ref, { role: 'orchestrator', action: 'MOE Notified', detail: `KRONOS sent workspace access to ${consultant.name} only`, color: '#00e5ff' }), 400);
  };

  const createSharePoint = (ref: string) => {
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], spCreated: true, spCreatedAt: nowTs() } }));
    addEvent(ref, { role: 'moa-lead', action: 'SharePoint Created', detail: `Root workspace provisioned for ${ref}`, color: '#10b981' });
  };

  const createSubfolder = (ref: string, subId: string, subLabel: string) => {
    const url = `${projects[ref]?.rootUrl}/${subId}`;
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], subfolders: { ...prev[ref].subfolders, [subId]: { created: true, url } } } }));
    addEvent(ref, { role: 'business-analyst', action: `Subfolder Created: ${subLabel}`, detail: `BA created subfolder "${subLabel}" → link available`, color: '#f59e0b' });
  };

  const submitDeliverable = (ref: string, subId: string, link: string) => {
    setProjects(prev => ({
      ...prev,
      [ref]: { ...prev[ref], subfolders: { ...prev[ref].subfolders, [subId]: { ...prev[ref].subfolders[subId], deliverableLink: link, uploadedAt: nowTs() } } },
    }));
    addEvent(ref, { role: 'business-analyst', action: 'Deliverable Submitted', detail: `Deliverable link synced to KRONOS → PowerBI feed`, color: '#00e5ff' });
  };

  const createMoeFolder = (ref: string, folderId: string, folderLabel: string) => {
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], moeSubfolders: { ...prev[ref].moeSubfolders, [folderId]: true } } }));
    addEvent(ref, { role: 'moe-consultant', action: `Technical Folder: ${folderLabel}`, detail: `MOE created SharePoint technical folder "${folderLabel}"`, color: '#ef4444' });
  };

  const addJiraTicket = (ref: string, ticket: JiraTicket) => {
    setProjects(prev => ({ ...prev, [ref]: { ...prev[ref], jiraTickets: [ticket, ...prev[ref].jiraTickets] } }));
    addEvent(ref, { role: 'moe-consultant', action: `JIRA Raised: ${ticket.key}`, detail: `${ticket.type} "${ticket.title}" created via ${ticket.workflow}`, color: '#ef4444' });
    if (ticket.isSubtask && ticket.parentTicketRef) {
      setTimeout(() => addEvent(ref, { role: 'orchestrator', action: 'Subtask Linked', detail: `KRONOS attached ${ticket.key} as subtask of ${ticket.parentTicketRef} (${ticket.parentTicketType === 'suivi-travaux' ? 'Suivi des Travaux' : 'Devis'})`, color: '#00e5ff' }), 600);
    }
  };

  const updateJiraTicket = (ref: string, key: string, patch: Partial<Pick<JiraTicket, 'description' | 'status' | 'priority' | 'title'>>) => {
    setProjects(prev => ({
      ...prev,
      [ref]: { ...prev[ref], jiraTickets: prev[ref].jiraTickets.map(t => t.key === key ? { ...t, ...patch } : t) },
    }));
    const changes: string[] = [];
    if (patch.status) changes.push(`Status → ${patch.status}`);
    if (patch.description !== undefined) changes.push('Description updated');
    if (patch.priority) changes.push(`Priority → ${patch.priority}`);
    if (patch.title) changes.push('Title updated');
    if (changes.length > 0) {
      addEvent(ref, { role: 'moe-consultant', action: `JIRA Updated: ${key}`, detail: changes.join(' · '), color: '#00e5ff' });
      if (patch.status === 'Done') {
        setTimeout(() => addEvent(ref, { role: 'orchestrator', action: 'KRONOS: Ticket Closed', detail: `${key} marked Done — KRONOS notified project lead and updated delivery dashboard`, color: '#10b981' }), 500);
      }
    }
  };

  // ─── Delivery Prompt Actions ─────────────────────────────────────────────

  const sendDeliveryPrompt = (prompt: Omit<DeliveryPrompt, 'id' | 'sentAt' | 'status'>) => {
    const newPrompt: DeliveryPrompt = {
      ...prompt,
      id: Math.random().toString(36).slice(2),
      sentAt: nowTs(),
      status: 'sent',
    };
    setDeliveryPrompts(prev => [newPrompt, ...prev]);
    addEvent(prompt.ref, {
      role: 'orchestrator',
      action: 'Delivery Prompt Sent',
      detail: `KRONOS sent delivery reminder to ${prompt.toConsultantName} for "${prompt.sfLabel}" — awaiting acknowledgment`,
      color: '#00e5ff',
    });
  };

  const acknowledgePrompt = (promptId: string) => {
    setDeliveryPrompts(prev => prev.map(p => p.id === promptId ? { ...p, status: 'acknowledged', acknowledgedAt: nowTs() } : p));
    const p = deliveryPrompts.find(x => x.id === promptId);
    if (p) {
      addEvent(p.ref, {
        role: 'business-analyst',
        action: 'Prompt Acknowledged',
        detail: `${p.toConsultantName} acknowledged delivery reminder for "${p.sfLabel}"`,
        color: '#f59e0b',
      });
      setTimeout(() => addEvent(p.ref, {
        role: 'orchestrator',
        action: 'KRONOS: Acknowledgment Received',
        detail: `Consultant confirmed receipt. Awaiting document upload or date-change request.`,
        color: '#00e5ff',
      }), 500);
    }
  };

  const requestDateChange = (promptId: string, newDate: string, reason: string) => {
    setDeliveryPrompts(prev => prev.map(p => p.id === promptId
      ? { ...p, status: 'date-change-requested', requestedDate: newDate, requestedDateReason: reason }
      : p,
    ));
    const p = deliveryPrompts.find(x => x.id === promptId);
    if (p) {
      addEvent(p.ref, {
        role: 'business-analyst',
        action: 'Date Change Requested',
        detail: `${p.toConsultantName} requested new due date: ${newDate} — Reason: ${reason}`,
        color: '#f59e0b',
      });
      setTimeout(() => addEvent(p.ref, {
        role: 'orchestrator',
        action: 'KRONOS: Escalated to Lead',
        detail: `Date-change request for "${p.sfLabel}" forwarded to project lead for approval`,
        color: '#00e5ff',
      }), 600);
    }
  };

  const decideDateChange = (promptId: string, approve: boolean) => {
    setDeliveryPrompts(prev => prev.map(p => {
      if (p.id !== promptId) return p;
      return {
        ...p,
        status: approve ? 'date-change-approved' : 'date-change-rejected',
        dateDecidedAt: nowTs(),
        approvedDate: approve ? p.requestedDate : undefined,
      };
    }));
    const p = deliveryPrompts.find(x => x.id === promptId);
    if (p) {
      if (approve && p.requestedDate) {
        // Update the subfolder due date in projects
        setProjects(prev => {
          const proj = prev[p.ref];
          if (!proj) return prev;
          return {
            ...prev,
            [p.ref]: {
              ...proj,
              subfolders: {
                ...proj.subfolders,
                [p.sfId]: { ...proj.subfolders[p.sfId], dueDate: p.requestedDate },
              },
            },
          };
        });
        addEvent(p.ref, {
          role: 'moa-lead',
          action: 'Date Change Approved',
          detail: `Lead approved new due date (${p.requestedDate}) for "${p.sfLabel}" — KRONOS updated deliverable schedule`,
          color: '#10b981',
        });
        setTimeout(() => addEvent(p.ref, {
          role: 'orchestrator',
          action: 'KRONOS: Schedule Updated',
          detail: `Deliverable "${p.sfLabel}" rescheduled to ${p.requestedDate} — PowerBI dashboard and consultant notified`,
          color: '#00e5ff',
        }), 600);
      } else {
        addEvent(p.ref, {
          role: 'moa-lead',
          action: 'Date Change Rejected',
          detail: `Lead rejected date-change request for "${p.sfLabel}" — original deadline stands`,
          color: '#ef4444',
        });
        setTimeout(() => addEvent(p.ref, {
          role: 'orchestrator',
          action: 'KRONOS: Escalation Closed',
          detail: `Consultant notified — original deadline maintained. Prompt re-issued.`,
          color: '#f59e0b',
        }), 600);
      }
    }
  };

  const consultantUploadDeliverable = (promptId: string, link: string) => {
    const p = deliveryPrompts.find(x => x.id === promptId);
    if (!p) return;
    // Mark prompt closed
    setDeliveryPrompts(prev => prev.map(x => x.id === promptId
      ? { ...x, status: 'uploaded', uploadedAt: nowTs(), uploadedLink: link }
      : x,
    ));
    // Write the deliverable into the project subfolders
    submitDeliverable(p.ref, p.sfId, link);
    addEvent(p.ref, {
      role: 'business-analyst',
      action: 'Deliverable Uploaded',
      detail: `${p.toConsultantName} uploaded "${p.sfLabel}" via KRONOS prompt → PowerBI synced`,
      color: '#10b981',
    });
    setTimeout(() => addEvent(p.ref, {
      role: 'orchestrator',
      action: 'KRONOS: Prompt Closed',
      detail: `Delivery loop complete for "${p.sfLabel}" — document verified, dashboard updated, lead notified`,
      color: '#00e5ff',
    }), 700);
  };

  const updateSubfolderDueDate = (ref: string, sfId: string, dueDate: string) => {
    setProjects(prev => ({
      ...prev,
      [ref]: {
        ...prev[ref],
        subfolders: { ...prev[ref].subfolders, [sfId]: { ...prev[ref].subfolders[sfId], dueDate } },
      },
    }));
    addEvent(ref, {
      role: 'moa-lead',
      action: 'Due Date Set',
      detail: `Lead set due date for subfolder ${sfId} → ${dueDate}`,
      color: '#f59e0b',
    });
  };

  return (
    <WorkspaceContext.Provider value={{
      projects, deliveryPrompts,
      assignBA, assignMOE, createSharePoint, createSubfolder,
      submitDeliverable, createMoeFolder, addJiraTicket, updateJiraTicket,
      sendDeliveryPrompt, acknowledgePrompt, requestDateChange,
      decideDateChange, consultantUploadDeliverable, updateSubfolderDueDate,
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() { return useContext(WorkspaceContext); }
