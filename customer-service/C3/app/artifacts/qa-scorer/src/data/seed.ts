import type { TKey } from '@/i18n/translations';

export type CriterionKey =
  | 'greeting_empathy'
  | 'correct_diagnosis'
  | 'timed_next_step'
  | 'accurate_information'
  | 'closing_reference';

export const CRITERIA: CriterionKey[] = [
  'greeting_empathy',
  'correct_diagnosis',
  'timed_next_step',
  'accurate_information',
  'closing_reference',
];

export type RoleKey = 'lead' | 'analyst' | 'coach' | 'hr';
export type PersonId = 'nadia' | 'camille' | 'julien' | 'lea';
export type ActorId = PersonId | 'system';
export type ReviewStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type Stage = 'planned' | 'scheduled' | 'complete';
export type IntegrationId = 'hubspot' | 'm365' | 'workday' | 'ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type Site = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';

export interface Person {
  id: PersonId;
  name: string;
  role: RoleKey;
  site: Site;
}

export const PEOPLE: Person[] = [
  { id: 'nadia', name: 'Nadia Haddad', role: 'lead', site: 'Lyon' },
  { id: 'camille', name: 'Camille Laurent', role: 'analyst', site: 'Lyon' },
  { id: 'julien', name: 'Julien Mercier', role: 'coach', site: 'Grenoble' },
  { id: 'lea', name: 'Lea Garnier', role: 'hr', site: 'Lyon' },
];

export const AGENTS: { name: string; site: Site }[] = [
  { name: 'Elise Bernard', site: 'Lyon' },
  { name: 'Mathieu Roux', site: 'Grenoble' },
  { name: 'Sarah Perrin', site: 'Annecy' },
];

export const personById = (id: PersonId) => PEOPLE.find((p) => p.id === id)!;

export interface Turn {
  speaker: 'customer' | 'agent';
  text: string;
}

export interface Conversation {
  id: string;
  receivedAt: string;
  channel: 'phone' | 'chat' | 'email';
  customerOrg: string;
  customerSite: string;
  agent: string;
  agentSite: Site;
  source: 'HubSpot';
  turns: Turn[];
}

export const CONVERSATIONS: Conversation[] = [
  {
    id: 'QA-01',
    receivedAt: '2026-11-23T09:12:00',
    channel: 'phone',
    customerOrg: 'École primaire Jean Moulin',
    customerSite: 'Villeurbanne',
    agent: 'Elise Bernard',
    agentSite: 'Lyon',
    source: 'HubSpot',
    turns: [
      { speaker: 'customer', text: 'Heating off in the school.' },
      { speaker: 'agent', text: 'Sorry to hear that! A technician will come today between 2 and 4pm, reference TK-5005.' },
    ],
  },
  {
    id: 'QA-02',
    receivedAt: '2026-11-24T14:37:00',
    channel: 'chat',
    customerOrg: 'Résidence Les Tilleuls',
    customerSite: 'Grenoble',
    agent: 'Mathieu Roux',
    agentSite: 'Grenoble',
    source: 'HubSpot',
    turns: [
      { speaker: 'customer', text: 'Where is my technician?' },
      { speaker: 'agent', text: 'Not sure, call back later.' },
    ],
  },
  {
    id: 'QA-03',
    receivedAt: '2026-11-25T10:05:00',
    channel: 'email',
    customerOrg: 'Cabinet Vasseur Notaires',
    customerSite: 'Annecy',
    agent: 'Elise Bernard',
    agentSite: 'Lyon',
    source: 'HubSpot',
    turns: [
      { speaker: 'customer', text: 'The invoice is wrong.' },
      { speaker: 'agent', text: 'I checked, the travel fee was charged twice; I have issued credit note CN-221 and emailed it to you.' },
    ],
  },
  {
    id: 'QA-04',
    receivedAt: '2026-11-26T16:48:00',
    channel: 'chat',
    customerOrg: 'Brasserie du Parc',
    customerSite: 'Saint-Etienne',
    agent: 'Mathieu Roux',
    agentSite: 'Grenoble',
    source: 'HubSpot',
    turns: [
      { speaker: 'customer', text: 'Leak in the kitchen.' },
      { speaker: 'agent', text: 'OK.' },
      { speaker: 'customer', text: 'When will someone come?' },
      { speaker: 'agent', text: 'Soon.' },
    ],
  },
  {
    id: 'QA-05',
    receivedAt: '2026-11-27T08:21:00',
    channel: 'phone',
    customerOrg: 'Clinique des Aravis',
    customerSite: 'Annecy',
    agent: 'Sarah Perrin',
    agentSite: 'Annecy',
    source: 'HubSpot',
    turns: [
      { speaker: 'customer', text: 'Please move my visit.' },
      { speaker: 'agent', text: 'Done, moved to Tuesday 9–11am, reference TK-5031. Anything else I can help with?' },
    ],
  },
];

