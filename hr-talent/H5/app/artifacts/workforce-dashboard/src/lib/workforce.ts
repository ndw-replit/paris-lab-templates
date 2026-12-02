import { months, snapshots, sites } from "@/data/seed";
import type { Month, Scope, SiteName, Snapshot, Scenario } from "@/data/types";

export const ALL = "All sites" as const;
export const SITE_NAMES = sites.map((s) => s.name);

export function getSnap(site: SiteName, month: Month): Snapshot {
  return snapshots.find((s) => s.site === site && s.month === month)!;
}

export interface Agg { planned: number; actual: number; gap: number; gapPct: number; hires: number; leavers: number }
export function aggregate(month: Month, scope: Scope): Agg {
  const rows = snapshots.filter((s) => s.month === month && (scope === ALL || s.site === scope));
  const planned = rows.reduce((a, r) => a + r.planned, 0);
  const actual = rows.reduce((a, r) => a + r.actual, 0);
  const gap = actual - planned;
  return { planned, actual, gap, gapPct: planned ? gap / planned : 0, hires: rows.reduce((a, r) => a + r.hires, 0), leavers: rows.reduce((a, r) => a + r.leavers, 0) };
}

export type Trend = "rising" | "not_rising" | "insufficient";
export function leaverSeries(scope: Scope, upTo: Month) {
  const idx = months.indexOf(upTo);
  return months.slice(0, idx + 1).map((m) => aggregate(m, scope).leavers);
}
export function leaverTrend(scope: Scope, month: Month): Trend {
  const s = leaverSeries(scope, month);
  if (s.length < 3) return "insufficient";
  const [a, b, c] = s.slice(-3);
  return a < b && b < c ? "rising" : "not_rising";
}
export function trendValues(scope: Scope, month: Month) {
  return leaverSeries(scope, month).slice(-3).join(" -> ");
}
export const isBelowPlan = (s: { actual: number; planned: number }) => s.actual < s.planned;

export function reconciliation(site: SiteName, month: Month) {
  const i = months.indexOf(month);
  if (i < 1) return null;
  const prev = getSnap(site, months[i - 1]);
  const cur = getSnap(site, month);
  const calc = prev.actual + cur.hires - cur.leavers;
  return { prev: prev.actual, hires: cur.hires, leavers: cur.leavers, calc, actual: cur.actual, diff: cur.actual - calc };
}

export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

export interface ProjectionInput { openingActual: number; monthlyHires: number; monthlyLeavers: number; horizonMonths: number; threshold: number; openingMonth?: string }
export function project(inp: ProjectionInput) {
  const start = inp.openingMonth ?? "2026-10";
  const points: { month: string; closing: number; net: number; below: boolean }[] = [];
  let cur = inp.openingActual;
  for (let i = 1; i <= inp.horizonMonths; i++) {
    cur = cur + inp.monthlyHires - inp.monthlyLeavers;
    points.push({ month: addMonths(start, i), closing: cur, net: inp.monthlyHires - inp.monthlyLeavers, below: cur < inp.threshold });
  }
  const first = points.find((p) => p.below)?.month ?? null;
  return { points, firstMonthBelowThreshold: first };
}

export function scenarioForecast(s: Scenario) {
  const p = project(s);
  return {
    name: s.name, site: s.site, openingActual: s.openingActual, openingMonth: s.openingMonth,
    monthlyHires: s.monthlyHires, monthlyLeavers: s.monthlyLeavers, horizonMonths: s.horizonMonths, threshold: s.threshold,
    projections: p.points.map((x) => ({ month: x.month, closingHeadcount: x.closing })),
    firstMonthBelowThreshold: p.firstMonthBelowThreshold,
  };
}

export function snapshotsInScope(scope: Scope, upTo: Month) {
  const idx = months.indexOf(upTo);
  return snapshots
    .filter((s) => (scope === ALL || s.site === scope) && months.indexOf(s.month) <= idx)
    .map((s) => ({ site: s.site, month: s.month, plannedHeadcount: s.planned, actualHeadcount: s.actual, hires: s.hires, leavers: s.leavers }));
}

export function siteCode(scope: Scope) {
  return scope === ALL ? "ALL" : sites.find((s) => s.name === scope)!.code;
}
