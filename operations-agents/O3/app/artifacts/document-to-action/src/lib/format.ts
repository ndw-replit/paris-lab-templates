import type { Lang } from '@/config/brand';
import { TODAY } from '@/data/seed';

const locale = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

export function parseD(iso: string): Date {
  return new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, n: number): string {
  const d = parseD(iso.slice(0, 10));
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseD(b.slice(0, 10)).getTime() - parseD(a.slice(0, 10)).getTime()) / 86400000);
}

export const daysFromToday = (iso: string) => daysBetween(TODAY, iso);

export function fmtDate(iso: string | null | undefined, lang: Lang, monthOnly = false): string {
  if (!iso) return '';
  const d = parseD(iso.slice(0, 10));
  if (monthOnly) return new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric' }).format(d);
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function fmtShort(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short' }).format(parseD(iso.slice(0, 10)));
}

export function fmtMonth(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale(lang), { month: 'long', year: 'numeric' }).format(parseD(iso.slice(0, 10)));
}

export function fmtDateTime(ts: string, lang: Lang): string {
  const d = parseD(ts);
  const date = new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  const time = new Intl.DateTimeFormat(locale(lang), { hour: '2-digit', minute: '2-digit' }).format(d);
  return `${date}, ${time}`;
}

export function fmtMoney(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
}

export function fmtNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(locale(lang)).format(n);
}

/** TODAY's date with the real current time of day. */
export function nowStamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${TODAY}T${hh}:${mm}:${ss}`;
}
