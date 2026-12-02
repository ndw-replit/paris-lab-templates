import { brand } from '@/config/brand';
import type {
  AppNotification, AuditEntry, Integration, PageContent, Person, PersonId, RefreshItem, WebPage, WorkspaceData,
} from '@/lib/types';

/** The application's notion of "today": Friday 27 November 2026. */
export const TODAY = '2026-11-27';
export const DEFAULT_PERSON_ID: PersonId = 'camille';
export const DEFAULT_DROP_THRESHOLD = 20;
export const SITES = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];

export const people: Person[] = [
  { id: 'ines', firstName: 'Ines', lastName: 'Morel', role: 'director' },
  { id: 'camille', firstName: 'Camille', lastName: 'Roux', role: 'content_manager' },
  { id: 'julien', firstName: 'Julien', lastName: 'Faure', role: 'seo_specialist' },
  { id: 'paul', firstName: 'Paul', lastName: 'Girard', role: 'internal_audit' },
];

const seedPages: WebPage[] = [
  {
    id: 'hvac-maintenance', url: '/services/hvac-maintenance', keyword: 'hvac maintenance lyon', type: 'landing',
    currentRank: 3, visitsSep: 2100, visitsOct: 1400, ownerId: 'camille',
    checklist: { title: true, description: false, headings: true, faq: false, links: true },
    hypothesis: 'Offer may lack clarity', proposedFix: 'Refresh offer and add FAQ', investigationNote: '',
  },
  {
    id: 'emergency', url: '/services/emergency', keyword: 'emergency electrician lyon', type: 'landing',
    currentRank: 5, visitsSep: 1800, visitsOct: 1750, ownerId: 'julien',
    checklist: { title: true, description: true, headings: true, faq: false, links: true },
    hypothesis: 'Small change needs monitoring', proposedFix: 'Review again next month', investigationNote: '',
  },
  {
    id: 'school-heating-costs', url: '/blog/school-heating-costs', keyword: 'school heating costs', type: 'article',
    currentRank: 8, visitsSep: 900, visitsOct: 420, ownerId: 'camille',
    checklist: { title: true, description: false, headings: true, faq: false, links: false },
    hypothesis: 'Cost guidance may be dated', proposedFix: 'Refresh cost guidance and links', investigationNote: '',
  },
  {
    id: 'energy-audit', url: '/services/energy-audit', keyword: 'energy audit business', type: 'landing',
    currentRank: 12, visitsSep: 600, visitsOct: 610, ownerId: 'julien',
    checklist: { title: true, description: true, headings: true, faq: false, links: true },
    hypothesis: 'Traffic stable', proposedFix: 'Monitor', investigationNote: '',
  },
  {
    id: 'boiler-error-codes', url: '/blog/boiler-error-codes', keyword: 'boiler error codes', type: 'article',
    currentRank: 4, visitsSep: 2600, visitsOct: 1300, ownerId: 'camille',
    checklist: { title: true, description: false, headings: false, faq: false, links: true },
    hypothesis: 'Troubleshooting may lack structure', proposedFix: 'Restructure headings and add safe troubleshooting FAQ', investigationNote: '',
  },
];

/** Current live content per page, consistent with each page's checklist. */
export const baselineContent: Record<string, PageContent> = {
  'hvac-maintenance': {
    keyword: 'hvac maintenance lyon',
    title: `HVAC maintenance in Lyon | ${brand.companyName}`,
    description: 'Our services.',
    headings: ['What we maintain', 'Maintenance contracts', 'Coverage across our four sites'],
    body: `## What we maintain\nHeating, ventilation and air-conditioning systems for offices, schools and light industrial sites.\n\n## Maintenance contracts\nPlanned visits are scheduled with your facilities team.\n\n## Coverage across our four sites\nEngineers based in Lyon, Grenoble, Annecy and Saint-Etienne. See also our [energy audit service](/services/energy-audit) and [emergency call-outs](/services/emergency).`,
    faq: [],
  },
  emergency: {
    keyword: 'emergency electrician lyon',
    title: `Emergency electrician in Lyon, 24/7 | ${brand.companyName}`,
    description: 'Qualified electricians on call day and night across Lyon and the Rhone-Alpes region, with a typical arrival time under two hours.',
    headings: ['When to call us', 'What happens after you call', 'Areas covered'],
    body: `## When to call us\nPower loss, burning smells or tripping circuits that will not reset. If you smell burning, leave the area and call us.\n\n## What happens after you call\nA qualified electrician is dispatched and confirms an arrival time by phone.\n\n## Areas covered\nLyon and surroundings. Related: [HVAC maintenance](/services/hvac-maintenance).`,
    faq: [],
  },
  'school-heating-costs': {
    keyword: 'school heating costs',
    title: 'School heating costs: what to budget',
    description: 'Heating costs article.',
    headings: ['Typical cost drivers', 'Budgeting for the heating season'],
    body: `## Typical cost drivers\nBuilding age, insulation, boiler efficiency and occupancy hours all shape the annual bill.\n\n## Budgeting for the heating season\nMost schools plan heating budgets a year ahead using figures from previous seasons.`,
    faq: [],
  },
  'energy-audit': {
    keyword: 'energy audit business',
    title: `Energy audit for your business | ${brand.companyName}`,
    description: 'A structured energy audit of your premises with a prioritised list of savings, delivered by certified engineers within three weeks.',
    headings: ['What the audit covers', 'Your report', 'Next steps'],
    body: `## What the audit covers\nHeating, cooling, lighting and building controls.\n\n## Your report\nA prioritised list of measures with estimated payback.\n\n## Next steps\nAsk about [HVAC maintenance](/services/hvac-maintenance) to keep savings on track.`,
    faq: [],
  },
  'boiler-error-codes': {
    keyword: 'boiler error codes',
    title: 'Boiler error codes explained',
    description: 'Boiler codes.',
    headings: [],
    body: `Boilers show an error code when a safety device or sensor detects a problem. Codes differ by manufacturer, so check the user manual for the meaning of the code on your display.\n\nSome codes relate to low water pressure or a blocked condensate pipe; others point to faults that only a qualified heating engineer should investigate. Never open the boiler casing yourself.\n\nIf the boiler shows a fault code you do not recognise, switch it off at the controls and [book a qualified engineer](/services/emergency).`,
    faq: [],
  },
};

