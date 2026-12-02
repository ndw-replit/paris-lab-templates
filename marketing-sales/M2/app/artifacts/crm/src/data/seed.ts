import { brand } from '@/config/brand';

/** The app clock: Friday 27 November 2026. */
export const TODAY = '2026-11-27';
export const AS_OF_MAX = '2027-03-31';
export const STALE_THRESHOLD_DAYS = 30;

export type RoleKey = 'cfo' | 'salesDirector' | 'serviceDirector' | 'audit';
export type StageKey = 'discovery' | 'qualified' | 'proposal' | 'negotiation';
export type ActivityType = 'meeting' | 'email' | 'call' | 'walkthrough' | 'siteVisit';
export type PlanStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type IntegrationId = 'hubspot' | 'gmail' | 'm365' | 'ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type TitleKey = 'kam' | 'serviceManager' | 'bidManager';
export type SectorKey = 'publicTransport' | 'education' | 'healthcare' | 'hospitality';
export type Site = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';

export const STAGES: StageKey[] = ['discovery', 'qualified', 'proposal', 'negotiation'];
export const ACTIVITY_TYPES: ActivityType[] = ['meeting', 'email', 'call', 'walkthrough', 'siteVisit'];
export const ROLE_ORDER: RoleKey[] = ['cfo', 'salesDirector', 'serviceDirector', 'audit'];

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  site: Site;
  role?: RoleKey;
  title?: TitleKey;
}

export interface Account {
  id: string;
  name: string;
  sector: SectorKey;
  site: Site;
  city: string;
  address: string;
  since: number;
  contact: { name: string; title: string; email: string; phone: string };
}

export interface Deal {
  id: string;
  name: string;
  accountId: string;
  amount: number;
  stage: StageKey;
  closeDate: string;
  ownerId: string;
  nextStep: string;
  nextStepDue: string;
  nextStepOwnerId: string;
}

export interface Activity {
  id: string;
  dealId: string;
  date: string;
  type: ActivityType;
  note: string;
  source: 'hubspot' | 'crm';
  createdBy?: string;
  createdAt?: string;
}

export interface Task {
  id: string;
  dealId: string;
  title: string;
  due: string;
  assigneeId: string;
  createdBy: string;
  createdAt: string;
}

export interface Plan {
  id: string;
  dealId: string;
  ownerId: string;
  action: string;
  note: string;
  due: string;
  status: PlanStatus;
  aiDrafted: boolean;
  aiModel?: string;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedBy?: string;
  submittedAt?: string;
  decidedBy?: string;
  decidedAt?: string;
  rejectionReason?: string;
}

export interface DigestLine {
  dealId: string;
  deal: string;
  account: string;
  ownerId: string;
  amount: number;
  daysInactive: number;
}

export interface Digest {
  id: string;
  createdAt: string;
  asOf: string;
  week: number;
  authorId: string;
  lines: DigestLine[];
  total: number;
}

export type ChangeKind = 'text' | 'date' | 'datetime' | 'person' | 'status' | 'role' | 'integrationStatus' | 'money' | 'activityType' | 'bool';

