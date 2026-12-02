import type {
  Account,
  AuditEntry,
  Brief,
  BriefContent,
  Deal,
  EvidenceItem,
  Integration,
  Meeting,
  Notification,
  Person,
  PrepTask,
  Stakeholder,
  WorkspaceData,
} from "./types";

/** The app's notion of today. Never read the system date. */
export const TODAY = "2026-11-27";

export const people: Person[] = [
  { id: "p-thomas", firstName: "Thomas", lastName: "Petit", roleId: "cfo" },
  { id: "p-ines", firstName: "Ines", lastName: "Morel", roleId: "sales_director" },
  { id: "p-claire", firstName: "Claire", lastName: "Fontaine", roleId: "ops_director" },
  { id: "p-paul", firstName: "Paul", lastName: "Girard", roleId: "internal_audit" },
  { id: "p-nadia", firstName: "Nadia", lastName: "Haddad", roleId: null },
];

export const APP_USER_IDS = ["p-thomas", "p-ines", "p-claire", "p-paul"];

const accounts: Account[] = [
  { id: "acc-rma", name: "Rhone Metro Authority", city: "Lyon", sector: "Public transport", ownerId: "p-ines" },
  { id: "acc-gsg", name: "Grenoble Schools Group", city: "Grenoble", sector: "Education", ownerId: "p-ines" },
  { id: "acc-cs", name: "Clinique Serenval", city: "Annecy", sector: "Healthcare", ownerId: "p-nadia" },
  { id: "acc-moh", name: "Maison Orvelle Hotels", city: "Saint-Etienne", sector: "Hospitality", ownerId: "p-ines" },
];

const deals: Deal[] = [
  { id: "deal-rma", accountId: "acc-rma", name: "HVAC maintenance renewal", amountEur: 2400000, stage: "negotiation", closeDate: "2026-12-15", ownerId: "p-ines", lastActivity: "2026-11-20" },
  { id: "deal-gsg", accountId: "acc-gsg", name: "Electrical safety audits", amountEur: 640000, stage: "proposal_sent", closeDate: "2027-01-20", ownerId: "p-ines", lastActivity: "2026-10-12" },
  { id: "deal-cs", accountId: "acc-cs", name: "Emergency call-out contract", amountEur: 910000, stage: "qualified", closeDate: "2027-02-28", ownerId: "p-nadia", lastActivity: "2026-09-30" },
  { id: "deal-moh", accountId: "acc-moh", name: "Energy dashboard pilot", amountEur: 180000, stage: "discovery", closeDate: "2027-03-15", ownerId: "p-ines", lastActivity: "2026-11-25" },
];

const stakeholders: Stakeholder[] = [
  { id: "sh-rma-1", accountId: "acc-rma", name: "Marie Lefevre", role: "Head of facilities", priority: "Decision-maker", evidenceIds: ["note-rma-renewal"] },
  { id: "sh-rma-2", accountId: "acc-rma", name: "Paul Andre", role: "Procurement", priority: "Price", evidenceIds: ["note-rma-renewal"] },
  { id: "sh-rma-3", accountId: "acc-rma", name: "Sami Kader", role: "Operations", priority: "Response times", evidenceIds: ["note-rma-renewal"] },
  { id: "sh-gsg-1", accountId: "acc-gsg", name: "Helene Barbier", role: "Estates manager", priority: "Audit coverage", evidenceIds: ["note-gsg-discovery"] },
  { id: "sh-gsg-2", accountId: "acc-gsg", name: "Julien Masson", role: "Finance officer", priority: "Unavailable", evidenceIds: [] },
  { id: "sh-cs-1", accountId: "acc-cs", name: "Dr. Elodie Vasseur", role: "Medical director", priority: "24/7 cover", evidenceIds: ["act-cs-qualified"] },
  { id: "sh-cs-2", accountId: "acc-cs", name: "Karim Benali", role: "Technical services lead", priority: "Unavailable", evidenceIds: [] },
  { id: "sh-moh-1", accountId: "acc-moh", name: "Sophie Arnaud", role: "Group sustainability lead", priority: "Energy savings", evidenceIds: ["note-moh-intro"] },
  { id: "sh-moh-2", accountId: "acc-moh", name: "Luc Perrin", role: "General manager, Saint-Etienne", priority: "Unavailable", evidenceIds: [] },
];

