import { brand } from '@/config/brand';
import type { Lang } from '@/lib/types';

export const localeOf = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

export function parseStamp(s: string): Date {
  return new Date(s.length === 10 ? `${s}T00:00:00` : s);
}

/** Business today combined with the current local time of day. */
export function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${brand.today}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const fmtDate = (s: string, lang: Lang) =>
  parseStamp(s).toLocaleDateString(localeOf(lang), { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtDateTime = (s: string, lang: Lang) =>
  parseStamp(s).toLocaleString(localeOf(lang), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const fmtTime = (s: string, lang: Lang) =>
  parseStamp(s).toLocaleTimeString(localeOf(lang), { hour: '2-digit', minute: '2-digit' });

export const fmtLongDate = (s: string, lang: Lang) =>
  parseStamp(s).toLocaleDateString(localeOf(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const fmtMonthYear = (s: string, lang: Lang) =>
  parseStamp(s).toLocaleDateString(localeOf(lang), { month: 'long', year: 'numeric' });

export function fmtNumber(n: number, lang: Lang) {
  return n.toLocaleString(localeOf(lang));
}
