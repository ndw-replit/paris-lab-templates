import { brand } from '@/config/brand';
import type { AuditEntry, AuditValue, Job, JobRole, Pack, PackStatus, Person, Rate, Site, State, AuditAction, Role } from '@/lib/types';
import { packJobs, rateSnapshot, snapshotJobs, sumTotals, jobRow } from '@/lib/costing';

/** All seed data. Everything in the workspace starts from here. */
export const TODAY = '2026-11-27';

const LUCIE = 'Lucie Mercier', THOMAS = 'Thomas Petit', CLAIRE = 'Claire Fontaine';

export const seedPeople: Person[] = [
  { id: 'thomas.petit', firstName: 'Thomas', lastName: 'Petit', role: 'cfo' },
  { id: 'lucie.mercier', firstName: 'Lucie', lastName: 'Mercier', role: 'controller' },
  { id: 'claire.fontaine', firstName: 'Claire', lastName: 'Fontaine', role: 'fieldOps', site: 'Lyon' },
  { id: 'paul.girard', firstName: 'Paul', lastName: 'Girard', role: 'audit' },
];
export const DEFAULT_PERSON_ID = 'lucie.mercier';

export const seedSites: Site[] = [
  { name: 'Lyon', code: 'LYO', hq: true },
  { name: 'Grenoble', code: 'GRE' },
  { name: 'Annecy', code: 'ANN' },
  { name: 'Saint-Etienne', code: 'STE' },
];

const rate = (id: string, role: JobRole, site: string, oldRate: number, newRate: number, effectiveDate: string, reason: string, createdAt: string): Rate =>
  ({ id, role, site, oldRate, newRate, effectiveDate, reason, author: LUCIE, createdAt });
export const seedRates: Rate[] = [
  rate('R-001', 'technician', '*', 41, 43, '2025-11-01', 'Annual rate schedule', '2025-10-27T09:40:00'),
  rate('R-002', 'seniorTechnician', '*', 50, 52, '2025-11-01', 'Annual rate schedule', '2025-10-27T09:42:00'),
  rate('R-003', 'apprenticeTechnician', '*', 25, 26, '2025-11-01', 'Annual rate schedule', '2025-10-27T09:44:00'),
  rate('R-004', 'technician', '*', 43, 45, '2026-11-01', 'Annual rate schedule', '2026-10-28T10:05:00'),
  rate('R-005', 'seniorTechnician', '*', 52, 54, '2026-11-01', 'Annual rate schedule', '2026-10-28T10:07:00'),
  rate('R-006', 'apprenticeTechnician', '*', 26, 27, '2026-11-01', 'Annual rate schedule', '2026-10-28T10:09:00'),
  rate('R-007', 'technician', 'Lyon', 45, 46, '2026-12-01', 'Lyon city-centre access surcharge (proposed)', '2026-11-23T11:40:00'),
];

const T: JobRole = 'technician', S: JobRole = 'seniorTechnician', A: JobRole = 'apprenticeTechnician';
type Row = [string, string, JobRole, number, number, number, number, number, string?];
const job = (period: string, createdAt: string, [id, site, role, hours, r, parts, travel, workbook, explanation]: Row): Job => ({
  id, site, period, role, workbookTotal: workbook, explanation: explanation ?? '',
  createdBy: LUCIE, createdAt, lastEditedBy: LUCIE, lastEditedAt: createdAt,
  versions: [{ version: 1, hours, rate: r, parts, travel, savedBy: LUCIE, savedAt: createdAt }],
});

