/**
 * SEED DATA — the single source for every record the app starts with.
 * The app copies this into localStorage on first load; "Reset workspace"
 * restores exactly this state. Amounts, sites, types and safety flags for
 * RQ-700…RQ-749 come from "Operations requests inbox.csv" and must not change.
 */
import { companyEmail } from '@/config/brand';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Site = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';
export const SITES: Site[] = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];

export type RequestType =
  | 'Parts order'
  | 'Subcontractor booking'
  | 'Access request'
  | 'Tool purchase'
  | 'Overtime request'
  | 'Site visit';
export const REQUEST_TYPES: RequestType[] = [
  'Parts order',
  'Subcontractor booking',
  'Access request',
  'Tool purchase',
  'Overtime request',
  'Site visit',
];

export type RoleId = 'site_manager' | 'ops_coordinator' | 'site_coordinator' | 'auditor';
export type PersonId = 'claire' | 'camille' | 'julien' | 'paul';

export interface Person {
  id: PersonId;
  name: string;
  roleId: RoleId;
  email: string;
  initials: string;
  /** Sites where this person may act (edit/submit/book/approve). Viewing is always all sites. */
  actionSites: Site[];
}

/** Status of the request in the source mailbox (Gmail). Independent of routing and booking. */
export type SourceStatus = 'open' | 'closed';
/** Routing decision workflow. 'not_required' = standard flow, no manager approval. */
export type ApprovalStatus = 'not_required' | 'draft' | 'submitted' | 'approved' | 'rejected';
export type BookingState = 'unbooked' | 'booked';
/** Derived from classification by the rules in src/domain/rules.ts */
export type Route = 'standard' | 'value' | 'safety';

export interface ApprovalRecord {
  status: ApprovalStatus;
  /** Person who created the routing decision (maker) */
  createdBy?: PersonId;
  createdAt?: string;
  /** Person who last edited classification/owner/explanation (maker) */
  lastEditedBy?: PersonId;
  lastEditedAt?: string;
  submittedBy?: PersonId;
  submittedAt?: string;
  decidedBy?: PersonId;
  decidedAt?: string;
  rejectionReason?: string;
  /** Routing explanation (written by a coordinator, optionally drafted by AI) */
  explanation?: string;
  /** True when the current explanation/classification came from an AI draft */
  aiDrafted?: boolean;
}

export interface BookingRecord {
  state: BookingState;
  bookedBy?: PersonId;
  bookedAt?: string;
  /** Calendar slot (Microsoft 365) the request was booked into */
  scheduledFor?: string;
}

export interface OpsRequest {
  id: string;
  type: RequestType;
  amountEur: number;
  safetyRelated: boolean;
  site: Site;
  sourceStatus: SourceStatus;
  subject: string;
  body: string;
  requesterName: string;
  requesterEmail: string;
  /** ISO timestamp the email arrived in the request inbox */
  receivedAt: string;
  owner: PersonId;
  approval: ApprovalRecord;
  booking: BookingRecord;
}

