/**
 * SEED DATA — the single source for every record the app starts with.
 * "Reset workspace" restores exactly this. All workspace changes live in localStorage.
 *
 * Amounts are EUR thousands (k) unless the field name ends in `Eur`.
 * Weekly totals reproduce the Xero 13-week forecast exactly:
 *   week receipts payments closing
 *   1    1500     1520     3080      8    1500     1520     1840
 *   2    1450     1560     2970      9    2650     1560     2930
 *   3    1600     1480     3090      10   1550     1500     2980
 *   4    1450     1700     2840      11   1500     1700     2780
 *   5    1500     1560     2780      12   1600     1480     2900
 *   6    1450     1520     2710      13   1550     1520     2930
 *   7     400     1250     1860      (opening cash 3100)
 */
import { brand } from '@/config/brand';
import type {
  AppNotification,
  AuditEntry,
  EvidenceDoc,
  Integration,
  Person,
  Scenario,
  ScenarioDrivers,
  SourceMovement,
} from '@/domain/types';

/** Planning "today": Friday 27 November 2026 */
export const TODAY = '2026-11-27';
/** Week 1 starts Monday 30 November 2026 */
export const WEEK1_START = '2026-11-30';
export const WEEK_COUNT = 13;
export const OPENING_CASH = 3100; // EUR k
export const CASH_FLOOR = 2000; // EUR k (treasury policy: EUR 2.0M)
/** Treasury policy: the CFO decides on the facility at least this many weeks before a breach */
export const DECISION_LEAD_WEEKS = 2;
/** The delayed Rhone Metro Authority receipt */
export const RHONE_METRO_MOVEMENT_ID = 'r09-rhone-metro';
export const RHONE_METRO_SOURCE_WEEK = 9;
export const RHONE_METRO_CONTRACT_WEEK = 7;
/** Collection chase cost is booked in this week (assumption: week 9) */
export const CHASE_COST_WEEK = 9;
/** Facility (revolving credit) terms from the scenario assumptions */
export const FACILITY_TERMS = { ratePct: 6, feeEur: 0, limit: 3000 } as const;

/** Xero forecast as given (used for reconciliation checks and the Evidence tab) */
export const XERO_FORECAST = [
  { week: 1, receipts: 1500, payments: 1520, closing: 3080 },
  { week: 2, receipts: 1450, payments: 1560, closing: 2970 },
  { week: 3, receipts: 1600, payments: 1480, closing: 3090 },
  { week: 4, receipts: 1450, payments: 1700, closing: 2840 },
  { week: 5, receipts: 1500, payments: 1560, closing: 2780 },
  { week: 6, receipts: 1450, payments: 1520, closing: 2710 },
  { week: 7, receipts: 400, payments: 1250, closing: 1860 },
  { week: 8, receipts: 1500, payments: 1520, closing: 1840 },
  { week: 9, receipts: 2650, payments: 1560, closing: 2930 },
  { week: 10, receipts: 1550, payments: 1500, closing: 2980 },
  { week: 11, receipts: 1500, payments: 1700, closing: 2780 },
  { week: 12, receipts: 1600, payments: 1480, closing: 2900 },
  { week: 13, receipts: 1550, payments: 1520, closing: 2930 },
] as const;

const email = (local: string) => `${local}@${brand.emailDomain}`;

export const PEOPLE: Person[] = [
  { id: 'u-thomas', name: 'Thomas Petit', role: 'cfo', email: email('thomas.petit'), initials: 'TP', site: 'Lyon' },
  { id: 'u-camille', name: 'Camille Laurent', role: 'treasury', email: email('camille.laurent'), initials: 'CL', site: 'Lyon' },
  { id: 'u-hugo', name: 'Hugo Lambert', role: 'procurement', email: email('hugo.lambert'), initials: 'HL', site: 'Grenoble' },
  { id: 'u-paul', name: 'Paul Girard', role: 'audit', email: email('paul.girard'), initials: 'PG', site: 'Lyon' },
];

export const DEFAULT_USER_ID = 'u-camille';