const september: Row[] = [
  ['JOB-069', 'Lyon', T, 12, 43, 240, 30, 786], ['JOB-070', 'Lyon', S, 4, 52, 350, 25, 583],
  ['JOB-071', 'Lyon', T, 9, 43, 110, 30, 527], ['JOB-072', 'Lyon', A, 8, 26, 45, 20, 273],
  ['JOB-073', 'Grenoble', T, 10, 43, 330, 60, 820], ['JOB-074', 'Grenoble', T, 6, 43, 95, 45, 398],
  ['JOB-075', 'Grenoble', S, 9, 52, 280, 70, 818], ['JOB-076', 'Grenoble', T, 8, 43, 160, 55, 571, 'Consumables of €12 keyed twice in the workbook.'],
  ['JOB-077', 'Annecy', T, 11, 43, 205, 85, 763], ['JOB-078', 'Annecy', T, 7, 43, 90, 85, 476],
  ['JOB-079', 'Annecy', S, 6, 52, 440, 85, 837], ['JOB-080', 'Annecy', A, 9, 26, 35, 85, 354],
  ['JOB-081', 'Saint-Etienne', T, 9, 43, 175, 50, 612], ['JOB-082', 'Saint-Etienne', T, 11, 43, 310, 50, 833],
  ['JOB-083', 'Saint-Etienne', S, 5, 52, 220, 50, 534, 'Workbook rounding on parts.'], ['JOB-084', 'Saint-Etienne', A, 7, 26, 30, 35, 247],
];
const october: Row[] = [
  ['JOB-085', 'Lyon', T, 10, 43, 180, 25, 635], ['JOB-086', 'Lyon', S, 6, 52, 410, 40, 762],
  ['JOB-087', 'Lyon', T, 14, 43, 95, 30, 727], ['JOB-088', 'Lyon', A, 9, 26, 60, 20, 314],
  ['JOB-089', 'Grenoble', T, 11, 43, 290, 55, 823, 'Workbook rounded travel up to the next €5 band.'],
  ['JOB-090', 'Grenoble', S, 8, 52, 520, 70, 1006], ['JOB-091', 'Grenoble', T, 7, 43, 140, 45, 486],
  ['JOB-092', 'Grenoble', T, 13, 43, 230, 60, 849],
  ['JOB-093', 'Annecy', T, 9, 43, 310, 85, 800, 'Workbook applied the November €45 rate to an October job.'],
  ['JOB-094', 'Annecy', S, 5, 52, 180, 85, 525], ['JOB-095', 'Annecy', T, 12, 43, 75, 85, 676],
  ['JOB-096', 'Annecy', A, 10, 26, 40, 85, 385],
  ['JOB-097', 'Saint-Etienne', T, 10, 43, 260, 50, 790],
  ['JOB-098', 'Saint-Etienne', T, 8, 43, 150, 50, 544],
  ['JOB-099', 'Saint-Etienne', S, 7, 52, 640, 50, 1061, 'Workbook macro added a €7 consumables line twice.'],
  ['JOB-100', 'Saint-Etienne', T, 6, 43, 120, 35, 413],
];
export const seedJobs: Job[] = [
  ...september.map((r) => job('2026-09', '2026-09-30T16:00:00', r)),
  ...october.map((r) => job('2026-10', '2026-10-31T16:00:00', r)),
  job('2026-11', '2026-11-24T10:02:00', ['JOB-101', 'Lyon', T, 8, 45, 220, 30, 610]),
  job('2026-11', '2026-11-25T14:31:00', ['JOB-102', 'Grenoble', T, 12, 45, 360, 60, 960]),
];