export type IntegrationId = 'gmail' | 'm365' | 'sap' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration {
  id: IntegrationId;
  name: string;
  /** Translation key for what the system provides */
  purposeKey: string;
  status: IntegrationStatus;
  lastSyncAt: string;
  recordsSynced: number;
  /** Translation key for the status detail line (optional) */
  detailKey?: string;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'book'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'export';

/** How a before/after value should be rendered: enums are translated, data is shown as-is. */
export type AuditValueKind =
  | 'text'
  | 'amount'
  | 'boolean'
  | 'person'
  | 'role'
  | 'approvalStatus'
  | 'bookingState'
  | 'route'
  | 'requestType'
  | 'integrationStatus'
  | 'datetime';

export interface AuditChange {
  /** Field key, translated via audit.field.<field> */
  field: string;
  kind: AuditValueKind;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

export interface AuditEntry {
  id: string;
  /** Monotonic sequence; entries are append-only */
  seq: number;
  timestamp: string;
  actorId: PersonId;
  /** Role held by the actor at the time of the action */
  roleId: RoleId;
  action: AuditAction;
  /** Record reference: request ID, integration id, person id, or 'workspace' */
  recordId: string;
  changes: AuditChange[];
  /** Free-text note (e.g. rejection reason) — data, not translated */
  note?: string;
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  /** Translation key + params; params are data and stay untranslated */
  messageKey: string;
  params: Record<string, string>;
  /** Route to open when clicked, relative to app base */
  href: string;
  read: boolean;
}

/* ------------------------------------------------------------------ */
/* Calendar & rules                                                    */
/* ------------------------------------------------------------------ */

/** The app's "today" (Friday 27 November 2026). */
export const TODAY = '2026-11-27';

export const RULES = {
  /** A site manager must approve any request strictly over this amount (EUR). */
  approvalThresholdEur: 5000,
  /** Any safety-related request requires site manager approval. */
  safetyRequiresApproval: true,
  /** Standard requests are booked by the operations coordinator within this many working days. */
  standardBookingWorkingDays: 1,
  /** Source document for the rules (shown on screen) */
  sourceDocument: 'Operations / Request approval rules.md',
} as const;

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export const PEOPLE: Person[] = [
  {
    id: 'claire',
    name: 'Claire Fontaine',
    roleId: 'site_manager',
    email: companyEmail('claire.fontaine'),
    initials: 'CF',
    actionSites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  },
  {
    id: 'camille',
    name: 'Camille Laurent',
    roleId: 'ops_coordinator',
    email: companyEmail('camille.laurent'),
    initials: 'CL',
    actionSites: ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'],
  },
  {
    id: 'julien',
    name: 'Julien Roche',
    roleId: 'site_coordinator',
    email: companyEmail('julien.roche'),
    initials: 'JR',
    actionSites: ['Lyon'],
  },
  {
    id: 'paul',
    name: 'Paul Girard',
    roleId: 'auditor',
    email: companyEmail('paul.girard'),
    initials: 'PG',
    actionSites: [],
  },
];

export const DEFAULT_PERSON_ID: PersonId = 'camille';

/* ------------------------------------------------------------------ */
/* Requests RQ-700 … RQ-749 (from the operations inbox CSV)            */
/* ------------------------------------------------------------------ */

type Row = [id: string, type: RequestType, amountEur: number, safety: boolean, site: Site];

const CSV_ROWS: Row[] = [
  ['RQ-700', 'Parts order', 120, false, 'Lyon'],
  ['RQ-701', 'Subcontractor booking', 450, false, 'Grenoble'],
  ['RQ-702', 'Access request', 900, false, 'Annecy'],
  ['RQ-703', 'Tool purchase', 6200, false, 'Saint-Etienne'],
  ['RQ-704', 'Overtime request', 2600, false, 'Lyon'],
  ['RQ-705', 'Site visit', 3900, false, 'Grenoble'],
  ['RQ-706', 'Parts order', 120, false, 'Annecy'],
  ['RQ-707', 'Subcontractor booking', 450, false, 'Saint-Etienne'],
  ['RQ-708', 'Access request', 900, true, 'Lyon'],
  ['RQ-709', 'Tool purchase', 1800, false, 'Grenoble'],
  ['RQ-710', 'Overtime request', 2600, false, 'Annecy'],
  ['RQ-711', 'Site visit', 3900, false, 'Saint-Etienne'],
  ['RQ-712', 'Parts order', 120, false, 'Lyon'],
  ['RQ-713', 'Subcontractor booking', 450, false, 'Grenoble'],
  ['RQ-714', 'Access request', 900, false, 'Annecy'],
  ['RQ-715', 'Tool purchase', 1800, false, 'Saint-Etienne'],
  ['RQ-716', 'Overtime request', 2600, false, 'Lyon'],
  ['RQ-717', 'Site visit', 8400, false, 'Grenoble'],
  ['RQ-718', 'Parts order', 120, false, 'Annecy'],
  ['RQ-719', 'Subcontractor booking', 450, false, 'Saint-Etienne'],
  ['RQ-720', 'Access request', 900, false, 'Lyon'],
  ['RQ-721', 'Tool purchase', 1800, false, 'Grenoble'],
  ['RQ-722', 'Overtime request', 2600, false, 'Annecy'],
  ['RQ-723', 'Site visit', 3900, false, 'Saint-Etienne'],
  ['RQ-724', 'Parts order', 120, false, 'Lyon'],
  ['RQ-725', 'Subcontractor booking', 450, false, 'Grenoble'],
  ['RQ-726', 'Access request', 900, false, 'Annecy'],
  ['RQ-727', 'Tool purchase', 1800, false, 'Saint-Etienne'],
  ['RQ-728', 'Overtime request', 2600, false, 'Lyon'],
  ['RQ-729', 'Site visit', 12500, false, 'Grenoble'],
  ['RQ-730', 'Parts order', 120, false, 'Annecy'],
  ['RQ-731', 'Subcontractor booking', 450, false, 'Saint-Etienne'],
  ['RQ-732', 'Access request', 900, false, 'Lyon'],
  ['RQ-733', 'Tool purchase', 1800, false, 'Grenoble'],
  ['RQ-734', 'Overtime request', 2600, false, 'Annecy'],
  ['RQ-735', 'Site visit', 3900, false, 'Saint-Etienne'],
  ['RQ-736', 'Parts order', 120, true, 'Lyon'],
  ['RQ-737', 'Subcontractor booking', 450, false, 'Grenoble'],
  ['RQ-738', 'Access request', 900, false, 'Annecy'],
  ['RQ-739', 'Tool purchase', 1800, false, 'Saint-Etienne'],
  ['RQ-740', 'Overtime request', 2600, false, 'Lyon'],
  ['RQ-741', 'Site visit', 3900, false, 'Grenoble'],
  ['RQ-742', 'Parts order', 120, false, 'Annecy'],
  ['RQ-743', 'Subcontractor booking', 450, false, 'Saint-Etienne'],
  ['RQ-744', 'Access request', 900, true, 'Lyon'],
  ['RQ-745', 'Tool purchase', 1800, false, 'Grenoble'],
  ['RQ-746', 'Overtime request', 2600, false, 'Annecy'],
  ['RQ-747', 'Site visit', 3900, false, 'Saint-Etienne'],
  ['RQ-748', 'Parts order', 120, false, 'Lyon'],
  ['RQ-749', 'Subcontractor booking', 450, false, 'Grenoble'],
];

/** Requesters (field staff who emailed the request inbox), cycled across requests. */
const REQUESTERS: Array<[name: string, local: string]> = [
  ['Antoine Mercier', 'antoine.mercier'],
  ['Sophie Garnier', 'sophie.garnier'],
  ['Mathieu Blanc', 'mathieu.blanc'],
  ['Élodie Perrin', 'elodie.perrin'],
  ['Hugo Lefèvre', 'hugo.lefevre'],
  ['Nadia Benali', 'nadia.benali'],
  ['Thomas Moreau', 'thomas.moreau'],
  ['Léa Chevalier', 'lea.chevalier'],
  ['Karim Haddad', 'karim.haddad'],
  ['Inès Robin', 'ines.robin'],
  ['Baptiste Faure', 'baptiste.faure'],
];

const eur = (n: number) => `EUR ${n.toLocaleString('en-US')}`;

/** Standard (non-exception) email templates per type; picked by request number. */
const TEMPLATES: Record<RequestType, Array<(site: Site, amount: number) => [string, string]>> = {
  'Parts order': [
    (s, a) => [
      `Replacement filters for AHU-2, ${s}`,
      `Hi team,\n\nThe pressure drop alarm on air handling unit 2 at ${s} is on again. Please order a set of replacement bag filters (F7, 592x592). Supplier quote is ${eur(a)} including delivery.\n\nThanks`,
    ],
    (s, a) => [
      `Door closer replacement – ${s} loading bay`,
      `Hello,\n\nThe hydraulic door closer on the loading bay fire door at ${s} is leaking and needs replacing. Standard part from our usual supplier, ${eur(a)}.\n\nRegards`,
    ],
    (s, a) => [
      `LED tubes for workshop lighting (${s})`,
      `Hi,\n\nCould you order a box of LED tubes for the ${s} workshop? Six fittings are out. Total ${eur(a)}.\n\nCheers`,
    ],
  ],
  'Subcontractor booking': [
    (s, a) => [
      `Book window cleaning contractor – ${s}`,
      `Hello,\n\nPlease book the window cleaning contractor for the ${s} office block next week, half-day slot. Their fixed rate is ${eur(a)}.\n\nThank you`,
    ],
    (s, a) => [
      `Pest control visit needed at ${s}`,
      `Hi team,\n\nRoutine quarterly pest control visit is due at ${s}. Please book our usual contractor, cost ${eur(a)} for the visit.\n\nBest`,
    ],
    (s, a) => [
      `Grounds maintenance half-day (${s})`,
      `Hello,\n\nWe need the grounds maintenance subcontractor for a half-day at ${s} to clear the car park drains and verges. Quote ${eur(a)}.\n\nThanks`,
    ],
  ],
  'Access request': [
    (s, a) => [
      `After-hours access for HVAC contractor – ${s}`,
      `Hi,\n\nThe HVAC contractor needs after-hours badge access at ${s} for two evenings, with security escort. Escort and badge costs come to ${eur(a)}.\n\nThanks`,
    ],
    (s, a) => [
      `Temporary badges for audit team (${s})`,
      `Hello,\n\nPlease arrange temporary access badges and an escort for the insurer's audit team visiting ${s}. Escort cost ${eur(a)}.\n\nRegards`,
    ],
  ],
  'Tool purchase': [
    (s, a) => [
      `Cordless tool kit for ${s} maintenance team`,
      `Hi,\n\nOur cordless drill and impact driver kit at ${s} has failed. Please purchase a replacement professional kit with batteries, ${eur(a)}.\n\nThanks`,
    ],
    (s, a) => [
      `Pipe inspection camera – ${s}`,
      `Hello,\n\nWe keep hiring a drain inspection camera at ${s}. Buying one outright is ${eur(a)} and pays back within the year. Please approve the purchase.\n\nBest`,
    ],
  ],
  'Overtime request': [
    (s, a) => [
      `Weekend overtime – chiller maintenance at ${s}`,
      `Hello,\n\nRequesting weekend overtime for two technicians at ${s} to complete the planned chiller maintenance while the building is empty. Estimated ${eur(a)}.\n\nThanks`,
    ],
    (s, a) => [
      `Evening shift cover for boiler service (${s})`,
      `Hi team,\n\nWe need evening overtime cover at ${s} for the annual boiler service window. Estimate ${eur(a)} for the shift.\n\nRegards`,
    ],
  ],
  'Site visit': [
    (s, a) => [
      `HVAC commissioning visit – ${s}`,
      `Hello,\n\nPlease schedule the manufacturer's commissioning engineer for the new rooftop unit at ${s}. Visit fee ${eur(a)} including travel.\n\nThanks`,
    ],
    (s, a) => [
      `Fire alarm specialist visit (${s})`,
      `Hi,\n\nThe fire alarm panel at ${s} shows intermittent faults. We need a one-day specialist visit, quoted at ${eur(a)}.\n\nBest`,
    ],
  ],
};

/** Hand-written emails for the six requests that trigger an approval rule. */
const EXCEPTION_EMAILS: Record<string, [string, string]> = {
  'RQ-703': [
    'Thermal imaging camera for electrical inspections – Saint-Etienne',
    'Hello,\n\nWe would like to buy a thermal imaging camera for the Saint-Etienne team so we can run our own switchboard and motor inspections instead of subcontracting them. The supplier quote is EUR 6,200 including calibration certificate and training.\n\nThanks',
  ],
  'RQ-708': [
    'URGENT – roof plant room access, damaged guardrail (Lyon)',
    'Hi,\n\nDuring this morning\'s walk round at Lyon we found the guardrail next to the roof plant room partly detached. We need controlled access to the roof for the repair crew with a fall-arrest set-up and safety escort. Escort and access costs EUR 900. Nobody should go up until this is approved.\n\nThanks',
  ],
  'RQ-717': [
    'Specialist lift inspection visit – Grenoble',
    'Hello,\n\nThe insurer requires a specialist inspection of both goods lifts at Grenoble before year end. Two engineers on site for three days, quote EUR 8,400 all-in.\n\nRegards',
  ],
  'RQ-729': [
    'Facade survey with rope-access team and drone – Grenoble',
    'Hi team,\n\nFollowing the cracking spotted on the north facade at Grenoble we need a full facade survey: rope-access team plus drone imagery and a written report. Quote EUR 12,500. Survey only, no repair work at this stage.\n\nThanks',
  ],
  'RQ-736': [
    'Emergency lighting batteries – stairwell B failed test (Lyon)',
    'Hello,\n\nTwo emergency lighting fittings in stairwell B at Lyon failed the monthly test. Please order replacement batteries straight away, EUR 120. The stairwell is an escape route.\n\nThanks',
  ],
  'RQ-744': [
    'Confined space entry – sump pit inspection (Lyon)',
    'Hi,\n\nWe need access to the sump pit in the Lyon basement for an inspection. This is a confined space entry: gas monitor, permit to work and a standby person required. Access and standby costs EUR 900.\n\nRegards',
  ],
};

/** Received timestamps: Wed 25, Thu 26 and Fri 27 Nov 2026 (all before 09:30 on the 27th). */
function receivedAt(index: number): string {
  if (index < 17) {
    const minutes = 7 * 60 + 30 + index * 35; // 07:30 … 16:50
    return isoAt('2026-11-25', minutes);
  }
  if (index < 34) {
    const minutes = 7 * 60 + 20 + (index - 17) * 35; // 07:20 … 16:40
    return isoAt('2026-11-26', minutes);
  }
  const minutes = 7 * 60 + (index - 34) * 9; // 07:00 … 09:15
  return isoAt('2026-11-27', minutes);
}

function isoAt(date: string, minutesFromMidnight: number): string {
  const h = String(Math.floor(minutesFromMidnight / 60)).padStart(2, '0');
  const m = String(minutesFromMidnight % 60).padStart(2, '0');
  return `${date}T${h}:${m}:00`;
}

/** Routing decisions already in progress for the six exception requests. */
const EXCEPTION_APPROVALS: Record<string, ApprovalRecord> = {
  'RQ-703': {
    status: 'submitted',
    createdBy: 'camille',
    createdAt: '2026-11-26T14:40:00',
    lastEditedBy: 'camille',
    lastEditedAt: '2026-11-26T15:05:00',
    submittedBy: 'camille',
    submittedAt: '2026-11-26T15:10:00',
    explanation:
      'Tool purchase of EUR 6,200 is above the EUR 5,000 threshold, so a site manager must approve before it can be booked.',
  },
  'RQ-708': {
    status: 'submitted',
    // Raised by the site manager during her Lyon walk round: she is the maker,
    // so segregation of duties stops her approving it.
    createdBy: 'claire',
    createdAt: '2026-11-25T12:40:00',
    lastEditedBy: 'julien',
    lastEditedAt: '2026-11-26T09:10:00',
    submittedBy: 'julien',
    submittedAt: '2026-11-26T09:15:00',
    explanation:
      'Safety-related access request (damaged roof guardrail). Safety rule applies regardless of the EUR 900 amount: site manager approval required.',
  },
  'RQ-717': {
    status: 'submitted',
    createdBy: 'camille',
    createdAt: '2026-11-26T16:20:00',
    lastEditedBy: 'camille',
    lastEditedAt: '2026-11-26T16:40:00',
    submittedBy: 'camille',
    submittedAt: '2026-11-26T16:45:00',
    explanation:
      'Site visit of EUR 8,400 exceeds the EUR 5,000 threshold: routed to site manager approval.',
  },
  'RQ-729': {
    status: 'draft',
    createdBy: 'camille',
    createdAt: '2026-11-27T08:55:00',
    lastEditedBy: 'camille',
    lastEditedAt: '2026-11-27T08:55:00',
    explanation: '',
  },
  'RQ-736': {
    status: 'draft',
    createdBy: 'julien',
    createdAt: '2026-11-27T08:50:00',
    lastEditedBy: 'julien',
    lastEditedAt: '2026-11-27T08:50:00',
    explanation: '',
  },
  'RQ-744': {
    status: 'submitted',
    createdBy: 'julien',
    createdAt: '2026-11-27T08:40:00',
    lastEditedBy: 'julien',
    lastEditedAt: '2026-11-27T09:00:00',
    submittedBy: 'julien',
    submittedAt: '2026-11-27T09:05:00',
    explanation:
      'Confined space entry is safety-related, so the request needs site manager approval even though the amount is EUR 900.',
  },
};

export const SEED_REQUESTS: OpsRequest[] = CSV_ROWS.map(([id, type, amountEur, safety, site], index) => {
  const num = Number(id.slice(3));
  const [requesterName, local] = REQUESTERS[num % REQUESTERS.length];
  const templates = TEMPLATES[type];
  const [subject, body] =
    EXCEPTION_EMAILS[id] ?? templates[Math.floor(num / 6) % templates.length](site, amountEur);
  return {
    id,
    type,
    amountEur,
    safetyRelated: safety,
    site,
    sourceStatus: 'open',
    subject,
    body,
    requesterName,
    requesterEmail: companyEmail(local),
    receivedAt: receivedAt(index),
    owner: site === 'Lyon' ? 'julien' : 'camille',
    approval: EXCEPTION_APPROVALS[id] ?? { status: 'not_required' },
    booking: { state: 'unbooked' },
  };
});

/* ------------------------------------------------------------------ */
/* Integrations (simulated — no external calls)                        */
/* ------------------------------------------------------------------ */

export const SEED_INTEGRATIONS: Integration[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    purposeKey: 'integrations.purpose.gmail',
    status: 'connected',
    lastSyncAt: '2026-11-27T09:20:00',
    recordsSynced: 50,
  },
  {
    id: 'm365',
    name: 'Microsoft 365',
    purposeKey: 'integrations.purpose.m365',
    status: 'syncing',
    lastSyncAt: '2026-11-27T09:10:00',
    recordsSynced: 128,
    detailKey: 'integrations.detail.m365',
  },
  {
    id: 'sap',
    name: 'SAP',
    purposeKey: 'integrations.purpose.sap',
    status: 'warning',
    lastSyncAt: '2026-11-27T07:45:00',
    recordsSynced: 50,
    detailKey: 'integrations.detail.sap',
  },
  {
    id: 'replit_ai',
    name: 'Replit AI',
    purposeKey: 'integrations.purpose.replit_ai',
    status: 'connected',
    lastSyncAt: '2026-11-27T08:55:00',
    recordsSynced: 6,
  },
];

/* ------------------------------------------------------------------ */
/* Audit history (append-only; consistent with the approvals above)    */
/* ------------------------------------------------------------------ */

const auditSeed: Omit<AuditEntry, 'id' | 'seq'>[] = [
  {
    timestamp: '2026-11-25T12:40:00',
    actorId: 'claire',
    roleId: 'site_manager',
    action: 'create',
    recordId: 'RQ-708',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
    note: 'Safety flag raised during Lyon walk round',
  },
  {
    timestamp: '2026-11-26T09:10:00',
    actorId: 'julien',
    roleId: 'site_coordinator',
    action: 'edit',
    recordId: 'RQ-708',
    changes: [{ field: 'owner', kind: 'person', before: 'claire', after: 'julien' }],
  },
  {
    timestamp: '2026-11-26T09:15:00',
    actorId: 'julien',
    roleId: 'site_coordinator',
    action: 'submit',
    recordId: 'RQ-708',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'draft', after: 'submitted' }],
  },
  {
    timestamp: '2026-11-26T14:40:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'create',
    recordId: 'RQ-703',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
  },
  {
    timestamp: '2026-11-26T15:05:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'ai_draft',
    recordId: 'RQ-703',
    changes: [{ field: 'route', kind: 'route', before: 'standard', after: 'value' }],
  },
  {
    timestamp: '2026-11-26T15:10:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'submit',
    recordId: 'RQ-703',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'draft', after: 'submitted' }],
  },
  {
    timestamp: '2026-11-26T16:20:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'create',
    recordId: 'RQ-717',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
  },
  {
    timestamp: '2026-11-26T16:45:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'submit',
    recordId: 'RQ-717',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'draft', after: 'submitted' }],
  },
  {
    timestamp: '2026-11-27T07:45:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'integration_refresh',
    recordId: 'sap',
    changes: [
      { field: 'integrationStatus', kind: 'integrationStatus', before: 'connected', after: 'warning' },
      { field: 'lastSyncAt', kind: 'datetime', before: '2026-11-26T18:00:00', after: '2026-11-27T07:45:00' },
    ],
  },
  {
    timestamp: '2026-11-27T08:40:00',
    actorId: 'julien',
    roleId: 'site_coordinator',
    action: 'create',
    recordId: 'RQ-744',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
  },
  {
    timestamp: '2026-11-27T08:50:00',
    actorId: 'julien',
    roleId: 'site_coordinator',
    action: 'create',
    recordId: 'RQ-736',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
  },
  {
    timestamp: '2026-11-27T08:55:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'create',
    recordId: 'RQ-729',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
  },
  {
    timestamp: '2026-11-27T09:05:00',
    actorId: 'julien',
    roleId: 'site_coordinator',
    action: 'submit',
    recordId: 'RQ-744',
    changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'draft', after: 'submitted' }],
  },
  {
    timestamp: '2026-11-27T09:20:00',
    actorId: 'camille',
    roleId: 'ops_coordinator',
    action: 'integration_refresh',
    recordId: 'gmail',
    changes: [
      { field: 'lastSyncAt', kind: 'datetime', before: '2026-11-27T08:20:00', after: '2026-11-27T09:20:00' },
      { field: 'recordsSynced', kind: 'text', before: 44, after: 50 },
    ],
  },
];