export const convById = (id: string) => CONVERSATIONS.find((c) => c.id === id)!;

export interface CriterionScore {
  score: number | null;
  quote: string;
  rationale: string;
  evidenceMissing: boolean;
  missingStatement: string;
}

export type Scores = Record<CriterionKey, CriterionScore>;

export interface Review {
  id: string;
  agent: string;
  reviewer: PersonId;
  status: ReviewStatus;
  scores: Scores;
  coachingNote: string;
  priority: boolean;
  flags: CriterionKey[];
  positives: string[];
  lastEditedBy: PersonId | null;
  submittedBy: PersonId | null;
  decision: { kind: 'rejected' | 'returned' | 'approved'; by: PersonId; reason: string; at: string } | null;
  updatedAt: string;
}

export const blankScores = (): Scores =>
  Object.fromEntries(
    CRITERIA.map((c) => [c, { score: null, quote: '', rationale: '', evidenceMissing: false, missingStatement: '' }]),
  ) as Scores;

const gapFlags: CriterionKey[] = ['greeting_empathy', 'timed_next_step', 'closing_reference'];

const mk = (id: string, agent: string, reviewer: PersonId, priority: boolean, positives: string[]): Review => ({
  id,
  agent,
  reviewer,
  status: 'draft',
  scores: blankScores(),
  coachingNote: '',
  priority,
  flags: priority ? [...gapFlags] : [],
  positives,
  lastEditedBy: null,
  submittedBy: null,
  decision: null,
  updatedAt: '2026-11-27T07:05:00',
});

export interface CoachingAction {
  id: string;
  reviewId: string;
  agent: string;
  focus: CriterionKey;
  owner: PersonId;
  due: string;
  sessionDate: string | null;
  stage: Stage;
  plan: string;
}

export type AuditValue =
  | { k: 'text'; v: string }
  | { k: 'status'; v: ReviewStatus }
  | { k: 'stage'; v: Stage }
  | { k: 'person'; v: ActorId }
  | { k: 'role'; v: RoleKey }
  | { k: 'criterion'; v: CriterionKey }
  | { k: 'date'; v: string }
  | { k: 'int'; v: IntegrationStatus }
  | { k: 'none' };

