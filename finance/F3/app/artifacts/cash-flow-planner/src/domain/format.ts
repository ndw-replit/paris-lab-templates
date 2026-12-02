/** Number/date formatting per UI language. Amounts named `k` are EUR thousands. */
import type { Lang } from '@/domain/types';

const locale = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

function num(value: number, lang: Lang, digits: number): string {
  return new Intl.NumberFormat(locale(lang), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/** 1860 -> "€1.86M" (en) / "1,86 M€" (fr) */
export function formatEurM(k: number, lang: Lang, digits = 2): string {
  const v = num(k / 1000, lang, digits);
  return lang === 'fr' ? `${v} M€` : `€${v}M`;
}

/** 160 -> "€160k" (en) / "160 k€" (fr). Use digits=1 to show fractional thousands. */
export function formatEurK(k: number, lang: Lang, digits = 0): string {
  const v = num(k, lang, digits);
  return lang === 'fr' ? `${v} k€` : `€${v}k`;
}

/** Signed thousands for headroom/deltas: "+€930k" / "−€140k" */
export function formatSignedEurK(k: number, lang: Lang, digits = 0): string {
  const rounded = Number(k.toFixed(digits));
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${formatEurK(Math.abs(k), lang, digits)}`;
}

/** Whole euros with cents: 369.2307 -> "€369.23" / "369,23 €" */
export function formatEur(eur: number, lang: Lang, digits = 2): string {
  const v = num(eur, lang, digits);
  return lang === 'fr' ? `${v} €` : `€${v}`;
}

/** Smart money: < 1,000k shows k, otherwise M */
export function formatMoneyAuto(k: number, lang: Lang): string {
  return Math.abs(k) >= 1000 ? formatEurM(k, lang) : formatEurK(k, lang);
}

export function formatPercent(pct: number, lang: Lang, digits = 1): string {
  const v = num(pct, lang, Number.isInteger(pct) ? 0 : digits);
  return lang === 'fr' ? `${v} %` : `${v}%`;
}

/** "2026-11-30" -> "30 Nov 2026" / "30 nov. 2026" */
export function formatDate(iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return new Intl.DateTimeFormat(locale(lang), opts).format(d);
}

/** "30 Nov" / "30 nov." */
export function formatShortDate(iso: string, lang: Lang): string {
  return formatDate(iso, lang, { day: 'numeric', month: 'short' });
}

/** "27 Nov 2026, 14:05" / "27 nov. 2026, 14:05" */
export function formatDateTime(iso: string, lang: Lang): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
}

export function formatInteger(n: number, lang: Lang): string {
  return num(n, lang, 0);
}