const evidence: EvidenceItem[] = [
  // Rhone Metro Authority
  {
    id: "note-rma-renewal", accountId: "acc-rma", kind: "meeting_note", system: "HubSpot", sourceDoc: "Meeting notes",
    title: "Rhone Metro Authority renewal", date: "2026-11-20", locked: true,
    text: "Stakeholders: Marie Lefevre (head of facilities, decision-maker), Paul Andre (procurement, focused on price), Sami Kader (operations, cares about response times). Priorities: 4-hour response for stations, monthly reporting, 3% price cap per year. Risks: competitor Optivance offered a 6% lower price; two missed SLAs in October during the storms. Next meeting: renewal negotiation, 2026-12-01.",
  },
  { id: "clause-3.1", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "3.1 Term", clauseRef: "3.1", date: "2025-01-01", locked: true, obligation: "Renewal notice due 30 days before expiry (by 1 December 2026).", text: "Term: 1 January 2025 to 31 December 2026; renewal notice due 30 days before expiry (by 1 December 2026)." },
  { id: "clause-4.2", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "4.2 Response", clauseRef: "4.2", date: "2025-01-01", locked: true, obligation: "Emergency call-outs at stations within 4 hours, 24/7.", text: "Response: emergency call-outs at stations within 4 hours, 24/7." },
  { id: "clause-4.5", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "4.5 Penalty", clauseRef: "4.5", date: "2025-01-01", locked: true, obligation: "EUR 2,500 per missed emergency response, capped at EUR 50,000 a year.", text: "Penalty: EUR 2,500 per missed emergency response, capped at EUR 50,000 a year." },
  { id: "clause-5.1", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "5.1 Reporting", clauseRef: "5.1", date: "2025-01-01", locked: true, obligation: "Monthly service report by the 10th of each month.", text: "Reporting: monthly service report by the 10th of each month." },
  { id: "clause-6.3", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "6.3 Safety", clauseRef: "6.3", date: "2025-01-01", locked: true, obligation: "Annual electrical inspection of all 14 stations before 31 March.", text: "Safety: annual electrical inspection of all 14 stations before 31 March." },
  { id: "clause-7.2", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "7.2 Price", clauseRef: "7.2", date: "2025-01-01", locked: true, obligation: "Annual indexation capped at 3%.", text: "Price: annual indexation capped at 3%." },
  { id: "clause-9.1", accountId: "acc-rma", kind: "clause", system: "Microsoft 365", sourceDoc: "Rhone Metro maintenance contract", title: "9.1 Insurance", clauseRef: "9.1", date: "2025-01-01", locked: true, obligation: "Public liability cover of EUR 10M; certificate renewed each January.", text: "Insurance: public liability cover of EUR 10M; certificate renewed each January." },
  {
    id: "email-rma-payment", accountId: "acc-rma", kind: "email", system: "Gmail", sourceDoc: "Account correspondence",
    title: "Rhone Metro payment slips two weeks", date: "2026-11-20T16:30:00", locked: true,
    from: "Receivables <ar@kestrel.example>", to: "Thomas Petit <thomas.petit@kestrel.example>",
    text: "Thomas, Rhone Metro Authority told us their EUR 1.1M payment will arrive in week 9 instead of week 7 because of their year-end approval cycle. The forecast now reflects this. AR team",
  },
  { id: "act-rma-2026-11-20", accountId: "acc-rma", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "meeting", title: "Renewal scope agreed, pricing next", date: "2026-11-20", locked: true, text: "Renewal scope agreed, pricing next" },
  { id: "act-rma-2026-10-28", accountId: "acc-rma", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "call", title: "Storm call-out debrief with operations", date: "2026-10-28", locked: true, text: "Storm call-out debrief with operations" },
  { id: "act-rma-2026-09-15", accountId: "acc-rma", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "email", title: "Renewal timeline shared with procurement", date: "2026-09-15", locked: true, text: "Renewal timeline shared with procurement" },
  { id: "fin-rma-renewal", accountId: "acc-rma", kind: "finance", system: "Xero", sourceDoc: "Payment context", title: "Renewal amount", financeLabel: "renewal", financeValue: "2400000", date: "2026-11-20", locked: true, text: "Renewal amount EUR 2,400,000 (unchanged)." },
  { id: "fin-rma-payment", accountId: "acc-rma", kind: "finance", system: "Xero", sourceDoc: "Payment context", title: "Expected payment timing", financeLabel: "payment", financeValue: "1100000", date: "2026-11-20", locked: true, text: "Expected payment EUR 1,100,000 moved from week 7 to week 9 (year-end approval cycle). Source: email-rma-payment." },
  { id: "deal-row-rma", accountId: "acc-rma", kind: "deal", system: "HubSpot", sourceDoc: "Deals", title: "HVAC maintenance renewal", date: "2026-11-20", locked: true, text: "HVAC maintenance renewal, EUR 2,400,000, stage Negotiation, close date 2026-12-15, owner Ines Morel, last activity 2026-11-20." },
  { id: "inote-rma-1", accountId: "acc-rma", kind: "internal_note", system: "Internal", sourceDoc: "Internal notes", title: "Storm escalation changes", date: "2026-11-23T10:12:00", locked: false, authorId: "p-claire", area: "operational", text: "Since the October storms we added a second on-call technician for the Part-Dieu and Perrache stations and an automatic escalation to the duty manager after 2 hours without arrival." },

  // Grenoble Schools Group
  { id: "note-gsg-discovery", accountId: "acc-gsg", kind: "meeting_note", system: "HubSpot", sourceDoc: "Meeting notes", title: "Grenoble Schools Group audit scoping", date: "2026-09-24", locked: true, text: "Helene Barbier wants electrical safety audits across 38 school sites before the spring term. Budget sign-off sits with the finance office. Audit reports must be usable by the schools' insurers." },
  { id: "act-gsg-2026-10-12", accountId: "acc-gsg", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "email", title: "Sent proposal", date: "2026-10-12", locked: true, text: "Sent proposal" },
  { id: "act-gsg-2026-09-24", accountId: "acc-gsg", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "meeting", title: "Audit scoping meeting", date: "2026-09-24", locked: true, text: "Audit scoping meeting" },
  { id: "deal-row-gsg", accountId: "acc-gsg", kind: "deal", system: "HubSpot", sourceDoc: "Deals", title: "Electrical safety audits", date: "2026-10-12", locked: true, text: "Electrical safety audits, EUR 640,000, stage Proposal sent, close date 2027-01-20, owner Ines Morel, last activity 2026-10-12." },

  // Clinique Serenval
  { id: "act-cs-qualified", accountId: "acc-cs", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "call", title: "Qualified: needs 24/7 cover", date: "2026-09-30", locked: true, text: "Qualified: needs 24/7 cover" },
  { id: "act-cs-2026-09-02", accountId: "acc-cs", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "email", title: "Introduction from Annecy site team", date: "2026-09-02", locked: true, text: "Introduction from Annecy site team" },
  { id: "deal-row-cs", accountId: "acc-cs", kind: "deal", system: "HubSpot", sourceDoc: "Deals", title: "Emergency call-out contract", date: "2026-09-30", locked: true, text: "Emergency call-out contract, EUR 910,000, stage Qualified, close date 2027-02-28, owner Nadia Haddad, last activity 2026-09-30." },

  // Maison Orvelle Hotels
  { id: "note-moh-intro", accountId: "acc-moh", kind: "meeting_note", system: "HubSpot", sourceDoc: "Meeting notes", title: "Maison Orvelle energy pilot intro", date: "2026-11-25", locked: true, text: "Sophie Arnaud is exploring an energy dashboard across three hotels. Wants to see live consumption per floor before committing. Walkthrough booked for Dec 9." },
  { id: "act-moh-2026-11-25", accountId: "acc-moh", kind: "activity", system: "HubSpot", sourceDoc: "Deal activity log", activityType: "walkthrough", title: "Booked walkthrough for Dec 9", date: "2026-11-25", locked: true, text: "Booked walkthrough for Dec 9" },
  { id: "deal-row-moh", accountId: "acc-moh", kind: "deal", system: "HubSpot", sourceDoc: "Deals", title: "Energy dashboard pilot", date: "2026-11-25", locked: true, text: "Energy dashboard pilot, EUR 180,000, stage Discovery, close date 2027-03-15, owner Ines Morel, last activity 2026-11-25." },
];

