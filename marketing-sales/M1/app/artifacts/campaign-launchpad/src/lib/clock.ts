// Single "now" helper: the business date is fixed to Friday 27 November 2026,
// the time of day is the real local time.
export const TODAY = { y: 2026, m: 10, d: 27 }; // month is 0-based
export const TODAY_ISO = "2026-11-27";

export function now(): Date {
  const real = new Date();
  return new Date(TODAY.y, TODAY.m, TODAY.d, real.getHours(), real.getMinutes(), real.getSeconds());
}

export function nowISO(): string {
  return now().toISOString();
}

export type WeekCode = "W47" | "W48" | "W49";
export const CURRENT_WEEK: WeekCode = "W48";
export const WEEKS: { code: WeekCode; start: string; end: string }[] = [
  { code: "W47", start: "2026-11-16", end: "2026-11-22" },
  { code: "W48", start: "2026-11-23", end: "2026-11-29" },
  { code: "W49", start: "2026-11-30", end: "2026-12-06" },
];

export function daysUntil(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(TODAY.y, TODAY.m, TODAY.d);
  return Math.round((target - today) / 86400000);
}

export function localDate(y: number, m: number, d: number, hh = 9, mm = 0): string {
  return new Date(y, m - 1, d, hh, mm).toISOString();
}
