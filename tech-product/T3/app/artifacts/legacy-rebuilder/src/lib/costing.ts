import type { Job, JobRole, JobValues, Pack, Rate, SnapshotJob, State, ExportMapping } from './types';
import { EXPORT_FIELDS } from './types';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** total = hours × rate + parts + travel (never changes) */
export const labourOf = (v: JobValues) => r2(v.hours * v.rate);
export const totalOf = (v: JobValues) => r2(labourOf(v) + v.parts + v.travel);
export const current = (job: Job) => job.versions[job.versions.length - 1];
export const jobTotal = (job: Job) => totalOf(current(job));
export const diffEur = (total: number, workbook: number) => r2(total - workbook);
export const diffPct = (total: number, workbook: number) => (workbook === 0 ? 0 : ((total - workbook) / workbook) * 100);
export const isException = (total: number, workbook: number, tol: number) => Math.abs(r2(diffPct(total, workbook))) > tol;

export const ROLE_LABEL_EN: Record<JobRole, string> = {
  technician: 'Technician', seniorTechnician: 'Senior technician', apprenticeTechnician: 'Apprentice technician',
};

export const packIdFor = (siteCode: string, period: string) => `PACK-${period}-${siteCode}`;
export const findPack = (packs: Pack[], site: string, period: string) => packs.find((p) => p.site === site && p.period === period);

export interface JobRow {
  job: Job; id: string; site: string; period: string; role: JobRole; version: number;
  hours: number; rate: number; labour: number; parts: number; travel: number; total: number;
  workbook: number; diffEur: number; diffPct: number; status: Pack['status']; pack?: Pack; exception: boolean;
}
export function jobRow(job: Job, packs: Pack[], tol: number): JobRow {
  const v = current(job);
  const total = totalOf(v);
  const pack = findPack(packs, job.site, job.period);
  return {
    job, id: job.id, site: job.site, period: job.period, role: job.role, version: v.version,
    hours: v.hours, rate: v.rate, labour: labourOf(v), parts: v.parts, travel: v.travel, total,
    workbook: job.workbookTotal, diffEur: diffEur(total, job.workbookTotal), diffPct: diffPct(total, job.workbookTotal),
    status: pack?.status ?? 'draft', pack, exception: isException(total, job.workbookTotal, tol),
  };
}
export const isLockedStatus = (s?: Pack['status']) => s === 'submitted' || s === 'approved';

export const packJobs = (jobs: Job[], pack: Pack) => jobs.filter((j) => j.site === pack.site && j.period === pack.period);
export function sumTotals(rows: { total: number; workbook: number; labour: number; parts: number; travel: number }[]) {
  return rows.reduce(
    (a, r) => ({ total: r2(a.total + r.total), workbook: r2(a.workbook + r.workbook), labour: r2(a.labour + r.labour), parts: r2(a.parts + r.parts), travel: r2(a.travel + r.travel) }),
    { total: 0, workbook: 0, labour: 0, parts: 0, travel: 0 },
  );
}

/* ---------- Rates ---------- */
const endOfMonth = (period: string) => `${period}-31`;
export function rateFor(rates: Rate[], role: JobRole, site: string, period: string): Rate | undefined {
  const cutoff = endOfMonth(period);
  return rates
    .filter((r) => r.role === role && (r.site === '*' || r.site === site) && r.effectiveDate <= cutoff)
    .sort((a, b) => (a.effectiveDate === b.effectiveDate ? (a.site === '*' ? 1 : -1) : a.effectiveDate < b.effectiveDate ? 1 : -1))[0];
}
export function rateSnapshot(rates: Rate[], site: string, period: string): Rate[] {
  const out: Rate[] = [];
  (['technician', 'seniorTechnician', 'apprenticeTechnician'] as JobRole[]).forEach((role) => {
    const r = rateFor(rates, role, site, period);
    if (r && !out.find((x) => x.id === r.id)) out.push(r);
  });
  return out;
}
export type RateStatus = 'active' | 'scheduled' | 'superseded';
export function rateStatus(rate: Rate, rates: Rate[], today: string): RateStatus {
  if (rate.effectiveDate > today) return 'scheduled';
  const latest = rates
    .filter((r) => r.role === rate.role && r.site === rate.site && r.effectiveDate <= today)
    .sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0];
  return latest?.id === rate.id ? 'active' : 'superseded';
}
export interface ImpactRow { id: string; site: string; period: string; current: number; next: number; delta: number }
export function rateImpact(state: State, role: JobRole, site: string, newRate: number) {
  const matches = state.jobs.filter((j) => j.role === role && (site === '*' || j.site === site));
  const affected: ImpactRow[] = [];
  const protectedJobs: { id: string; status: Pack['status'] }[] = [];
  matches.forEach((j) => {
    const status = findPack(state.packs, j.site, j.period)?.status ?? 'draft';
    const v = current(j);
    if (status === 'draft') {
      const cur = totalOf(v);
      const next = totalOf({ ...v, rate: newRate });
      affected.push({ id: j.id, site: j.site, period: j.period, current: cur, next, delta: r2(next - cur) });
    } else protectedJobs.push({ id: j.id, status });
  });
  return { affected, protectedJobs };
}