const meetings: Meeting[] = [
  { id: "mtg-rma-neg", accountId: "acc-rma", title: "Renewal negotiation", date: "2026-12-01", time: "10:00", durationMin: 90, ownerId: "p-ines", preparerId: "p-claire", briefDueDate: "2026-11-29", location: "Rhone Metro HQ, Lyon" },
  { id: "mtg-rma-scope", accountId: "acc-rma", title: "Renewal scope review", date: "2026-11-20", time: "14:00", durationMin: 60, ownerId: "p-ines", preparerId: "p-ines", briefDueDate: "2026-11-18", location: "Kestrel Lyon" },
  { id: "mtg-gsg", accountId: "acc-gsg", title: "Proposal review", date: "2026-12-03", time: "09:30", durationMin: 60, ownerId: "p-ines", preparerId: "p-ines", briefDueDate: "2026-12-01", location: "Grenoble, Rectorat annex" },
  { id: "mtg-cs", accountId: "acc-cs", title: "24/7 cover scoping", date: "2026-12-07", time: "11:00", durationMin: 60, ownerId: "p-nadia", preparerId: "p-claire", briefDueDate: "2026-12-05", location: "Clinique Serenval, Annecy" },
  { id: "mtg-moh", accountId: "acc-moh", title: "Site walkthrough", date: "2026-12-09", time: "15:00", durationMin: 120, ownerId: "p-ines", preparerId: null, briefDueDate: "2026-12-07", location: "Hotel Orvelle, Saint-Etienne" },
];

