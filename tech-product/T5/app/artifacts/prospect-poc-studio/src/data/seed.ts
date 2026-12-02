import { branding } from '@/config/branding';
import { buildTemplate, cloneConfig, MODULE_IDS } from './modules';
import type {
  AppState,
  AuditEntry,
  ChecklistItem,
  ConfigVersion,
  Configuration,
  Integration,
  ModuleId,
  NotificationItem,
  Pack,
  Person,
  Prospect,
} from './types';

export { PERMISSION_MATRIX } from './permissions';

export const SCHEMA_VERSION = 3;

export const PEOPLE: Person[] = [
  { id: 'ines', firstName: 'Ines', lastName: 'Morel', role: 'salesDirector' },
  { id: 'antoine', firstName: 'Antoine', lastName: 'Chevalier', role: 'solutionsEngineer' },
  { id: 'camille', firstName: 'Camille', lastName: 'Roux', role: 'productManager' },
  { id: 'paul', firstName: 'Paul', lastName: 'Girard', role: 'internalAudit' },
];

export const DEFAULT_PERSON = 'antoine' as const;

const PROSPECTS: Prospect[] = [
  {
    id: 'orvelle',
    name: 'Maison Orvelle Hotels',
    region: 'Lyon',
    priority: '12 hotels, wants an energy-savings dashboard',
    meetingDate: '2026-12-09',
    prepDue: '2026-12-07',
    owner: 'antoine',
    moduleId: 'energy',
    notes: 'COO and group energy lead attending. Open on the portfolio view, then drill into hotel comparison.',
    contacts: [
      { name: 'Hélène Vasseur', title: 'Chief Operating Officer' },
      { name: 'Marc Delorme', title: 'Group Energy Lead' },
    ],
    source: 'Salesforce',
  },
  {
    id: 'serenval',
    name: 'Clinique Serenval',
    region: 'Grenoble',
    priority: '24/7 emergency cover and compliance reporting',
    meetingDate: '2026-12-11',
    prepDue: '2026-12-09',
    owner: 'antoine',
    moduleId: 'compliance',
    notes: 'Medical director wants proof of night and weekend cover. Keep the register view short and factual.',
    contacts: [
      { name: 'Dr Sophie Lambert', title: 'Medical Director' },
      { name: 'Julien Faure', title: 'Facilities Manager' },
    ],
    source: 'Salesforce',
  },
  {
    id: 'lumen',
    name: 'Parc Lumen',
    region: 'Annecy',
    priority: 'multi-tenant repair portal',
    meetingDate: '2026-12-15',
    prepDue: '2026-12-13',
    owner: 'antoine',
    moduleId: 'repair',
    notes: 'Business park with several tenants. Show that each tenant only sees its own repairs.',
    contacts: [
      { name: 'Claire Bonnet', title: 'Asset Manager' },
      { name: 'Thomas Riviere', title: 'Tenant Relations' },
    ],
    source: 'Salesforce',
  },
  {
    id: 'tilleuls',
    name: 'College Les Tilleuls',
    region: 'Lyon',
    priority: 'term-time-only maintenance windows',
    meetingDate: '2027-01-08',
    prepDue: '2027-01-06',
    owner: 'antoine',
    moduleId: 'maintenance',
    notes: 'Bursar wants works kept to term-time weekday slots. Confirm holiday calendar before the meeting.',
    contacts: [
      { name: 'Nathalie Perrin', title: 'Bursar' },
      { name: 'Olivier Masson', title: 'Head of Estates' },
    ],
    source: 'Salesforce',
  },
  {
    id: 'loirevia',
    name: 'Loirevia Transport',
    region: 'Saint-Etienne',
    priority: 'depot HVAC uptime',
    meetingDate: '2027-01-12',
    prepDue: '2027-01-10',
    owner: 'antoine',
    moduleId: 'hvac',
    notes: 'Depot director focused on the gap to target. Lead with uptime, close on maintenance actions.',
    contacts: [
      { name: 'Romain Guillot', title: 'Depot Director' },
      { name: 'Aurélie Chabert', title: 'Fleet Operations' },
    ],
    source: 'Salesforce',
  },
];

const V1_DATES: Record<string, string> = {
  orvelle: '2026-11-20T09:12:00',
  serenval: '2026-11-21T10:05:00',
  lumen: '2026-11-23T14:20:00',
  tilleuls: '2026-11-24T11:35:00',
  loirevia: '2026-11-26T16:10:00',
};

const PACK_DATES: Record<string, string> = {
  orvelle: '2026-11-20T09:40:00',
  serenval: '2026-11-21T10:30:00',
  lumen: '2026-11-23T14:45:00',
  tilleuls: '2026-11-24T11:50:00',
  loirevia: '2026-11-26T16:30:00',
};

