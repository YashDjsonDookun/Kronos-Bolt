# KRONOS PMO Intelligence Platform — 100 Agent Actions Reference Guide

## Overview

KRONOS features 7 specialized AI agents operating under an Orchestrator Master Controller. Each agent has specific responsibilities and actions. This guide maps all 100 actions to their executing agents and shows exactly what each agent can do.

---

## AGENT ARCHITECTURE

```
┌─────────────────────────────────────────────┐
│        ORCHESTRATOR MASTER CONTROLLER        │
│   Coordinates all agents, makes decisions    │
│   Monitors 1,000+ MAC3 + 10,000+ Livrables  │
└──────────────────┬──────────────────────────┘
                   │
       ┌───────────┼───────────┬──────────────┬─────────────┬──────────────┐
       │           │           │              │             │              │
   ┌───▼───┐  ┌────▼────┐  ┌──▼─────┐  ┌───▼────┐  ┌────▼─────┐  ┌───▼──────┐
   │  SLA  │  │  RISK   │  │REMINDER│  │REPORTING│  │COMPLIANCE│  │ESCALATION│
   │MONITOR│  │DETECTOR │  │ AGENT  │  │  AGENT  │  │  AGENT   │  │  AGENT   │
   │ 20    │  │  20     │  │  20    │  │  15     │  │  10      │  │  5       │
   │ACTIONS│  │ACTIONS  │  │ACTIONS │  │ACTIONS  │  │ACTIONS   │  │ACTIONS   │
   └───────┘  └─────────┘  └────────┘  └────────┘  └──────────┘  └──────────┘
```

---

## AGENT 1: ORCHESTRATOR MASTER CONTROLLER

**Role:** Strategic coordinator, cross-system sync, executive guidance
**Capabilities:** 10 actions (core orchestration, AI routing)

| # | Action | Description | Works With | Email Template |
|---|--------|-------------|-----------|---|
| 1 | Monitor All MAC3 Tickets | Real-time aggregation of 1,000+ JIRA MAC3 tickets | SLA Monitor, Risk Detector | ✗ |
| 2 | Distribute Tasks to Mini-Agents | Intelligent routing based on ticket type/urgency | All agents | ✗ |
| 3 | Create Daily Sync Report | Generates daily MAC3 movement synchronization | All agents | ✓ |
| 4 | Trigger Escalation Workflow | Initiates escalation when SLA breached | Escalation Agent | ✓ |
| 5 | Cross-Reference with PowerBI | Links JIRA tickets to PowerBI deliverables | Risk Detector | ✗ |
| 6 | Predict SLA Breaches (24h) | AI forecast next 24 hours | SLA Monitor | ✓ |
| 7 | Predict SLA Breaches (48h) | AI forecast next 48 hours | SLA Monitor | ✓ |
| 8 | Predict SLA Breaches (72h) | AI forecast next 72 hours | SLA Monitor | ✓ |
| 9 | Generate Weekly Executive Summary | C-level stakeholder summary | Reporting Agent | ✓ |
| 10 | Audit Data Consistency | Validates JIRA/Calitrack/PowerBI consistency | Compliance Agent | ✗ |

---

## AGENT 2: SLA MONITOR AGENT

**Role:** Tracks all SLA deadlines, alerts on breaches, calculates compliance
**Capabilities:** 20 actions (monitoring, forecasting, alerts)