/** Customers (data — names stay as given in every language) */
export const CUSTOMERS = [
  { name: 'Rhone Metro Authority', site: 'Lyon' },
  { name: 'Confluence Offices', site: 'Lyon' },
  { name: 'Part-Dieu Tower Management', site: 'Lyon' },
  { name: 'Alpine Health Group', site: 'Grenoble' },
  { name: 'Isère Data Centres', site: 'Grenoble' },
  { name: 'Annecy Lakeside Hotels', site: 'Annecy' },
  { name: 'Savoie Retail Partners', site: 'Annecy' },
  { name: 'Forez Logistics Park', site: 'Saint-Etienne' },
  { name: 'Loire Schools Trust', site: 'Saint-Etienne' },
] as const;

const siteOf = (name: string) => CUSTOMERS.find((c) => c.name === name)?.site ?? null;

type R = [counterparty: string | null, amount: number];
type P = [category: SourceMovement['category'], amount: number];

/** Receipts per week. null counterparty = "Other customer receipts" (portfolio of smaller contracts). */
const RECEIPTS: Record<number, R[]> = {
  1: [['Confluence Offices', 320], ['Alpine Health Group', 280], ['Isère Data Centres', 210], ['Forez Logistics Park', 190], [null, 500]],
  2: [['Part-Dieu Tower Management', 340], ['Annecy Lakeside Hotels', 230], ['Loire Schools Trust', 260], ['Savoie Retail Partners', 150], [null, 470]],
  3: [['Alpine Health Group', 380], ['Confluence Offices', 290], ['Isère Data Centres', 260], ['Forez Logistics Park', 210], [null, 460]],
  4: [['Part-Dieu Tower Management', 310], ['Loire Schools Trust', 240], ['Annecy Lakeside Hotels', 220], ['Savoie Retail Partners', 170], [null, 510]],
  5: [['Confluence Offices', 300], ['Alpine Health Group', 290], ['Isère Data Centres', 230], ['Forez Logistics Park', 200], [null, 480]],
  6: [['Part-Dieu Tower Management', 330], ['Annecy Lakeside Hotels', 240], ['Loire Schools Trust', 250], ['Savoie Retail Partners', 160], [null, 470]],
  7: [['Forez Logistics Park', 120], ['Savoie Retail Partners', 90], [null, 190]],
  8: [['Confluence Offices', 310], ['Alpine Health Group', 300], ['Isère Data Centres', 240], ['Part-Dieu Tower Management', 180], [null, 470]],
  9: [['Rhone Metro Authority', 1100], ['Part-Dieu Tower Management', 320], ['Loire Schools Trust', 250], ['Annecy Lakeside Hotels', 230], ['Savoie Retail Partners', 150], [null, 600]],
  10: [['Confluence Offices', 330], ['Alpine Health Group', 300], ['Isère Data Centres', 250], ['Forez Logistics Park', 200], [null, 470]],
  11: [['Part-Dieu Tower Management', 320], ['Loire Schools Trust', 260], ['Annecy Lakeside Hotels', 230], ['Savoie Retail Partners', 170], [null, 520]],
  12: [['Confluence Offices', 340], ['Alpine Health Group', 320], ['Isère Data Centres', 260], ['Forez Logistics Park', 210], [null, 470]],
  13: [['Part-Dieu Tower Management', 330], ['Loire Schools Trust', 250], ['Annecy Lakeside Hotels', 240], ['Savoie Retail Partners', 160], [null, 570]],
};

/** Payments per week by category */
const PAYMENTS: Record<number, P[]> = {
  1: [['payroll', 820], ['supplierRun', 430], ['rent', 150], ['fleet', 120]],
  2: [['payroll', 820], ['supplierRun', 460], ['vat', 180], ['insurance', 100]],
  3: [['payroll', 820], ['supplierRun', 420], ['fleet', 120], ['utilities', 120]],
  4: [['payroll', 820], ['supplierRun', 450], ['bonus', 280], ['rent', 150]],
  5: [['payroll', 820], ['supplierRun', 440], ['socialCharges', 300]],
  6: [['payroll', 830], ['supplierRun', 420], ['rent', 150], ['fleet', 120]],
  7: [['payroll', 830], ['supplierRun', 300], ['utilities', 120]],
  8: [['payroll', 830], ['supplierRun', 430], ['vat', 160], ['insurance', 100]],
  9: [['payroll', 830], ['supplierRun', 450], ['socialCharges', 280]],
  10: [['payroll', 830], ['supplierRun', 400], ['rent', 150], ['fleet', 120]],
  11: [['payroll', 830], ['supplierRun', 440], ['corporateTax', 300], ['utilities', 130]],
  12: [['payroll', 830], ['supplierRun', 420], ['insurance', 100], ['fleet', 130]],
  13: [['payroll', 830], ['supplierRun', 410], ['socialCharges', 280]],
};

