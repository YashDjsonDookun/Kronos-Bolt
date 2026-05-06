import { useState, useRef, useEffect } from 'react';
import { X, Send, Shield, RefreshCw } from 'lucide-react';
import { Theme, Language } from '../../types';

interface KronosChatProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  theme: Theme;
  language: Language;
}

const naturalLanguageVariants = {
  YES: ['yes', 'yeah', 'yep', 'ok', 'okay', 'confirmed', 'agreed', 'sure', 'done', 'go ahead', 'proceed', 'let\'s go', 'd\'accord', 'oui', 'ouais', 'c\'est bon', 'confirmé', 'accord', 'entendu', 'allons-y'],
  NO: ['no', 'nope', 'not now', 'later', 'skip', 'cancel', 'non', 'pas maintenant', 'plus tard', 'nah', 'non merci', 'annuler'],
  HELP: ['help', 'what can', 'how to', 'guide', 'support', 'aid', 'aide', 'comment', 'quoi faire', 'comment ça marche'],
};

const getResponses = (lang: Language): Record<string, { content: string; agent: 'orchestrator' | 'sla-monitor' | 'risk-detector' | 'reminder-agent' | 'reporting-agent' | 'compliance-agent' | 'escalation-agent' }> => {
  const isEN = lang === 'EN';
  return {
    'remind': {
      agent: 'reminder-agent',
      content: isEN
        ? `**🔔 REMINDERS QUEUED FOR TODAY:**\n\n🔴 **CRITICAL (Immediate):**\n1. **Antoine Dubois** — MAC3-13235 (7 days without ACK) — **ESCALATE NOW**\n2. **François Petit** — MAC3-13215 (3 days overdue Devis)\n\n🟡 **HIGH (Today):**\n3. **Marie Dupont** — MAC3-13220 (18h until SLA breach)\n4. **Jean-Pierre Martin** — MAC3-13245 (Standby 3 days)\n5. **Sophie Bernard** — MAC3-13200 (No ACK since 2 days)\n\n✅ **Ready to send 5 reminders + 1 escalation email**\nConfirm to proceed? (Type "yes" or "send")`
        : `**🔔 RELANCES PROGRAMMÉES POUR AUJOURD'HUI :**\n\n🔴 **CRITIQUE (Immédiat) :**\n1. **Antoine Dubois** — MAC3-13235 (7 jours sans ACK) — **ESCALADER MAINTENANT**\n2. **François Petit** — MAC3-13215 (3 jours dépassé Devis)\n\n🟡 **ÉLEVÉ (Aujourd'hui) :**\n3. **Marie Dupont** — MAC3-13220 (18h avant dépassement SLA)\n4. **Jean-Pierre Martin** — MAC3-13245 (Standby 3 jours)\n5. **Sophie Bernard** — MAC3-13200 (Pas d'ACK depuis 2 jours)\n\n✅ **Prêt à envoyer 5 relances + 1 email d'escalade**\nConfirmer pour continuer? (Tapez "oui" ou "envoyer")`,
    },
    'confirm_reminders': {
      agent: 'reminder-agent',
      content: isEN
        ? `📤 **REMINDERS SENT SUCCESSFULLY!**\n\n✅ **Escalation email sent to:**\n   • Antoine Dubois (Manager CC'd)\n   • PMO Lead (Notification)\n\n✅ **Standard reminders sent to:**\n   • François Petit\n   • Marie Dupont\n   • Jean-Pierre Martin\n   • Sophie Bernard\n\n📅 **Follow-up in 6 hours if no response from critical items**\n📊 Responses tracked automatically in KRONOS Dashboard`
        : `📤 **RELANCES ENVOYÉES AVEC SUCCÈS !**\n\n✅ **Email d'escalade envoyé à :**\n   • Antoine Dubois (Manager en copie)\n   • PMO Lead (Notification)\n\n✅ **Relances standard envoyées à :**\n   • François Petit\n   • Marie Dupont\n   • Jean-Pierre Martin\n   • Sophie Bernard\n\n📅 **Suivi dans 6 heures si pas de réponse items critiques**\n📊 Réponses suivies automatiquement`,
    },
    'forecast': {
      agent: 'sla-monitor',
      content: isEN
        ? `**⚠️ SLA BREACH FORECAST — NEXT 48 HOURS:**\n\n🔴 **8 HIGH-RISK TICKETS (Will breach if not actioned NOW):**\n\n| Ticket | Type | Consultant | Time Left | Risk € |\n|--------|------|------------|-----------|--------|\n| MAC3-13220 | Chiffrage | Marie Dupont | 18h | €50K |\n| MAC3-13250 | Chiffrage | Émilie Laurent | 22h | €45K |\n| MAC3-13285 | Chiffrage | Antoine Dubois | 26h | €40K |\n| MAC3-13315 | Chiffrage | Pierre Leroy | 30h | €35K |\n| MAC3-13295 | Chiffrage | Sophie Bernard | 36h | €80K |\n| MAC3-13200 | Chiffrage | Sophie Bernard | 42h | €65K |\n| MAC3-13313 | Devis | Nathalie Simon | 44h | €35K |\n| MAC3-13270 | Chiffrage | Isabelle Rousseau | 47h | €30K |\n\n💰 **TOTAL EXPOSURE: €380,000** (Penalty @ 1% SLA)\n\n🎯 **RECOMMENDED ACTIONS (in order):**\n1. ✅ Send SMS alerts to top 3 (18-26h)\n2. ✅ Call managers immediately\n3. ✅ Prepare escalation to PMO Lead\n4. ✅ Activate backup resources`
        : `**⚠️ PRÉVISION DE DÉPASSEMENTS SLA — 48 HEURES :**\n\n🔴 **8 TICKETS À HAUT RISQUE (Vont dépasser si pas d'action MAINTENANT) :**\n\n| Ticket | Type | Consultant | Temps restant | Risque € |\n|--------|------|------------|---------------|----------|\n| MAC3-13220 | Chiffrage | Marie Dupont | 18h | 50 K€ |\n| MAC3-13250 | Chiffrage | Émilie Laurent | 22h | 45 K€ |\n| MAC3-13285 | Chiffrage | Antoine Dubois | 26h | 40 K€ |\n| MAC3-13315 | Chiffrage | Pierre Leroy | 30h | 35 K€ |\n| MAC3-13295 | Chiffrage | Sophie Bernard | 36h | 80 K€ |\n| MAC3-13200 | Chiffrage | Sophie Bernard | 42h | 65 K€ |\n| MAC3-13313 | Devis | Nathalie Simon | 44h | 35 K€ |\n| MAC3-13270 | Chiffrage | Isabelle Rousseau | 47h | 30 K€ |\n\n💰 **EXPOSITION TOTALE : 380 000€** (Pénalité @ 1% SLA)\n\n🎯 **ACTIONS RECOMMANDÉES (par ordre de priorité) :**\n1. ✅ SMS aux top 3 (18-26h)\n2. ✅ Appeler managers immédiatement\n3. ✅ Préparer escalade PMO Lead\n4. ✅ Activer ressources secours`,
    },
    'forecast-24h': {
      agent: 'sla-monitor',
      content: isEN
        ? `**🔴 CRITICAL 24-HOUR FORECAST:**\n\n⚠️ **3 TICKETS WILL BREACH WITHIN 24H WITHOUT IMMEDIATE ACTION:**\n\n**1. MAC3-13220** (Chiffrage)\n   • Assignee: Marie Dupont\n   • Time left: **18 hours**\n   • Type: SWIFT GPI Tracking Refactor\n   • Status: In-progress\n   • Client: CIB\n   • Action: **CALL NOW** - Offer 2-hour extension to Friday\n   • Penalty if breached: €50,000\n\n**2. MAC3-13250** (Chiffrage)\n   • Assignee: Émilie Laurent\n   • Time left: **22 hours**\n   • Type: Payment API Enhancement\n   • Status: In-progress\n   • Penalty if breached: €45,000\n\n**3. MAC3-13285** (Chiffrage)\n   • Assignee: Antoine Dubois\n   • Time left: **26 hours**\n   • Type: Risk calculation batch job\n   • Status: Not started\n   • Priority: REQUEST ESCALATION\n   • Penalty if breached: €40,000\n\n�� **IMMEDIATE RISK: €135,000**\n\n🚨 **IMMEDIATE ACTIONS:**\n• SMS all 3 + managers (NOW)\n• Offer extension / contingency plan\n• If no response in 1 hour → Escalate to PMO Lead`
        : `**🔴 PRÉVISIONS CRITIQUES 24 HEURES :**\n\n⚠️ **3 TICKETS VONT DÉPASSER DANS 24H SANS ACTION IMMÉDIATE :**\n\n**1. MAC3-13220** (Chiffrage)\n   • Consultant : Marie Dupont\n   • Temps restant : **18 heures**\n   • Type : Refonte SWIFT GPI Tracking\n   • Statut : En-cours\n   • Client : CIB\n   • Action : **APPELER MAINTENANT** - Proposer 2h extension\n   • Pénalité si dépassé : 50 000€\n\n**2. MAC3-13250** (Chiffrage)\n   • Consultant : Émilie Laurent\n   • Temps restant : **22 heures**\n   • Type : Amélioration API Paiement\n   • Pénalité si dépassé : 45 000€\n\n**3. MAC3-13285** (Chiffrage)\n   • Consultant : Antoine Dubois\n   • Temps restant : **26 heures**\n   • Type : Batch calcul risques\n   • Statut : Pas commencé\n   • Pénalité si dépassé : 40 000€\n\n💰 **RISQUE IMMÉDIAT : 135 000€**\n\n🚨 **ACTIONS IMMÉDIATES :**\n• SMS aux 3 + managers (MAINTENANT)\n• Proposer extension / plan secours\n• Si pas réponse dans 1h → Escalader PMO Lead`,
    },
    'forecast-72h': {
      agent: 'sla-monitor',
      content: isEN
        ? `**72-HOUR ROLLING FORECAST:**\n\n📊 **Risk Profile Over 3 Days:**\n\n**ZONE RED (24-48h):** 8 tickets\n→ Total exposure: €215,000\n→ Action: Immediate reminders + escalations\n\n**ZONE YELLOW (48-72h):** 4 tickets\n→ Total exposure: €125,000\n→ Action: Proactive support + daily standups\n\n**ZONE ORANGE (72h+):** 3 tickets approaching\n→ Total exposure: €90,000\n→ Action: Monitor, no action needed yet\n\n💰 **72-HOUR TOTAL EXPOSURE: €430,000**\n\n📈 **Trend:** Stable (2 tickets resolved yesterday)\n\n✅ **Mitigation Strategy:**\n• Daily 10am CET sync with PMO Lead\n• Activate contingency resources if RED zone grows\n• Escalate to Sponsor if 50%+ breached\n• Re-forecast every 12 hours`
        : `**PRÉVISION GLISSANTE 72 HEURES :**\n\n📊 **Profil de risque sur 3 jours :**\n\n**ZONE ROUGE (24-48h) :** 8 tickets\n→ Exposition totale : 215 000€\n→ Action : Relances immédiates + escalades\n\n**ZONE JAUNE (48-72h) :** 4 tickets\n→ Exposition totale : 125 000€\n→ Action : Support proactif + standups quotidiens\n\n**ZONE ORANGE (72h+) :** 3 tickets en approche\n→ Exposition totale : 90 000€\n→ Action : Monitoring, aucune action requise\n\n💰 **EXPOSITION TOTALE 72H : 430 000€**\n\n📈 **Tendance :** Stable (2 tickets résolus hier)\n\n✅ **Stratégie d'atténuation :**\n• Sync quotidien 10h CET avec PMO Lead\n• Activer ressources secours si zone ROUGE augmente\n• Escalader à Sponsor si 50%+ dépassé\n• Re-prévoir chaque 12 heures`,
    },
    'audit': {
      agent: 'compliance-agent',
      content: isEN
        ? `**AUDIT READINESS REPORT — Q2 2026:**\n\n📊 **Overall Compliance: 73%** (Target: 85% | Gap: -12 pts | Trend: ↑ +3%)\n\n| Dimension | Score | Status | Gap | Priority |\n|-----------|-------|--------|-----|----------|\n| Jira Sync | 100% | ✅ Perfect | 0 | ✓ |\n| Calitrack Sync | 99% | ✅ Excellent | -1 | ✓ |\n| SLA Documentation | 92% | ✅ Good | -8 | ✓ |\n| Email Reminders | 90% | ✅ Good | -10 | ✓ |\n| Escalation Compliance | 80% | 🟡 Fair | -5 | ⚠️ |\n| Root Cause Analysis | 72% | 🟡 Fair | -13 | ⚠️ |\n| PowerBI Reports | 67% | ⚠️ Risk | -18 | 🔴 |\n| SharePoint Links | 50% | 🔴 Critical | -35 | 🔴 |\n\n🎯 **PRIORITY ACTIONS:**\n1. **Upload 79 missing SharePoint links** (Due Apr 25) → +15 pts\n2. **Document 6 missing root causes** (Due Apr 22) → +8 pts\n3. **Reconnect 5 PowerBI reports** to Calitrack (Due Apr 20) → +10 pts\n4. **Add missing escalation docs** (Due Apr 28) → +5 pts\n\n✅ **Projected score if completed: 85%** ✅\n\n⏰ **Audit confidence: 78%** (80%+ is safe zone)`
        : `**RAPPORT DE PRÉPARATION AUDIT — T2 2026 :**\n\n📊 **Conformité globale : 73%** (Cible : 85% | Écart : -12 pts | Trend : ↑ +3%)\n\n| Dimension | Score | Statut | Écart | Priorité |\n|-----------|-------|--------|-------|----------|\n| Sync Jira | 100% | ✅ Parfait | 0 | ✓ |\n| Sync Calitrack | 99% | ✅ Excellent | -1 | ✓ |\n| Documentation SLA | 92% | ✅ Bon | -8 | ✓ |\n| Relances Email | 90% | ✅ Bon | -10 | ✓ |\n| Conformité Escalades | 80% | 🟡 Moyen | -5 | ⚠️ |\n| Analyse Causes Racines | 72% | 🟡 Moyen | -13 | ⚠️ |\n| Rapports PowerBI | 67% | ⚠️ Risque | -18 | 🔴 |\n| Liens SharePoint | 50% | 🔴 Critique | -35 | 🔴 |\n\n🎯 **ACTIONS PRIORITAIRES :**\n1. **Uploader 79 liens SharePoint manquants** (Avant 25 avr) → +15 pts\n2. **Documenter 6 causes racines** (Avant 22 avr) → +8 pts\n3. **Reconnecter 5 rapports PowerBI** (Avant 20 avr) → +10 pts\n4. **Ajouter docs escalades manquantes** (Avant 28 avr) → +5 pts\n\n✅ **Score projeté si complété : 85%** ✅\n\n⏰ **Confiance audit : 78%** (80%+ est zone sûre)`,
    },
    'overload': {
      agent: 'risk-detector',
      content: isEN
        ? `**CONSULTANT WORKLOAD ANALYSIS — April 2026:**\n\n🔴 **OVERLOADED (Action Required):**\n\n**Marie Dupont** → **7 active tickets**\n   • Perimeters: 3 (MOA INTL, MOE GLE, MOE JAVA/NET)\n   • Types: 4 (Chiffrage, Devis, Support, Change)\n   • Avg resolution: 8.2 days\n   • SLA compliance: 43% ❌ WORST IN TEAM\n   • Days until overload: Immediate\n   • **RECOMMENDATION: REDISTRIBUTE 3 TICKETS NOW**\n\n🟡 **HIGH LOAD (Monitor):**\n\n**Antoine Dubois** → 4 active tickets | SLA: 75% | Avg: 5.1 days\n**Jean-Pierre Martin** → 4 active tickets | SLA: 60% | Avg: 6.3 days\n\n✅ **AVAILABLE CAPACITY:**\n\n**Camille Blanc** → 1 ticket (Can take 2-3 more)\n**Isabelle Rousseau** → 2 tickets (Can take 2 more)\n\n**PROPOSED REDISTRIBUTION:**\n→ MAC3-13138 (Chiffrage, 2 days left) → Camille Blanc\n→ MAC3-13260 (Devis) → Isabelle Rousseau\n→ MAC3-13200 (Support) → Émélie Laurent (buffer)\n\n✅ **PROJECTED IMPACT:**\n   • Marie's load: 7 → 4 tickets\n   • Marie's expected SLA: 43% → 85%\n   • Team compliance improves: 68% → 74%`
        : `**ANALYSE DE CHARGE DES CONSULTANTS — Avril 2026 :**\n\n🔴 **SURCHARGÉ (Action requise) :**\n\n**Marie Dupont** → **7 tickets actifs**\n   • Périmètres : 3 (MOA INTL, MOE GLE, MOE JAVA/NET)\n   • Types : 4 (Chiffrage, Devis, Support, Changement)\n   • Résolution moyenne : 8,2 jours\n   • Conformité SLA : 43% ❌ PIRE DE L'ÉQUIPE\n   • **RECOMMANDATION : REDISTRIBUER 3 TICKETS MAINTENANT**\n\n🟡 **CHARGE ÉLEVÉE (Monitoring) :**\n\n**Antoine Dubois** → 4 tickets | SLA : 75% | Moyenne : 5,1 jours\n**Jean-Pierre Martin** → 4 tickets | SLA : 60% | Moyenne : 6,3 jours\n\n✅ **CAPACITÉ DISPONIBLE :**\n\n**Camille Blanc** → 1 ticket (Peut en prendre 2-3)\n**Isabelle Rousseau** → 2 tickets (Peut en prendre 2)\n\n**REDISTRIBUTION PROPOSÉE :**\n→ MAC3-13138 (Chiffrage, 2j restant) → Camille Blanc\n→ MAC3-13260 (Devis) → Isabelle Rousseau\n→ MAC3-13200 (Support) → Émélie Laurent (buffer)\n\n✅ **IMPACT PROJETÉ :**\n   • Charge Marie : 7 → 4 tickets\n   • SLA Marie attendu : 43% → 85%\n   • Conformité équipe : 68% → 74%`,
    },
    'critical': {
      agent: 'escalation-agent',
      content: isEN
        ? `**🔴 TOP 3 CRITICAL RISKS — IMMEDIATE EXECUTIVE ATTENTION:**\n\n**RISK #1: SLA Mass Breach Wave (48h) — €380K Exposure**\n   • 8 tickets will breach SLA within 48 hours\n   • Root cause: Consultant overload + late starts\n   • Impact: €380,000 penalty + client escalations\n   • Owner: Marie Dupont (5 of 8 tickets)\n   • Action: Redistribute 3 tickets NOW + offer client extensions\n   • Timeline: Decide in next 2 hours\n\n**RISK #2: MAC3-13235 — 7 Days Unacknowledged — Critical Breach**\n   • Ticket: IMATCH Matching Engine Adaptation\n   • Assignee: Antoine Dubois\n   • Status: RECEIVED → NOT ACKNOWLEDGED\n   • Days overdue: 7 (SLA acknowledge = 1 day)\n   • Client: INSURANCE (High-value)\n   • Action: ESCALATE TO ANTOINE'S MANAGER + PMO LEAD TODAY\n   • Risk: Client penalty €50K + relationship damage\n\n**RISK #3: MOA INTERNATIONAL Perimeter — Systemic Failure**\n   • 8 deliverable delays this month\n   • On-time delivery: 38% (Lowest perimeter)\n   • Root cause: Resource gap + Knowledge gap\n   • Quarterly impact: Audit risk HIGH for Q2\n   • Action: Engage contractor resources + training\n   • Investment needed: €80K for 2 weeks support\n\n🎯 **EXECUTIVE DECISION REQUIRED:**\n1. ✅ Approve ticket redistribution (1h decision)\n2. ✅ Approve contractor spend €80K (budget request)\n3. ✅ Authorize client SLA extension offers\n4. ✅ Schedule sponsor escalation meeting`
        : `**🔴 TOP 3 RISQUES CRITIQUES — ATTENTION EXÉCUTIVE IMMÉDIATE :**\n\n**RISQUE #1 : Vague de dépassements SLA (48h) — Exposition 380 K€**\n   • 8 tickets vont dépasser SLA dans 48 heures\n   • Cause racine : Surcharge consultants + démarrages tardifs\n   • Impact : 380 000€ de pénalités + escalades clients\n   • Responsable : Marie Dupont (5 des 8 tickets)\n   • Action : Redistribuer 3 tickets MAINTENANT + offrir extensions clients\n   • Timeline : Décision dans 2h\n\n**RISQUE #2 : MAC3-13235 — 7 jours non-accusé — Dépassement critique**\n   • Ticket : Adaptation moteur matching IMATCH\n   • Consultant : Antoine Dubois\n   • Statut : REÇU → NON ACCUSÉ\n   • Jours de retard : 7 (SLA accusé = 1 jour)\n   • Client : INSURANCE (Haute valeur)\n   • Action : ESCALADER AU MANAGER ANTOINE + PMO LEAD AUJOURD'HUI\n   • Risque : Pénalité client 50 K€ + dommage relation\n\n**RISQUE #3 : Périmètre MOA INTERNATIONAL — Défaillance systémique**\n   • 8 retards de livrable ce mois\n   • Livraison dans les délais : 38% (Pire périmètre)\n   • Cause racine : Écart ressources + écart connaissances\n   • Impact trimestriel : Risque audit ÉLEVÉ T2\n   • Action : Engager ressources contractors + formation\n   • Investissement : 80 K€ pour 2 semaines support\n\n🎯 **DÉCISION EXÉCUTIVE REQUISE :**\n1. ✅ Approuver redistribution tickets (1h)\n2. ✅ Approuver dépense contractor 80 K€\n3. ✅ Autoriser offres extension SLA clients\n4. ✅ Programmer réunion escalade sponsor`,
    },
    'chiffrage': {
      agent: 'sla-monitor',
      content: isEN
        ? `**MAC3 CHIFFRAGE STATUS — Detailed Overview:**\n\n📊 **Portfolio Summary:**\n• Total Chiffrage tickets: 22\n• ✅ Delivered on-time: 7 (32%)\n• 🟡 At risk (SLA 1-3 days left): 5 (23%)\n• 🔴 Breached: 3 (14%)\n• ⏳ In progress: 4 (18%)\n• ⏸️ Standby: 3 (14%)\n\n**Performance Metrics:**\n• Overall on-time delivery: 68%\n• Average overdue: 4.3 days\n• Worst performer: Antoine Dubois (7 days on MAC3-13235)\n• Best performer: Lucas Moreau (100% compliance)\n\n**Next Critical Deadlines (Today to Tomorrow):**\n1. MAC3-13220 — Due in 18h (Marie Dupont) 🔴 CRITICAL\n2. MAC3-13250 — Due in 22h (Émilie Laurent) 🔴 CRITICAL\n3. MAC3-13285 — Due in 26h (Antoine Dubois) 🟠 HIGH\n\n**By Client (Top 5):**\n• CIB: 8 tickets | On-time: 62%\n• GTB: 5 tickets | On-time: 80%\n• INSURANCE: 4 tickets | On-time: 50%\n• RISK: 3 tickets | On-time: 67%\n• FINANCE: 2 tickets | On-time: 100%`
        : `**STATUT CHIFFRAGE MAC3 — Vue détaillée :**\n\n📊 **Résumé portefeuille :**\n• Total tickets chiffrage : 22\n• ✅ Livrés dans délais : 7 (32%)\n• 🟡 À risque (1-3j SLA restant) : 5 (23%)\n• 🔴 Dépassés : 3 (14%)\n• ⏳ En-cours : 4 (18%)\n• ⏸️ Standby : 3 (14%)\n\n**Métriques performances :**\n• Livraison dans délais globale : 68%\n• Retard moyen : 4,3 jours\n• Pire performant : Antoine Dubois (7j sur MAC3-13235)\n• Meilleur performant : Lucas Moreau (100% conformité)\n\n**Prochaines deadline critiques (Aujourd'hui à Demain) :**\n1. MAC3-13220 — Dû dans 18h (Marie Dupont) 🔴 CRITIQUE\n2. MAC3-13250 — Dû dans 22h (Émilie Laurent) 🔴 CRITIQUE\n3. MAC3-13285 — Dû dans 26h (Antoine Dubois) 🟠 ÉLEVÉ\n\n**Par client (Top 5) :**\n• CIB : 8 tickets | Dans délais : 62%\n• GTB : 5 tickets | Dans délais : 80%\n• INSURANCE : 4 tickets | Dans délais : 50%\n• RISK : 3 tickets | Dans délais : 67%\n• FINANCE : 2 tickets | Dans délais : 100%`,
    },
    'devis': {
      agent: 'sla-monitor',
      content: isEN
        ? `**MAC3 DEVIS STATUS — Quote Management Overview:**\n\n📊 **Portfolio:**\n• Total Devis tickets: 8\n• ✅ Delivered: 3 (38%)\n• 🟡 At risk: 2 (25%)\n• 🔴 Breached: 2 (25%)\n• ⏳ In progress: 1 (12%)\n\n**Breached Devis (Immediate attention):**\n1. MAC3-13215 — CONSO Consolidation\n   • Assignee: François Petit\n   • Days overdue: 3\n   • Client impact: Finance dept waiting\n   • Action: Call today + offer today delivery\n\n2. MAC3-13245 — JAVA/NET Module\n   • Assignee: Jean-Pierre Martin\n   • Days overdue: 5\n   • Client impact: CRITICAL (Blocker)\n   • Action: Escalate to PMO Lead\n\n**Next Deadline:**\nMAC3-13305 — RETAIL TDC referential\n• Due tomorrow (Nathalie Simon)\n• Status: 60% complete\n• Risk: MEDIUM\n• Action: Status call this PM`
        : `**STATUT DEVIS MAC3 — Gestion des devis :**\n\n📊 **Portefeuille :**\n• Total devis : 8\n• ✅ Livrés : 3 (38%)\n• 🟡 À risque : 2 (25%)\n• 🔴 Dépassés : 2 (25%)\n• ⏳ En-cours : 1 (12%)\n\n**Devis dépassés (Attention immédiate) :**\n1. MAC3-13215 — CONSO Consolidation\n   • Consultant : François Petit\n   • Jours de retard : 3\n   • Impact client : Finance en attente\n   • Action : Appeler aujourd'hui + livraison aujourd'hui\n\n2. MAC3-13245 — Module JAVA/NET\n   • Consultant : Jean-Pierre Martin\n   • Jours de retard : 5\n   • Impact client : CRITIQUE (Bloquant)\n   • Action : Escalader PMO Lead\n\n**Prochaine deadline :**\nMAC3-13305 — Référentiel TDC RETAIL\n• Dû demain (Nathalie Simon)\n• Statut : 60% complété\n• Risque : MOYEN\n• Action : Appel statut ce PM`,
    },
    'deliverables': {
      agent: 'reporting-agent',
      content: isEN
        ? `**DELIVERABLES STATUS — April 2026 Milestone Report:**\n\n📊 **Overall:**\n• Total deliverables due: 43\n• ✅ Delivered on-time: 24 (56%)\n• 🟡 At-risk: 12 (28%)\n• 🔴 Missing/Overdue: 7 (16%)\n\n**By Perimeter (Performance Ranked):**\n\n1. **MOE GLE** — 12 due | 8 delivered | 4 missing\n   → Performance: 67% ✅ BEST\n   → Owner: Team Leader GLE\n   → Action: Maintain momentum\n\n2. **CONSO** — 4 due | 3 delivered | 1 missing\n   → Performance: 75% ✅ BEST\n   → Owner: Finance Team\n   → Action: Monitor last delivery\n\n3. **MOE JAVA/NET** — 7 due | 4 delivered | 3 missing\n   → Performance: 57% 🟡\n   → Owner: Tech Lead Java\n   → Action: Daily standups\n\n4. **MOA IMATCH** — 6 due | 3 delivered | 3 missing\n   → Performance: 50% 🟡\n   → Owner: Insurance Projects\n   → Action: Escalate to sponsor\n\n5. **MOE INFOCENTRE** — 6 due | 3 delivered | 3 missing\n   → Performance: 50% 🟡\n   → Owner: Reporting Team\n   → Action: Redirect resources\n\n6. **MOA INTERNATIONAL** — 8 due | 3 delivered | 5 missing\n   → Performance: 38% 🔴 WORST\n   → Owner: International Projects\n   → Action: **CRITICAL ESCALATION REQUIRED**\n\n**Next Week Outlook:**\n• 12 deliverables due\n• Projected on-time: 8 (67%)\n• Projected at-risk: 3 (25%)\n• Projected missed: 1 (8%)`
        : `**STATUT LIVRABLES — Rapport Milestone Avril 2026 :**\n\n📊 **Global :**\n• Total livrables dus : 43\n• ✅ Livrés à temps : 24 (56%)\n• 🟡 À risque : 12 (28%)\n• 🔴 Manquants/Retard : 7 (16%)\n\n**Par périmètre (Classement performances) :**\n\n1. **MOE GLE** — 12 dus | 8 livrés | 4 manquants\n   → Performance : 67% ✅ MEILLEUR\n   → Propriétaire : Chef équipe GLE\n   → Action : Maintenir dynamique\n\n2. **CONSO** — 4 dus | 3 livrés | 1 manquant\n   → Performance : 75% ✅ MEILLEUR\n   → Propriétaire : Équipe Finance\n   → Action : Monitoring dernier livrable\n\n3. **MOE JAVA/NET** — 7 dus | 4 livrés | 3 manquants\n   → Performance : 57% 🟡\n   → Propriétaire : Tech Lead Java\n   → Action : Standups quotidiens\n\n4. **MOA IMATCH** — 6 dus | 3 livrés | 3 manquants\n   → Performance : 50% 🟡\n   → Propriétaire : Projets Insurance\n   → Action : Escalader sponsor\n\n5. **MOE INFOCENTRE** — 6 dus | 3 livrés | 3 manquants\n   → Performance : 50% 🟡\n   → Propriétaire : Équipe Reporting\n   → Action : Rediriger ressources\n\n6. **MOA INTERNATIONAL** — 8 dus | 3 livrés | 5 manquants\n   → Performance : 38% 🔴 PIRE\n   → Propriétaire : Projets Internationaux\n   → Action : **ESCALATION CRITIQUE REQUISE**\n\n**Outlook semaine prochaine :**\n• 12 livrables dus\n• Projection à temps : 8 (67%)\n• Projection à risque : 3 (25%)\n• Projection manqué : 1 (8%)`,
    },
    'compliance': {
      agent: 'compliance-agent',
      content: isEN
        ? `**COMPLIANCE & QUALITY SCORECARD:**\n\n📊 **OVERALL SCORE: 73%** ↑ +5% (Month-over-month)\n\n**Top Performers (✅ Green):**\n• Jira Sync: 100% (Perfect integration)\n• Calitrack Sync: 99% (1 record pending)\n• SLA Documentation: 92% (4 cases missing)\n• Email Reminders: 90% (2 templates missing)\n\n**Needs Improvement (🟡 Yellow):**\n• Escalation Compliance: 80% (Gap: -5%)\n  → 2 escalations not documented\n  → Fix deadline: Apr 20\n\n• Root Cause Analysis: 72% (Gap: -13%)\n  → 6 cases missing root causes\n  → Fix deadline: Apr 22\n\n**Critical Issues (🔴 Red):**\n• PowerBI Reports: 67% (Gap: -18%)\n  → 5 reports not connected\n  → Fix deadline: Apr 20\n  → Impact: Executive dashboard down\n\n• SharePoint Links: 50% (Gap: -35%)\n  → 79 links missing\n  → Fix deadline: Apr 25\n  → Impact: Audit failure risk\n\n**2026 Target: 85% Compliance**\n\n✅ **Improvement Path:**\n1. SharePoint links (+15 pts) → 88%\n2. Root causes (+8 pts) → 96% (exceeds target)\n3. PowerBI reports (+10 pts) → Complete\n4. Escalation docs (+5 pts) → Complete\n\n📅 **Audit Confidence: 78%** (Safe: 80%+)`
        : `**SCORECARD CONFORMITÉ & QUALITÉ :**\n\n📊 **SCORE GLOBAL : 73%** ↑ +5% (Mois sur mois)\n\n**Meilleurs performants (✅ Vert) :**\n• Sync Jira : 100% (Intégration parfaite)\n• Sync Calitrack : 99% (1 enregistrement en attente)\n• Documentation SLA : 92% (4 cas manquants)\n• Relances Email : 90% (2 templates manquants)\n\n**Amélioration requise (🟡 Jaune) :**\n• Conformité escalades : 80% (Écart : -5%)\n  → 2 escalades non documentées\n  → Délai fix : 20 avr\n\n• Analyse causes racines : 72% (Écart : -13%)\n  → 6 cas manquent causes racines\n  → Délai fix : 22 avr\n\n**Problèmes critiques (🔴 Rouge) :**\n• Rapports PowerBI : 67% (Écart : -18%)\n  → 5 rapports non connectés\n  → Délai fix : 20 avr\n  → Impact : Tableau bord exécutif down\n\n• Liens SharePoint : 50% (Écart : -35%)\n  → 79 liens manquants\n  → Délai fix : 25 avr\n  → Impact : Risque échec audit\n\n**Cible 2026 : 85% Conformité**\n\n✅ **Chemin d'amélioration :**\n1. Liens SharePoint (+15 pts) → 88%\n2. Causes racines (+8 pts) → 96% (dépasse cible)\n3. Rapports PowerBI (+10 pts) → Complet\n4. Docs escalade (+5 pts) → Complet\n\n📅 **Confiance audit : 78%** (Sûr : 80%+)`,
    },
    'help': {
      agent: 'orchestrator',
      content: isEN
        ? `**KRONOS ASSISTANT — COMPLETE COMMAND REFERENCE:**\n\n📊 **REPORTS & ANALYSIS (50 Use Cases):**\n\n🔹 **SLA & Forecasting:**\n• "Forecast SLA breaches" → 48-hour forecast\n• "24-hour forecast" → Critical next 24h\n• "72-hour outlook" → 72-hour rolling view\n• "Who will breach tomorrow?" → Next-day risks\n• "Total SLA exposure?" → € penalty risk\n\n🔹 **Status & Performance:**\n• "Show audit readiness" → Compliance report\n• "Deliverables status" → Monthly overview\n• "Chiffrage performance" → Quote details\n• "Devis updates" → Invoice status\n• "Compliance score" → Quality metrics\n• "Team performance" → Consultant rankings\n\n🔹 **Risks & Issues:**\n• "Critical risks" → Top 3 NOW\n• "Consultant workload" → Overload analysis\n• "Most overloaded person?" → Who is drowning?\n• "Perimeter status" → MOA/MOE details\n• "Escalation needed?" → Escalation triggers\n\n📧 **ACTIONS:**\n• "Send reminders" → Bulk reminder dispatch\n• "Escalate [ticket]" → Escalate specific item\n• "Redistribute tickets" → Load balancing\n• "Export report" → PDF/Excel/PPT\n• "Schedule meeting" → Auto-schedule standup\n\n💡 **MANAGEMENT QUERIES:**\n• "Budget burn?" → Cost tracking\n• "Resource allocation?" → Team distribution\n• "Quality trends?" → Improving/declining?\n• "Client satisfaction?" → Net Promoter Score\n• "Next quarter outlook?" → Q2 2026 forecast\n\n⚡ **QUICK RESPONSES:**\n• "Yes" / "OK" / "Proceed" → Confirm actions\n• "No" / "Cancel" / "Later" → Decline\n• "Help" / "Guide" / "Support" → This menu\n\n🚀 **Pro Tips:**\n• Ask in natural language\n• Combine keywords: "Forecast + redistribute"\n• Time-specific: "Next 2 hours" / "By EOD"\n• Type ✓ = Reload this menu`
        : `**ASSISTANT KRONOS — RÉFÉRENCE COMPLÈTE COMMANDES :**\n\n📊 **RAPPORTS & ANALYSE (50 cas d'usage) :**\n\n🔹 **SLA & Prévisions :**\n• "Prévoir dépassements SLA" → Prévision 48h\n• "Prévisions 24 heures" → Critiques 24h\n• "Outlook 72 heures" → Vue glissante 72h\n• "Qui va dépasser demain ?" → Risques jour+1\n• "Exposition SLA totale ?" → Risque pénalité €\n\n🔹 **Statut & Performance :**\n• "Montrer audit readiness" → Rapport conformité\n• "Statut livrables" → Vue mensuelle\n• "Performance chiffrage" → Détails devis\n• "Mise à jour devis" → Statut factures\n• "Score conformité" → Métriques qualité\n• "Performance équipe" → Classement consultants\n\n🔹 **Risques & Problèmes :**\n• "Risques critiques" → Top 3 MAINTENANT\n• "Charge consultants" → Analyse surcharge\n• "Personne la plus surchargée ?" → Qui galère ?\n• "Statut périmètre" → Détails MOA/MOE\n• "Escalade requise ?" → Déclencheurs escalade\n\n📧 **ACTIONS :**\n• "Envoyer relances" → Dispatch relances masse\n• "Escalader [ticket]" → Escalader item spécifique\n• "Redistribuer tickets" → Équilibrage charge\n• "Exporter rapport" → PDF/Excel/PPT\n• "Programmer réunion" → Auto-planifier standup\n\n💡 **REQUÊTES MANAGEMENT :**\n• "Burn budgétaire ?" → Suivi coûts\n• "Allocation ressources ?" → Distribution équipe\n• "Tendances qualité ?" → Amélioration/déclin ?\n• "Satisfaction clients ?" → Net Promoter Score\n• "Outlook trimestre ?" → Prévision T2 2026\n\n⚡ **RÉPONSES RAPIDES :**\n• "Oui" / "D'accord" / "Continuer" → Confirmer actions\n• "Non" / "Annuler" / "Plus tard" → Refuser\n• "Aide" / "Guide" / "Support" → Ce menu\n\n🚀 **Conseils pro :**\n• Parlez naturellement\n• Combinez mots-clés : "Prévoir + redistribuer"\n• Spécifique temps : "2h prochaines" / "Fin journée"\n• Tapez ✓ = Recharger ce menu`,
    },
    'no_action': {
      agent: 'orchestrator',
      content: isEN
        ? `❌ **ACTION CANCELLED**\n\nNo worries! You can ask me anything else when ready.\n\nSuggestions:\n• "Show status"\n• "Critical risks"\n• "Help"`
        : `❌ **ACTION ANNULÉE**\n\nPas de problème ! Demandez-moi autre chose quand prêt.\n\nSuggestions :\n• "Montrer statut"\n• "Risques critiques"\n• "Aide"`,
    },
    'redistribute': {
      agent: 'orchestrator',
      content: isEN
        ? `**LOAD REDISTRIBUTION PLAN — Immediate:**\n\n✅ **Recommended Moves:**\n\n1. **Marie Dupont** (7 tickets → 4 tickets)\n   • Remove: MAC3-13138, MAC3-13260, MAC3-13200\n   • Impact: SLA 43% → 85% (expected)\n\n2. **Camille Blanc** (1 ticket → 2 tickets)\n   • Add: MAC3-13138 (Chiffrage, 2 days left)\n   • Capacity: 2 more available\n\n3. **Isabelle Rousseau** (2 tickets → 3 tickets)\n   • Add: MAC3-13260 (Devis, 4 days left)\n   • Capacity: 1 more available\n\n4. **Émilie Laurent** (Buffer role)\n   • Add: MAC3-13200 (Support, 3 days left)\n   • Reduce: Other low-priority work\n\n⏱️ **Execution Timeline:**\n• NOW: Get manager approvals (15 min)\n• +30 min: Update JIRA assignments\n• +1 hour: Notify all 4 consultants\n• +2 hours: New work starts\n\n✅ **Expected Outcomes:**\n• SLA breach prevention: 6 of 8 rescued\n• Marie's compliance: +42 points\n• Team average: +6 points\n• Client satisfaction: Maintained`
        : `**PLAN DE REDISTRIBUTION DE CHARGE — Immédiat :**\n\n✅ **Mouvements recommandés :**\n\n1. **Marie Dupont** (7 tickets → 4 tickets)\n   • Retirer : MAC3-13138, MAC3-13260, MAC3-13200\n   • Impact : SLA 43% → 85% (attendu)\n\n2. **Camille Blanc** (1 ticket → 2 tickets)\n   • Ajouter : MAC3-13138 (Chiffrage, 2j restant)\n   • Capacité : 2 autres disponibles\n\n3. **Isabelle Rousseau** (2 tickets → 3 tickets)\n   • Ajouter : MAC3-13260 (Devis, 4j restant)\n   • Capacité : 1 autre disponible\n\n4. **Émilie Laurent** (Rôle buffer)\n   • Ajouter : MAC3-13200 (Support, 3j restant)\n   • Réduire : Autre travail faible priorité\n\n⏱️ **Timeline d'exécution :**\n• MAINTENANT : Obtenir approbations managers (15 min)\n• +30 min : Mise à jour assignations JIRA\n• +1 heure : Notifier 4 consultants\n• +2 heures : Nouveau travail démarre\n\n✅ **Résultats attendus :**\n• Prévention dépassement SLA : 6 des 8 sauvés\n• Conformité Marie : +42 points\n• Moyenne équipe : +6 points\n• Satisfaction client : Maintenue`,
    },
    'perimeter_moai': {
      agent: 'risk-detector',
      content: isEN
        ? `**MOA INTERNATIONAL PERIMETER — RISK DEEP DIVE:**\n\n🔴 **Status: CRITICAL ATTENTION REQUIRED**\n\n📊 **Performance Metrics:**\n• Deliverables this month: 8\n• On-time delivery: 3 (38%)\n• Overdue: 5 (62%)\n• Ranking: 6th of 6 perimeters\n• SLA compliance: 38% (Target: 85%)\n• Average overdue: 6.2 days\n\n🚨 **Root Causes Analysis:**\n1. **Resource Gap** (60% of problem)\n   → 2 staff on leave\n   → 1 new hire (ramp-up time)\n   → Shortage: 0.5 FTE\n\n2. **Knowledge Gap** (30% of problem)\n   → Complex regulations (SEPA, EPC)\n   → Retraining needed\n   → Learning curve: 2-3 weeks\n\n3. **Process Gap** (10% of problem)\n   → Outdated checklist\n   → Manual handoffs\n   → No automation\n\n✅ **Recommended Actions:**\n1. **Short-term (Immediate):**\n   → Engage 1 contractor for 2 weeks\n   → Investment: €40K\n   → Expected: 5 overdue resolved\n\n2. **Medium-term (2 weeks):**\n   → Ramp up new hire (training)\n   → Create procedure docs\n   → Setup automation\n\n3. **Long-term (Q2 2026):**\n   → Permanent headcount increase\n   → Knowledge hub setup\n   → Audit readiness\n\n💰 **Approval Decision Needed:**\n• Contractor budget: €40K\n• ROI: Prevents €120K SLA penalties\n• Decision deadline: TODAY`
        : `**PÉRIMÈTRE MOA INTERNATIONAL — DEEP DIVE RISQUE :**\n\n🔴 **Statut : ATTENTION CRITIQUE REQUISE**\n\n📊 **Métriques performance :**\n• Livrables ce mois : 8\n• Livraison à temps : 3 (38%)\n• En retard : 5 (62%)\n• Classement : 6e sur 6 périmètres\n• Conformité SLA : 38% (Cible : 85%)\n• Retard moyen : 6,2 jours\n\n🚨 **Analyse causes racines :**\n1. **Écart ressources** (60% du problème)\n   → 2 staff en congés\n   → 1 nouvelle embauche (ramp-up)\n   → Manque : 0,5 FTE\n\n2. **Écart connaissances** (30% du problème)\n   → Régulations complexes (SEPA, EPC)\n   → Retraining requis\n   → Courbe apprentissage : 2-3 semaines\n\n3. **Écart processus** (10% du problème)\n   → Checklist obsolète\n   → Handoffs manuels\n   → Pas d'automation\n\n✅ **Actions recommandées :**\n1. **Court-terme (Immédiat) :**\n   → Engager 1 contractor 2 semaines\n   → Investissement : 40 K€\n   → Résultat attendu : 5 dépassés résolus\n\n2. **Moyen-terme (2 semaines) :**\n   → Ramp-up nouvelle embauche (formation)\n   → Créer docs procédures\n   → Mettre automation\n\n3. **Long-terme (T2 2026) :**\n   → Augmentation effectif permanent\n   → Mise en place knowledge hub\n   → Préparation audit\n\n💰 **Décision d'approbation requise :**\n• Budget contractor : 40 K€\n• ROI : Prévient pénalités SLA 120 K€\n• Délai décision : AUJOURD'HUI`,
    },
    'budget_burn': {
      agent: 'reporting-agent',
      content: isEN
        ? `**PROJECT BUDGET BURN — Financial Overview:**\n\n💰 **Q1 2026 Status:**\n\n**Total Budget:** €2,500,000\n**Committed:** €1,850,000 (74%)\n**Remaining:** €650,000 (26%)\n**Burn Rate:** €617K/month (avg)\n**On Track to Completion:** Yes\n\n**Budget by Perimeter:**\n• MOA INTERNATIONAL: €550K (75% spent)\n• MOE GLE: €420K (65% spent)\n• MOE JAVA/NET: €380K (70% spent)\n• MOA IMATCH: €320K (80% spent) ⚠️\n• MOE INFOCENTRE: €280K (72% spent)\n• CONSO: €150K (60% spent)\n\n⚠️ **Risk Alerts:**\n• MOA IMATCH: Overbudget by €45K (likely)\n  → Mitigation: 2-week contractor pause\n  → Savings: €35K\n\n• MOA INTERNATIONAL: Contractor cost\n  → Additional: €40K\n  → Budget impact: -€40K\n\n✅ **Projections (End of Q2 2026):**\n• Total spend: €2,480K\n• Remaining: €20K buffer\n• Status: On budget`
        : `**BUDGET BURN PROJET — Vue financière :**\n\n💰 **Statut T1 2026 :**\n\n**Budget total :** 2 500 000€\n**Engagé :** 1 850 000€ (74%)\n**Restant :** 650 000€ (26%)\n**Taux burn :** 617 K€/mois (moyenne)\n**Achèvement à l'heure :** Oui\n\n**Budget par périmètre :**\n• MOA INTERNATIONAL : 550 K€ (75% dépensé)\n• MOE GLE : 420 K€ (65% dépensé)\n• MOE JAVA/NET : 380 K€ (70% dépensé)\n• MOA IMATCH : 320 K€ (80% dépensé) ⚠️\n• MOE INFOCENTRE : 280 K€ (72% dépensé)\n• CONSO : 150 K€ (60% dépensé)\n\n⚠️ **Alertes risque :**\n• MOA IMATCH : Dépassement 45 K€ (probable)\n  → Atténuation : Pause contractor 2 semaines\n  → Économies : 35 K€\n\n• MOA INTERNATIONAL : Coût contractor\n  → Supplémentaire : 40 K€\n  → Impact budget : -40 K€\n\n✅ **Projections (Fin T2 2026) :**\n• Dépense totale : 2 480 K€\n• Restant : 20 K€ buffer\n• Statut : Budget respecté`,
    },
    'resource_allocation': {
      agent: 'orchestrator',
      content: isEN
        ? `**RESOURCE ALLOCATION & TEAM DISTRIBUTION:**\n\n👥 **Current Team Size:** 12 FTE\n\n**By Perimeter:**\n• MOA INTERNATIONAL: 2.5 FTE (21%)\n• MOE GLE: 2.5 FTE (21%)\n• MOE JAVA/NET: 2 FTE (17%)\n• MOA IMATCH: 1.5 FTE (12%)\n• MOE INFOCENTRE: 1.5 FTE (12%)\n• CONSO: 1 FTE (8%)\n• PMO/Shared: 1 FTE (8%)\n\n**By Consultant:**\n• Marie Dupont: 7 tickets (7% team capacity) 🔴 OVER\n• Antoine Dubois: 4 tickets\n• Jean-Pierre Martin: 4 tickets\n• Sophie Bernard: 3 tickets\n• Others: 4 tickets (spread)\n\n⚖️ **Rebalancing Recommendation:**\n• Redistribute 3 tickets from Marie\n• Add 1 to Camille Blanc\n• Add 1 to Isabelle Rousseau\n• Result: Utilization 65%→73%\n\n📊 **Utilization Metrics:**\n• Current: 65% (below target 80%)\n• After rebalance: 73%\n• Optimal range: 75-85%\n• Gap: Need 1 more FTE for Q2\n\n🎯 **Q2 2026 Plan:**\n• Hire 1 contractor (2-3 weeks)\n• Target utilization: 80%\n• Reduce Marie's SLA risk: 43%→85%`
        : `**ALLOCATION RESSOURCES & DISTRIBUTION ÉQUIPE :**\n\n👥 **Taille équipe actuelle :** 12 ETP\n\n**Par périmètre :**\n• MOA INTERNATIONAL : 2,5 ETP (21%)\n• MOE GLE : 2,5 ETP (21%)\n• MOE JAVA/NET : 2 ETP (17%)\n• MOA IMATCH : 1,5 ETP (12%)\n• MOE INFOCENTRE : 1,5 ETP (12%)\n• CONSO : 1 ETP (8%)\n• PMO/Partagé : 1 ETP (8%)\n\n**Par consultant :**\n• Marie Dupont : 7 tickets (7% capacité équipe) 🔴 EXCESS\n• Antoine Dubois : 4 tickets\n• Jean-Pierre Martin : 4 tickets\n• Sophie Bernard : 3 tickets\n• Autres : 4 tickets (répartis)\n\n⚖️ **Recommandation rééquilibrage :**\n• Redistribuer 3 tickets Marie\n• Ajouter 1 à Camille Blanc\n• Ajouter 1 à Isabelle Rousseau\n• Résultat : Utilisation 65%→73%\n\n📊 **Métriques utilisation :**\n• Actuelle : 65% (sous cible 80%)\n• Après rééquilibrage : 73%\n• Plage optimale : 75-85%\n• Écart : Besoin 1 ETP supplémentaire T2\n\n🎯 **Plan T2 2026 :**\n• Engager 1 contractor (2-3 semaines)\n• Cible utilisation : 80%\n• Réduire risque SLA Marie : 43%→85%`,
    },
    'quality_trends': {
      agent: 'compliance-agent',
      content: isEN
        ? `**QUALITY TRENDS ANALYSIS — 3-Month Trend:**\n\n📈 **Overall Trend: IMPROVING (+3% month-over-month)**\n\n**March 2026:** 68%\n**April 2026:** 73% (Current)\n**Projected May 2026:** 79%\n\n**What's Improving:**\n✅ SLA Documentation: 87%→92% (+5)\n✅ Email Reminders: 85%→90% (+5)\n✅ Jira Sync: 95%→100% (+5)\n✅ Root Cause Analysis: 65%→72% (+7)\n\n**What's Declining:**\n❌ PowerBI Reports: 75%→67% (-8)\n❌ SharePoint Links: 60%→50% (-10)\n❌ Escalation Compliance: 82%→80% (-2)\n\n**Root Cause of Decline:**\n• SharePoint: System migration in progress\n• PowerBI: Calitrack API changes\n• Escalation: Unclear procedures (being fixed)\n\n✅ **May 2026 Projection (if plan executed):**\n• Fix SharePoint (+15 pts)\n• Fix PowerBI (+10 pts)\n• Fix escalation docs (+5 pts)\n• Expected: 79%→86% (Target exceeded)\n\n🎯 **Actions to Maintain Trend:**\n1. Complete SharePoint migration (Apr 25)\n2. Reconnect PowerBI (Apr 20)\n3. Update escalation procedures (Apr 28)\n4. Audit spot-checks (weekly)`
        : `**ANALYSE TENDANCES QUALITÉ — Tendance 3 mois :**\n\n📈 **Tendance globale : AMÉLIORATION (+3% mois-sur-mois)**\n\n**Mars 2026 :** 68%\n**Avril 2026 :** 73% (Actuel)\n**Projection mai 2026 :** 79%\n\n**Ce qui s'améliore :**\n✅ Documentation SLA : 87%→92% (+5)\n✅ Relances Email : 85%→90% (+5)\n✅ Sync Jira : 95%→100% (+5)\n✅ Analyse causes racines : 65%→72% (+7)\n\n**Ce qui décline :**\n❌ Rapports PowerBI : 75%→67% (-8)\n❌ Liens SharePoint : 60%→50% (-10)\n❌ Conformité escalades : 82%→80% (-2)\n\n**Cause racine du déclin :**\n• SharePoint : Migration système en cours\n• PowerBI : Changements API Calitrack\n• Escalade : Procédures floues (en correction)\n\n✅ **Projection mai 2026 (si plan exécuté) :**\n• Fix SharePoint (+15 pts)\n• Fix PowerBI (+10 pts)\n• Fix docs escalade (+5 pts)\n• Attendu : 79%→86% (Cible dépassée)\n\n🎯 **Actions pour maintenir tendance :**\n1. Compléter migration SharePoint (25 avr)\n2. Reconnecter PowerBI (20 avr)\n3. Mettre à jour procédures escalade (28 avr)\n4. Vérifications audit spot (hebdo)`,
    },
    'next_quarter': {
      agent: 'orchestrator',
      content: isEN
        ? `**Q2 2026 OUTLOOK — Strategic Planning:**\n\n📅 **Quarter Objectives:**\n1. **Compliance:** Achieve 85% audit score (current: 73%)\n2. **SLA:** Maintain 75%+ on-time delivery\n3. **Capacity:** Hire 1 contractor (2-3 weeks)\n4. **Quality:** Reduce breaches by 30%\n\n📊 **Planned Deliverables:**\n• 48 MAC3 tickets (Chiffrage + Devis)\n• 55 sub-deliverables across 6 perimeters\n• 8 compliance remediation items\n• 3 process improvements\n\n💰 **Budget Allocation:**\n• Base team: €1,850K\n• Contractor (4 weeks): €60K\n• Tools/training: €40K\n• Contingency: €50K\n• Total: €2,000K\n\n🎯 **Key Initiatives:**\n1. **MOA INTERNATIONAL Recovery**\n   → Hire contractor (now)\n   → Improve from 38%→65% delivery\n   → Timeline: 4 weeks\n\n2. **Audit Readiness**\n   → Complete 4 priority actions\n   → Reach 85% compliance\n   → Timeline: 6 weeks\n\n3. **Process Automation**\n   → Automate 50% manual handoffs\n   → Reduce errors by 40%\n   → Timeline: 8 weeks\n\n✅ **Success Metrics:**\n• On-time delivery: 75%+\n• SLA compliance: 85%+\n• Budget variance: < 5%\n• Team satisfaction: 7.5+/10`
        : `**OUTLOOK T2 2026 — Planification stratégique :**\n\n📅 **Objectifs trimestre :**\n1. **Conformité :** Atteindre score 85% audit (actuel : 73%)\n2. **SLA :** Maintenir 75%+ livraison à temps\n3. **Capacité :** Engager 1 contractor (2-3 semaines)\n4. **Qualité :** Réduire dépassements de 30%\n\n📊 **Livrables prévus :**\n• 48 tickets MAC3 (Chiffrage + Devis)\n• 55 sous-livrables sur 6 périmètres\n• 8 éléments correction conformité\n• 3 améliorations processus\n\n💰 **Allocation budget :**\n• Équipe base : 1 850 K€\n• Contractor (4 semaines) : 60 K€\n• Outils/formation : 40 K€\n• Contingence : 50 K€\n• Total : 2 000 K€\n\n🎯 **Initiatives clés :**\n1. **Récupération MOA INTERNATIONAL**\n   → Engager contractor (maintenant)\n   → Améliorer de 38%→65% livraison\n   → Timeline : 4 semaines\n\n2. **Préparation audit**\n   → Compléter 4 actions priorité\n   → Atteindre 85% conformité\n   → Timeline : 6 semaines\n\n3. **Automation processus**\n   → Automatiser 50% handoffs manuels\n   → Réduire erreurs de 40%\n   → Timeline : 8 semaines\n\n✅ **Métriques succès :**\n• Livraison à temps : 75%+\n• Conformité SLA : 85%+\n• Variance budget : < 5%\n• Satisfaction équipe : 7,5+/10`,
    },
    'nps_score': {
      agent: 'reporting-agent',
      content: isEN
        ? `**CLIENT SATISFACTION — NPS & Feedback:**\n\n📊 **Net Promoter Score: 72**\n\n**Breakdown:**\n• Promoters (9-10): 45% (Likely to recommend)\n• Passives (7-8): 35% (Neutral)\n• Detractors (0-6): 20% (Will complain)\n\n**By Client:**\n• CIB: 78 NPS ✅ (Strong)\n• GTB: 75 NPS ✅ (Strong)\n• FINANCE: 72 NPS 🟡 (Fair)\n• INSURANCE: 65 NPS 🟡 (Fair)\n• RETAIL: 60 NPS ⚠️ (At risk)\n• PAYMENTS: 58 NPS ⚠️ (At risk)\n\n**Top Complaints:**\n1. SLA breaches (35% of feedback)\n2. Communication delays (25%)\n3. Quality issues (20%)\n4. Billing accuracy (15%)\n5. Escalation time (5%)\n\n✅ **Improvement Actions:**\n• Fix SLA breaches → Expected: +5 NPS\n• Daily status emails → Expected: +4 NPS\n• Quality reviews → Expected: +3 NPS\n\n🎯 **Target Q2 2026: 80+ NPS**`
        : `**SATISFACTION CLIENT — NPS & Retours :**\n\n📊 **Net Promoter Score : 72**\n\n**Répartition :**\n• Promoteurs (9-10) : 45% (Recommanderaient)\n• Neutres (7-8) : 35% (Indifférents)\n• Détracteurs (0-6) : 20% (Vont se plaindre)\n\n**Par client :**\n• CIB : 78 NPS ✅ (Fort)\n• GTB : 75 NPS ✅ (Fort)\n• FINANCE : 72 NPS 🟡 (Moyen)\n• INSURANCE : 65 NPS 🟡 (Moyen)\n• RETAIL : 60 NPS ⚠️ (À risque)\n• PAYMENTS : 58 NPS ⚠️ (À risque)\n\n**Plaintes principales :**\n1. Dépassements SLA (35% retours)\n2. Délais communication (25%)\n3. Problèmes qualité (20%)\n4. Précision facturation (15%)\n5. Temps escalade (5%)\n\n✅ **Actions d'amélioration :**\n• Fixer dépassements SLA → Attendu : +5 NPS\n• Emails statut quotidiens → Attendu : +4 NPS\n• Reviews qualité → Attendu : +3 NPS\n\n🎯 **Cible T2 2026 : 80+ NPS**`,
    },
  };
};

