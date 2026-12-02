/**
 * Seed data — the single source for everything the app shows on first load
 * and after "Reset workspace". Changes made in the app are stored in
 * localStorage; this file is never mutated at runtime.
 *
 * Training records and technicians are copied exactly from:
 *   HR - people / Training records.csv
 *   Operations / Technicians.csv
 * Do not change those values.
 */

export type RoleId =
  | 'hr_director'
  | 'training_coordinator'
  | 'field_ops_director'
  | 'internal_audit';

export type PersonId =
  | 'lea-garnier'
  | 'amelie-laurent'
  | 'claire-fontaine'
  | 'paul-girard';

export interface Person {
  id: PersonId;
  name: string;
  role: RoleId;
  initials: string;
}

export type CourseName =
  | 'Electrical clearance BR'
  | 'Working at height'
  | 'F-gas renewal'
  | 'First aid';

export interface TrainingRecord {
  id: string;
  employee: string;
  course: CourseName;
  completed: string; // YYYY-MM-DD
  expires: string; // YYYY-MM-DD
  source: 'Workday';
  sourceRecordId: string;
}

export type Skill = 'HVAC' | 'electrical' | 'plumbing';

export interface Technician {
  techId: string;
  name: string;
  area: string;
  skills: Skill[];
  source: 'SAP';
}

export type PlanStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface RenewalPlan {
  id: string;
  recordId: string;
  status: PlanStatus;
  proposedDate: string | null; // YYYY-MM-DD, null = Unassigned
  sessionId: string | null; // matching course-calendar session, if any
  provider: string | null;
  ownerId: string | null; // planning owner id, null = Unassigned
  notes: string;
  brief: string; // AI-drafted then human-edited manager brief
  briefGeneratedAt: string | null;
  createdBy: PersonId;
  createdAt: string; // ISO datetime
  lastEditedBy: PersonId | null;
  lastEditedAt: string | null;
  submittedBy: PersonId | null;
  submittedAt: string | null;
  decidedBy: PersonId | null;
  decidedAt: string | null;
  rejectionReason: string | null;
}

export interface PlanningOwner {
  id: string;
  name: string;
  /** Translation key suffix for the owner's job title, e.g. owner.title.site_manager */
  titleKey: 'training_coordinator' | 'field_ops_director' | 'site_manager';
  site: string | null;
}

export interface CourseSession {
  id: string;
  course: CourseName;
  date: string; // YYYY-MM-DD
  site: string;
  provider: string;
  capacity: number;
  seatsTaken: number; // seats already booked outside these renewal plans
  source: 'Microsoft 365';
}

