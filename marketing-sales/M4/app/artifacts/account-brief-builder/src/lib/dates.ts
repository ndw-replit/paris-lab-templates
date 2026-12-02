import { TODAY } from "@/data/seed";

const pad = (n: number) => String(n).padStart(2, "0");

export function toUtc(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function fromUtc(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(iso: string, n: number): string {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUtc(a).getTime() - toUtc(b).getTime()) / 86400000);
}

/** Monday of the week containing iso. */
export function weekStart(iso: string): string {
  const d = toUtc(iso);
  const dow = (d.getUTCDay() + 6) % 7;
  return addDays(iso, -dow);
}

/** TODAY's date combined with the current wall-clock time. */
export function nowIso(): string {
  const n = new Date();
  return `${TODAY}T${pad(n.getHours())}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
}

export const briefDueFor = (meetingDate: string) => addDays(meetingDate, -2);