| # | Action | Description | Output | Email Template |
|---|--------|-------------|--------|---|
| 11 | Track Chiffrage ACK SLA | Monitors 1-day SLA for chiffrage acknowledgment | Dashboard, Chatbot | ✗ |
| 12 | Track Chiffrage Delivery SLA | Monitors 7-day SLA for chiffrage delivery | Dashboard, Chatbot | ✗ |
| 13 | Track Devis ACK SLA | Monitors 1-day SLA for devis acknowledgment | Dashboard, Chatbot | ✗ |
| 14 | Track Devis Delivery SLA | Monitors 7-day SLA for devis delivery | Dashboard, Chatbot | ✗ |
| 15 | Track Deliverable SLA | Monitors delivery date SLA for all livrables | Deliverables Page | ✗ |
| 16 | Alert on SLA Warning (24h) | Sends alert when SLA will breach in 24h | Email + Chatbot | ✓ |
| 17 | Alert on SLA Warning (48h) | Sends alert when SLA will breach in 48h | Email + Chatbot | ✓ |
| 18 | Alert on SLA Warning (72h) | Sends alert when SLA will breach in 72h | Email + Chatbot | ✓ |
| 19 | Alert on SLA Breach | Immediate alert when SLA breached | Email + Toast | ✓ |
| 20 | Calculate Days Overdue | Computes exact days overdue per ticket | Tickets Table, Modal | ✗ |
| 21 | Generate SLA Health Report | Creates comprehensive SLA dashboard | Audit Page, Export | ✗ |
| 22 | Track MAC3 Lifecycle Stage | Monitors current workflow stage | Audit Page | ✗ |
| 23 | Identify Standby Tickets | Flags tickets frozen in standby state | Critical Risks, Chatbot | ✗ |
| 24 | Compare Calitrack vs JIRA | Cross-checks deliverables consistency | Audit Tab | ✗ |
| 25 | Validate Perimeter Assignment | Verifies deliverables assigned correctly | Deliverables Page | ✗ |
| 26 | Check SharePoint Link Status | Validates presence/accessibility of links | Deliverables, Critical Risks | ✗ |
| 27 | Verify Root Cause Documentation | Checks root cause properly documented | Audit, Critical Risks | ✗ |
| 28 | Calculate Penalty Exposure | Computes €penalty risk based on SLA | Dashboard, Chatbot | ✗ |
| 29 | Generate Compliance Score | Calculates overall compliance % | Audit, Dashboard | ✗ |
| 30 | Identify High-Risk Perimeters | Flags perimeters with breach rates | Chatbot | ✗ |

---

## AGENT 3: RISK DETECTOR AGENT

**Role:** Identifies anomalies, assesses workload, predicts failures, calculates exposure
**Capabilities:** 20 actions (analysis, detection, prediction)

| # | Action | Description | Output | Email Template |
|---|--------|-------------|--------|---|
| 31 | Detect Chiffrage Anomalies | Identifies unusual patterns in chiffrage behavior | Critical Risks | ✗ |
| 32 | Detect Devis Anomalies | Identifies unusual patterns in devis behavior | Critical Risks | ✗ |
| 33 | Flag Inactive Consultants | Identifies consultants not responding | Chatbot, Critical Risks | ✓ |
| 34 | Detect Pattern Delays | Identifies recurring delay patterns | Dashboard, Audit | ✗ |
| 35 | Analyze Workload Distribution | Checks if workload fairly distributed | Chatbot, Tickets | ✗ |
| 36 | Identify Budget Code Mismatches | Finds discrepancies between ticket/devis | Critical Risks | ✗ |
| 37 | Detect Missing Evidence Links | Identifies deliverables missing SharePoint links | Critical Risks, Dashboard | ✓ |
| 38 | Analyze Root Cause Patterns | Groups root causes to identify systemic issues | Audit, Chatbot | ✗ |
| 39 | Predict Cascading Failures | AI predicts downstream SLA failures | Dashboard, Chatbot | ✓ |
| 40 | Assess Client Impact | Estimates business impact per client | Chatbot, Export | ✗ |
| 41 | Identify Repeat Offenders | Flags consultants with multiple breaches | Audit, Chatbot | ✓ |
| 42 | Analyze Delivery Gaps | Studies planned vs actual delivery dates | Audit, Chatbot | ✗ |
| 43 | Check for Linked Devis Issues | Ensures devis linked to chiffrage consistent | Critical Risks | ✗ |
| 44 | Monitor Comment Frequency | Tracks activity to identify stalled tickets | Audit | ✗ |
| 45 | Calculate Risk Score | Generates risk score 0-100 per ticket | Dashboard, Modal | ✗ |
| 46 | Identify Critical Path Delays | Detects delays on critical path livrables | Dashboard, Chatbot | ✓ |
| 47 | Generate Risk Matrix | Creates probability vs impact matrix | Audit, Export | ✗ |
| 48 | Analyze Ticket Dependencies | Maps dependencies, identifies bottlenecks | Audit, Chatbot | ✗ |
| 49 | Benchmark Against Historical Data | Compares current vs historical trends | Audit | ✗ |
| 50 | Generate Risk Dashboard | Creates comprehensive risk dashboard | Dashboard, Export | ✗ |