const prepTasks: PrepTask[] = [
  { id: "task-1", meetingId: "mtg-rma-neg", title: "Confirm October storm call-out logs", ownerId: "p-claire", dueDate: "2026-11-28", done: false },
  { id: "task-2", meetingId: "mtg-rma-neg", title: "Check Optivance offer scope", ownerId: "p-ines", dueDate: "2026-11-28", done: false },
  { id: "task-3", meetingId: "mtg-gsg", title: "Update audit scope summary", ownerId: "p-claire", dueDate: "2026-11-26", done: false },
  { id: "task-4", meetingId: "mtg-rma-neg", title: "Pull monthly service reports for Q3", ownerId: "p-claire", dueDate: "2026-11-25", done: true, completedAt: "2026-11-25T15:40:00" },
];

const rmaNegotiationContent: BriefContent = {
  stakeholders: [
    { id: "bs-1", name: "Marie Lefevre", role: "Head of facilities", priority: "Decision-maker", evidenceIds: ["note-rma-renewal"], questions: ["What does a successful renewal look like for your stations in 2027?", "Which indicators should the monthly service report highlight for you?", "How will the final decision be sequenced between facilities and procurement?"] },
    { id: "bs-2", name: "Paul Andre", role: "Procurement", priority: "Price", evidenceIds: ["note-rma-renewal"], questions: ["How are you comparing bids on total cost, including 24/7 4-hour station response?", "How does the 3% annual indexation cap weigh in your evaluation?", "What approval steps does the renewal need before year end?"] },
    { id: "bs-3", name: "Sami Kader", role: "Operations", priority: "Response times", evidenceIds: ["note-rma-renewal"], questions: ["Which stations are most critical for the 4-hour emergency response?", "What did the October storm call-outs show about escalation?", "What response-time reporting would help your team most?"] },
  ],
  priorities: [
    { id: "pr-1", text: "4-hour emergency response at stations, 24/7.", evidenceIds: ["note-rma-renewal", "clause-4.2"], unresolved: false },
    { id: "pr-2", text: "Monthly service report by the 10th of each month.", evidenceIds: ["note-rma-renewal", "clause-5.1"], unresolved: false },
    { id: "pr-3", text: "Annual price indexation capped at 3%.", evidenceIds: ["note-rma-renewal", "clause-7.2"], unresolved: false },
  ],
  competitorPosition: [
    { id: "cp-1", text: "Optivance offered a price 6% lower than Kestrel.", evidenceIds: ["note-rma-renewal"], unresolved: false },
    { id: "cp-2", text: "Scope of the Optivance offer (whether it includes 24/7 4-hour station response) is unavailable.", evidenceIds: [], unresolved: true },
  ],
  risks: [
    { id: "rk-1", text: "Two SLAs were missed in October during the storms. If both qualify as emergency-response failures under clause 4.5, exposure is €5,000 (2 x €2,500), well before the €50,000 annual cap. These are not confirmed charges.", evidenceIds: ["note-rma-renewal", "clause-4.5"], unresolved: true },
    { id: "rk-2", text: "Rhone Metro's €1.1M payment moves from week 7 to week 9 because of their year-end approval cycle; the €2.4M renewal amount is unchanged.", evidenceIds: ["email-rma-payment"], unresolved: false },
    { id: "rk-3", text: "Price pressure: Optivance is 6% cheaper.", evidenceIds: ["note-rma-renewal"], unresolved: false },
    { id: "rk-4", text: "Renewal notice is due by 1 December 2026, the day of the meeting.", evidenceIds: ["clause-3.1"], unresolved: false },
  ],
  talkingPoints: [
    { id: "tp-1", text: "Lead with 24/7 emergency response within 4 hours at stations.", evidenceIds: ["clause-4.2"], unresolved: false },
    { id: "tp-2", text: "Price predictability: indexation capped at 3% a year.", evidenceIds: ["clause-7.2"], unresolved: false },
    { id: "tp-3", text: "Monthly service reporting by the 10th.", evidenceIds: ["clause-5.1"], unresolved: false },
    { id: "tp-4", text: "Annual electrical inspection of all 14 stations before 31 March.", evidenceIds: ["clause-6.3"], unresolved: false },
    { id: "tp-5", text: "Acknowledge the October storm misses and explain the escalation changes, without offering concessions.", evidenceIds: ["note-rma-renewal"], unresolved: false },
  ],
  questions: [
    { id: "q-1", text: "Can you confirm whether the two October misses are classed as emergency-response failures under clause 4.5?", evidenceIds: ["clause-4.5", "note-rma-renewal"], unresolved: false },
    { id: "q-2", text: "What does the Optivance offer include for 24/7 station cover?", evidenceIds: ["note-rma-renewal"], unresolved: false },
    { id: "q-3", text: "How should renewal notice be handled given the 1 December 2026 deadline?", evidenceIds: ["clause-3.1"], unresolved: false },
  ],
};

