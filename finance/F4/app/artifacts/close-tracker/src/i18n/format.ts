import type { Lang } from '@/i18n/translations';
import { dayDate } from '@/lib/close';

const loc = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

export function fmtDateTime(iso: string, lang: Lang) {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(loc(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}
export function fmtTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
export function fmtDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}
export function fmtDayShort(day: number, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), { weekday: 'short', day: 'numeric', month: 'short' }).format(dayDate(day));
}
export function fmtLong(day: number, lang: Lang) {
  const s = new Intl.DateTimeFormat(loc(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(dayDate(day));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