/* ---------- Snapshots ---------- */
export function snapshotJobs(jobs: Job[]): SnapshotJob[] {
  return jobs.map((j) => {
    const v = current(j);
    return { id: j.id, role: j.role, hours: v.hours, rate: v.rate, parts: v.parts, travel: v.travel, total: totalOf(v), workbookTotal: j.workbookTotal, explanation: j.explanation, version: v.version };
  });
}

/* ---------- Accounting export ---------- */
export interface AccountingRow { job_id: string; site: string; period: string; labour_eur: number; parts_eur: number; travel_eur: number; total_eur: number }
export function accountingRows(pack: Pack, jobs: Job[]): AccountingRow[] {
  const snap = pack.snapshots[pack.snapshots.length - 1];
  const src = pack.status === 'approved' && snap ? snap.jobs : snapshotJobs(packJobs(jobs, pack));
  return src.map((j) => ({
    job_id: j.id, site: pack.site, period: pack.period, labour_eur: labourOf(j), parts_eur: j.parts, travel_eur: j.travel, total_eur: totalOf(j),
  }));
}
export function validateAccounting(rows: AccountingRow[], packTotal: number) {
  const checks = rows.map((r) => {
    const sum = r2(r.labour_eur + r.parts_eur + r.travel_eur);
    return { id: r.job_id, sum, total: r.total_eur, ok: sum === r.total_eur };
  });
  const csvTotal = r2(rows.reduce((a, r) => a + r.total_eur, 0));
  return { checks, rowsOk: checks.every((c) => c.ok), csvTotal, packTotal, totalOk: csvTotal === packTotal };
}
const esc = (v: string | number) => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(headers: string[], rows: (string | number)[][]) {
  return [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n') + '\n';
}
export function accountingCsv(rows: AccountingRow[], mapping: ExportMapping) {
  return toCsv(
    EXPORT_FIELDS.map((f) => mapping[f] || f),
    rows.map((r) => EXPORT_FIELDS.map((f) => (typeof r[f] === 'number' ? (r[f] as number).toFixed(2) : r[f]))),
  );
}
export function downloadCsv(filename: string, content: string) {
  const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

/* ---------- Periods & readiness ---------- */
export function periodsOf(jobs: Job[]) {
  return Array.from(new Set(jobs.map((j) => j.period))).sort();
}
export const REVIEW_PERIOD = '2026-10';
export function readiness(state: State, period = REVIEW_PERIOD) {
  const tol = state.tolerance;
  const rows = state.jobs.filter((j) => j.period === period).map((j) => jobRow(j, state.packs, tol));
  const t = sumTotals(rows);
  const monthPct = diffPct(t.total, t.workbook);
  const unexplained = rows.filter((r) => r.diffEur !== 0 && !r.job.explanation.trim());
  const packs = state.packs.filter((p) => p.period === period);
  const approved = packs.filter((p) => p.status === 'approved').length;
  const closed = period < state.today.slice(0, 7);
  const checks = [
    { key: 'closed' as const, ok: closed },
    { key: 'withinTol' as const, ok: Math.abs(monthPct) <= tol },
    { key: 'explained' as const, ok: unexplained.length === 0 },
    { key: 'approved' as const, ok: packs.length > 0 && approved === packs.length },
  ];
  return { period, rows, totals: t, monthPct, unexplained, approved, packCount: packs.length, checks, ready: checks.every((c) => c.ok), score: checks.filter((c) => c.ok).length };
}