const rmaScopeContent: BriefContent = {
  stakeholders: rmaNegotiationContent.stakeholders.map((s) => ({ ...s, questions: [...s.questions] as [string, string, string] })),
  priorities: [
    { id: "sp-1", text: "Agree renewal scope for stations before pricing.", evidenceIds: ["act-rma-2026-11-20"], unresolved: false },
    { id: "sp-2", text: "Keep 4-hour emergency response at stations, 24/7.", evidenceIds: ["clause-4.2"], unresolved: false },
  ],
  competitorPosition: [{ id: "sc-1", text: "Optivance is expected to bid on the renewal.", evidenceIds: ["note-rma-renewal"], unresolved: false }],
  risks: [{ id: "sr-1", text: "Renewal notice deadline of 1 December 2026 leaves little time between scope and pricing.", evidenceIds: ["clause-3.1"], unresolved: false }],
  talkingPoints: [{ id: "st-1", text: "Present monthly service reporting by the 10th as the baseline.", evidenceIds: ["clause-5.1"], unresolved: false }],
  questions: [{ id: "sq-1", text: "Which stations should be prioritised in the renewed scope?", evidenceIds: ["note-rma-renewal"], unresolved: false }],
};

const gsgContent: BriefContent = {
  stakeholders: [
    { id: "gs-1", name: "Helene Barbier", role: "Estates manager", priority: "Audit coverage", evidenceIds: ["note-gsg-discovery"], questions: ["Which school sites must be audited first before the spring term?", "What format do the insurers expect for audit reports?", "Who else needs to review the proposal before sign-off?"] },
    { id: "gs-2", name: "Julien Masson", role: "Finance officer", priority: "Unavailable", evidenceIds: [], questions: ["How is the audit budget phased across the school year?", "What approval threshold applies to a EUR 640,000 programme?", "Which cost breakdown would help your review?"] },
  ],
  priorities: [{ id: "gp-1", text: "Electrical safety audits across 38 school sites before the spring term.", evidenceIds: ["note-gsg-discovery"], unresolved: false }],
  competitorPosition: [{ id: "gc-1", text: "Competitor position is unavailable.", evidenceIds: [], unresolved: true }],
  risks: [{ id: "gr-1", text: "Budget sign-off sits with the finance office; no contact made since the proposal was sent on 12 October.", evidenceIds: ["note-gsg-discovery", "act-gsg-2026-10-12"], unresolved: false }],
  talkingPoints: [{ id: "gt-1", text: "Audit reports designed to be usable by the schools' insurers.", evidenceIds: ["note-gsg-discovery"], unresolved: false }],
  questions: [{ id: "gq-1", text: "What feedback do you have on the proposal sent on 12 October?", evidenceIds: ["act-gsg-2026-10-12"], unresolved: false }],
};