interface PackCfg {
  site: string; code: string; period: string; status: PackStatus; createdAt: string; lastEditedBy: string; lastEditedAt: string; note: string;
  submittedBy?: string; submittedAt?: string; approvedAt?: string; rejectedAt?: string; rejectionReason?: string;
}
function mkPack(c: PackCfg): Pack {
  const p: Pack = {
    id: `PACK-${c.period}-${c.code}`, site: c.site, period: c.period, status: c.status,
    createdBy: LUCIE, createdAt: c.createdAt, lastEditedBy: c.lastEditedBy, lastEditedAt: c.lastEditedAt, note: c.note,
    snapshots: [], history: [{ at: c.createdAt, by: LUCIE, action: 'create', to: 'draft' }],
  };
  if (c.submittedAt) {
    const jobs = packJobs(seedJobs, p);
    const t = sumTotals(jobs.map((j) => jobRow(j, [], 1)));
    p.submittedBy = c.submittedBy; p.submittedAt = c.submittedAt;
    p.snapshots.push({ version: 1, submittedBy: c.submittedBy!, submittedAt: c.submittedAt, total: t.total, workbookTotal: t.workbook, jobs: snapshotJobs(jobs), rates: rateSnapshot(seedRates, c.site, c.period), note: c.note });
    p.history.push({ at: c.submittedAt, by: c.submittedBy!, action: 'submit', from: 'draft', to: 'submitted', detail: 'v1' });
  }
  if (c.approvedAt) { p.approvedBy = THOMAS; p.approvedAt = c.approvedAt; p.history.push({ at: c.approvedAt, by: THOMAS, action: 'approve', from: 'submitted', to: 'approved' }); }
  if (c.rejectedAt) { p.rejectedBy = THOMAS; p.rejectedAt = c.rejectedAt; p.rejectionReason = c.rejectionReason; p.history.push({ at: c.rejectedAt, by: THOMAS, action: 'reject', from: 'submitted', to: 'rejected', detail: c.rejectionReason }); }
  return p;
}
const septNotes: Record<string, string> = {
  LYO: 'All four Lyon jobs match the workbook to the euro.',
  GRE: 'JOB-076 is €12 below the workbook: consumables were keyed twice in the workbook. All other jobs match.',
  ANN: 'All four Annecy jobs match the workbook to the euro.',
  STE: 'JOB-083 is €4 below the workbook due to workbook rounding on parts. All other jobs match.',
};
export const SEPT_REJECTION = 'JOB-097 is 6.33% below the workbook with no explanation. Explain the travel difference and resubmit.';
export const seedPacks: Pack[] = [
  ...seedSites.map((s, i) => mkPack({
    site: s.name, code: s.code, period: '2026-09', status: 'approved', createdAt: '2026-09-01T08:30:00',
    lastEditedBy: LUCIE, lastEditedAt: `2026-10-02T17:1${i}:00`, note: septNotes[s.code],
    submittedBy: LUCIE, submittedAt: `2026-10-03T09:1${i}:00`, approvedAt: `2026-10-06T14:0${i}:00`,
  })),
  mkPack({ site: 'Lyon', code: 'LYO', period: '2026-10', status: 'approved', createdAt: '2026-10-01T08:30:00', lastEditedBy: CLAIRE, lastEditedAt: '2026-11-04T16:20:00', note: 'All four Lyon jobs match the workbook to the euro. Hours confirmed against site timesheets.', submittedBy: CLAIRE, submittedAt: '2026-11-04T16:42:00', approvedAt: '2026-11-06T09:30:00' }),
  mkPack({ site: 'Grenoble', code: 'GRE', period: '2026-10', status: 'approved', createdAt: '2026-10-01T08:32:00', lastEditedBy: LUCIE, lastEditedAt: '2026-11-05T10:55:00', note: 'JOB-089 is €5 below the workbook because the workbook rounded travel up to the next €5 band. All other jobs match.', submittedBy: LUCIE, submittedAt: '2026-11-05T11:10:00', approvedAt: '2026-11-09T10:15:00' }),
  mkPack({ site: 'Annecy', code: 'ANN', period: '2026-10', status: 'submitted', createdAt: '2026-10-01T08:34:00', lastEditedBy: LUCIE, lastEditedAt: '2026-11-20T17:10:00', note: 'JOB-093 is €18 (2.25%) below the workbook: the workbook applied the November €45 rate to an October job; this app uses the October €43 rate (R-001). All other jobs match.', submittedBy: LUCIE, submittedAt: '2026-11-20T17:25:00' }),
  mkPack({ site: 'Saint-Etienne', code: 'STE', period: '2026-10', status: 'rejected', createdAt: '2026-10-01T08:36:00', lastEditedBy: LUCIE, lastEditedAt: '2026-11-18T14:50:00', note: 'JOB-099 is €7 below the workbook (duplicated consumables line in the workbook macro). JOB-097 under review.', submittedBy: LUCIE, submittedAt: '2026-11-18T15:02:00', rejectedAt: '2026-11-19T08:47:00', rejectionReason: SEPT_REJECTION }),
  mkPack({ site: 'Lyon', code: 'LYO', period: '2026-11', status: 'draft', createdAt: '2026-11-24T10:02:00', lastEditedBy: LUCIE, lastEditedAt: '2026-11-24T10:02:00', note: '' }),
  mkPack({ site: 'Grenoble', code: 'GRE', period: '2026-11', status: 'draft', createdAt: '2026-11-25T14:31:00', lastEditedBy: LUCIE, lastEditedAt: '2026-11-25T14:31:00', note: '' }),
];