const refresh = (pageId: string, at: string): RefreshItem => ({
  id: `rf-${pageId}`, pageId, format: seedPages.find((p) => p.id === pageId)!.type, ownerId: 'camille',
  dueDate: '2026-11-30', status: 'backlog', versions: [], createdBy: 'camille', createdAt: at,
  lastEditedBy: 'camille', submittedVersion: null, decisions: [],
});

const seedRefreshes: RefreshItem[] = [
  refresh('boiler-error-codes', '2026-11-20T10:14:00'),
  refresh('hvac-maintenance', '2026-11-20T10:16:00'),
  refresh('school-heating-costs', '2026-11-20T10:19:00'),
];

const seedIntegrations: Integration[] = [
  { id: 'hubspot', name: 'HubSpot', status: 'connected', lastSync: '2026-11-27T07:30:00', records: 5 },
  { id: 'ga', name: 'Google Analytics', status: 'connected', lastSync: '2026-11-27T07:32:00', records: 10 },
  { id: 'gsc', name: 'Google Search Console', status: 'warning', lastSync: '2026-11-27T07:35:00', records: 5 },
  { id: 'm365', name: 'Microsoft 365', status: 'syncing', lastSync: '2026-11-27T07:45:00', records: 3 },
  { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T08:00:00', records: 0 },
];

const seedNotifications: AppNotification[] = [
  { id: 'n-1', at: '2026-11-27T08:05:00', key: 'threshold', href: '/pages', read: false },
  { id: 'n-2', at: '2026-11-27T07:36:00', key: 'gscWarning', href: '/admin', read: false },
  { id: 'n-3', at: '2026-11-26T09:00:00', key: 'due', href: '/planner', read: false },
  { id: 'n-4', at: '2026-11-25T08:20:00', key: 'gaImport', href: '/', read: true },
];

const seedAudit: AuditEntry[] = [
  { id: 'a-01', at: '2026-11-18T08:12:00', personId: 'julien', role: 'seo_specialist', action: 'integration_refresh', record: { type: 'integration', label: 'HubSpot', ref: 'hubspot' }, changes: [{ field: 'records', kind: 'number', before: '5', after: '5' }] },
  { id: 'a-02', at: '2026-11-19T09:02:00', personId: 'julien', role: 'seo_specialist', action: 'integration_refresh', record: { type: 'integration', label: 'Google Analytics', ref: 'ga' }, changes: [{ field: 'records', kind: 'number', before: '5', after: '10' }] },
  { id: 'a-03', at: '2026-11-19T09:10:00', personId: 'julien', role: 'seo_specialist', action: 'integration_refresh', record: { type: 'integration', label: 'Google Search Console', ref: 'gsc' }, changes: [{ field: 'records', kind: 'number', before: '5', after: '5' }] },
  ...seedRefreshes.map((r, i): AuditEntry => ({
    id: `a-0${4 + i}`, at: r.createdAt, personId: 'camille', role: 'content_manager', action: 'create',
    record: { type: 'refresh', label: seedPages.find((p) => p.id === r.pageId)!.url, ref: r.pageId },
    changes: [
      { field: 'status', kind: 'status', before: '', after: 'backlog' },
      { field: 'owner', kind: 'person', before: '', after: 'camille' },
      { field: 'dueDate', kind: 'date', before: '', after: '2026-11-30' },
    ],
  })),
  ...(['boiler-error-codes', 'hvac-maintenance', 'school-heating-costs'] as const).map((id, i): AuditEntry => {
    const p = seedPages.find((x) => x.id === id)!;
    return {
      id: `a-0${7 + i}`, at: `2026-11-23T14:${30 + i * 6}:00`, personId: 'julien', role: 'seo_specialist', action: 'edit',
      record: { type: 'page', label: p.url, ref: p.id },
      changes: [{ field: 'hypothesis', kind: 'text', before: '', after: p.hypothesis }],
    };
  }),
  { id: 'a-10', at: '2026-11-27T07:45:00', personId: 'camille', role: 'content_manager', action: 'integration_refresh', record: { type: 'integration', label: 'Microsoft 365', ref: 'm365' }, changes: [{ field: 'records', kind: 'number', before: '0', after: '3' }] },
];

export function createSeedWorkspace(): WorkspaceData {
  return JSON.parse(JSON.stringify({
    pages: seedPages,
    refreshes: seedRefreshes,
    integrations: seedIntegrations,
    notifications: seedNotifications,
    audit: seedAudit,
    aiDrafts: 0,
  })) as WorkspaceData;
}