const pad = (n: number) => String(n).padStart(2, '0');
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function buildSourceMovements(): SourceMovement[] {
  const out: SourceMovement[] = [];
  for (let w = 1; w <= WEEK_COUNT; w++) {
    RECEIPTS[w].forEach(([cp, amount], i) => {
      const isRhone = cp === 'Rhone Metro Authority';
      out.push({
        id: isRhone ? RHONE_METRO_MOVEMENT_ID : `r${pad(w)}-${cp ? slug(cp) : 'other'}`,
        week: w,
        type: 'receipt',
        category: cp ? 'customer' : 'otherReceipts',
        counterparty: cp,
        site: cp ? siteOf(cp) : null,
        amount,
        contractualWeek: isRhone ? RHONE_METRO_CONTRACT_WEEK : undefined,
        status: isRhone ? 'delayed' : w <= 2 ? 'confirmed' : 'expected',
        reference: isRhone ? 'INV-2026-1187' : `INV-2026-${1100 + w * 10 + i}`,
        source: 'xero',
        evidenceIds: isRhone ? ['ev-forecast', 'ev-rhone-email'] : ['ev-forecast'],
      });
    });
    PAYMENTS[w].forEach(([category, amount], i) => {
      out.push({
        id: `p${pad(w)}-${category}`,
        week: w,
        type: 'payment',
        category,
        counterparty: null,
        site: null,
        amount,
        status: w <= 2 ? 'confirmed' : 'expected',
        reference: category === 'supplierRun' ? `PAYRUN-W${pad(w)}` : `PAY-2026-W${pad(w)}-${i + 1}`,
        source: 'xero',
        evidenceIds: ['ev-forecast'],
      });
    });
  }
  return out;
}

export const SOURCE_MOVEMENTS: SourceMovement[] = buildSourceMovements();

export const EVIDENCE: EvidenceDoc[] = [
  {
    id: 'ev-forecast',
    source: 'xero',
    title: '13-week cash forecast (EUR k).csv',
    kind: 'csv',
    date: '2026-11-27T07:45:00',
    body: [
      'week,receipts_eur_k,payments_eur_k,closing_cash_eur_k',
      ...XERO_FORECAST.map((r) => `${r.week},${r.receipts},${r.payments},${r.closing}`),
    ].join('\n'),
    weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  },
  {
    id: 'ev-policy',
    source: 'xero',
    title: 'Treasury policy.md',
    kind: 'policy',
    date: '2026-09-01T09:00:00',
    body: 'Keep closing cash at or above EUR 2.0M every week. If the forecast drops below it, the CFO decides on the revolving credit facility at least two weeks ahead.',
    weeks: [7, 8],
  },
  {
    id: 'ev-rhone-email',
    source: 'gmail',
    title: '2026-11-20 Rhone Metro payment slips two weeks.txt',
    kind: 'email',
    date: '2026-11-20T16:30:00',
    from: `Receivables <ar@${brand.emailDomain}>`,
    to: `Thomas Petit <thomas.petit@${brand.emailDomain}>`,
    subject: 'Rhone Metro payment slips two weeks',
    body: 'Thomas, Rhone Metro Authority told us their EUR 1.1M payment will arrive in week 9 instead of week 7 because of their year-end approval cycle. The forecast now reflects this. AR team',
    weeks: [7, 8, 9],
  },
  {
    id: 'ev-assumptions',
    source: 'm365',
    title: 'Scenario assumptions',
    kind: 'assumptions',
    date: '2026-11-24T11:00:00',
    body: 'Current forecast already includes the delay. On-time payment moves EUR 1,100k from week 9 to week 7. Facility option: draw EUR 160k in week 7, repay in week 9, annual interest 6%, no fee; show EUR 369.23 interest separately, paid in week 9. Supplier option: defer EUR 160k from week 7 to week 9 at EUR 800 cost in week 9, subject to supplier agreement. Collection option: move EUR 1,100k back to week 7 at EUR 500 chase cost in week 9, subject to customer confirmation. These are editable planning assumptions, not confirmed actions.',
    weeks: [7, 8, 9],
  },
];