---

## AGENT 4: REMINDER AUTOMATION AGENT

**Role:** Sends timely reminders, manages bulk notifications, escalates alerts
**Capabilities:** 20 actions (notifications, automation, bulk actions)

| # | Action | Description | Triggers | Email Template |
|---|--------|-------------|----------|---|
| 51 | Send First Reminder | Initial reminder at SLA warning threshold | User click | ✓ |
| 52 | Send Escalated Reminder | Second reminder with manager escalation | Auto 12h later | ✓ |
| 53 | Send Critical Alert | Final alert with C-level notification | Auto at SLA breach | ✓ |
| 54 | Send Bulk Reminders | Reminders to ALL overdue consultants | User click | ✓ |
| 55 | Send Per-Perimeter Reminders | Targeted reminders for specific perimeter | User click | ✓ |
| 56 | Acknowledge Receipt Reminder | Automated ACK reminder | Auto 6h after creation | ✓ |
| 57 | Deliver Proof Link Reminder | Reminder to submit SharePoint link | User click | ✓ |
| 58 | Document Root Cause Reminder | Reminder to document delay root cause | Auto 24h before SLA | ✓ |
| 59 | Update Status Reminder | Reminder to update JIRA status | User click | ✓ |
| 60 | Validate Devis Reminder | Reminder for client to validate devis | Auto 48h after delivery | ✓ |
| 61 | Comment Response Reminder | Reminder to respond to comments | User click | ✓ |
| 62 | Weekly Status Summary Email | Weekly summary to all stakeholders | Auto every Monday 8am | ✓ |
| 63 | Schedule Reminders 24h Before SLA | Auto-schedule reminders 24h prior | Orchestrator trigger | ✗ |
| 64 | Schedule Reminders 48h Before SLA | Auto-schedule reminders 48h prior | Orchestrator trigger | ✗ |
| 65 | Schedule Reminders 72h Before SLA | Auto-schedule reminders 72h prior | Orchestrator trigger | ✗ |
| 66 | Notify Manager on Inactive Consultant | Alerts manager of inactive consultant | Auto after 48h no update | ✓ |
| 67 | Notify Sponsor on Penalty Risk | Alerts sponsor when exposure ≥€100K | Auto threshold trigger | ✓ |
| 68 | Send Performance Report to PMO Lead | Daily performance report to PMO Lead | Auto 5pm CET | ✓ |
| 69 | Send Daily Digest | Daily digest of all MAC3/livrable activity | Auto 6am CET | ✓ |
| 70 | Send Customized Alert Notification | Alert notification personalized to recipient | User click | ✓ |

---

## AGENT 5: REPORTING & EXPORT AGENT

**Role:** Generates reports, exports in multiple formats, creates presentations
**Capabilities:** 15 actions (reporting, export, presentation)

| # | Action | Description | Format Output | Agent Acts |
|---|--------|-------------|-----------------|---|
| 71 | Export Audit Report PDF | Comprehensive audit report as PDF | .pdf (5-10 pages) | User/Auto |
| 72 | Export Audit Report Excel | Detailed audit report as Excel | .xlsx (4+ sheets) | User/Auto |
| 73 | Export Audit Report PowerPoint | Presentation-ready report | .pptx (6-8 slides) | User/Auto |
| 74 | Export Critical Risks Report | Critical risks with analysis | .pdf/.xlsx | User |
| 75 | Export SLA Health Dashboard | SLA metrics and visualizations | .pdf/.xlsx | User |
| 76 | Export Deliverables Tracker | Complete deliverables tracking | .pdf/.xlsx | User |
| 77 | Export Compliance Report | Compliance scores and KPIs | .pdf/.xlsx | User |
| 78 | Export Team Performance | Team metrics by consultant | .pdf/.xlsx | User |
| 79 | Export Perimeter Summary | Metrics for each perimeter | .pdf/.xlsx | User |
| 80 | Export MAC3 Breakdown | Detailed MAC3 ticket breakdown | .pdf/.xlsx | User |
| 81 | Schedule Report for Email Distribution | Plans automated report delivery | Email schedule | Auto |
| 82 | Generate Executive Brief | 1-page executive summary | .pdf | User |
| 83 | Generate Committee Report | Formal report for steering committee | .pdf/.pptx | User |
| 84 | Export Trend Analysis | Historical trend analysis report | .pdf/.xlsx | User |
| 85 | Export Consultant Utilization | Workload metrics per consultant | .pdf/.xlsx | User |

