import { TODAY } from '@/data/seed';
import type { Lang } from '@/data/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** App clock: date is fixed to TODAY, time of day is real. */
export function nowIso(): string {
  const d = new Date();
  return `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const loc = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');
const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);

export function fmtDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  return parse(iso).toLocaleDateString(loc(lang), { day: '2-digit', month: 'short', year: 'numeric' });
}
export function fmtShortDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  return parse(iso).toLocaleDateString(loc(lang), { day: '2-digit', month: 'short' });
}
export function fmtTime(iso: string, lang: Lang): string {
  return parse(iso).toLocaleTimeString(loc(lang), { hour: '2-digit', minute: '2-digit' });
}
export function fmtDateTime(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return '—';
  return `${fmtShortDate(iso, lang)} · ${fmtTime(iso, lang)}`;
}
export function fmtMonth(ym: string, lang: Lang): string {
  return new Date(`${ym}-15T12:00:00`).toLocaleDateString(loc(lang), { month: 'short', year: 'numeric' });
}
export function fmtNum(n: number, lang: Lang): string {
  return new Intl.NumberFormat(loc(lang)).format(n);
}