type A = [string, string, Role, AuditAction, string, Record<string, AuditValue>?, Record<string, AuditValue>?];
const auditRows: A[] = [
  ...seedSites.map((s, i): A => [`2026-10-03T09:1${i}:00`, LUCIE, 'controller', 'submit', `PACK-2026-09-${s.code}`, { status: 'draft' }, { status: 'submitted', version: 1 }]),
  ...seedSites.map((s, i): A => [`2026-10-06T14:0${i}:00`, THOMAS, 'cfo', 'approve', `PACK-2026-09-${s.code}`, { status: 'submitted' }, { status: 'approved' }]),
  ['2026-10-28T10:05:00', LUCIE, 'controller', 'rate_change', 'R-004', { jobRole: 'technician', site: '*', rate: 43 }, { jobRole: 'technician', site: '*', rate: 45, effectiveDate: '2026-11-01', reason: 'Annual rate schedule' }],
  ['2026-10-28T10:07:00', LUCIE, 'controller', 'rate_change', 'R-005', { jobRole: 'seniorTechnician', site: '*', rate: 52 }, { jobRole: 'seniorTechnician', site: '*', rate: 54, effectiveDate: '2026-11-01', reason: 'Annual rate schedule' }],
  ['2026-11-04T16:20:00', CLAIRE, 'fieldOps', 'edit', 'PACK-2026-10-LYO', { note: 'All four Lyon jobs match the workbook to the euro.' }, { note: 'All four Lyon jobs match the workbook to the euro. Hours confirmed against site timesheets.' }],
  ['2026-11-04T16:42:00', CLAIRE, 'fieldOps', 'submit', 'PACK-2026-10-LYO', { status: 'draft' }, { status: 'submitted', version: 1 }],
  ['2026-11-05T11:10:00', LUCIE, 'controller', 'submit', 'PACK-2026-10-GRE', { status: 'draft' }, { status: 'submitted', version: 1 }],
  ['2026-11-06T09:30:00', THOMAS, 'cfo', 'approve', 'PACK-2026-10-LYO', { status: 'submitted' }, { status: 'approved' }],
  ['2026-11-09T10:15:00', THOMAS, 'cfo', 'approve', 'PACK-2026-10-GRE', { status: 'submitted' }, { status: 'approved' }],
  ['2026-11-18T15:02:00', LUCIE, 'controller', 'submit', 'PACK-2026-10-STE', { status: 'draft' }, { status: 'submitted', version: 1 }],
  ['2026-11-19T08:47:00', THOMAS, 'cfo', 'reject', 'PACK-2026-10-STE', { status: 'submitted' }, { status: 'rejected', reason: SEPT_REJECTION }],
  ['2026-11-20T17:25:00', LUCIE, 'controller', 'submit', 'PACK-2026-10-ANN', { status: 'draft' }, { status: 'submitted', version: 1 }],
  ['2026-11-23T11:40:00', LUCIE, 'controller', 'rate_change', 'R-007', { jobRole: 'technician', site: 'Lyon', rate: 45 }, { jobRole: 'technician', site: 'Lyon', rate: 46, effectiveDate: '2026-12-01', reason: 'Lyon city-centre access surcharge (proposed)' }],
  ['2026-11-24T10:02:00', LUCIE, 'controller', 'create', 'JOB-101', undefined, { site: 'Lyon', period: '2026-11', jobRole: 'technician', hours: 8, rate: 45, parts: 220, travel: 30, total: 610, workbookTotal: 610 }],
  ['2026-11-25T14:31:00', LUCIE, 'controller', 'create', 'JOB-102', undefined, { site: 'Grenoble', period: '2026-11', jobRole: 'technician', hours: 12, rate: 45, parts: 360, travel: 60, total: 960, workbookTotal: 960 }],
  ['2026-11-26T09:00:00', LUCIE, 'controller', 'edit', 'RENEWAL-2027', { decision: 'pending' }, { recommendation: 'Cancel at renewal' }],
  ['2026-11-26T18:30:00', LUCIE, 'controller', 'integration_refresh', 'Xero', { records: 409 }, { records: 412, integrationStatus: 'connected' }],
  ['2026-11-27T07:45:00', LUCIE, 'controller', 'integration_refresh', 'Microsoft 365', { records: 1279 }, { records: 1284, integrationStatus: 'connected' }],
];
export const seedAudit: AuditEntry[] = auditRows
  .sort((a, b) => (a[0] < b[0] ? -1 : 1))
  .map(([at, person, role, action, record, before, after], i) => ({ id: `AUD-${String(i + 1).padStart(4, '0')}`, at, person, role, action, record, before, after }))
  .reverse();

