import { brand } from '@/config/brand';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type RoleId = 'cfo' | 'fpa' | 'owner' | 'audit';
export type MonthId = '2026-08' | '2026-09' | '2026-10';
export const MONTHS: MonthId[] = ['2026-08', '2026-09', '2026-10'];
export const DEFAULT_MONTH: MonthId = '2026-10';

export interface Person {
  id: string;
  name: string;
  email: string;
  initials: string;
  title: string;
  roleId?: RoleId;
  /** Scope for budget owners who use the cockpit. */
  costCentreId?: string;
}

export interface CostCentre {
  id: string;
  code: string;
  name: string;
  shortName: string;
  ownerId: string;
  site: string;
  driver?: 'tickets';
}

export interface Figure {
  month: MonthId;
  costCentreId: string;
  budget: number;
  actual: number;
  variancePct: number;
}

export interface TicketMonth {
  month: string;
  emergencyCallOuts: number;
  plannedMaintenance: number;
  repairRequests: number;
}

export interface OwnerEmail {
  id: string;
  date: string;
  fromId: string;
  to: string;
  costCentreId: string | null;
  subject: string;
  body: string;
}

export type CommentaryStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type VersionAction = 'create' | 'edit' | 'submit' | 'approve' | 'reject';

export interface CommentaryVersion {
  at: string;
  by: string;
  action: VersionAction;
  text: string;
  note?: string;
}

export interface Commentary {
  id: string;
  costCentreId: string;
  month: MonthId;
  text: string;
  status: CommentaryStatus;
  createdBy: string;
  lastEditedBy: string;
  submittedBy: string | null;
  approverId: string;
  dueDate: string;
  aiAssisted: boolean;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  rejectionReason: string | null;
  history: CommentaryVersion[];
}

export interface Scenario {
  id: string;
  name: string;
  carry: Record<string, number>;
  createdBy: string;
  createdAt: string;
}

export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration {
  id: 'xero' | 'zendesk' | 'gmail' | 'salesforce' | 'ai';
  name: string;
  mark: string;
  tint: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
  warningCount?: number;
}