/** Default drivers = the source forecast (Rhone Metro already in week 9) */
export function baseDrivers(): ScenarioDrivers {
  return {
    rhoneMetro: { week: RHONE_METRO_SOURCE_WEEK, amount: 1100, chaseCostEur: 0 },
    supplierDeferral: { amount: 0, fromWeek: 7, toWeek: 9, costEur: 0 },
    payrollAdjustments: [],
    facility: { amount: 0, drawWeek: 7, repayWeek: 9, ratePct: FACILITY_TERMS.ratePct },
    movementOverrides: {},
  };
}

const SEED_AT = '2026-11-27T07:45:00';

/** Read-only scenarios shown in every scenario selector */
export const PRESET_SCENARIOS: Scenario[] = [
  {
    id: 'current',
    kind: 'source',
    name: 'Current forecast',
    nameKey: 'scenario.current.name',
    description: 'Xero 13-week forecast including the Rhone Metro delay to week 9.',
    descriptionKey: 'scenario.current.description',
    drivers: baseDrivers(),
    createdBy: 'u-camille',
    createdAt: SEED_AT,
    lastEditedBy: 'u-camille',
    lastEditedAt: SEED_AT,
  },
  {
    id: 'on-time',
    kind: 'preset',
    name: 'On-time payment',
    nameKey: 'scenario.onTime.name',
    description: 'Rhone Metro pays EUR 1,100k on contract in week 7.',
    descriptionKey: 'scenario.onTime.description',
    drivers: { ...baseDrivers(), rhoneMetro: { week: 7, amount: 1100, chaseCostEur: 0 } },
    createdBy: 'u-camille',
    createdAt: SEED_AT,
    lastEditedBy: 'u-camille',
    lastEditedAt: SEED_AT,
  },
];

export const SEED_SCENARIOS: Scenario[] = [
  {
    id: 'sc-base',
    kind: 'saved',
    name: 'Base case — RCF bridge',
    nameKey: 'scenario.base.name',
    descriptionKey: 'scenario.base.description',
    description: 'Current forecast bridged with a EUR 160k revolving credit draw in week 7, repaid in week 9 when Rhone Metro pays.',
    compareRole: 'base',
    basedOn: 'current',
    drivers: { ...baseDrivers(), facility: { amount: 160, drawWeek: 7, repayWeek: 9, ratePct: 6 } },
    createdBy: 'u-camille',
    createdAt: '2026-11-24T14:05:00',
    lastEditedBy: 'u-camille',
    lastEditedAt: '2026-11-24T14:20:00',
    plan: {
      status: 'submitted',
      submittedBy: 'u-camille',
      submittedAt: '2026-11-25T16:10:00',
      submissionNoteKey: 'seedNote.baseSubmit',
      submissionNote: 'Bridges the Rhone Metro slip with a two-week RCF draw. Supplier and collection options kept as fallbacks pending counterparty confirmation.',
    },
  },
  {
    id: 'sc-downside',
    kind: 'saved',
    name: 'Downside — Rhone Metro slips to week 10',
    nameKey: 'scenario.downside.name',
    descriptionKey: 'scenario.downside.description',
    description: 'Stress case: Rhone Metro approval cycle slips one more week, so the EUR 1.1M lands in week 10. No mitigation yet.',
    compareRole: 'downside',
    basedOn: 'current',
    drivers: { ...baseDrivers(), rhoneMetro: { week: 10, amount: 1100, chaseCostEur: 0 } },
    createdBy: 'u-camille',
    createdAt: '2026-11-26T15:30:00',
    lastEditedBy: 'u-camille',
    lastEditedAt: '2026-11-26T15:35:00',
    plan: { status: 'draft' },
  },
  {
    id: 'sc-supplier',
    kind: 'saved',
    name: 'Supplier deferral — week 7 run to week 9',
    nameKey: 'scenario.supplier.name',
    descriptionKey: 'scenario.supplier.description',
    description: 'Defer EUR 160k of the week 7 supplier run to week 9 at EUR 800 cost, subject to supplier agreement.',
    basedOn: 'current',
    drivers: { ...baseDrivers(), supplierDeferral: { amount: 160, fromWeek: 7, toWeek: 9, costEur: 800 } },
    createdBy: 'u-hugo',
    createdAt: '2026-11-26T09:10:00',
    lastEditedBy: 'u-thomas',
    lastEditedAt: '2026-11-26T11:05:00',
    plan: {
      status: 'submitted',
      submittedBy: 'u-hugo',
      submittedAt: '2026-11-26T16:00:00',
      submissionNoteKey: 'seedNote.supplierSubmit',
      submissionNote: 'Three framework suppliers have agreed in principle; written confirmation expected by week 3.',
    },
  },
  {
    id: 'sc-collection',
    kind: 'saved',
    name: 'Collection chase — Rhone Metro back to week 7',
    nameKey: 'scenario.collection.name',
    descriptionKey: 'scenario.collection.description',
    description: 'Chase Rhone Metro to pay EUR 1,100k in week 7 at EUR 500 chase cost, subject to customer confirmation.',
    basedOn: 'current',
    drivers: { ...baseDrivers(), rhoneMetro: { week: 7, amount: 1100, chaseCostEur: 500 } },
    createdBy: 'u-camille',
    createdAt: '2026-11-23T10:15:00',
    lastEditedBy: 'u-camille',
    lastEditedAt: '2026-11-23T10:15:00',
    plan: {
      status: 'rejected',
      submittedBy: 'u-camille',
      submittedAt: '2026-11-23T11:40:00',
      decidedBy: 'u-thomas',
      decidedAt: '2026-11-24T09:30:00',
      decisionNoteKey: 'seedNote.collectionReject',
      decisionNote: 'Rhone Metro has confirmed week 9 in writing. We cannot plan on a collection the customer has not confirmed.',
    },
  },
];