---

## AGENT 6: COMPLIANCE & AUDIT AGENT

**Role:** Ensures compliance, validates documentation, verifies access, audits trails
**Capabilities:** 10 actions (compliance, validation, audit)

| # | Action | Description | Checks | Output |
|---|--------|-------------|--------|--------|
| 86 | Validate SLA Documentation | Ensures all SLA dates documented | JIRA, Calitrack, PowerBI | Audit Tab |
| 87 | Verify Audit Trail | Checks complete audit trail exists | JIRA history | Audit Log |
| 88 | Validate Evidence Links | Confirms deliverables have proof links | SharePoint links | Report |
| 89 | Check Authorization Levels | Validates proper authorization | User roles | Compliance Tab |
| 90 | Generate Compliance Certificate | Creates compliance certificate | Audit data | .pdf |
| 91 | Flag Non-Compliance Items | Identifies compliance violations | All processes | Dashboard |
| 92 | Validate Data Retention | Ensures retention policies followed | Data age | Compliance Report |
| 93 | Check Access Permissions | Validates access permissions per role | RBAC | Audit Report |
| 94 | Generate Audit Checklist | Creates comprehensive audit checklist | All requirements | .pdf/.xlsx |
| 95 | Sign-Off on Compliance | Provides compliance sign-off | All checks passed | Certificate |

---

## AGENT 7: ESCALATION AGENT

**Role:** Manages escalation workflow, routes to appropriate authority
**Capabilities:** 5 actions (escalation, routing, legal)

| # | Action | Description | To | Email Template |
|---|--------|-------------|-----|---|
| 96 | Escalate to Line Manager | Routes to consultant's direct manager | manager@accenture.com | ✓ |
| 97 | Escalate to PMO Lead | Routes to PMO leadership | pmo-lead@accenture.com | ✓ |
| 98 | Escalate to Account Manager | Routes to client account manager | account-mgr@accenture.com | ✓ |
| 99 | Escalate to Project Sponsor | Routes to project sponsor + penalty warning | sponsor@accenture.com | ✓ |
| 100 | Trigger Legal Review | Routes to legal for breach impact assessment | legal@accenture.com | ✓ |

---

## ACTION EXECUTION FLOW EXAMPLES

### Example 1: SLA Breach Response (Actions 11-20, 51-53, 96-97)
```
1. SLA Monitor (Action 12) → Tracks 7-day Chiffrage delivery
2. Action 19 → Alert on SLA Breach
3. Reminder Agent (Action 53) → Send Critical Alert email
4. Risk Detector (Action 46) → Identify Critical Path Delays
5. Escalation Agent (Action 97) → Escalate to PMO Lead
6. Orchestrator → Routes next actions based on response
```

### Example 2: Bulk Reminder to Overloaded Team
```
1. Risk Detector (Action 35) → Analyze Workload Distribution
2. Orchestrator (Action 2) → Triggers Reminder Agent
3. Reminder Agent (Action 54) → Send Bulk Reminders
4. Action 63-65 → Schedule 24h/48h/72h follow-ups
5. Reminder Agent (Action 62) → Weekly summary email
```

### Example 3: Compliance Audit Generation
```
1. Compliance Agent (Actions 86-94) → Run all checks
2. Orchestrator (Action 10) → Audit Data Consistency
3. SLA Monitor (Action 29) → Generate Compliance Score
4. Reporting Agent (Action 71-73) → Export PDF/Excel/PPT
5. Compliance Agent (Action 95) → Sign-off on Compliance
```

---

## CHATBOT COMMAND → AGENT ROUTING

| User Asks | Agents Involved | Actions Triggered |
|-----------|-----------------|-------------------|
| "Who should I remind today?" | Reminder Agent → Orchestrator | 54, 63-65 |
| "Forecast SLA breaches" | SLA Monitor → Orchestrator | 6-8, 16-18 |
| "Show critical risks" | Risk Detector → Orchestrator | 31-50 |
| "Consultant workload" | Risk Detector → Orchestrator | 33, 35, 41 |
| "Show audit readiness" | Compliance Agent → Reporting Agent | 86-94, 71-73 |
| "Send bulk reminders" | Reminder Agent → Escalation Agent | 54, 97 |
| "Generate report" | Reporting Agent → Orchestrator | 71-85 |
| "Escalate ticket" | Escalation Agent → Reminder Agent | 96-99, 51-53 |

