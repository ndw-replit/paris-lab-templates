import { brand, personEmail } from '@/config/brand';

/** Workspace reference date. Never use the real clock for deadline logic. */
export const TODAY = '2026-11-27';

export type RoleKey = 'director' | 'legal' | 'coordinator' | 'auditor';
export type ApprovalStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type ExecStatus = 'open' | 'in_progress' | 'done';
export type ScheduleType = 'one_off' | 'recurring' | 'continuous';
export type Risk = 'high' | 'medium' | 'low';
export type ExtractionStatus = 'extracted' | 'not_extracted' | 'in_review';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type Site = 'lyon' | 'grenoble' | 'annecy' | 'saint_etienne';
export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'execution'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'upload';

export const ROLES: RoleKey[] = ['director', 'legal', 'coordinator', 'auditor'];
export const SITES: Site[] = ['lyon', 'grenoble', 'annecy', 'saint_etienne'];

export interface Person {
  id: string;
  name: string;
  title: string;
  role: RoleKey | null;
  email: string;
  site: Site;
}

export interface Clause {
  ref: string;
  heading: string;
  text: string;
}

export interface KeyTerms {
  termStart: string;
  termEnd: string;
  renewalNoticeDue?: string;
  noticeDays?: number;
  responseHours?: number;
  coverage?: string;
  penaltyPerMiss?: number;
  annualPenaltyCap?: number;
  monthlyReportDay?: number;
  stations?: number;
  indexationCapPct?: number;
  liabilityCover?: number;
}

export interface RenewalNotice {
  clauseRef: string;
  text: string;
  updatedBy: string;
  updatedAt: string;
}

export interface Contract {
  id: string;
  title: string;
  file: string;
  counterparty: string;
  site: Site;
  ownerId: string;
  extractionStatus: ExtractionStatus;
  uploadedAt: string;
  uploadedBy: string;
  keyTerms: KeyTerms;
  clauses: Clause[];
  renewalNotice?: RenewalNotice;
}

export interface Evidence {
  note: string;
  file?: string;
  by: string;
  at: string;
}

export interface Obligation {
  id: string;
  contractId: string;
  clauseRef: string;
  title: string;
  task: string;
  ownerId: string;
  scheduleType: ScheduleType;
  dueDate: string | null;
  recurrence: string | null;
  nextOccurrence: string | null;
  nextMonthOnly?: boolean;
  requiresConfirmation?: boolean;
  reminderDate: string | null;
  penalty: string | null;
  risk: Risk;
  riskReason?: string;
  status: ApprovalStatus;
  execution: ExecStatus;
  evidence: Evidence | null;
  evidenceProgress?: { done: number; total: number };
  rejectionReason: string | null;
  origin: 'manual' | 'ai';
  needsReview: boolean;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  ts: string;
  actorId: string;
  role: RoleKey;
  action: AuditAction;
  recordType: 'obligation' | 'contract' | 'integration' | 'workspace' | 'person' | 'notice';
  recordId: string;
  recordLabel: string;
  field?: string;
  before?: string | null;
  after?: string | null;
  note?: string;
}

export type NotificationKind = 'reminderOverdue' | 'reportDue' | 'awaitingReview' | 'integrationWarning';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  ts: string;
  read: boolean;
  params: Record<string, string>;
  target: { type: 'obligation'; id: string } | { type: 'route'; path: string };
}

export interface Integration {
  id: string;
  name: string;
  monogram: string;
  purposeKey: 'int.purpose.m365' | 'int.purpose.docusign' | 'int.purpose.gmail' | 'int.purpose.ai';
  status: IntegrationStatus;
  lastSync: string;
  records: number;
  warningKey?: 'int.warning.gmail';
}