export function createSeedState(): State {
  return {
    schema: 1, today: TODAY, lang: brand.defaultLanguage, currentPersonId: DEFAULT_PERSON_ID, tolerance: 1,
    people: seedPeople, sites: seedSites, rates: seedRates, jobs: seedJobs, packs: seedPacks,
    audit: seedAudit, auditSeq: seedAudit.length,
    notifications: [
      { id: 'N-1', kind: 'packAwaiting', at: '2026-11-20T17:25:00', read: false, link: '/jobs?pack=PACK-2026-10-ANN', params: { pack: 'PACK-2026-10-ANN', site: 'Annecy', period: '2026-10' } },
      { id: 'N-2', kind: 'packRejected', at: '2026-11-19T08:47:00', read: false, link: '/jobs?pack=PACK-2026-10-STE', params: { pack: 'PACK-2026-10-STE', site: 'Saint-Etienne', period: '2026-10' } },
      { id: 'N-3', kind: 'jiraWarning', at: '2026-11-27T08:10:00', read: false, link: '/admin', params: { count: '2' } },
      { id: 'N-4', kind: 'renewalPending', at: '2026-11-26T09:00:00', read: false, link: '/rates', params: { date: '2027-01-31' } },
      { id: 'N-5', kind: 'rateScheduled', at: '2026-11-23T11:40:00', read: true, link: '/rates?rate=R-007', params: { rate: 'R-007', date: '2026-12-01' } },
    ],
    integrations: [
      { id: 'm365', name: 'Microsoft 365', status: 'connected', lastSync: '2026-11-27T07:45:00', records: 1284 },
      { id: 'xero', name: 'Xero', status: 'connected', lastSync: '2026-11-26T18:30:00', records: 412 },
      { id: 'jira', name: 'Jira', status: 'warning', lastSync: '2026-11-27T08:10:00', records: 37 },
      { id: 'ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T09:02:00', records: 18 },
    ],
    mapping: { job_id: 'job_id', site: 'site', period: 'period', labour_eur: 'labour_eur', parts_eur: 'parts_eur', travel_eur: 'travel_eur', total_eur: 'total_eur' },
    renewal: {
      annualCost: 48000, renewalDate: '2027-01-31', seats: 64, activeUsers90d: 6, status: 'pending',
      recommendation: {
        by: LUCIE, at: '2026-11-26T09:00:00',
        text: 'Recommend cancelling the reporting add-on at renewal once one full closed month reconciles within 1% in Legacy Rebuilder. November figures are month-to-date, so October 2026 is the closed month under review. Only 6 of 64 licensed seats were active in the last 90 days.',
      },
    },
  };
}