export const SEED_AUDIT: AuditEntry[] = auditSeed.map((e, i) => ({
  ...e,
  id: `AUD-${String(1001 + i)}`,
  seq: i + 1,
}));

/* ------------------------------------------------------------------ */
/* Notifications (bell)                                                */
/* ------------------------------------------------------------------ */

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'N-5',
    timestamp: '2026-11-27T09:05:00',
    messageKey: 'notifications.submitted',
    params: { id: 'RQ-744', person: 'Julien Roche' },
    href: '/queue?tab=manager',
    read: false,
  },
  {
    id: 'N-4',
    timestamp: '2026-11-27T08:55:00',
    messageKey: 'notifications.draftCreated',
    params: { id: 'RQ-729', person: 'Camille Laurent' },
    href: '/inbox?request=RQ-729',
    read: false,
  },
  {
    id: 'N-3',
    timestamp: '2026-11-27T07:45:00',
    messageKey: 'notifications.sapWarning',
    params: {},
    href: '/admin',
    read: false,
  },
  {
    id: 'N-2',
    timestamp: '2026-11-26T16:45:00',
    messageKey: 'notifications.submitted',
    params: { id: 'RQ-717', person: 'Camille Laurent' },
    href: '/queue?tab=manager',
    read: true,
  },
  {
    id: 'N-1',
    timestamp: '2026-11-26T09:15:00',
    messageKey: 'notifications.safetyFlag',
    params: { id: 'RQ-708', site: 'Lyon' },
    href: '/inbox?request=RQ-708',
    read: true,
  },
];
