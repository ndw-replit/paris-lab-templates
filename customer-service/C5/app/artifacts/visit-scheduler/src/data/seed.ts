/**
 * THE single seed data file. Everything in the workspace derives from here;
 * "Reset workspace" restores exactly this state.
 */
import type {
  AuditEntry,
  DayKey,
  Integration,
  NotificationItem,
  OpsRequest,
  Person,
  Proposal,
  Skill,
  Technician,
  VisitRequest,
  WindowKey,
  Workspace,
} from '@/domain/types';
import { buildSeedProposals } from '@/domain/matching';

/** Today is fixed: Friday 27 November 2026. */
export const TODAY = '2026-11-27';

export const DAYS: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const WINDOWS: WindowKey[] = ['AM', 'PM'];
export const WINDOW_HOURS: Record<WindowKey, { start: string; end: string }> = {
  AM: { start: '09:00', end: '12:00' },
  PM: { start: '14:00', end: '17:00' },
};

export interface WeekDef {
  id: string;
  dates: Record<DayKey, string>;
  hasData: boolean;
}

export const WEEKS: WeekDef[] = [
  {
    id: '2026-11-16',
    dates: { Mon: '2026-11-16', Tue: '2026-11-17', Wed: '2026-11-18', Thu: '2026-11-19', Fri: '2026-11-20' },
    hasData: false,
  },
  {
    id: '2026-11-23',
    dates: { Mon: '2026-11-23', Tue: '2026-11-24', Wed: '2026-11-25', Thu: '2026-11-26', Fri: '2026-11-27' },
    hasData: true,
  },
  {
    id: '2026-11-30',
    dates: { Mon: '2026-11-30', Tue: '2026-12-01', Wed: '2026-12-02', Thu: '2026-12-03', Fri: '2026-12-04' },
    hasData: false,
  },
];
export const CURRENT_WEEK = WEEKS[1];
export const DAY_DATES = CURRENT_WEEK.dates;

/** Dates a proposal can be moved to (current week and next week). */
export const SCHEDULABLE_DATES: string[] = [...Object.values(WEEKS[1].dates), ...Object.values(WEEKS[2].dates)];

export const AREAS = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];
export const SKILLS: Skill[] = ['HVAC', 'lift', 'electrical', 'plumbing'];

export const PEOPLE: Person[] = [
  { id: 'claire', firstName: 'Claire', lastName: 'Fontaine', role: 'lead' },
  { id: 'camille', firstName: 'Camille', lastName: 'Laurent', role: 'scheduler' },
  { id: 'hugo', firstName: 'Hugo', lastName: 'Lambert', role: 'procurement' },
  { id: 'paul', firstName: 'Paul', lastName: 'Girard', role: 'auditor' },
];
export const DEFAULT_PERSON_ID = 'camille';

const rawRequests: [string, string, string, Skill, string][] = [
  ['VR-01', 'Site Marchand', 'Lyon', 'HVAC', 'Mon AM'],
  ['VR-02', 'Site Berthier', 'Annecy', 'HVAC', 'Tue PM'],
  ['VR-03', 'Site Roussel', 'Lyon', 'HVAC', 'Wed AM'],
  ['VR-04', 'Site Delorme', 'Annecy', 'HVAC', 'Thu PM'],
  ['VR-05', 'Site Vasseur', 'Lyon', 'HVAC', 'Fri AM'],
  ['VR-06', 'Site Morin', 'Annecy', 'HVAC', 'Mon AM'],
  ['VR-07', 'Site Carpentier', 'Lyon', 'lift', 'Tue PM'],
  ['VR-08', 'Site Lemaire', 'Annecy', 'HVAC', 'Wed AM'],
  ['VR-09', 'Site Perrin', 'Lyon', 'HVAC', 'Thu PM'],
  ['VR-10', 'Site Gauthier', 'Annecy', 'HVAC', 'Fri AM'],
  ['VR-11', 'Site Renard', 'Lyon', 'HVAC', 'Mon AM'],
  ['VR-12', 'Site Fleury', 'Annecy', 'HVAC', 'Tue PM'],
  ['VR-13', 'Site Brun', 'Lyon', 'HVAC', 'Wed AM'],
  ['VR-14', 'Site Colin', 'Annecy', 'lift', 'Thu PM'],
  ['VR-15', 'Site Arnaud', 'Lyon', 'HVAC', 'Fri AM'],
  ['VR-16', 'Site Lacroix', 'Annecy', 'HVAC', 'Mon AM'],
  ['VR-17', 'Site Barbier', 'Lyon', 'HVAC', 'Tue PM'],
  ['VR-18', 'Site Leclerc', 'Annecy', 'electrical', 'Wed AM'],
  ['VR-19', 'Site Picard', 'Lyon', 'HVAC', 'Thu PM'],
  ['VR-20', 'Site Hubert', 'Annecy', 'HVAC', 'Fri AM'],
];

export const VISIT_REQUESTS: VisitRequest[] = rawRequests.map(([id, site, area, skill, slot]) => {
  const [day, window] = slot.split(' ') as [DayKey, WindowKey];
  return { id, site, area, skill, day, window };
});

