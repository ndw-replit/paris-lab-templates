import type { Lang } from '@/i18n/translations';
import { TODAY } from '@/data/seed';

const MONTHS: Record<Lang, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
};

const NBSP = '\u00a0';

/** Date-only maths in UTC, on YYYY-MM-DD strings. */
export function toUtc(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / 86400000);
}

export function addDays(iso: string, n: number): string {
  return new Date(toUtc(iso) + n * 86400000).toISOString().slice(0, 10);
}

export function isoWeek(iso: string): number {
  const d = new Date(toUtc(iso));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
}

/** App clock: the fixed date TODAY with the current time of day. */
export function nowStamp(): string {
  const n = new Date();
  const p = (x: number) => String(x).padStart(2, '0');
  return `${TODAY}T${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
}

export function fmtDate(iso: string | undefined, lang: Lang): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[lang][m - 1]} ${y}`;
}

export function fmtDateShort(iso: string, lang: Lang): string {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[lang][m - 1]}`;
}

export function fmtDateTime(ts: string, lang: Lang): string {
  return `${fmtDate(ts, lang)}${lang === 'fr' ? ', ' : ', '}${ts.slice(11, 16)}`;
}

export function fmtMonth(ym: string, lang: Lang): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[lang][m - 1]} ${y}`;
}

export function fmtMoney(n: number, lang: Lang): string {
  if (lang === 'fr') {
    return n.toLocaleString('fr-FR').replace(/[\u202f\u00a0\s]/g, NBSP) + NBSP + '€';
  }
  return '€' + n.toLocaleString('en-GB');
}

export function fmtMoneyCompact(n: number, lang: Lang): string {
  let num: string;
  let unit: string;
  if (n >= 1_000_000) {
    num = (n / 1_000_000).toFixed(2);
    unit = lang === 'fr' ? 'M€' : 'M';
  } else if (n >= 1_000) {
    num = String(Math.round(n / 1000));
    unit = lang === 'fr' ? 'k€' : 'K';
  } else {
    return fmtMoney(n, lang);
  }
  if (lang === 'fr') return `${num.replace('.', ',')}${NBSP}${unit}`;
  return `€${num}${unit}`;
}

export function fmtPct(v: number, lang: Lang): string {
  const s = (v * 100).toFixed(1);
  return lang === 'fr' ? `${s.replace('.', ',')}${NBSP}%` : `${s}%`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