export interface AuditChange {
  field: TKey;
  before: AuditValue;
  after: AuditValue;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'return_to_draft'
  | 'assign_owner'
  | 'coaching_create'
  | 'coaching_edit'
  | 'coaching_stage'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'sync'
  | 'flag_priority';

export const AUDIT_ACTIONS: AuditAction[] = [
  'create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'return_to_draft', 'assign_owner',
  'coaching_create', 'coaching_edit', 'coaching_stage', 'role_switch', 'integration_refresh', 'reset', 'sync', 'flag_priority',
];

export interface AuditEntry {
  id: string;
  ts: string;
  actor: ActorId;
  role: RoleKey | null;
  action: AuditAction;
  record: string;
  detail?: { key: TKey; vars?: Record<string, string | number>; criterionVar?: CriterionKey; personVar?: PersonId; systemVar?: IntegrationId };
  changes?: AuditChange[];
}

export interface Notification {
  id: string;
  ts: string;
  key: TKey;
  vars: Record<string, string>;
  read: boolean;
  href: string;
}

export interface Integration {
  id: IntegrationId;
  status: IntegrationStatus;
  steady: IntegrationStatus;
  lastSync: string;
  records: number;
}

export interface WorkspaceState {
  version: number;
  reviews: Review[];
  coaching: CoachingAction[];
  audit: AuditEntry[];
  notifications: Notification[];
  integrations: Integration[];
  aiDrafts: number;
  seq: number;
}

export function makeSeed(): WorkspaceState {
  return {
    version: 1,
    reviews: [
      mk('QA-01', 'Elise Bernard', 'camille', false, ['2–4pm today', 'TK-5005']),
      mk('QA-02', 'Mathieu Roux', 'camille', true, []),
      mk('QA-03', 'Elise Bernard', 'julien', false, ['CN-221']),
      mk('QA-04', 'Mathieu Roux', 'julien', true, []),
      mk('QA-05', 'Sarah Perrin', 'camille', false, ['Tuesday 9–11am', 'TK-5031']),
    ],
    coaching: [],
    audit: [
      { id: 'a-1', ts: '2026-11-27T07:02:14', actor: 'system', role: null, action: 'sync', record: 'HubSpot', detail: { key: 'd_hubspot' } },
      { id: 'a-2', ts: '2026-11-27T07:03:40', actor: 'system', role: null, action: 'sync', record: 'Workday', detail: { key: 'd_workday' } },
      { id: 'a-3', ts: '2026-11-27T07:05:02', actor: 'system', role: null, action: 'create', record: 'QA-01', detail: { key: 'd_assign', personVar: 'camille' } },
      { id: 'a-4', ts: '2026-11-27T07:05:02', actor: 'system', role: null, action: 'create', record: 'QA-02', detail: { key: 'd_assign', personVar: 'camille' } },
      { id: 'a-5', ts: '2026-11-27T07:05:03', actor: 'system', role: null, action: 'create', record: 'QA-03', detail: { key: 'd_assign', personVar: 'julien' } },
      { id: 'a-6', ts: '2026-11-27T07:05:03', actor: 'system', role: null, action: 'create', record: 'QA-04', detail: { key: 'd_assign', personVar: 'julien' } },
      { id: 'a-7', ts: '2026-11-27T07:05:04', actor: 'system', role: null, action: 'create', record: 'QA-05', detail: { key: 'd_assign', personVar: 'camille' } },
      { id: 'a-8', ts: '2026-11-27T07:06:11', actor: 'system', role: null, action: 'flag_priority', record: 'QA-02', detail: { key: 'd_priority' } },
      { id: 'a-9', ts: '2026-11-27T07:06:11', actor: 'system', role: null, action: 'flag_priority', record: 'QA-04', detail: { key: 'd_priority' } },
    ],
    notifications: [
      { id: 'n-1', ts: '2026-11-27T07:06:11', key: 'n_priority', vars: { id: 'QA-04' }, read: false, href: '/reviews?open=QA-04' },
      { id: 'n-2', ts: '2026-11-27T07:06:11', key: 'n_priority', vars: { id: 'QA-02' }, read: false, href: '/reviews?open=QA-02' },
      { id: 'n-3', ts: '2026-11-27T07:03:40', key: 'n_workday', vars: {}, read: false, href: '/admin' },
      { id: 'n-4', ts: '2026-11-27T07:02:14', key: 'n_hubspot', vars: {}, read: true, href: '/reviews' },
    ],
    integrations: [
      { id: 'hubspot', status: 'connected', steady: 'connected', lastSync: '2026-11-27T07:02:14', records: 5 },
      { id: 'm365', status: 'connected', steady: 'connected', lastSync: '2026-11-27T07:10:30', records: 0 },
      { id: 'workday', status: 'warning', steady: 'warning', lastSync: '2026-11-27T07:03:40', records: 18 },
      { id: 'ai', status: 'connected', steady: 'connected', lastSync: '2026-11-27T07:00:05', records: 0 },
    ],
    aiDrafts: 0,
    seq: 100,
  };
}

export const WEEKS = [
  { end: '2026-11-27', start: '2026-11-23', current: true },
  { end: '2026-11-20', start: '2026-11-16', current: false },
  { end: '2026-11-13', start: '2026-11-09', current: false },
  { end: '2026-11-06', start: '2026-11-02', current: false },
];