export const TECHNICIANS: Technician[] = [
  { id: 'TECH-1', name: 'Nathan Picard', area: 'Lyon', skills: ['HVAC'] },
  { id: 'TECH-2', name: 'Ines Benoit', area: 'Lyon', skills: ['electrical'] },
  { id: 'TECH-3', name: 'Theo Roussel', area: 'Lyon', skills: ['plumbing'] },
  { id: 'TECH-4', name: 'Jade Gauthier', area: 'Grenoble', skills: ['HVAC', 'electrical'] },
  { id: 'TECH-5', name: 'Lucas Barbier', area: 'Annecy', skills: ['HVAC'] },
  { id: 'TECH-6', name: 'Lea Royer', area: 'Annecy', skills: ['plumbing'] },
  { id: 'TECH-7', name: 'Gabriel Marchand', area: 'Saint-Etienne', skills: ['electrical', 'plumbing'] },
  { id: 'TECH-8', name: 'Alice Lemaire', area: 'Saint-Etienne', skills: ['HVAC'] },
];

export const OPS_REQUESTS: OpsRequest[] = [
  { id: 'RQ-701', type: 'subcontractor', amountEur: 450, safetyRelated: false, site: 'Grenoble', status: 'open' },
  { id: 'RQ-704', type: 'overtime', amountEur: 2600, safetyRelated: false, site: 'Lyon', status: 'open' },
  { id: 'RQ-707', type: 'subcontractor', amountEur: 450, safetyRelated: false, site: 'Saint-Etienne', status: 'open' },
  { id: 'RQ-710', type: 'overtime', amountEur: 2600, safetyRelated: false, site: 'Annecy', status: 'open' },
];

const MATCHING_RUN_AT = `${TODAY}T07:51:10`;

const INTEGRATIONS: Integration[] = [
  { id: 'hubspot', name: 'HubSpot', purposeKey: 'int_hubspot', status: 'connected', lastSync: `${TODAY}T07:42:00`, records: 20, noteKey: null },
  { id: 'm365', name: 'Microsoft 365', purposeKey: 'int_m365', status: 'connected', lastSync: `${TODAY}T07:44:00`, records: 8, noteKey: null },
  { id: 'sap', name: 'SAP', purposeKey: 'int_sap', status: 'warning', lastSync: `${TODAY}T08:10:00`, records: 4, noteKey: 'int_sap_note' },
  { id: 'gmail', name: 'Gmail', purposeKey: 'int_gmail', status: 'syncing', lastSync: `${TODAY}T08:15:00`, records: 0, noteKey: 'int_gmail_note' },
  { id: 'replit_ai', name: 'Replit AI', purposeKey: 'int_ai', status: 'connected', lastSync: `${TODAY}T07:30:00`, records: 0, noteKey: 'int_ai_note' },
];

const NOTIFICATIONS: NotificationItem[] = [
  { id: 'N-1', key: 'notif_gaps', params: { ids: 'VR-07, VR-14, VR-18' }, time: `${TODAY}T07:51:10`, href: '/requests?gap=gap' },
  { id: 'N-2', key: 'notif_tentative', params: { n: 14 }, time: `${TODAY}T07:51:10`, href: '/schedule' },
  { id: 'N-3', key: 'notif_sap', params: { n: 4 }, time: `${TODAY}T08:10:00`, href: '/approvals?related=all' },
  { id: 'N-4', key: 'notif_hubspot', params: { n: 20 }, time: `${TODAY}T07:42:00`, href: '/requests' },
];

const SEED_AUDIT: AuditEntry[] = [
  { id: 'AUD-0001', timestamp: `${TODAY}T07:42:06`, personId: 'camille', roleKey: 'scheduler', actionKey: 'integration_refresh', recordId: 'HubSpot', field: 'records', before: '0', after: '20', noteKey: 'note_hubspot' },
  { id: 'AUD-0002', timestamp: `${TODAY}T07:44:31`, personId: 'camille', roleKey: 'scheduler', actionKey: 'integration_refresh', recordId: 'Microsoft 365', field: 'records', before: '0', after: '8', noteKey: 'note_m365' },
  { id: 'AUD-0003', timestamp: MATCHING_RUN_AT, personId: 'camille', roleKey: 'scheduler', actionKey: 'run_matching', recordId: 'VR-01 – VR-20', noteKey: 'note_matching', noteParams: { m: 17, g: 3 } },
  { id: 'AUD-0004', timestamp: `${TODAY}T07:51:24`, personId: 'camille', roleKey: 'scheduler', actionKey: 'create', recordId: 'BP-VR-01 – BP-VR-20', field: 'status', after: 'Draft', noteKey: 'note_created', noteParams: { n: 20 } },
  { id: 'AUD-0005', timestamp: `${TODAY}T08:10:12`, personId: 'hugo', roleKey: 'procurement', actionKey: 'integration_refresh', recordId: 'SAP', field: 'records', before: '0', after: '4', noteKey: 'note_sap' },
  { id: 'AUD-0006', timestamp: `${TODAY}T08:15:40`, personId: 'camille', roleKey: 'scheduler', actionKey: 'integration_refresh', recordId: 'Gmail', field: 'records', before: '0', after: '0', noteKey: 'note_gmail' },
];

export function createSeedWorkspace(version = 1): Workspace {
  const proposals: Proposal[] = buildSeedProposals(VISIT_REQUESTS, TECHNICIANS, DAY_DATES, 'camille', `${TODAY}T07:51:24`);
  return {
    version,
    requests: VISIT_REQUESTS.map((r) => ({ ...r })),
    technicians: TECHNICIANS.map((t) => ({ ...t, skills: [...t.skills] })),
    opsRequests: OPS_REQUESTS.map((o) => ({ ...o })),
    people: PEOPLE.map((p) => ({ ...p })),
    proposals,
    integrations: INTEGRATIONS.map((i) => ({ ...i })),
    notifications: NOTIFICATIONS.map((n) => ({ ...n })),
    audit: SEED_AUDIT.map((a) => ({ ...a })),
  };
}