const classifyMessage = (msg: string): string => {
  const lower = msg.toLowerCase().trim();

  if (naturalLanguageVariants.YES.some(v => lower.includes(v))) return 'confirm_reminders';
  if (naturalLanguageVariants.NO.some(v => lower.includes(v))) return 'no_action';
  if (naturalLanguageVariants.HELP.some(v => lower.includes(v))) return 'help';

  const keywords: Record<string, string> = {
    'remind|relance': 'remind',
    'forecast|breach|predict|prévoi': 'forecast',
    '24h|24 h': 'forecast-24h',
    '48h|48 h': 'forecast',
    '72h|72 h': 'forecast-72h',
    'audit|conformité': 'audit',
    'overload|workload|charge|surcharg': 'overload',
    'critical|critique|risque': 'critical',
    'chiffrage|devis': 'chiffrage',
    'devis': 'devis',
    'deliverable|livrable': 'deliverables',
    'compliance|qualité': 'compliance',
    'help|what can|guide|aide|comment': 'help',
    'redistribute|redistribuer': 'redistribute',
    'moai|international': 'perimeter_moai',
    'budget|burn|spend': 'budget_burn',
    'resource|allocation|équipe': 'resource_allocation',
    'trend|quality|qualité': 'quality_trends',
    'quarter|q2|trim': 'next_quarter',
    'nps|satisfaction|client': 'nps_score',
  };

  for (const [pattern, key] of Object.entries(keywords)) {
    if (new RegExp(pattern, 'i').test(lower)) return key;
  }

  return 'help';
};