function checklist(): ChecklistItem[] {
  return [
    { id: 'c1', labelKey: 'checklist.versionFixed', done: false },
    { id: 'c2', labelKey: 'checklist.stepsReviewed', done: false },
    { id: 'c3', labelKey: 'checklist.tiedToPriority', done: false },
    { id: 'c4', labelKey: 'checklist.logistics', done: false },
    { id: 'c5', labelKey: 'checklist.metricsLabelled', done: false },
  ];
}

export function createSeed(): AppState {
  const templates = Object.fromEntries(MODULE_IDS.map((m) => [m, buildTemplate(m)])) as Record<ModuleId, Configuration>;
  const prospects = PROSPECTS.map((p) => ({ ...p, contacts: p.contacts.map((c) => ({ ...c })) }));

  const working: Record<string, Configuration> = {};
  const versions: ConfigVersion[] = [];
  const packs: Pack[] = [];
  const audit: AuditEntry[] = [];

  audit.push({
    id: 'audit-seed-owner',
    at: '2026-11-20T08:50:00',
    person: 'antoine',
    role: 'solutionsEngineer',
    action: 'edit',
    recordType: 'prospect',
    recordLabel: 'Maison Orvelle Hotels',
    changes: [{ field: 'owner', before: '', after: 'antoine', kind: 'person' }],
  });

  for (const p of prospects) {
    working[p.id] = cloneConfig(templates[p.moduleId]);
    const versionId = `ver-${p.id}-1`;
    versions.push({
      id: versionId,
      prospectId: p.id,
      number: 1,
      nameKey: 'version.starting',
      createdBy: 'antoine',
      createdAt: V1_DATES[p.id],
      config: cloneConfig(templates[p.moduleId]),
    });
    packs.push({
      id: `pack-${p.id}`,
      prospectId: p.id,
      versionId,
      owner: 'antoine',
      createdBy: 'antoine',
      lastEditedBy: 'antoine',
      status: 'draft',
      talkTrack: '',
      checklist: checklist(),
      history: [{ status: 'draft', at: PACK_DATES[p.id], by: 'antoine' }],
    });
    audit.push({
      id: `audit-seed-ver-${p.id}`,
      at: V1_DATES[p.id],
      person: 'antoine',
      role: 'solutionsEngineer',
      action: 'create',
      recordType: 'version',
      recordLabel: `${p.name} · v1`,
      changes: [{ field: 'module', before: '', after: p.moduleId, kind: 'module' }],
    });
    audit.push({
      id: `audit-seed-pack-${p.id}`,
      at: PACK_DATES[p.id],
      person: 'antoine',
      role: 'solutionsEngineer',
      action: 'create',
      recordType: 'pack',
      recordLabel: p.name,
      changes: [{ field: 'status', before: '', after: 'draft', kind: 'status' }],
    });
  }

  audit.push({
    id: 'audit-seed-sf',
    at: '2026-11-26T18:10:00',
    person: 'camille',
    role: 'productManager',
    action: 'integrationRefresh',
    recordType: 'integration',
    recordLabel: 'Salesforce',
    changes: [
      { field: 'lastSync', before: '2026-11-25T18:05:00', after: '2026-11-26T18:10:00', kind: 'datetime' },
      { field: 'status', before: 'connected', after: 'connected', kind: 'integrationStatus' },
    ],
  });

  audit.sort((a, b) => b.at.localeCompare(a.at));

  const notifications: NotificationItem[] = [
    {
      id: 'n1',
      key: 'prepDue',
      params: { prospect: 'Maison Orvelle Hotels', date: '2026-12-07' },
      read: false,
      href: '/pipeline?prospect=orvelle',
      tone: 'info',
      at: '2026-11-27T08:46:00',
    },
    {
      id: 'n2',
      key: 'meetingSynced',
      params: { prospect: 'Clinique Serenval', date: '2026-12-11' },
      read: false,
      href: '/pipeline?prospect=serenval',
      tone: 'info',
      at: '2026-11-27T08:30:00',
    },
    {
      id: 'n3',
      key: 'figmaChanged',
      params: { count: '1' },
      read: false,
      href: '/admin',
      tone: 'warning',
      at: '2026-11-26T17:20:00',
    },
    {
      id: 'n4',
      key: 'packsDraft',
      params: { count: '5' },
      read: false,
      href: '/packs',
      tone: 'info',
      at: '2026-11-26T16:31:00',
    },
  ];

  const integrations: Integration[] = [
    { id: 'salesforce', name: 'Salesforce', status: 'connected', lastSync: '2026-11-27T08:45:00', records: 5 },
    { id: 'figma', name: 'Figma', status: 'warning', lastSync: '2026-11-26T17:20:00', records: 5 },
    { id: 'microsoft365', name: 'Microsoft 365', status: 'syncing', lastSync: '2026-11-27T08:30:00', records: 5 },
    { id: 'replitai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T08:00:00', records: 0 },
  ];

  return {
    schema: SCHEMA_VERSION,
    currentPerson: DEFAULT_PERSON,
    language: branding.defaultLanguage,
    prospects,
    templates,
    working,
    versions,
    packs,
    audit,
    notifications,
    integrations,
  };
}