export interface FieldChange {
  field: string;
  kind: ChangeKind;
  before?: string;
  after?: string;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'aiDraft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'roleSwitch'
  | 'integrationRefresh'
  | 'integrationSync'
  | 'reset'
  | 'activityLogged'
  | 'taskScheduled'
  | 'nextStepEdited'
  | 'digestSaved'
  | 'digestExported'
  | 'auditExported';

export type RecordType = 'deal' | 'plan' | 'session' | 'integration' | 'workspace' | 'digest' | 'auditTrail';

export interface AuditEntry {
  id: string;
  ts: string;
  personId: string;
  role: RoleKey | 'system';
  action: AuditAction;
  recordType: RecordType;
  recordLabel: string;
  integration?: IntegrationId;
  changes: FieldChange[];
}

export type NotificationKind =
  | 'staleDeal'
  | 'gmailWarning'
  | 'digestReminder'
  | 'syncComplete'
  | 'planSubmitted'
  | 'planApproved'
  | 'planRejected';

export interface AppNotification {
  id: string;
  ts: string;
  kind: NotificationKind;
  deal?: string;
  person?: string;
  days?: number;
  href: string;
  read: boolean;
}

export interface Integration {
  id: IntegrationId;
  status: IntegrationStatus;
  lastSync: string;
  warning?: boolean;
}

export interface Workspace {
  version: 1;
  asOf: string;
  deals: Deal[];
  activities: Activity[];
  tasks: Task[];
  plans: Plan[];
  digests: Digest[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
}

const email = (first: string, last: string) =>
  `${first}.${last}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z.]/g, '') + `@${brand.emailDomain}`;

const person = (id: string, firstName: string, lastName: string, site: Site, extra: Partial<Person>): Person => ({
  id,
  firstName,
  lastName,
  name: `${firstName} ${lastName}`,
  email: email(firstName, lastName),
  site,
  ...extra,
});

export const PEOPLE: Person[] = [
  person('thomas-petit', 'Thomas', 'Petit', 'Lyon', { role: 'cfo' }),
  person('ines-morel', 'Ines', 'Morel', 'Lyon', { role: 'salesDirector' }),
  person('nadia-haddad', 'Nadia', 'Haddad', 'Lyon', { role: 'serviceDirector' }),
  person('paul-girard', 'Paul', 'Girard', 'Lyon', { role: 'audit' }),
  person('lucas-bernard', 'Lucas', 'Bernard', 'Grenoble', { title: 'kam' }),
  person('camille-rousseau', 'Camille', 'Rousseau', 'Annecy', { title: 'serviceManager' }),
  person('julien-fabre', 'Julien', 'Fabre', 'Saint-Etienne', { title: 'bidManager' }),
];

export const SYSTEM_ID = 'system';
export const DEFAULT_PERSON_ID = 'ines-morel';
export const ROLE_PEOPLE = PEOPLE.filter((p) => p.role);

export const ACCOUNTS: Account[] = [
  {
    id: 'acc-rhone',
    name: 'Rhone Metro Authority',
    sector: 'publicTransport',
    site: 'Lyon',
    city: 'Lyon',
    address: '18 quai Claude Bernard, 69007 Lyon',
    since: 2017,
    contact: { name: 'Claire Vasseur', title: 'Head of Infrastructure Maintenance', email: 'claire.vasseur@rhone-metro.fr', phone: '+33 4 72 61 18 40' },
  },
  {
    id: 'acc-grenoble',
    name: 'Grenoble Schools Group',
    sector: 'education',
    site: 'Grenoble',
    city: 'Grenoble',
    address: '7 rue Lesdiguieres, 38000 Grenoble',
    since: 2021,
    contact: { name: 'Marc Delorme', title: 'Estates Director', email: 'm.delorme@grenoble-ecoles.fr', phone: '+33 4 76 42 09 17' },
  },
  {
    id: 'acc-serenval',
    name: 'Clinique Serenval',
    sector: 'healthcare',
    site: 'Annecy',
    city: 'Annecy',
    address: '42 avenue de Geneve, 74000 Annecy',
    since: 2023,
    contact: { name: 'Helene Garnier', title: 'Technical Services Manager', email: 'h.garnier@clinique-serenval.fr', phone: '+33 4 50 33 71 26' },
  },
  {
    id: 'acc-orvelle',
    name: 'Maison Orvelle Hotels',
    sector: 'hospitality',
    site: 'Saint-Etienne',
    city: 'Saint-Etienne',
    address: '3 place Jean Jaures, 42000 Saint-Etienne',
    since: 2024,
    contact: { name: 'Antoine Rey', title: 'Group Operations Director', email: 'antoine.rey@maison-orvelle.com', phone: '+33 4 77 49 52 03' },
  },
];

const DEALS: Deal[] = [
  { id: 'deal-rhone-hvac', name: 'HVAC maintenance renewal', accountId: 'acc-rhone', amount: 2400000, stage: 'negotiation', closeDate: '2026-12-15', ownerId: 'ines-morel', nextStep: '', nextStepDue: '', nextStepOwnerId: '' },
  { id: 'deal-grenoble-audits', name: 'Electrical safety audits', accountId: 'acc-grenoble', amount: 640000, stage: 'proposal', closeDate: '2027-01-20', ownerId: 'ines-morel', nextStep: '', nextStepDue: '', nextStepOwnerId: '' },
  { id: 'deal-serenval-callout', name: 'Emergency call-out contract', accountId: 'acc-serenval', amount: 910000, stage: 'qualified', closeDate: '2027-02-28', ownerId: 'nadia-haddad', nextStep: '', nextStepDue: '', nextStepOwnerId: '' },
  { id: 'deal-orvelle-energy', name: 'Energy dashboard pilot', accountId: 'acc-orvelle', amount: 180000, stage: 'discovery', closeDate: '2027-03-15', ownerId: 'ines-morel', nextStep: '', nextStepDue: '', nextStepOwnerId: '' },
];

const ACTIVITIES: Activity[] = [
  { id: 'act-hs-1', dealId: 'deal-rhone-hvac', date: '2026-11-20', type: 'meeting', note: 'Renewal scope agreed, pricing next', source: 'hubspot' },
  { id: 'act-hs-2', dealId: 'deal-grenoble-audits', date: '2026-10-12', type: 'email', note: 'Sent proposal', source: 'hubspot' },
  { id: 'act-hs-3', dealId: 'deal-serenval-callout', date: '2026-09-30', type: 'call', note: 'Qualified: needs 24/7 cover', source: 'hubspot' },
  { id: 'act-hs-4', dealId: 'deal-orvelle-energy', date: '2026-11-25', type: 'walkthrough', note: 'Booked walkthrough for Dec 9', source: 'hubspot' },
];

const sync = (id: string, ts: string, integration: IntegrationId, after: string): AuditEntry => ({
  id,
  ts,
  personId: SYSTEM_ID,
  role: 'system',
  action: 'integrationSync',
  recordType: 'integration',
  recordLabel: integration,
  integration,
  changes: [{ field: 'integrationStatus', kind: 'integrationStatus', after }],
});

export function createSeed(): Workspace {
  return {
    version: 1,
    asOf: TODAY,
    deals: DEALS.map((d) => ({ ...d })),
    activities: ACTIVITIES.map((a) => ({ ...a })),
    tasks: [],
    plans: [],
    digests: [],
    audit: [
      sync('aud-seed-1', `${TODAY}T05:30:04`, 'hubspot', 'connected'),
      sync('aud-seed-2', `${TODAY}T05:45:11`, 'gmail', 'warning'),
      sync('aud-seed-3', `${TODAY}T06:00:37`, 'm365', 'syncing'),
      sync('aud-seed-4', `${TODAY}T06:15:02`, 'ai', 'connected'),
    ],
    notifications: [
      { id: 'ntf-1', ts: `${TODAY}T07:02:00`, kind: 'staleDeal', deal: 'Emergency call-out contract', days: 58, href: '/recovery', read: false },
      { id: 'ntf-2', ts: `${TODAY}T07:01:00`, kind: 'staleDeal', deal: 'Electrical safety audits', days: 46, href: '/recovery', read: false },
      { id: 'ntf-3', ts: `${TODAY}T05:45:11`, kind: 'gmailWarning', href: '/admin', read: false },
      { id: 'ntf-4', ts: '2026-11-26T17:30:00', kind: 'digestReminder', href: '/recovery?tab=digest', read: true },
    ],
    integrations: [
      { id: 'hubspot', status: 'connected', lastSync: `${TODAY}T05:30:04` },
      { id: 'gmail', status: 'warning', lastSync: `${TODAY}T05:45:11`, warning: true },
      { id: 'm365', status: 'syncing', lastSync: `${TODAY}T06:00:37` },
      { id: 'ai', status: 'connected', lastSync: `${TODAY}T06:15:02` },
    ],
  };
}

export const SYSTEM_NAME = 'System';
