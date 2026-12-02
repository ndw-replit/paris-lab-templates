/**
 * The workspace runs on a fixed business date: Friday 27 November 2026.
 * New actions are stamped with that date and the real current time of day,
 * so audit entries stay in order during a live session.
 */
export const BUSINESS_DATE = '2026-11-27';

export function nowIso(): string {
  const real = new Date();
  const [y, m, d] = BUSINESS_DATE.split('-').map(Number);
  const stamped = new Date(
    y,
    m - 1,
    d,
    real.getHours(),
    real.getMinutes(),
    real.getSeconds(),
    real.getMilliseconds(),
  );
  return stamped.toISOString();
}

export function businessToday(): Date {
  const [y, m, d] = BUSINESS_DATE.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Newest-first comparator for ISO timestamps that may carry different UTC offsets. */
export function byNewest(a: string, b: string): number {
  return Date.parse(b) - Date.parse(a);
}
