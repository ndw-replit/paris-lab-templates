/** The app's "today". All new timestamps use this date with the real time of day. */
export const TODAY = "2026-11-27";

export function nowIso(): string {
  const [y, m, d] = TODAY.split("-").map(Number);
  const real = new Date();
  return new Date(y, m - 1, d, real.getHours(), real.getMinutes(), real.getSeconds()).toISOString();
}

export function todayDate(): Date {
  const [y, m, d] = TODAY.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Next N working days after today, as YYYY-MM-DD. */
export function nextWorkingDays(n: number): string[] {
  const out: string[] = [];
  const d = todayDate();
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    const wd = d.getDay();
    if (wd !== 0 && wd !== 6) out.push(ymd(d));
  }
  return out;
}

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
