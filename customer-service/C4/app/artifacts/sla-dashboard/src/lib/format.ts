import type { Lang } from '@/types';

const loc = (l: Lang) => (l === 'fr' ? 'fr-FR' : 'en-GB');

export function num(n: number, lang: Lang, maxDigits = 1) {
  return new Intl.NumberFormat(loc(lang), { maximumFractionDigits: maxDigits }).format(n);
}
export function hours(n: number, lang: Lang, signed = false) {
  const s = num(Math.abs(n), lang, 1);
  const sign = signed ? (n > 0 ? '+' : n < 0 ? '−' : '') : n < 0 ? '−' : '';
  return `${sign}${s}\u00a0h`;
}
export function pct(n: number, lang: Lang, signed = false) {
  const s = num(Math.abs(n), lang, 2);
  const sign = signed ? (n > 0 ? '+' : n < 0 ? '−' : '') : n < 0 ? '−' : '';
  return lang === 'fr' ? `${sign}${s}\u00a0%` : `${sign}${s}%`;
}
export function dateTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}
export function shortDateTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}
export function time(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
export const initials = (name: string) =>
  name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
