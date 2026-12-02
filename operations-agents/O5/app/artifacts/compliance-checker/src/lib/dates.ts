import { TODAY } from '@/data/seed';

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function parseTs(ts: string): Date {
  const [date, time = '00:00:00'] = ts.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm, ss] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, ss || 0);
}
const pad = (n: number) => String(n).padStart(2, '0');
export function toIso(d: Date): string {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
export function toTs(d: Date): string {
  return toIso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}
export function addDays(iso: string, n: number): string {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}
/** b - a in whole days */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86400000);
}
export function daysLate(due: string): number {
  return Math.max(0, diffDays(due, TODAY));
}
export function dueIn(due: string): number {
  return diffDays(TODAY, due);
}
/** App clock: TODAY with the real time of day, never earlier than latest. */
export function nowTs(latest?: string): string {
  const n = new Date();
  const ts = TODAY + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes()) + ':' + pad(n.getSeconds());
  if (latest && ts <= latest) {
    const d = parseTs(latest);
    d.setSeconds(d.getSeconds() + 1);
    return toTs(d);
  }
  return ts;
}