export interface Workspace {
  contracts: Contract[];
  obligations: Obligation[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
}

const mkPerson = (id: string, name: string, title: string, role: RoleKey | null, site: Site): Person => ({
  id,
  name,
  title,
  role,
  site,
  email: personEmail(name),
});

export const PEOPLE: Person[] = [
  mkPerson('p-claire', 'Claire Fontaine', 'Field Operations Director', 'director', 'lyon'),
  mkPerson('p-elise', 'Elise Bernard', 'Legal Counsel', 'legal', 'lyon'),
  mkPerson('p-camille', 'Camille Laurent', 'Contract Coordinator', 'coordinator', 'lyon'),
  mkPerson('p-paul', 'Paul Girard', 'Internal Auditor', 'auditor', 'lyon'),
  mkPerson('p-hugo', 'Hugo Martin', 'Site Manager, Grenoble', null, 'grenoble'),
  mkPerson('p-nadia', 'Nadia Rousseau', 'Site Manager, Annecy', null, 'annecy'),
  mkPerson('p-julien', 'Julien Morel', 'Security Operations Lead, Saint-Etienne', null, 'saint_etienne'),
];

export const ROLE_PERSON: Record<RoleKey, string> = {
  director: 'p-claire',
  legal: 'p-elise',
  coordinator: 'p-camille',
  auditor: 'p-paul',
};

export const personById = (id: string) => PEOPLE.find((p) => p.id === id);
export const personName = (id: string) => personById(id)?.name ?? id;

const RENEWAL_NOTICE = `To: Contracts Department, Rhone Metro Authority
Subject: Maintenance contract (1 January 2025 to 31 December 2026), notice regarding renewal

Dear Sir or Madam,

In accordance with clause 3.1 of the maintenance contract between Rhone Metro Authority and ${brand.companyName}, we write ahead of the 1 December 2026 notice deadline to inform you of our intention to discuss renewal of the contract beyond its expiry on 31 December 2026.

We propose to meet before 15 December 2026 to agree the terms of any renewal, including the emergency response levels under clauses 4.2 and 4.5 and price indexation under clause 7.2.

This letter does not constitute acceptance of any renewal terms.

Yours faithfully,

Elise Bernard
Legal Counsel, ${brand.companyName}`;

const contracts: Contract[] = [
  {
    id: 'c-rhone',
    title: `Maintenance contract: Rhone Metro Authority and ${brand.companyName}`,
    file: 'Operations / Contract - Rhone Metro maintenance.md',
    counterparty: 'Rhone Metro Authority',
    site: 'lyon',
    ownerId: 'p-elise',
    extractionStatus: 'extracted',
    uploadedAt: '2026-11-20T09:12:00',
    uploadedBy: 'p-elise',
    keyTerms: {
      termStart: '2025-01-01',
      termEnd: '2026-12-31',
      renewalNoticeDue: '2026-12-01',
      noticeDays: 30,
      responseHours: 4,
      coverage: '24/7',
      penaltyPerMiss: 2500,
      annualPenaltyCap: 50000,
      monthlyReportDay: 10,
      stations: 14,
      indexationCapPct: 3,
      liabilityCover: 10000000,
    },
    clauses: [
      { ref: '3.1', heading: 'Term', text: '1 January 2025 to 31 December 2026; renewal notice due 30 days before expiry (by 1 December 2026).' },
      { ref: '4.2', heading: 'Response', text: 'emergency call-outs at stations within 4 hours, 24/7.' },
      { ref: '4.5', heading: 'Penalty', text: 'EUR 2,500 per missed emergency response, capped at EUR 50,000 a year.' },
      { ref: '5.1', heading: 'Reporting', text: 'monthly service report by the 10th of each month.' },
      { ref: '6.3', heading: 'Safety', text: 'annual electrical inspection of all 14 stations before 31 March.' },
      { ref: '7.2', heading: 'Price', text: 'annual indexation capped at 3%.' },
      { ref: '9.1', heading: 'Insurance', text: 'public liability cover of EUR 10M; certificate renewed each January.' },
    ],
    renewalNotice: {
      clauseRef: '3.1',
      text: RENEWAL_NOTICE,
      updatedBy: 'p-elise',
      updatedAt: '2026-11-20T11:05:00',
    },
  },
  {
    id: 'c-grenoble',
    title: `Critical services maintenance agreement: Grenoble Alpine Hospital Group and ${brand.companyName}`,
    file: 'Operations / Contract - Grenoble hospital HVAC and critical power.md',
    counterparty: 'Grenoble Alpine Hospital Group',
    site: 'grenoble',
    ownerId: 'p-elise',
    extractionStatus: 'extracted',
    uploadedAt: '2026-11-12T08:50:00',
    uploadedBy: 'p-elise',
    keyTerms: {
      termStart: '2025-07-01',
      termEnd: '2028-06-30',
      renewalNoticeDue: '2028-04-01',
      noticeDays: 90,
      responseHours: 2,
      coverage: '24/7',
      penaltyPerMiss: 4000,
      annualPenaltyCap: 80000,
    },
    clauses: [
      { ref: '2.1', heading: 'Term', text: "1 July 2025 to 30 June 2028; either party may terminate or renegotiate with 90 days' written notice before expiry (by 1 April 2028)." },
      { ref: '3.4', heading: 'HVAC', text: 'quarterly preventive maintenance of all air handling units serving the operating theatres, completed by the last working day of each quarter.' },
      { ref: '3.7', heading: 'Critical power', text: 'monthly load test of the 6 standby generators, results logged within 48 hours.' },
      { ref: '5.2', heading: 'Response', text: 'critical power faults attended on site within 2 hours, 24/7.' },
      { ref: '6.1', heading: 'Penalty', text: 'EUR 4,000 per missed critical power response, capped at EUR 80,000 a year.' },
      { ref: '8.3', heading: 'Compliance', text: 'annual F-gas leak check certificate submitted to the client by 15 January.' },
    ],
  },
  {
    id: 'c-annecy',
    title: `Soft services agreement: Annecy Lakeside Convention Centre and ${brand.companyName}`,
    file: 'Operations / Contract - Annecy convention centre soft services.md',
    counterparty: 'Annecy Lakeside Convention Centre',
    site: 'annecy',
    ownerId: 'p-elise',
    extractionStatus: 'extracted',
    uploadedAt: '2026-11-10T09:05:00',
    uploadedBy: 'p-elise',
    keyTerms: {
      termStart: '2026-01-01',
      termEnd: '2027-12-31',
      renewalNoticeDue: '2027-11-01',
      noticeDays: 60,
      responseHours: 6,
      coverage: 'after each event',
      penaltyPerMiss: 1200,
      annualPenaltyCap: 24000,
    },
    clauses: [
      { ref: '2.2', heading: 'Term', text: '1 January 2026 to 31 December 2027; renewal notice due 60 days before expiry (by 1 November 2027).' },
      { ref: '3.1', heading: 'Cleaning', text: 'event hall turnaround cleaning completed within 6 hours of each event closing.' },
      { ref: '3.5', heading: 'Waste', text: 'monthly waste sorting report by the 5th of each month.' },
      { ref: '4.4', heading: 'Staffing', text: 'a named supervisor on site for every event over 1,500 attendees.' },
      { ref: '7.1', heading: 'Penalty', text: 'EUR 1,200 per late turnaround, capped at EUR 24,000 a year.' },
    ],
  },
  {
    id: 'c-stetienne',
    title: `Security and access control services: Loire Logistics Park and ${brand.companyName}`,
    file: 'Operations / Contract - Saint-Etienne logistics park security.md',
    counterparty: 'Loire Logistics Park SAS',
    site: 'saint_etienne',
    ownerId: 'p-elise',
    extractionStatus: 'not_extracted',
    uploadedAt: '2026-11-26T15:30:00',
    uploadedBy: 'p-elise',
    keyTerms: {
      termStart: '2026-12-01',
      termEnd: '2029-11-30',
      renewalNoticeDue: '2029-09-01',
      noticeDays: 90,
      responseHours: 2,
      coverage: '24/7',
      penaltyPerMiss: 1500,
      annualPenaltyCap: 36000,
    },
    clauses: [
      { ref: '2.1', heading: 'Term', text: '1 December 2026 to 30 November 2029; renewal notice due 90 days before expiry (by 1 September 2029).' },
      { ref: '3.2', heading: 'Guarding', text: 'two licensed guards on site at all times, with patrol logs submitted every Monday.' },
      { ref: '3.6', heading: 'Access control', text: 'badge access rights reviewed quarterly and revoked within 24 hours of a leaver notification.' },
      { ref: '4.1', heading: 'Incidents', text: 'security incidents reported to the client within 2 hours, with a written report within 3 working days.' },
      { ref: '5.3', heading: 'Penalty', text: 'EUR 1,500 per unstaffed guard shift, capped at EUR 36,000 a year.' },
      { ref: '6.2', heading: 'Mobilisation', text: 'CCTV system commissioning completed by 15 January 2027.' },
      { ref: '8.1', heading: 'Insurance', text: 'security services liability cover of EUR 5M; certificate supplied before service start on 1 December 2026.' },
    ],
  },
];

type ObSeed = Partial<Obligation> &
  Pick<Obligation, 'id' | 'contractId' | 'clauseRef' | 'title' | 'task' | 'ownerId' | 'scheduleType' | 'risk'>;

const ob = (o: ObSeed): Obligation => ({
  dueDate: null,
  recurrence: null,
  nextOccurrence: null,
  reminderDate: null,
  penalty: null,
  status: 'draft',
  execution: 'open',
  evidence: null,
  rejectionReason: null,
  origin: 'manual',
  needsReview: false,
  createdBy: 'p-elise',
  createdAt: '2026-11-20T10:00:00',
  lastEditedBy: 'p-elise',
  updatedAt: '2026-11-20T10:00:00',
  ...o,
});

const obligations: Obligation[] = [
  // Rhone Metro Authority: all Draft
  ob({
    id: 'o-rm-31', contractId: 'c-rhone', clauseRef: '3.1', title: 'Renewal decision and notice',
    task: 'Decide on renewal and prepare the renewal notice to Rhone Metro Authority.',
    ownerId: 'p-elise', scheduleType: 'one_off', dueDate: '2026-12-01', reminderDate: '2026-11-17',
    penalty: 'Contract expires 31 Dec 2026 without renewal', risk: 'high',
    riskReason: 'Renewal is not signed; missing the notice date lets the contract lapse.',
    createdAt: '2026-11-20T10:02:00', updatedAt: '2026-11-20T10:02:00',
  }),
  ob({
    id: 'o-rm-42', contractId: 'c-rhone', clauseRef: '4.2', title: 'Emergency call-out response',
    task: 'Respond to emergency call-outs at stations within 4 hours, 24/7.',
    ownerId: 'p-claire', scheduleType: 'continuous', recurrence: 'rec.continuous247',
    penalty: 'EUR 2,500 per missed response (clause 4.5), capped at EUR 50,000/year', risk: 'high',
    createdAt: '2026-11-20T10:04:00', updatedAt: '2026-11-20T10:04:00',
  }),
  ob({
    id: 'o-rm-45', contractId: 'c-rhone', clauseRef: '4.5', title: 'Penalty exposure tracking',
    task: 'Track missed emergency responses and penalty exposure against the EUR 50,000 annual cap.',
    ownerId: 'p-elise', scheduleType: 'continuous', recurrence: 'rec.perContractYear',
    penalty: 'EUR 2,500 per miss, capped at EUR 50,000/year', risk: 'high',
    createdAt: '2026-11-20T10:06:00', updatedAt: '2026-11-20T10:06:00',
  }),
  ob({
    id: 'o-rm-51', contractId: 'c-rhone', clauseRef: '5.1', title: 'Monthly service report',
    task: 'Submit the monthly service report to Rhone Metro Authority by the 10th of each month.',
    ownerId: 'p-camille', scheduleType: 'recurring', recurrence: 'rec.monthly10', nextOccurrence: '2026-12-10',
    reminderDate: '2026-11-26', risk: 'medium',
    createdAt: '2026-11-20T10:08:00', lastEditedBy: 'p-camille', updatedAt: '2026-11-24T14:20:00',
  }),
  ob({
    id: 'o-rm-63', contractId: 'c-rhone', clauseRef: '6.3', title: 'Annual electrical inspection',
    task: 'Complete the annual electrical inspection of all 14 stations before 31 March.',
    ownerId: 'p-claire', scheduleType: 'recurring', recurrence: 'rec.annualMarch', nextOccurrence: '2027-03-31',
    requiresConfirmation: true, reminderDate: '2027-03-17', risk: 'high',
    evidenceProgress: { done: 0, total: 14 },
    createdAt: '2026-11-20T10:10:00', updatedAt: '2026-11-20T10:10:00',
  }),
  ob({
    id: 'o-rm-72', contractId: 'c-rhone', clauseRef: '7.2', title: 'Price indexation cap check',
    task: 'Check that any price indexation stays within the 3% annual cap.',
    ownerId: 'p-elise', scheduleType: 'recurring', recurrence: 'rec.annualIndexation', risk: 'medium',
    createdAt: '2026-11-20T10:12:00', updatedAt: '2026-11-20T10:12:00',
  }),
  ob({
    id: 'o-rm-91', contractId: 'c-rhone', clauseRef: '9.1', title: 'Public liability insurance',
    task: 'Maintain EUR 10M public liability cover and renew the certificate each January.',
    ownerId: 'p-camille', scheduleType: 'recurring', recurrence: 'rec.annualJanuary', nextOccurrence: '2027-01-31',
    nextMonthOnly: true, requiresConfirmation: true, reminderDate: '2027-01-17', risk: 'medium',
    createdAt: '2026-11-20T10:14:00', lastEditedBy: 'p-camille', updatedAt: '2026-11-24T14:26:00',
  }),
  // Grenoble
  ob({
    id: 'o-gr-34', contractId: 'c-grenoble', clauseRef: '3.4', title: 'Quarterly theatre HVAC maintenance',
    task: 'Complete preventive maintenance of all operating-theatre air handling units by the last working day of the quarter.',
    ownerId: 'p-hugo', scheduleType: 'recurring', recurrence: 'rec.quarterly', nextOccurrence: '2026-12-31',
    reminderDate: '2026-12-17', risk: 'high', status: 'approved', execution: 'in_progress',
    createdAt: '2026-11-12T09:30:00', updatedAt: '2026-11-12T09:30:00',
  }),
  ob({
    id: 'o-gr-37', contractId: 'c-grenoble', clauseRef: '3.7', title: 'Generator load test',
    task: 'Run the monthly load test on the 6 standby generators and log results within 48 hours.',
    ownerId: 'p-hugo', scheduleType: 'recurring', recurrence: 'rec.monthlyGen', nextOccurrence: '2026-11-30',
    reminderDate: '2026-11-16', risk: 'high', status: 'approved', execution: 'done',
    evidence: { note: 'November load test completed on 6 of 6 generators; log filed on 25 Nov.', file: 'GEN-LOAD-2026-11.pdf', by: 'p-camille', at: '2026-11-25T16:40:00' },
    createdAt: '2026-11-12T09:32:00', updatedAt: '2026-11-12T09:32:00',
  }),
  ob({
    id: 'o-gr-52', contractId: 'c-grenoble', clauseRef: '5.2', title: 'Critical power fault response',
    task: 'Attend critical power faults on site within 2 hours, 24/7.',
    ownerId: 'p-claire', scheduleType: 'continuous', recurrence: 'rec.continuous247',
    penalty: 'EUR 4,000 per missed response (clause 6.1), capped at EUR 80,000/year', risk: 'high',
    status: 'approved', execution: 'open',
    createdAt: '2026-11-12T09:34:00', updatedAt: '2026-11-12T09:34:00',
  }),
  ob({
    id: 'o-gr-83', contractId: 'c-grenoble', clauseRef: '8.3', title: 'F-gas leak check certificate',
    task: 'Submit the annual F-gas leak check certificate to the hospital group by 15 January.',
    ownerId: 'p-camille', scheduleType: 'recurring', recurrence: 'rec.annualJan15', nextOccurrence: '2027-01-15',
    reminderDate: '2027-01-01', risk: 'medium', status: 'submitted',
    createdAt: '2026-11-12T09:36:00', lastEditedBy: 'p-camille', updatedAt: '2026-11-21T10:15:00',
  }),
  ob({
    id: 'o-gr-21', contractId: 'c-grenoble', clauseRef: '2.1', title: 'Renegotiation notice window',
    task: 'Decide whether to renegotiate and send written notice by 1 April 2028.',
    ownerId: 'p-elise', scheduleType: 'one_off', dueDate: '2028-04-01', reminderDate: '2028-03-18', risk: 'medium',
    createdAt: '2026-11-12T09:38:00', updatedAt: '2026-11-12T09:38:00',
  }),
  // Annecy
  ob({
    id: 'o-an-35', contractId: 'c-annecy', clauseRef: '3.5', title: 'Monthly waste sorting report',
    task: 'Send the monthly waste sorting report to the convention centre by the 5th of each month.',
    ownerId: 'p-nadia', scheduleType: 'recurring', recurrence: 'rec.monthly5', nextOccurrence: '2026-12-05',
    reminderDate: '2026-11-30', risk: 'low', status: 'submitted',
    createdAt: '2026-11-10T10:15:00', lastEditedBy: 'p-claire', updatedAt: '2026-11-18T11:42:00',
  }),
  ob({
    id: 'o-an-44', contractId: 'c-annecy', clauseRef: '4.4', title: 'Named event supervisor',
    task: 'Assign a named supervisor on site for every event over 1,500 attendees.',
    ownerId: 'p-elise', scheduleType: 'recurring', recurrence: 'rec.perEvent', risk: 'medium', status: 'rejected',
    rejectionReason: 'Owner should be the Annecy site manager, not Legal. Reassign and resubmit.',
    createdBy: 'p-camille', createdAt: '2026-11-10T10:20:00', lastEditedBy: 'p-camille', updatedAt: '2026-11-16T09:10:00',
  }),
  ob({
    id: 'o-an-31', contractId: 'c-annecy', clauseRef: '3.1', title: 'Event hall turnaround cleaning',
    task: 'Complete event hall turnaround cleaning within 6 hours of each event closing.',
    ownerId: 'p-nadia', scheduleType: 'continuous', recurrence: 'rec.afterEvent',
    penalty: 'EUR 1,200 per late turnaround (clause 7.1), capped at EUR 24,000/year', risk: 'medium',
    status: 'approved', execution: 'open',
    createdAt: '2026-11-10T10:18:00', updatedAt: '2026-11-10T10:18:00',
  }),
  ob({
    id: 'o-an-22', contractId: 'c-annecy', clauseRef: '2.2', title: 'Renewal notice',
    task: 'Decide on renewal and send notice to the convention centre by 1 November 2027.',
    ownerId: 'p-elise', scheduleType: 'one_off', dueDate: '2027-11-01', reminderDate: '2027-10-18', risk: 'medium',
    createdAt: '2026-11-10T10:16:00', updatedAt: '2026-11-10T10:16:00',
  }),
];

const RM = 'Rhone Metro Authority';
const GR = 'Grenoble Alpine Hospital Group';
const AN = 'Annecy Lakeside Convention Centre';
const a = (
  id: number, ts: string, actorId: string, role: RoleKey, action: AuditAction,
  recordType: AuditEntry['recordType'], recordId: string, recordLabel: string,
  extra: Partial<AuditEntry> = {},
): AuditEntry => ({ id: `a-seed-${id}`, ts, actorId, role, action, recordType, recordId, recordLabel, ...extra });

const audit: AuditEntry[] = [
  a(1, '2026-11-10T09:05:00', 'p-elise', 'legal', 'upload', 'contract', 'c-annecy', AN),
  a(2, '2026-11-10T10:15:00', 'p-elise', 'legal', 'create', 'obligation', 'o-an-35', `${AN} · 3.5`),
  a(3, '2026-11-10T10:16:00', 'p-elise', 'legal', 'create', 'obligation', 'o-an-22', `${AN} · 2.2`),
  a(4, '2026-11-10T10:18:00', 'p-elise', 'legal', 'create', 'obligation', 'o-an-31', `${AN} · 3.1`),
  a(5, '2026-11-10T10:20:00', 'p-camille', 'coordinator', 'create', 'obligation', 'o-an-44', `${AN} · 4.4`),
  a(6, '2026-11-12T08:50:00', 'p-elise', 'legal', 'upload', 'contract', 'c-grenoble', GR),
  a(7, '2026-11-12T09:30:00', 'p-elise', 'legal', 'create', 'obligation', 'o-gr-34', `${GR} · 3.4`),
  a(8, '2026-11-12T09:32:00', 'p-elise', 'legal', 'create', 'obligation', 'o-gr-37', `${GR} · 3.7`),
  a(9, '2026-11-12T09:34:00', 'p-elise', 'legal', 'create', 'obligation', 'o-gr-52', `${GR} · 5.2`),
  a(10, '2026-11-12T14:10:00', 'p-elise', 'legal', 'submit', 'obligation', 'o-gr-34', `${GR} · 3.4`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(11, '2026-11-12T14:11:00', 'p-elise', 'legal', 'submit', 'obligation', 'o-gr-37', `${GR} · 3.7`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(12, '2026-11-12T14:12:00', 'p-elise', 'legal', 'submit', 'obligation', 'o-gr-52', `${GR} · 5.2`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(13, '2026-11-13T10:02:00', 'p-claire', 'director', 'approve', 'obligation', 'o-gr-34', `${GR} · 3.4`, { field: 'field.status', before: 'status.submitted', after: 'status.approved' }),
  a(14, '2026-11-13T10:04:00', 'p-claire', 'director', 'approve', 'obligation', 'o-gr-37', `${GR} · 3.7`, { field: 'field.status', before: 'status.submitted', after: 'status.approved' }),
  a(15, '2026-11-13T10:05:00', 'p-claire', 'director', 'approve', 'obligation', 'o-gr-52', `${GR} · 5.2`, { field: 'field.status', before: 'status.submitted', after: 'status.approved' }),
  a(16, '2026-11-14T09:20:00', 'p-camille', 'coordinator', 'submit', 'obligation', 'o-an-31', `${AN} · 3.1`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(17, '2026-11-14T15:48:00', 'p-claire', 'director', 'approve', 'obligation', 'o-an-31', `${AN} · 3.1`, { field: 'field.status', before: 'status.submitted', after: 'status.approved' }),
  a(18, '2026-11-16T09:10:00', 'p-camille', 'coordinator', 'submit', 'obligation', 'o-an-44', `${AN} · 4.4`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(19, '2026-11-17T11:30:00', 'p-claire', 'director', 'reject', 'obligation', 'o-an-44', `${AN} · 4.4`, { field: 'field.status', before: 'status.submitted', after: 'status.rejected', note: 'Owner should be the Annecy site manager, not Legal. Reassign and resubmit.' }),
  a(20, '2026-11-18T08:45:00', 'p-camille', 'coordinator', 'execution', 'obligation', 'o-gr-34', `${GR} · 3.4`, { field: 'field.execution', before: 'exec.open', after: 'exec.in_progress' }),
  a(21, '2026-11-18T11:42:00', 'p-claire', 'director', 'edit', 'obligation', 'o-an-35', `${AN} · 3.5`, { field: 'field.owner', before: 'Elise Bernard', after: 'Nadia Rousseau' }),
  a(22, '2026-11-19T09:05:00', 'p-elise', 'legal', 'submit', 'obligation', 'o-an-35', `${AN} · 3.5`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(23, '2026-11-20T09:12:00', 'p-elise', 'legal', 'upload', 'contract', 'c-rhone', RM),
  a(24, '2026-11-20T10:02:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-31', `${RM} · 3.1`),
  a(25, '2026-11-20T10:04:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-42', `${RM} · 4.2`),
  a(26, '2026-11-20T10:06:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-45', `${RM} · 4.5`),
  a(27, '2026-11-20T10:08:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-51', `${RM} · 5.1`),
  a(28, '2026-11-20T10:10:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-63', `${RM} · 6.3`),
  a(29, '2026-11-20T10:12:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-72', `${RM} · 7.2`),
  a(30, '2026-11-20T10:14:00', 'p-elise', 'legal', 'create', 'obligation', 'o-rm-91', `${RM} · 9.1`),
  a(31, '2026-11-20T11:05:00', 'p-elise', 'legal', 'create', 'notice', 'c-rhone', `${RM} · 3.1`, { field: 'field.renewalNotice', after: 'status.draft' }),
  a(32, '2026-11-21T10:15:00', 'p-camille', 'coordinator', 'edit', 'obligation', 'o-gr-83', `${GR} · 8.3`, { field: 'field.reminderDate', before: null, after: '2027-01-01' }),
  a(33, '2026-11-21T10:30:00', 'p-elise', 'legal', 'submit', 'obligation', 'o-gr-83', `${GR} · 8.3`, { field: 'field.status', before: 'status.draft', after: 'status.submitted' }),
  a(34, '2026-11-24T14:20:00', 'p-camille', 'coordinator', 'edit', 'obligation', 'o-rm-51', `${RM} · 5.1`, { field: 'field.reminderDate', before: null, after: '2026-11-26' }),
  a(35, '2026-11-24T14:26:00', 'p-camille', 'coordinator', 'edit', 'obligation', 'o-rm-91', `${RM} · 9.1`, { field: 'field.reminderDate', before: null, after: '2027-01-17' }),
  a(36, '2026-11-25T16:40:00', 'p-camille', 'coordinator', 'execution', 'obligation', 'o-gr-37', `${GR} · 3.7`, { field: 'field.execution', before: 'exec.in_progress', after: 'exec.done', note: 'November load test completed on 6 of 6 generators; log filed on 25 Nov. (GEN-LOAD-2026-11.pdf)' }),
  a(37, '2026-11-25T18:32:00', 'p-camille', 'coordinator', 'integration_refresh', 'integration', 'gmail', 'Gmail', { field: 'field.connection', before: 'int.connected', after: 'int.warning' }),
  a(38, '2026-11-26T15:30:00', 'p-elise', 'legal', 'upload', 'contract', 'c-stetienne', 'Loire Logistics Park SAS'),
];

const notifications: AppNotification[] = [
  { id: 'n-1', kind: 'reminderOverdue', ts: '2026-11-17T08:00:00', read: false, params: { ref: '3.1', contract: RM, date: '2026-11-17' }, target: { type: 'obligation', id: 'o-rm-31' } },
  { id: 'n-2', kind: 'reportDue', ts: '2026-11-26T08:00:00', read: false, params: { contract: RM, date: '2026-12-10' }, target: { type: 'obligation', id: 'o-rm-51' } },
  { id: 'n-3', kind: 'awaitingReview', ts: '2026-11-21T10:30:00', read: false, params: { count: '2' }, target: { type: 'route', path: '/review' } },
  { id: 'n-4', kind: 'integrationWarning', ts: '2026-11-25T18:32:00', read: true, params: { name: 'Gmail' }, target: { type: 'route', path: '/admin' } },
];

const integrations: Integration[] = [
  { id: 'm365', name: 'Microsoft 365', monogram: 'M365', purposeKey: 'int.purpose.m365', status: 'connected', lastSync: '2026-11-27T07:45:00', records: 1284 },
  { id: 'docusign', name: 'DocuSign', monogram: 'DS', purposeKey: 'int.purpose.docusign', status: 'syncing', lastSync: '2026-11-27T06:10:00', records: 312 },
  { id: 'gmail', name: 'Gmail', monogram: 'GM', purposeKey: 'int.purpose.gmail', status: 'warning', lastSync: '2026-11-25T18:32:00', records: 46, warningKey: 'int.warning.gmail' },
  { id: 'replit-ai', name: 'Replit AI', monogram: 'AI', purposeKey: 'int.purpose.ai', status: 'connected', lastSync: '2026-11-20T10:14:00', records: 16 },
];

export function createSeedWorkspace(): Workspace {
  return JSON.parse(JSON.stringify({ contracts, obligations, audit, notifications, integrations })) as Workspace;
}