export type NotificationKind = 'submitted' | 'reminder' | 'callouts' | 'salesforce' | 'xero';
export interface AppNotification {
  id: string;
  kind: NotificationKind;
  at: string;
  href: string;
  read: boolean;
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
export const AUDIT_ACTIONS: AuditAction[] = [
  'create',
  'edit',
  'ai_draft',
  'submit',
  'approve',
  'reject',
  'role_switch',
  'integration_refresh',
  'reset',
];

export type RecordType = 'Commentary' | 'Scenario' | 'Integration' | 'Workspace' | 'Session';

export interface AuditEntry {
  id: string;
  timestamp: string;
  personId: string;
  personName: string;
  role: string;
  action: AuditAction;
  recordType: RecordType;
  recordLabel: string;
  before?: string;
  after?: string;
  detail?: string;
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

const mail = (name: string) =>
  `${name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '.')}@${brand.emailDomain}`;

const person = (id: string, name: string, title: string, extra: Partial<Person> = {}): Person => ({
  id,
  name,
  title,
  email: mail(name),
  initials: name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase(),
  ...extra,
});

export const PEOPLE: Person[] = [
  person('thomas', 'Thomas Petit', 'CFO', { roleId: 'cfo' }),
  person('lea', 'Léa Martin', 'FP&A Analyst', { roleId: 'fpa' }),
  person('claire', 'Claire Fontaine', 'Budget Owner (Field Operations)', {
    roleId: 'owner',
    costCentreId: 'field-operations',
  }),
  person('paul', 'Paul Girard', 'Internal Audit', { roleId: 'audit' }),
  person('marc', 'Marc Dubois', 'Budget Owner (Fleet & Vehicles)'),
  person('sofia', 'Sofia Rinaldi', 'Budget Owner (IT & Digital)'),
  person('hugo', 'Hugo Lambert', 'Budget Owner (Procurement)'),
  person('julien', 'Julien Moreau', 'Budget Owner (Sales & Marketing)'),
  person('camille', 'Camille Bernard', 'Budget Owner (HR & Talent)'),
  person('isabelle', 'Isabelle Garnier', 'Budget Owner (Finance & Admin)'),
  person('antoine', 'Antoine Leroy', 'Budget Owner (Customer Service)'),
];

export const APPROVER_ID = 'thomas';
export const DEFAULT_USER_ID = 'thomas';

/* ------------------------------------------------------------------ */
/* Cost centres and Xero P&L (EUR k)                                   */
/* ------------------------------------------------------------------ */

export const COST_CENTRES: CostCentre[] = [
  { id: 'field-operations', code: 'CC-110', name: 'Field Operations', shortName: 'Field Ops', ownerId: 'claire', site: 'Lyon', driver: 'tickets' },
  { id: 'fleet-vehicles', code: 'CC-120', name: 'Fleet & Vehicles', shortName: 'Fleet', ownerId: 'marc', site: 'Saint-Etienne' },
  { id: 'it-digital', code: 'CC-210', name: 'IT & Digital', shortName: 'IT', ownerId: 'sofia', site: 'Grenoble' },
  { id: 'procurement', code: 'CC-220', name: 'Procurement', shortName: 'Procurement', ownerId: 'hugo', site: 'Lyon' },
  { id: 'sales-marketing', code: 'CC-310', name: 'Sales & Marketing', shortName: 'Sales & Mktg', ownerId: 'julien', site: 'Lyon' },
  { id: 'hr-talent', code: 'CC-410', name: 'HR & Talent', shortName: 'HR', ownerId: 'camille', site: 'Lyon' },
  { id: 'finance-admin', code: 'CC-420', name: 'Finance & Admin', shortName: 'Finance', ownerId: 'isabelle', site: 'Lyon' },
  { id: 'customer-service', code: 'CC-510', name: 'Customer Service', shortName: 'Cust. Service', ownerId: 'antoine', site: 'Annecy' },
];

const ccIdByName = Object.fromEntries(COST_CENTRES.map((c) => [c.name, c.id]));

const LEDGER: [MonthId, string, number, number, number][] = [
  ['2026-08', 'Field Operations', 1200, 1212, 1.0],
  ['2026-08', 'Fleet & Vehicles', 520, 516, -0.8],
  ['2026-08', 'IT & Digital', 980, 991, 1.1],
  ['2026-08', 'Procurement', 250, 247, -1.2],
  ['2026-08', 'Sales & Marketing', 600, 594, -1.0],
  ['2026-08', 'HR & Talent', 300, 303, 1.0],
  ['2026-08', 'Finance & Admin', 340, 338, -0.6],
  ['2026-08', 'Customer Service', 450, 446, -0.9],
  ['2026-09', 'Field Operations', 1200, 1219, 1.6],
  ['2026-09', 'Fleet & Vehicles', 520, 526, 1.2],
  ['2026-09', 'IT & Digital', 980, 975, -0.5],
  ['2026-09', 'Procurement', 250, 252, 0.8],
  ['2026-09', 'Sales & Marketing', 600, 684, 14.0],
  ['2026-09', 'HR & Talent', 300, 297, -1.0],
  ['2026-09', 'Finance & Admin', 340, 342, 0.6],
  ['2026-09', 'Customer Service', 450, 452, 0.4],
  ['2026-10', 'Field Operations', 1200, 1342, 11.8],
  ['2026-10', 'Fleet & Vehicles', 520, 558, 7.3],
  ['2026-10', 'IT & Digital', 980, 1041, 6.2],
  ['2026-10', 'Procurement', 250, 262, 4.8],
  ['2026-10', 'Sales & Marketing', 600, 623, 3.8],
  ['2026-10', 'HR & Talent', 300, 296, -1.3],
  ['2026-10', 'Finance & Admin', 340, 333, -2.1],
  ['2026-10', 'Customer Service', 450, 441, -2.0],
];

export const FIGURES: Figure[] = LEDGER.map(([month, name, budget, actual, variancePct]) => ({
  month,
  costCentreId: ccIdByName[name],
  budget,
  actual,
  variancePct,
}));

/* ------------------------------------------------------------------ */
/* Zendesk tickets (driver data for Field Operations)                  */
/* ------------------------------------------------------------------ */

export const TICKETS: TicketMonth[] = [
  { month: '2026-07', emergencyCallOuts: 11, plannedMaintenance: 318, repairRequests: 142 },
  { month: '2026-08', emergencyCallOuts: 13, plannedMaintenance: 309, repairRequests: 137 },
  { month: '2026-09', emergencyCallOuts: 12, plannedMaintenance: 326, repairRequests: 149 },
  { month: '2026-10', emergencyCallOuts: 46, plannedMaintenance: 321, repairRequests: 158 },
];

/* ------------------------------------------------------------------ */
/* Gmail                                                               */
/* ------------------------------------------------------------------ */

export const EMAILS: OwnerEmail[] = [
  {
    id: 'mail-fo-oct',
    date: '2026-10-29',
    fromId: 'claire',
    to: 'Thomas Petit (Finance Lead)',
    costCentreId: 'field-operations',
    subject: 'October overtime – storm call-outs',
    body: 'Thomas, heads-up before close: the 14–16 October storms gave us 46 emergency call-outs versus about 12 in a normal month. Overtime for October will land roughly EUR 140k over plan. Call-outs are back to normal this week. Claire',
  },
  {
    id: 'mail-fv-oct',
    date: '2026-10-30',
    fromId: 'marc',
    to: 'Thomas Petit (Finance Lead)',
    costCentreId: 'fleet-vehicles',
    subject: 'Fleet costs October',
    body: 'Hi Thomas, diesel averaged 9% above our budget assumption (about EUR 14k), and we wrote off two vans after a motorway accident (EUR 24k, insurance claim pending). Marc',
  },
  {
    id: 'mail-it-oct',
    date: '2026-10-27',
    fromId: 'sofia',
    to: 'Thomas Petit (Finance Lead)',
    costCentreId: 'it-digital',
    subject: 'Cloud double-running during data-centre exit',
    body: 'Thomas, October carries EUR 61k of double-running cost (old data centre plus new cloud) that was budgeted as one lump in December. It stops after 15 November. Sofia',
  },
  {
    id: 'mail-pr-oct',
    date: '2026-10-22',
    fromId: 'hugo',
    to: 'Thomas Petit (Finance Lead)',
    costCentreId: 'procurement',
    subject: 'Filter supplier price increase',
    body: 'FYI our filter supplier raised prices 4% from October. Procurement should stay under the 5% threshold. Hugo',
  },
  {
    id: 'mail-cfo-due',
    date: '2026-11-02',
    fromId: 'thomas',
    to: 'Budget owners',
    costCentreId: null,
    subject: 'October variance commentary due 5 November',
    body: 'Please send one-line commentary for any line more than 5% over budget by Wednesday 5 November. Thomas',
  },
];

/* ------------------------------------------------------------------ */
/* Commentaries                                                        */
/* ------------------------------------------------------------------ */

const FLEET_TEXT =
  'Fleet & Vehicles closed October €38k (7.3%) over budget. Diesel averaged 9% above the budget assumption (about €14k) and two vans were written off after a motorway accident (€24k, insurance claim pending). The van write-off is one-off; fuel pressure is expected to continue into November.';
const FLEET_FIRST = 'Fleet & Vehicles is €38k (7.3%) over budget in October, driven by diesel prices and a van write-off.';
const IT_TEXT =
  'IT & Digital is €61k (6.2%) over budget because cloud double-running during the data-centre exit was budgeted as a single December amount.';
const IT_FIRST = 'IT & Digital is €61k over budget in October due to cloud double-running.';
const SALES_TEXT =
  'Sales & Marketing closed September €84k (14.0%) over budget because the autumn trade-show season was brought forward from October into September, pulling stand, travel and event-staffing costs into the month. The overspend is a timing shift within the year rather than new spend, and no further trade-show commitments are planned before the first quarter.';
const SALES_FIRST =
  'Sales & Marketing is €84k (14.0%) over budget in September because the autumn trade-show season was brought forward.';

export const SEED_COMMENTARIES: Commentary[] = [
  {
    id: 'cm-fv-2026-10',
    costCentreId: 'fleet-vehicles',
    month: '2026-10',
    text: FLEET_TEXT,
    status: 'submitted',
    createdBy: 'lea',
    lastEditedBy: 'lea',
    submittedBy: 'lea',
    approverId: APPROVER_ID,
    dueDate: '2026-11-05',
    aiAssisted: false,
    createdAt: '2026-11-03T14:20:00',
    updatedAt: '2026-11-04T09:32:00',
    submittedAt: '2026-11-04T09:32:00',
    decidedAt: null,
    decidedBy: null,
    rejectionReason: null,
    history: [
      { at: '2026-11-03T14:20:00', by: 'lea', action: 'create', text: FLEET_FIRST },
      { at: '2026-11-04T09:05:00', by: 'lea', action: 'edit', text: FLEET_TEXT },
      { at: '2026-11-04T09:32:00', by: 'lea', action: 'submit', text: FLEET_TEXT },
    ],
  },
  {
    id: 'cm-it-2026-10',
    costCentreId: 'it-digital',
    month: '2026-10',
    text: IT_TEXT,
    status: 'draft',
    createdBy: 'lea',
    lastEditedBy: 'lea',
    submittedBy: null,
    approverId: APPROVER_ID,
    dueDate: '2026-11-05',
    aiAssisted: false,
    createdAt: '2026-11-03T10:15:00',
    updatedAt: '2026-11-03T10:48:00',
    submittedAt: null,
    decidedAt: null,
    decidedBy: null,
    rejectionReason: null,
    history: [
      { at: '2026-11-03T10:15:00', by: 'lea', action: 'create', text: IT_FIRST },
      { at: '2026-11-03T10:48:00', by: 'lea', action: 'edit', text: IT_TEXT },
    ],
  },
  {
    id: 'cm-sm-2026-09',
    costCentreId: 'sales-marketing',
    month: '2026-09',
    text: SALES_TEXT,
    status: 'approved',
    createdBy: 'lea',
    lastEditedBy: 'lea',
    submittedBy: 'lea',
    approverId: APPROVER_ID,
    dueDate: '2026-10-05',
    aiAssisted: false,
    createdAt: '2026-10-02T09:40:00',
    updatedAt: '2026-10-03T08:55:00',
    submittedAt: '2026-10-02T16:05:00',
    decidedAt: '2026-10-03T08:55:00',
    decidedBy: 'thomas',
    rejectionReason: null,
    history: [
      { at: '2026-10-02T09:40:00', by: 'lea', action: 'create', text: SALES_FIRST },
      { at: '2026-10-02T11:20:00', by: 'lea', action: 'edit', text: SALES_TEXT },
      { at: '2026-10-02T16:05:00', by: 'lea', action: 'submit', text: SALES_TEXT },
      { at: '2026-10-03T08:55:00', by: 'thomas', action: 'approve', text: SALES_TEXT },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Forecast scenarios                                                  */
/* ------------------------------------------------------------------ */

export const SEED_SCENARIOS: Scenario[] = [
  {
    id: 'sc-base',
    name: 'Base case – owner guidance',
    carry: { 'field-operations': 10, 'fleet-vehicles': 37, 'it-digital': 50 },
    createdBy: 'lea',
    createdAt: '2026-11-25T16:40:00',
  },
  {
    id: 'sc-full',
    name: 'Full carry-over',
    carry: { 'field-operations': 100, 'fleet-vehicles': 100, 'it-digital': 100 },
    createdBy: 'thomas',
    createdAt: '2026-11-26T11:15:00',
  },
];

/* ------------------------------------------------------------------ */
/* Integrations (simulated)                                            */
/* ------------------------------------------------------------------ */

export const SEED_INTEGRATIONS: Integration[] = [
  { id: 'xero', name: 'Xero', mark: 'X', tint: '199 78% 42%', status: 'connected', lastSync: '2026-11-27T07:30:00', records: 12_486 },
  { id: 'zendesk', name: 'Zendesk', mark: 'Z', tint: '160 38% 30%', status: 'connected', lastSync: '2026-11-27T07:45:00', records: 1_914 },
  { id: 'gmail', name: 'Gmail', mark: 'G', tint: '4 66% 52%', status: 'syncing', lastSync: '2026-11-27T08:10:00', records: 386 },
  { id: 'salesforce', name: 'Salesforce', mark: 'S', tint: '204 72% 50%', status: 'warning', lastSync: '2026-11-27T06:55:00', records: 214, warningCount: 3 },
  { id: 'ai', name: 'Replit AI', mark: 'AI', tint: '18 80% 52%', status: 'connected', lastSync: '2026-11-27T08:02:00', records: 37 },
];

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: 'nt-sf', kind: 'salesforce', at: '2026-11-27T06:55:00', href: '/admin', read: false },
  { id: 'nt-fv', kind: 'submitted', at: '2026-11-04T09:32:00', href: '/approvals', read: false },
  { id: 'nt-co', kind: 'callouts', at: '2026-11-03T07:50:00', href: '/cost-centres/field-operations?month=2026-10&tab=drivers', read: false },
  { id: 'nt-xe', kind: 'xero', at: '2026-11-03T07:30:00', href: '/cost-centres?month=2026-10', read: true },
  { id: 'nt-rm', kind: 'reminder', at: '2026-11-02T08:15:00', href: '/approvals', read: true },
];

/* ------------------------------------------------------------------ */
/* Audit trail history                                                 */
/* ------------------------------------------------------------------ */

const who = (id: string) => {
  const p = PEOPLE.find((x) => x.id === id)!;
  return { personId: p.id, personName: p.name, role: p.title };
};

export const SEED_AUDIT: AuditEntry[] = [
  { id: 'au-001', timestamp: '2026-10-02T09:40:00', ...who('lea'), action: 'create', recordType: 'Commentary', recordLabel: 'Commentary · Sales & Marketing · Sep 2026', after: 'Draft', detail: SALES_FIRST },
  { id: 'au-002', timestamp: '2026-10-02T11:20:00', ...who('lea'), action: 'edit', recordType: 'Commentary', recordLabel: 'Commentary · Sales & Marketing · Sep 2026', before: SALES_FIRST, after: SALES_TEXT },
  { id: 'au-003', timestamp: '2026-10-02T16:05:00', ...who('lea'), action: 'submit', recordType: 'Commentary', recordLabel: 'Commentary · Sales & Marketing · Sep 2026', before: 'Draft', after: 'Submitted' },
  { id: 'au-004', timestamp: '2026-10-03T08:55:00', ...who('thomas'), action: 'approve', recordType: 'Commentary', recordLabel: 'Commentary · Sales & Marketing · Sep 2026', before: 'Submitted', after: 'Approved' },
  { id: 'au-005', timestamp: '2026-11-03T07:30:00', ...who('thomas'), action: 'integration_refresh', recordType: 'Integration', recordLabel: 'Integration · Xero', before: '2026-11-02 07:30', after: '2026-11-03 07:30', detail: 'October close loaded from the general ledger' },
  { id: 'au-006', timestamp: '2026-11-03T10:15:00', ...who('lea'), action: 'create', recordType: 'Commentary', recordLabel: 'Commentary · IT & Digital · Oct 2026', after: 'Draft', detail: IT_FIRST },
  { id: 'au-007', timestamp: '2026-11-03T10:48:00', ...who('lea'), action: 'edit', recordType: 'Commentary', recordLabel: 'Commentary · IT & Digital · Oct 2026', before: IT_FIRST, after: IT_TEXT },
  { id: 'au-008', timestamp: '2026-11-03T14:20:00', ...who('lea'), action: 'create', recordType: 'Commentary', recordLabel: 'Commentary · Fleet & Vehicles · Oct 2026', after: 'Draft', detail: FLEET_FIRST },
  { id: 'au-009', timestamp: '2026-11-04T09:05:00', ...who('lea'), action: 'edit', recordType: 'Commentary', recordLabel: 'Commentary · Fleet & Vehicles · Oct 2026', before: FLEET_FIRST, after: FLEET_TEXT },
  { id: 'au-010', timestamp: '2026-11-04T09:32:00', ...who('lea'), action: 'submit', recordType: 'Commentary', recordLabel: 'Commentary · Fleet & Vehicles · Oct 2026', before: 'Draft', after: 'Submitted' },
  { id: 'au-011', timestamp: '2026-11-18T14:02:00', ...who('lea'), action: 'role_switch', recordType: 'Session', recordLabel: 'Session · Paul Girard', before: 'Léa Martin (FP&A Analyst)', after: 'Paul Girard (Internal Audit)', detail: 'Audit walkthrough of the October close' },
  { id: 'au-012', timestamp: '2026-11-18T14:31:00', ...who('paul'), action: 'role_switch', recordType: 'Session', recordLabel: 'Session · Léa Martin', before: 'Paul Girard (Internal Audit)', after: 'Léa Martin (FP&A Analyst)' },
  { id: 'au-013', timestamp: '2026-11-25T16:40:00', ...who('lea'), action: 'create', recordType: 'Scenario', recordLabel: 'Scenario · Base case – owner guidance', after: 'Field Operations 10% · Fleet & Vehicles 37% · IT & Digital 50% = +59 k€' },
  { id: 'au-014', timestamp: '2026-11-26T11:15:00', ...who('thomas'), action: 'create', recordType: 'Scenario', recordLabel: 'Scenario · Full carry-over', after: 'Field Operations 100% · Fleet & Vehicles 100% · IT & Digital 100% = +241 k€' },
  { id: 'au-015', timestamp: '2026-11-26T17:30:00', ...who('lea'), action: 'integration_refresh', recordType: 'Integration', recordLabel: 'Integration · Zendesk', before: '2026-11-26 07:45', after: '2026-11-26 17:30' },
  { id: 'au-016', timestamp: '2026-11-27T07:58:00', ...who('lea'), action: 'role_switch', recordType: 'Session', recordLabel: 'Session · Thomas Petit', before: 'Léa Martin (FP&A Analyst)', after: 'Thomas Petit (CFO)', detail: 'Morning-after-close review' },
];