export default function KronosChat({ open, setOpen, theme, language }: KronosChatProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'agent'; content: string; agent?: string }>>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const responses = getResponses(language);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setLoading(true);

    setTimeout(() => {
      const key = classifyMessage(userMsg);
      const response = responses[key] || responses['help'];
      setMessages(prev => [...prev, { role: 'agent', content: response.content, agent: response.agent }]);
      setLoading(false);
    }, 1000);
  };

  const handleRefresh = () => {
    setMessages([]);
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
  };

  const welcomeMsg = isEN
    ? `Hello! I am KRONOS, your PMO Intelligence Copilot. I monitor 1,000+ MAC3 tickets and 10,000+ deliverables in real-time.\n\n**Try asking me:**\n• "Who should I remind today?"\n• "Forecast SLA breaches"\n• "Show audit readiness"\n• "Critical risks"\n• "Consultant workload"\n• "Compliance score"`
    : `Bonjour ! Je suis KRONOS, votre Copilote Intelligence PMO. Je surveille 1 000+ tickets MAC3 et 10 000+ livrables en temps réel.\n\n**Essayez de me demander :**\n• "Qui dois-je relancer aujourd'hui ?"\n• "Prévoir les dépassements SLA"\n• "Montrer la préparation audit"\n• "Risques critiques"\n• "Charge de travail consultant"\n• "Score de conformité"`;

  const cardBg = isDark ? '#111827' : '#ffffff';
  const border = isDark ? 'rgba(0,229,255,0.15)' : '#e2e8f0';
  const textPrimary = isDark ? '#f0f9ff' : '#0f172a';
  const textSecondary = isDark ? '#94a3b8' : '#64748b';

  return (
    <>
      {open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40 }} onClick={() => setOpen(false)} />
      )}

      <div style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: 50,
        width: '400px',
        maxWidth: '90vw',
        height: '600px',
        maxHeight: '80vh',
        display: open ? 'flex' : 'none',
        flexDirection: 'column',
        background: cardBg,
        border: `1px solid ${border}`,
        borderRadius: '16px',
        boxShadow: isDark ? '0 20px 60px rgba(0,229,255,0.2)' : '0 20px 60px rgba(0,0,0,0.15)',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          background: isDark ? 'linear-gradient(135deg, #0a1628, #080c14)' : '#ffffff',
          borderBottom: `1px solid ${border}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src="https://images.pexels.com/photos/8566473/pexels-photo-8566473.jpeg?auto=compress&cs=tinysrgb&w=100" alt="KRONOS" style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid #00e5ff', objectFit: 'cover' }} />
            <div>
              <div style={{ color: textPrimary, fontSize: '14px', fontWeight: 700 }}>KRONOS Assistant</div>
              <div style={{ color: '#00e5ff', fontSize: '10px', fontWeight: 600 }}>● LIVE</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={handleRefresh} style={{ background: 'none', border: 'none', color: '#00e5ff', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }} title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: textSecondary, cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {messages.length === 0 && (
            <div style={{ color: textSecondary, fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
              {welcomeMsg}
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', gap: '8px' }}>
              {msg.role === 'agent' && (
                <img src="https://images.pexels.com/photos/8566473/pexels-photo-8566473.jpeg?auto=compress&cs=tinysrgb&w=60" alt="Agent" style={{ width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0, objectFit: 'cover' }} />
              )}
              <div style={{
                background: msg.role === 'user' ? '#00e5ff' : isDark ? 'rgba(255,255,255,0.06)' : '#f0f9ff',
                color: msg.role === 'user' ? '#0a1628' : textPrimary,
                padding: '10px 14px',
                borderRadius: '12px',
                fontSize: '12px',
                maxWidth: '85%',
                wordWrap: 'break-word',
                lineHeight: '1.5',
                whiteSpace: 'pre-wrap',
                border: msg.role === 'agent' ? `1px solid ${border}` : 'none',
              }}>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', color: textSecondary, fontSize: '12px' }}>
              <img src="https://images.pexels.com/photos/8566473/pexels-photo-8566473.jpeg?auto=compress&cs=tinysrgb&w=60" alt="Agent" style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
              <span style={{ display: 'flex', gap: '2px' }}>
                <span className="agent-dot" style={{ display: 'inline-block', width: '4px', height: '4px', background: '#00e5ff', borderRadius: '50%' }} />
                <span className="agent-dot" style={{ display: 'inline-block', width: '4px', height: '4px', background: '#00e5ff', borderRadius: '50%' }} />
                <span className="agent-dot" style={{ display: 'inline-block', width: '4px', height: '4px', background: '#00e5ff', borderRadius: '50%' }} />
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions (when empty) */}
        {messages.length === 0 && (
          <div style={{ borderTop: `1px solid ${border}`, overflowY: 'auto', maxHeight: '230px', padding: '10px 14px 12px' }}>
            <div style={{ color: textSecondary, fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '8px' }}>
              {isEN ? 'Quick Actions — click to send' : 'Actions rapides — cliquer pour envoyer'}
            </div>
            {[
              {
                category: isEN ? 'SLA & Alerts' : 'SLA & Alertes',
                color: '#ef4444',
                items: [
                  { text: isEN ? 'Who needs a reminder today?' : 'Qui relancer aujourd\'hui ?', action: isEN ? 'Who should I remind today?' : 'Qui dois-je relancer aujourd\'hui ?' },
                  { text: isEN ? 'Forecast SLA breaches (48h)' : 'Prévision dépassements SLA 48h', action: 'Forecast SLA breaches' },
                  { text: isEN ? 'Critical SLA risks right now' : 'Risques SLA critiques maintenant', action: 'Critical risks' },
                  { text: isEN ? 'Send reminders to all defaulters' : 'Envoyer relances à tous', action: isEN ? 'Send reminders to all overdue consultants' : 'Envoyer relances à tous les retardataires' },
                ],
              },
              {
                category: isEN ? 'Performance' : 'Performance',
                color: '#f59e0b',
                items: [
                  { text: isEN ? 'Which consultant is overloaded?' : 'Qui est surchargé ?', action: 'Consultant workload' },
                  { text: isEN ? 'Redistribute workload now' : 'Redistribuer la charge maintenant', action: 'Redistribute tickets' },
                  { text: isEN ? 'Deliverables status this month' : 'Statut livrables ce mois', action: 'Deliverables status' },
                  { text: isEN ? 'Chiffrage & Devis overview' : 'Vue Chiffrage & Devis', action: 'Chiffrage performance' },
                  { text: isEN ? 'MOA International deep-dive' : 'Deep-dive MOA International', action: 'MOA International perimeter' },
                ],
              },
              {
                category: isEN ? 'Audit & Compliance' : 'Audit & Conformité',
                color: '#00e5ff',
                items: [
                  { text: isEN ? 'Show audit readiness score' : 'Score préparation audit', action: 'Show audit readiness' },
                  { text: isEN ? 'Compliance score breakdown' : 'Détail score conformité', action: 'Compliance score' },
                  { text: isEN ? 'Quality trends (3 months)' : 'Tendances qualité 3 mois', action: 'Quality trends' },
                  { text: isEN ? 'SharePoint links missing' : 'Liens SharePoint manquants', action: 'Show missing SharePoint links' },
                ],
              },
              {
                category: isEN ? 'Finance & Strategy' : 'Finance & Stratégie',
                color: '#10b981',
                items: [
                  { text: isEN ? 'Budget burn status' : 'Statut budget', action: 'Budget burn' },
                  { text: isEN ? 'Resource allocation overview' : 'Vue allocation ressources', action: 'Resource allocation' },
                  { text: isEN ? 'Q2 2026 strategic outlook' : 'Outlook stratégique T2 2026', action: 'Next quarter outlook' },
                  { text: isEN ? 'Client satisfaction NPS' : 'NPS satisfaction clients', action: 'Client satisfaction NPS' },
                  { text: isEN ? 'Total risk exposure (€)' : 'Exposition totale au risque (€)', action: 'What is my risk exposure?' },
                  { text: isEN ? 'Export full audit report' : 'Exporter rapport audit complet', action: 'Create audit report' },
                ],
              },
            ].map((group) => (
              <div key={group.category} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: group.color, marginBottom: '5px', paddingLeft: '2px' }}>
                  {group.category}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {group.items.map((item, i) => (
                    <button
                      key={i}
                      onClick={() => handleQuickAction(item.action)}
                      style={{
                        background: `${group.color}12`,
                        border: `1px solid ${group.color}30`,
                        borderRadius: '20px',
                        padding: '4px 10px',
                        color: isDark ? '#e2e8f0' : '#1e293b',
                        fontSize: '10px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = `${group.color}25`; e.currentTarget.style.color = group.color; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = `${group.color}12`; e.currentTarget.style.color = isDark ? '#e2e8f0' : '#1e293b'; }}
                    >
                      {item.text}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={{ display: 'flex', gap: '8px', padding: '16px', borderTop: `1px solid ${border}`, background: isDark ? 'rgba(0,229,255,0.02)' : '#f8fafc' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isEN ? 'Ask something...' : 'Posez une question...'}
            style={{
              flex: 1,
              background: cardBg,
              border: `1px solid ${border}`,
              borderRadius: '8px',
              padding: '10px 12px',
              color: textPrimary,
              fontSize: '12px',
              outline: 'none',
            }}
          />
          <button onClick={handleSend} style={{
            background: 'linear-gradient(135deg, #00e5ff, #a855f7)',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 14px',
            color: '#0a1628',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            fontSize: '12px',
          }}>
            <Send size={14} />
          </button>
        </div>
      </div>

      {/* Floating Button */}
      {!open && (
        <button onClick={() => setOpen(true)} style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 49,
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #00e5ff, #a855f7)',
          border: 'none',
          color: '#0a1628',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '24px',
          fontWeight: 700,
          boxShadow: '0 8px 24px rgba(0,229,255,0.4)',
          animation: 'pulse 2s ease-in-out infinite',
        }}>
          <Shield size={28} />
        </button>
      )}
    </>
  );
}