const csContent: BriefContent = {
  stakeholders: [
    { id: "cs-1", name: "Dr. Elodie Vasseur", role: "Medical director", priority: "24/7 cover", evidenceIds: ["act-cs-qualified"], questions: ["Which clinical areas cannot tolerate any downtime?", "How do you handle technical incidents at night today?", "What response time would you consider acceptable?"] },
    { id: "cs-2", name: "Karim Benali", role: "Technical services lead", priority: "Unavailable", evidenceIds: [], questions: ["Which assets generate most call-outs today?", "What on-site spares do you keep?", "How are incidents logged and reported?"] },
  ],
  priorities: [{ id: "cp-a", text: "24/7 emergency call-out cover for the clinic.", evidenceIds: ["act-cs-qualified"], unresolved: false }],
  competitorPosition: [{ id: "cc-a", text: "Competitor position is unavailable.", evidenceIds: [], unresolved: true }],
  risks: [{ id: "cr-a", text: "Response-time commitments are not yet costed.", evidenceIds: [], unresolved: true }],
  talkingPoints: [{ id: "ct-a", text: "Offer a 2-hour response target for critical clinical areas.", evidenceIds: [], unresolved: true }],
  questions: [{ id: "cq-a", text: "What is the clinic's current night-time incident volume?", evidenceIds: ["act-cs-qualified"], unresolved: false }],
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const briefs: Brief[] = [
  {
    id: "brief-rma-neg", accountId: "acc-rma", meetingId: "mtg-rma-neg",
    versions: [{ version: 1, status: "draft", content: clone(rmaNegotiationContent), createdBy: "p-ines", createdAt: "2026-11-24T09:15:00", lastEditedBy: "p-ines", lastEditedAt: "2026-11-24T17:42:00" }],
  },
  {
    id: "brief-rma-scope", accountId: "acc-rma", meetingId: "mtg-rma-scope",
    versions: [
      { version: 1, status: "rejected", content: clone(rmaScopeContent), createdBy: "p-ines", createdAt: "2026-11-13T10:05:00", lastEditedBy: "p-ines", lastEditedAt: "2026-11-13T16:20:00", submittedBy: "p-ines", submittedAt: "2026-11-13T16:25:00", decidedBy: "p-thomas", decidedAt: "2026-11-16T09:10:00", rejectReason: "Add the renewal notice deadline from clause 3.1." },
      { version: 2, status: "approved", content: clone(rmaScopeContent), createdBy: "p-ines", createdAt: "2026-11-16T11:00:00", lastEditedBy: "p-ines", lastEditedAt: "2026-11-17T10:30:00", submittedBy: "p-ines", submittedAt: "2026-11-17T10:35:00", decidedBy: "p-thomas", decidedAt: "2026-11-18T08:50:00" },
    ],
  },
  {
    id: "brief-gsg", accountId: "acc-gsg", meetingId: "mtg-gsg",
    versions: [{ version: 1, status: "submitted", content: clone(gsgContent), createdBy: "p-ines", createdAt: "2026-11-25T14:00:00", lastEditedBy: "p-ines", lastEditedAt: "2026-11-26T11:05:00", submittedBy: "p-ines", submittedAt: "2026-11-26T11:10:00" }],
  },
  {
    id: "brief-cs", accountId: "acc-cs", meetingId: "mtg-cs",
    versions: [{ version: 1, status: "rejected", content: clone(csContent), createdBy: "p-claire", createdAt: "2026-11-24T10:00:00", lastEditedBy: "p-claire", lastEditedAt: "2026-11-25T09:30:00", submittedBy: "p-claire", submittedAt: "2026-11-25T09:35:00", decidedBy: "p-thomas", decidedAt: "2026-11-26T15:20:00", rejectReason: "Response-time commitments are not costed; add evidence before resubmitting." }],
  },
];

const integrations: Integration[] = [
  { id: "hubspot", name: "HubSpot", scopeKey: "integration.scope.hubspot", status: "connected", lastSync: "2026-11-27T08:45:00", records: 1284 },
  { id: "gmail", name: "Gmail", scopeKey: "integration.scope.gmail", status: "connected", lastSync: "2026-11-27T08:52:00", records: 3417 },
  { id: "m365", name: "Microsoft 365", scopeKey: "integration.scope.m365", status: "syncing", lastSync: "2026-11-27T07:30:00", records: 862 },
  { id: "xero", name: "Xero", scopeKey: "integration.scope.xero", status: "warning", lastSync: "2026-11-26T18:05:00", records: 539, messageKey: "integration.msg.xeroWarning" },
  { id: "replit-ai", name: "Replit AI", scopeKey: "integration.scope.ai", status: "connected", lastSync: "2026-11-27T08:10:00", records: 47 },
];

const notifications: Notification[] = [
  { id: "n-1", key: "notif.briefSubmitted", params: { account: "Grenoble Schools Group" }, at: "2026-11-26T11:10:00", read: false, href: "/briefs?meeting=mtg-gsg" },
  { id: "n-2", key: "notif.briefDue", params: { account: "Rhone Metro Authority", date: "2026-11-29" }, at: "2026-11-27T07:00:00", read: false, href: "/briefs?meeting=mtg-rma-neg" },
  { id: "n-3", key: "notif.taskOverdue", params: { account: "Grenoble Schools Group", task: "Update audit scope summary" }, at: "2026-11-27T07:00:00", read: false, href: "/meetings" },
  { id: "n-4", key: "notif.paymentMoved", params: { account: "Rhone Metro Authority" }, at: "2026-11-20T16:30:00", read: true, href: "/accounts/acc-rma?tab=finance" },
  { id: "n-5", key: "notif.xeroWarning", params: {}, at: "2026-11-26T18:05:00", read: true, href: "/admin" },
];

const audit: AuditEntry[] = [
  { id: "a-01", at: "2026-11-02T09:12:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "meeting", recordLabel: "Rhone Metro Authority · Renewal scope review", changes: [{ field: "meetingDate", kind: "date", after: "2026-11-20" }, { field: "briefDueDate", kind: "date", after: "2026-11-18" }] },
  { id: "a-02", at: "2026-11-02T09:14:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "meeting", recordLabel: "Rhone Metro Authority · Renewal negotiation", changes: [{ field: "meetingDate", kind: "date", after: "2026-12-01" }, { field: "briefDueDate", kind: "date", after: "2026-11-29" }] },
  { id: "a-03", at: "2026-11-02T09:16:00", personId: "p-ines", roleId: "sales_director", action: "edit", recordType: "meeting", recordLabel: "Rhone Metro Authority · Renewal negotiation", changes: [{ field: "preparer", kind: "person", before: "", after: "p-claire" }] },
  { id: "a-04", at: "2026-11-13T10:05:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v1", changes: [{ field: "status", kind: "status", after: "draft" }] },
  { id: "a-05", at: "2026-11-13T16:25:00", personId: "p-ines", roleId: "sales_director", action: "submit", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v1", changes: [{ field: "status", kind: "status", before: "draft", after: "submitted" }] },
  { id: "a-06", at: "2026-11-16T09:10:00", personId: "p-thomas", roleId: "cfo", action: "reject", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v1", changes: [{ field: "status", kind: "status", before: "submitted", after: "rejected" }, { field: "reason", kind: "text", after: "Add the renewal notice deadline from clause 3.1." }] },
  { id: "a-07", at: "2026-11-16T11:00:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v2", changes: [{ field: "status", kind: "status", after: "draft" }] },
  { id: "a-08", at: "2026-11-17T10:35:00", personId: "p-ines", roleId: "sales_director", action: "submit", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v2", changes: [{ field: "status", kind: "status", before: "draft", after: "submitted" }] },
  { id: "a-09", at: "2026-11-18T08:50:00", personId: "p-thomas", roleId: "cfo", action: "approve", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal scope review · v2", changes: [{ field: "status", kind: "status", before: "submitted", after: "approved" }] },
  { id: "a-10", at: "2026-11-19T14:02:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "meeting", recordLabel: "Grenoble Schools Group · Proposal review", changes: [{ field: "meetingDate", kind: "date", after: "2026-12-03" }, { field: "briefDueDate", kind: "date", after: "2026-12-01" }] },
  { id: "a-11", at: "2026-11-19T14:20:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "meeting", recordLabel: "Clinique Serenval · 24/7 cover scoping", changes: [{ field: "meetingDate", kind: "date", after: "2026-12-07" }, { field: "preparer", kind: "person", after: "p-claire" }] },
  { id: "a-12", at: "2026-11-23T10:12:00", personId: "p-claire", roleId: "ops_director", action: "create", recordType: "note", recordLabel: "Rhone Metro Authority · Storm escalation changes", changes: [] },
  { id: "a-13", at: "2026-11-24T09:15:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal negotiation · v1", changes: [{ field: "status", kind: "status", after: "draft" }] },
  { id: "a-14", at: "2026-11-24T10:00:00", personId: "p-claire", roleId: "ops_director", action: "create", recordType: "brief", recordLabel: "Clinique Serenval · 24/7 cover scoping · v1", changes: [{ field: "status", kind: "status", after: "draft" }] },
  { id: "a-15", at: "2026-11-24T11:30:00", personId: "p-ines", roleId: "sales_director", action: "create", recordType: "prep_task", recordLabel: "Confirm October storm call-out logs", changes: [{ field: "owner", kind: "person", after: "p-claire" }, { field: "dueDate", kind: "date", after: "2026-11-28" }] },
  { id: "a-16", at: "2026-11-24T17:42:00", personId: "p-ines", roleId: "sales_director", action: "edit", recordType: "brief", recordLabel: "Rhone Metro Authority · Renewal negotiation · v1", changes: [{ field: "section", kind: "section", after: "risks" }] },
  { id: "a-17", at: "2026-11-25T09:35:00", personId: "p-claire", roleId: "ops_director", action: "submit", recordType: "brief", recordLabel: "Clinique Serenval · 24/7 cover scoping · v1", changes: [{ field: "status", kind: "status", before: "draft", after: "submitted" }] },
  { id: "a-18", at: "2026-11-25T15:40:00", personId: "p-claire", roleId: "ops_director", action: "complete", recordType: "prep_task", recordLabel: "Pull monthly service reports for Q3", changes: [{ field: "taskStatus", kind: "text", before: "open", after: "done" }] },
  { id: "a-19", at: "2026-11-26T11:10:00", personId: "p-ines", roleId: "sales_director", action: "submit", recordType: "brief", recordLabel: "Grenoble Schools Group · Proposal review · v1", changes: [{ field: "status", kind: "status", before: "draft", after: "submitted" }] },
  { id: "a-20", at: "2026-11-26T15:20:00", personId: "p-thomas", roleId: "cfo", action: "reject", recordType: "brief", recordLabel: "Clinique Serenval · 24/7 cover scoping · v1", changes: [{ field: "status", kind: "status", before: "submitted", after: "rejected" }, { field: "reason", kind: "text", after: "Response-time commitments are not costed; add evidence before resubmitting." }] },
  { id: "a-21", at: "2026-11-27T08:45:00", personId: "p-thomas", roleId: "cfo", action: "integration_refresh", recordType: "integration", recordLabel: "HubSpot", changes: [{ field: "integrationStatus", kind: "integration_status", before: "connected", after: "connected" }] },
];

export function createSeed(): WorkspaceData {
  return clone({ people, accounts, deals, stakeholders, evidence, meetings, prepTasks, briefs, integrations, notifications, audit });
}