export const SEED_INTEGRATIONS: Integration[] = [
  { id: 'xero', name: 'Xero', purposeKey: 'integration.purpose.xero', status: 'connected', lastSync: '2026-11-27T07:45:00', recordsSynced: SOURCE_MOVEMENTS.length + 2, recordsUnitKey: 'integration.unit.lines' },
  { id: 'gmail', name: 'Gmail', purposeKey: 'integration.purpose.gmail', status: 'syncing', detailKey: 'integration.detail.gmailSyncing', lastSync: '2026-11-27T07:30:00', recordsSynced: 46, recordsUnitKey: 'integration.unit.emails' },
  { id: 'm365', name: 'Microsoft 365', purposeKey: 'integration.purpose.m365', status: 'warning', detailKey: 'integration.detail.m365Warning', lastSync: '2026-11-26T18:10:00', recordsSynced: 12, recordsUnitKey: 'integration.unit.documents' },
  { id: 'replitAi', name: 'Replit AI', purposeKey: 'integration.purpose.replitAi', status: 'connected', lastSync: '2026-11-27T07:50:00', recordsSynced: 0, recordsUnitKey: 'integration.unit.briefs' },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: 'n-1', type: 'forecastSynced', params: { weeksBelow: 2, source: 'Xero' }, timestamp: '2026-11-27T07:45:00', read: false, href: '/' },
  { id: 'n-2', type: 'decisionDue', params: { week: 5, breachWeek: 7 }, timestamp: '2026-11-27T07:46:00', read: false, href: '/planner' },
  { id: 'n-3', type: 'planSubmitted', params: { scenarioKey: 'scenario.supplier.name', person: 'Hugo Lambert' }, timestamp: '2026-11-26T16:00:00', read: false, href: '/planner?scenario=sc-supplier' },
  { id: 'n-4', type: 'planSubmitted', params: { scenarioKey: 'scenario.base.name', person: 'Camille Laurent' }, timestamp: '2026-11-25T16:10:00', read: true, href: '/planner?scenario=sc-base' },
  { id: 'n-5', type: 'paymentSlipped', params: { customer: 'Rhone Metro Authority', amount: 1100, fromWeek: 7, toWeek: 9 }, timestamp: '2026-11-20T16:30:00', read: true, href: '/movements?week=7' },
];