---

## ACTION AVAILABILITY BY PAGE

### Dashboard
- SLA Monitor: Actions 11-15, 21, 28-30
- Risk Detector: Actions 31-32, 39-40, 45, 47
- Reminder Agent: Actions 51-53
- Reporting Agent: Actions 71, 75
- UI: Export PDF/Excel/PPT (Actions 71-73)

### Critical Risks
- SLA Monitor: Actions 11-15, 26
- Risk Detector: Actions 31-37
- Reminder Agent: Actions 51-55
- Escalation Agent: Actions 96-99
- UI: Send Reminder, Escalate buttons

### Tickets
- SLA Monitor: Actions 11-15, 20
- Reminder Agent: Actions 51-53
- Escalation Agent: Actions 96-97
- UI: View, Remind, Escalate, Link buttons

### Deliverables
- SLA Monitor: Actions 15, 26
- Compliance Agent: Actions 88, 92
- Reporting Agent: Action 76
- UI: Export, Filter, Search

### Audit
- All agents: All 100 actions (comprehensive view)
- Tab 1 (Compliance): Actions 86-95
- Tab 2 (KPIs): Actions 11-30, 78-79
- Tab 3 (Lifecycle): Actions 22
- Tab 4 (Activity): Actions 1-100 (log)
- Tab 5 (FAQ): Actions 1-100 (documentation)
- UI: Export PDF/Excel/PPT (Actions 71-73)

---

## EMAIL TEMPLATE AVAILABILITY

**Agents sending emails:** Reminder Agent, Escalation Agent, Orchestrator

**Email-enabled actions:**
- Actions 3, 4: Daily sync, Escalation workflow
- Actions 6-8: 24h/48h/72h forecasts
- Actions 9: Executive summary
- Actions 16-19: SLA alerts
- Actions 51-62: Reminder variations
- Actions 68-70: Digest, customized notifications
- Actions 96-100: Escalations

**Templates auto-filled:** Consultant name, MAC3 Ref, Deadline, Penalty amount, etc.

---

## PERFORMANCE METRICS

| Agent | Avg Response Time | Concurrency | Scalability |
|-------|-------------------|-------------|------------|
| Orchestrator | <100ms | Single | Coordinates others |
| SLA Monitor | <50ms | 20 concurrent | 1,000+ tickets |
| Risk Detector | <200ms | 10 concurrent | 10,000+ livrables |
| Reminder Agent | <100ms | 20 concurrent | 1,000+ emails/day |
| Reporting Agent | <2000ms | 5 concurrent | Export size <5MB |
| Compliance Agent | <150ms | 10 concurrent | All checks |
| Escalation Agent | <200ms | 5 concurrent | 100+ escalations/day |

---

## INTEGRATION POINTS

- **JIRA:** Real-time MAC3 ticket sync (SLA Monitor, Risk Detector)
- **Calitrack:** Deliverable tracking (Compliance Agent, Risk Detector)
- **PowerBI:** KPI/trend data (Risk Detector, Reporting Agent)
- **Outlook:** Email send via mailto (Reminder Agent, Escalation Agent)
- **SharePoint:** Proof link validation (Compliance Agent)

---

## TROUBLESHOOTING

**Agent not responding:**
- Check Orchestrator status
- Verify agent load (<50% capacity)
- Check email service if Reminder/Escalation stuck

**Email not opening:**
- Verify mailto template formatting
- Check recipient email validity
- Ensure Outlook installed locally

**Reports not exporting:**
- Verify data freshness (should be <5min old)
- Check file permissions
- Ensure <5MB file size limit

**SLA forecast inaccurate:**
- Verify Calitrack sync (should be 100%)
- Check JIRA data freshness
- Recalculate via Orchestrator sync

---

**Document Version:** 1.0
**Last Updated:** April 17, 2026
**Total Actions:** 100
**Total Agents:** 7 (+ 1 Orchestrator)
**Status:** Production Ready