export type IntegrationId = 'workday' | 'm365' | 'sap' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Integration {
  id: IntegrationId;
  name: string;
  /** Translation key suffix for what the system provides, e.g. integration.purpose.training_records */
  purposeKey: 'training_records' | 'course_calendar' | 'technician_skills' | 'renewal_brief_drafting';
  status: IntegrationStatus;
  lastSync: string; // ISO datetime
  recordsSynced: number;
  /** Optional translation key suffix for a warning detail, e.g. integration.warning.sap_unmatched */
  warningKey: string | null;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset';

/**
 * One value in an audit before/after diff. `kind` tells the UI how to
 * translate it at render time (status/role names are translated; data
 * such as names and dates stays as given).
 */
export type AuditValue =
  | { kind: 'text'; value: string }
  | { kind: 'status'; value: PlanStatus }
  | { kind: 'role'; value: RoleId }
  | { kind: 'integrationStatus'; value: IntegrationStatus }
  | { kind: 'date'; value: string }
  | { kind: 'datetime'; value: string }
  | { kind: 'unassigned' }
  | { kind: 'empty' };

export interface AuditChange {
  /** Translation key suffix for the field, e.g. audit.field.status */
  field:
    | 'status'
    | 'proposedDate'
    | 'provider'
    | 'owner'
    | 'notes'
    | 'brief'
    | 'rejectionReason'
    | 'role'
    | 'person'
    | 'lastSync'
    | 'integrationStatus'
    | 'workspace';
  before: AuditValue | null;
  after: AuditValue | null;
}

export interface AuditEntry {
  id: string;
  timestamp: string; // ISO datetime
  personId: PersonId;
  role: RoleId; // role at the time of the action
  action: AuditAction;
  recordType: 'renewal_plan' | 'integration' | 'workspace' | 'session';
  recordId: string; // e.g. RP-2026-001, workday, workspace
  recordLabel: string; // data label, e.g. "Noah Paris — Working at height"
  changes: AuditChange[];
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  /** Translation key suffix, e.g. notification.expiring_soon */
  key: 'expiring_soon' | 'sap_unmatched' | 'plans_draft' | 'calendar_synced';
  params: Record<string, string | number>;
  link: string; // in-app route
  read: boolean;
}

// ---------------------------------------------------------------------------

/** "Today" for the app. Friday 27 November 2026. */
export const AS_OF_DEFAULT = '2026-11-27';
/** Month the overview's expiry KPIs focus on. */
export const FOCUS_MONTH = '2026-12';

export const people: Person[] = [
  { id: 'lea-garnier', name: 'Lea Garnier', role: 'hr_director', initials: 'LG' },
  { id: 'amelie-laurent', name: 'Amelie Laurent', role: 'training_coordinator', initials: 'AL' },
  { id: 'claire-fontaine', name: 'Claire Fontaine', role: 'field_ops_director', initials: 'CF' },
  { id: 'paul-girard', name: 'Paul Girard', role: 'internal_audit', initials: 'PG' },
];

export const DEFAULT_PERSON_ID: PersonId = 'amelie-laurent';

/** Retained register: all December 2026 expiries plus Zoe Masson as a later-expiry comparison. */
export const trainingRecords: TrainingRecord[] = [
  { id: 'TR-1001', employee: 'Zoe Masson', course: 'Electrical clearance BR', completed: '2024-03-10', expires: '2027-03-10', source: 'Workday', sourceRecordId: 'WD-TRN-240310-01' },
  { id: 'TR-1002', employee: 'Noah Paris', course: 'Working at height', completed: '2024-09-10', expires: '2026-12-05', source: 'Workday', sourceRecordId: 'WD-TRN-240910-01' },
  { id: 'TR-1003', employee: 'Chloe Hubert', course: 'Electrical clearance BR', completed: '2024-03-10', expires: '2026-12-12', source: 'Workday', sourceRecordId: 'WD-TRN-240310-02' },
  { id: 'TR-1004', employee: 'Leo Perrin', course: 'F-gas renewal', completed: '2024-06-10', expires: '2026-12-19', source: 'Workday', sourceRecordId: 'WD-TRN-240610-01' },
  { id: 'TR-1005', employee: 'Gabriel Vasseur', course: 'F-gas renewal', completed: '2024-03-10', expires: '2026-12-26', source: 'Workday', sourceRecordId: 'WD-TRN-240310-03' },
  { id: 'TR-1006', employee: 'Paul Barbier', course: 'Working at height', completed: '2024-06-10', expires: '2026-12-05', source: 'Workday', sourceRecordId: 'WD-TRN-240610-02' },
  { id: 'TR-1007', employee: 'Louis Colin', course: 'Working at height', completed: '2024-09-10', expires: '2026-12-12', source: 'Workday', sourceRecordId: 'WD-TRN-240910-02' },
  { id: 'TR-1008', employee: 'Alice Brun', course: 'First aid', completed: '2024-06-10', expires: '2026-12-19', source: 'Workday', sourceRecordId: 'WD-TRN-240610-03' },
  { id: 'TR-1009', employee: 'Lou Perrin', course: 'First aid', completed: '2024-03-10', expires: '2026-12-26', source: 'Workday', sourceRecordId: 'WD-TRN-240310-04' },
  { id: 'TR-1010', employee: 'Hugo Leroux', course: 'Working at height', completed: '2024-06-10', expires: '2026-12-05', source: 'Workday', sourceRecordId: 'WD-TRN-240610-04' },
];

export const technicians: Technician[] = [
  { techId: 'TECH-1', name: 'Nathan Picard', area: 'Lyon', skills: ['HVAC'], source: 'SAP' },
  { techId: 'TECH-2', name: 'Ines Benoit', area: 'Lyon', skills: ['electrical'], source: 'SAP' },
  { techId: 'TECH-3', name: 'Theo Roussel', area: 'Lyon', skills: ['plumbing'], source: 'SAP' },
  { techId: 'TECH-4', name: 'Jade Gauthier', area: 'Grenoble', skills: ['HVAC', 'electrical'], source: 'SAP' },
  { techId: 'TECH-5', name: 'Lucas Barbier', area: 'Annecy', skills: ['HVAC'], source: 'SAP' },
  { techId: 'TECH-6', name: 'Lea Royer', area: 'Annecy', skills: ['plumbing'], source: 'SAP' },
  { techId: 'TECH-7', name: 'Gabriel Marchand', area: 'Saint-Etienne', skills: ['electrical', 'plumbing'], source: 'SAP' },
  { techId: 'TECH-8', name: 'Alice Lemaire', area: 'Saint-Etienne', skills: ['HVAC'], source: 'SAP' },
];

/** Planning owners ("teams" in the planner). Plans start Unassigned. */
export const planningOwners: PlanningOwner[] = [
  { id: 'owner-amelie-laurent', name: 'Amelie Laurent', titleKey: 'training_coordinator', site: null },
  { id: 'owner-claire-fontaine', name: 'Claire Fontaine', titleKey: 'field_ops_director', site: null },
  { id: 'owner-marc-duval', name: 'Marc Duval', titleKey: 'site_manager', site: 'Lyon' },
  { id: 'owner-sophie-mercier', name: 'Sophie Mercier', titleKey: 'site_manager', site: 'Grenoble' },
  { id: 'owner-julien-faure', name: 'Julien Faure', titleKey: 'site_manager', site: 'Annecy' },
  { id: 'owner-nadia-bertrand', name: 'Nadia Bertrand', titleKey: 'site_manager', site: 'Saint-Etienne' },
];

export const providers: string[] = [
  'Formalp Sécurité',
  'Rhône Habilitations',
  'Clim Formation Rhône-Alpes',
  'Secours & Prévention Formation',
];

/** Course calendar (Microsoft 365). Proposed dates may match a session or be set freely. */
export const courseSessions: CourseSession[] = [
  { id: 'S-01', course: 'Working at height', date: '2026-12-01', site: 'Lyon', provider: 'Formalp Sécurité', capacity: 10, seatsTaken: 4, source: 'Microsoft 365' },
  { id: 'S-02', course: 'Working at height', date: '2026-12-03', site: 'Grenoble', provider: 'Formalp Sécurité', capacity: 8, seatsTaken: 7, source: 'Microsoft 365' },
  { id: 'S-03', course: 'Working at height', date: '2026-12-09', site: 'Lyon', provider: 'Formalp Sécurité', capacity: 10, seatsTaken: 3, source: 'Microsoft 365' },
  { id: 'S-04', course: 'Working at height', date: '2026-12-15', site: 'Annecy', provider: 'Formalp Sécurité', capacity: 8, seatsTaken: 2, source: 'Microsoft 365' },
  { id: 'S-05', course: 'Electrical clearance BR', date: '2026-12-02', site: 'Lyon', provider: 'Rhône Habilitations', capacity: 8, seatsTaken: 5, source: 'Microsoft 365' },
  { id: 'S-06', course: 'Electrical clearance BR', date: '2026-12-10', site: 'Saint-Etienne', provider: 'Rhône Habilitations', capacity: 8, seatsTaken: 2, source: 'Microsoft 365' },
  { id: 'S-07', course: 'Electrical clearance BR', date: '2027-01-12', site: 'Lyon', provider: 'Rhône Habilitations', capacity: 8, seatsTaken: 0, source: 'Microsoft 365' },
  { id: 'S-08', course: 'F-gas renewal', date: '2026-12-07', site: 'Lyon', provider: 'Clim Formation Rhône-Alpes', capacity: 6, seatsTaken: 5, source: 'Microsoft 365' },
  { id: 'S-09', course: 'F-gas renewal', date: '2026-12-16', site: 'Grenoble', provider: 'Clim Formation Rhône-Alpes', capacity: 6, seatsTaken: 2, source: 'Microsoft 365' },
  { id: 'S-10', course: 'F-gas renewal', date: '2027-01-05', site: 'Lyon', provider: 'Clim Formation Rhône-Alpes', capacity: 6, seatsTaken: 0, source: 'Microsoft 365' },
  { id: 'S-11', course: 'First aid', date: '2026-12-08', site: 'Annecy', provider: 'Secours & Prévention Formation', capacity: 12, seatsTaken: 8, source: 'Microsoft 365' },
  { id: 'S-12', course: 'First aid', date: '2026-12-17', site: 'Lyon', provider: 'Secours & Prévention Formation', capacity: 12, seatsTaken: 11, source: 'Microsoft 365' },
  { id: 'S-13', course: 'First aid', date: '2026-12-22', site: 'Saint-Etienne', provider: 'Secours & Prévention Formation', capacity: 12, seatsTaken: 6, source: 'Microsoft 365' },
];

/** French public holidays in the planning horizon (non-working days). */
export const publicHolidays: string[] = ['2026-12-25', '2027-01-01'];

const PLAN_CREATED_AT = '2026-11-26T08:15:00';

/** One renewal plan per employee and expiring course. All begin Draft and Unassigned. */
export const renewalPlans: RenewalPlan[] = trainingRecords.map((r, i) => ({
  id: `RP-2026-${String(i + 1).padStart(3, '0')}`,
  recordId: r.id,
  status: 'draft',
  proposedDate: null,
  sessionId: null,
  provider: null,
  ownerId: null,
  notes: '',
  brief: '',
  briefGeneratedAt: null,
  createdBy: 'amelie-laurent',
  createdAt: PLAN_CREATED_AT,
  lastEditedBy: null,
  lastEditedAt: null,
  submittedBy: null,
  submittedAt: null,
  decidedBy: null,
  decidedAt: null,
  rejectionReason: null,
}));

export const integrations: Integration[] = [
  { id: 'workday', name: 'Workday', purposeKey: 'training_records', status: 'connected', lastSync: '2026-11-27T06:00:00', recordsSynced: 10, warningKey: null },
  { id: 'm365', name: 'Microsoft 365', purposeKey: 'course_calendar', status: 'connected', lastSync: '2026-11-27T06:10:00', recordsSynced: 13, warningKey: null },
  { id: 'sap', name: 'SAP', purposeKey: 'technician_skills', status: 'warning', lastSync: '2026-11-27T06:05:00', recordsSynced: 8, warningKey: 'sap_unmatched' },
  { id: 'replit_ai', name: 'Replit AI', purposeKey: 'renewal_brief_drafting', status: 'connected', lastSync: '2026-11-27T07:30:00', recordsSynced: 0, warningKey: null },
];

const recordLabel = (recordId: string) => {
  const r = trainingRecords.find((x) => x.id === recordId)!;
  return `${r.employee} — ${r.course}`;
};

export const auditSeed: AuditEntry[] = [
  ...renewalPlans.map<AuditEntry>((p, i) => ({
    id: `AUD-${String(i + 1).padStart(4, '0')}`,
    timestamp: PLAN_CREATED_AT,
    personId: 'amelie-laurent',
    role: 'training_coordinator',
    action: 'create',
    recordType: 'renewal_plan',
    recordId: p.id,
    recordLabel: recordLabel(p.recordId),
    changes: [
      { field: 'status', before: null, after: { kind: 'status', value: 'draft' } },
      { field: 'owner', before: null, after: { kind: 'unassigned' } },
      { field: 'proposedDate', before: null, after: { kind: 'unassigned' } },
    ],
  })),
  {
    id: 'AUD-0011',
    timestamp: '2026-11-26T16:40:00',
    personId: 'claire-fontaine',
    role: 'field_ops_director',
    action: 'integration_refresh',
    recordType: 'integration',
    recordId: 'sap',
    recordLabel: 'SAP',
    changes: [
      { field: 'lastSync', before: { kind: 'datetime', value: '2026-11-25T06:05:00' }, after: { kind: 'datetime', value: '2026-11-26T16:40:00' } },
      { field: 'integrationStatus', before: { kind: 'integrationStatus', value: 'warning' }, after: { kind: 'integrationStatus', value: 'warning' } },
    ],
  },
  {
    id: 'AUD-0012',
    timestamp: '2026-11-27T07:30:00',
    personId: 'amelie-laurent',
    role: 'training_coordinator',
    action: 'integration_refresh',
    recordType: 'integration',
    recordId: 'replit_ai',
    recordLabel: 'Replit AI',
    changes: [
      { field: 'lastSync', before: { kind: 'datetime', value: '2026-11-26T07:30:00' }, after: { kind: 'datetime', value: '2026-11-27T07:30:00' } },
    ],
  },
];

export const notificationsSeed: NotificationItem[] = [
  { id: 'N-1', timestamp: '2026-11-27T07:00:00', key: 'expiring_soon', params: { count: 3, date: '2026-12-05' }, link: '/register?expiry=2026-12-05', read: false },
  { id: 'N-2', timestamp: '2026-11-27T06:05:00', key: 'sap_unmatched', params: { technicians: 8, matched: 0 }, link: '/register?view=coverage', read: false },
  { id: 'N-3', timestamp: '2026-11-26T08:15:00', key: 'plans_draft', params: { count: 10 }, link: '/planner', read: false },
  { id: 'N-4', timestamp: '2026-11-27T06:10:00', key: 'calendar_synced', params: { sessions: 13 }, link: '/planner', read: true },
];

export interface WorkspaceState {
  version: 1;
  currentPersonId: PersonId;
  language: 'en' | 'fr';
  asOfDate: string;
  renewalPlans: RenewalPlan[];
  integrations: Integration[];
  audit: AuditEntry[];
  notifications: NotificationItem[];
}

/** Fresh copy of the seed state (used on first load and by "Reset workspace"). */
export function createSeedState(defaultLanguage: 'en' | 'fr'): WorkspaceState {
  return JSON.parse(
    JSON.stringify({
      version: 1,
      currentPersonId: DEFAULT_PERSON_ID,
      language: defaultLanguage,
      asOfDate: AS_OF_DEFAULT,
      renewalPlans,
      integrations,
      audit: auditSeed,
      notifications: notificationsSeed,
    }),
  ) as WorkspaceState;
}