/** Audit trail history (oldest first). New entries are appended; nothing is ever edited or deleted. */
export const SEED_AUDIT: AuditEntry[] = [
  {
    id: 'a-0001', timestamp: '2026-11-20T17:05:00', userId: 'u-camille', role: 'treasury', action: 'integrationRefresh',
    recordType: 'integration', recordId: 'gmail', recordLabel: 'Gmail',
    changes: [{ field: 'lastSync', before: { kind: 'datetime', value: '2026-11-20T08:00:00' }, after: { kind: 'datetime', value: '2026-11-20T17:05:00' } }],
  },
  {
    id: 'a-0002', timestamp: '2026-11-21T08:00:00', userId: 'u-camille', role: 'treasury', action: 'integrationRefresh',
    recordType: 'integration', recordId: 'xero', recordLabel: 'Xero',
    changes: [{ field: 'lastSync', before: { kind: 'datetime', value: '2026-11-20T07:45:00' }, after: { kind: 'datetime', value: '2026-11-21T08:00:00' } }],
  },
  {
    id: 'a-0003', timestamp: '2026-11-23T10:15:00', userId: 'u-camille', role: 'treasury', action: 'create',
    recordType: 'scenario', recordId: 'sc-collection', recordLabel: 'Collection chase — Rhone Metro back to week 7', recordLabelKey: 'scenario.collection.name',
    changes: [
      { field: 'rhoneMetroWeek', before: { kind: 'week', value: 9 }, after: { kind: 'week', value: 7 } },
      { field: 'chaseCost', before: { kind: 'eur', value: 0 }, after: { kind: 'eur', value: 500 } },
    ],
  },
  {
    id: 'a-0004', timestamp: '2026-11-23T11:40:00', userId: 'u-camille', role: 'treasury', action: 'submit',
    recordType: 'plan', recordId: 'sc-collection', recordLabel: 'Collection chase — Rhone Metro back to week 7', recordLabelKey: 'scenario.collection.name',
    changes: [{ field: 'status', before: { kind: 'status', value: 'draft' }, after: { kind: 'status', value: 'submitted' } }],
  },
  {
    id: 'a-0005', timestamp: '2026-11-24T09:30:00', userId: 'u-thomas', role: 'cfo', action: 'reject',
    recordType: 'plan', recordId: 'sc-collection', recordLabel: 'Collection chase — Rhone Metro back to week 7', recordLabelKey: 'scenario.collection.name',
    changes: [{ field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'rejected' } }],
    noteKey: 'seedNote.collectionReject',
    note: 'Rhone Metro has confirmed week 9 in writing. We cannot plan on a collection the customer has not confirmed.',
  },
  {
    id: 'a-0006', timestamp: '2026-11-24T14:05:00', userId: 'u-camille', role: 'treasury', action: 'create',
    recordType: 'scenario', recordId: 'sc-base', recordLabel: 'Base case — RCF bridge', recordLabelKey: 'scenario.base.name',
    changes: [{ field: 'name', before: { kind: 'none' }, after: { kind: 'textKey', value: 'scenario.base.name' } }],
  },
  {
    id: 'a-0007', timestamp: '2026-11-24T14:20:00', userId: 'u-camille', role: 'treasury', action: 'edit',
    recordType: 'scenario', recordId: 'sc-base', recordLabel: 'Base case — RCF bridge', recordLabelKey: 'scenario.base.name',
    changes: [
      { field: 'facilityAmount', before: { kind: 'eurK', value: 0 }, after: { kind: 'eurK', value: 160 } },
      { field: 'facilityDrawWeek', before: { kind: 'week', value: 7 }, after: { kind: 'week', value: 7 } },
      { field: 'facilityRepayWeek', before: { kind: 'week', value: 9 }, after: { kind: 'week', value: 9 } },
      { field: 'facilityRate', before: { kind: 'percent', value: 6 }, after: { kind: 'percent', value: 6 } },
    ],
  },
  {
    id: 'a-0008', timestamp: '2026-11-25T16:10:00', userId: 'u-camille', role: 'treasury', action: 'submit',
    recordType: 'plan', recordId: 'sc-base', recordLabel: 'Base case — RCF bridge', recordLabelKey: 'scenario.base.name',
    changes: [{ field: 'status', before: { kind: 'status', value: 'draft' }, after: { kind: 'status', value: 'submitted' } }],
    noteKey: 'seedNote.baseSubmit',
    note: 'Bridges the Rhone Metro slip with a two-week RCF draw. Supplier and collection options kept as fallbacks pending counterparty confirmation.',
  },
  {
    id: 'a-0009', timestamp: '2026-11-26T09:10:00', userId: 'u-hugo', role: 'procurement', action: 'create',
    recordType: 'scenario', recordId: 'sc-supplier', recordLabel: 'Supplier deferral — week 7 run to week 9', recordLabelKey: 'scenario.supplier.name',
    changes: [
      { field: 'supplierAmount', before: { kind: 'eurK', value: 0 }, after: { kind: 'eurK', value: 160 } },
      { field: 'supplierFromWeek', before: { kind: 'week', value: 7 }, after: { kind: 'week', value: 7 } },
      { field: 'supplierToWeek', before: { kind: 'week', value: 9 }, after: { kind: 'week', value: 9 } },
      { field: 'supplierCost', before: { kind: 'eur', value: 0 }, after: { kind: 'eur', value: 600 } },
    ],
  },
  {
    id: 'a-0010', timestamp: '2026-11-26T11:05:00', userId: 'u-thomas', role: 'cfo', action: 'edit',
    recordType: 'scenario', recordId: 'sc-supplier', recordLabel: 'Supplier deferral — week 7 run to week 9', recordLabelKey: 'scenario.supplier.name',
    changes: [{ field: 'supplierCost', before: { kind: 'eur', value: 600 }, after: { kind: 'eur', value: 800 } }],
  },
  {
    id: 'a-0011', timestamp: '2026-11-26T15:30:00', userId: 'u-camille', role: 'treasury', action: 'create',
    recordType: 'scenario', recordId: 'sc-downside', recordLabel: 'Downside — Rhone Metro slips to week 10', recordLabelKey: 'scenario.downside.name',
    changes: [{ field: 'name', before: { kind: 'none' }, after: { kind: 'textKey', value: 'scenario.downside.name' } }],
  },
  {
    id: 'a-0012', timestamp: '2026-11-26T15:35:00', userId: 'u-camille', role: 'treasury', action: 'edit',
    recordType: 'scenario', recordId: 'sc-downside', recordLabel: 'Downside — Rhone Metro slips to week 10', recordLabelKey: 'scenario.downside.name',
    changes: [{ field: 'rhoneMetroWeek', before: { kind: 'week', value: 9 }, after: { kind: 'week', value: 10 } }],
  },
  {
    id: 'a-0013', timestamp: '2026-11-26T16:00:00', userId: 'u-hugo', role: 'procurement', action: 'submit',
    recordType: 'plan', recordId: 'sc-supplier', recordLabel: 'Supplier deferral — week 7 run to week 9', recordLabelKey: 'scenario.supplier.name',
    changes: [{ field: 'status', before: { kind: 'status', value: 'draft' }, after: { kind: 'status', value: 'submitted' } }],
    noteKey: 'seedNote.supplierSubmit',
    note: 'Three framework suppliers have agreed in principle; written confirmation expected by week 3.',
  },
  {
    id: 'a-0014', timestamp: '2026-11-26T18:10:00', userId: 'u-camille', role: 'treasury', action: 'integrationRefresh',
    recordType: 'integration', recordId: 'm365', recordLabel: 'Microsoft 365',
    changes: [
      { field: 'lastSync', before: { kind: 'datetime', value: '2026-11-25T18:00:00' }, after: { kind: 'datetime', value: '2026-11-26T18:10:00' } },
      { field: 'integrationStatus', before: { kind: 'integrationStatus', value: 'connected' }, after: { kind: 'integrationStatus', value: 'warning' } },
    ],
  },
  {
    id: 'a-0015', timestamp: '2026-11-27T07:45:00', userId: 'u-camille', role: 'treasury', action: 'integrationRefresh',
    recordType: 'integration', recordId: 'xero', recordLabel: 'Xero',
    changes: [
      { field: 'lastSync', before: { kind: 'datetime', value: '2026-11-26T07:45:00' }, after: { kind: 'datetime', value: '2026-11-27T07:45:00' } },
      { field: 'recordsSynced', before: { kind: 'count', value: SOURCE_MOVEMENTS.length + 2 }, after: { kind: 'count', value: SOURCE_MOVEMENTS.length + 2 } },
    ],
  },
];
