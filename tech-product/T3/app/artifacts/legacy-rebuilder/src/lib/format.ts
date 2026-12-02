import type { Lang } from '@/config/brand';

export const locale = (l: Lang) => (l === 'fr' ? 'fr-FR' : 'en-GB');

export function fmtEur(n: number, l: Lang, dp?: number) {
  const whole = Number.isInteger(Math.round(n * 100) / 100);
  return new Intl.NumberFormat(locale(l), {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: dp ?? (whole ? 0 : 2), maximumFractionDigits: dp ?? 2,
  }).format(n);
}
export function fmtSignedEur(n: number, l: Lang) {
  return (n > 0 ? '+' : '') + fmtEur(n, l);
}
export function fmtNum(n: number, l: Lang, dp = 0) {
  return new Intl.NumberFormat(locale(l), { minimumFractionDigits: dp, maximumFractionDigits: Math.max(dp, 2) }).format(n);
}
export function fmtPct(n: number, l: Lang) {
  const v = new Intl.NumberFormat(locale(l), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  return (n > 0 ? '+' : '') + v + (l === 'fr' ? '\u00a0%' : '%');
}
function parts(s: string) {
  const [d, t] = s.split('T');
  const [y, m, dd] = d.split('-').map(Number);
  const [hh, mm, ss] = (t ?? '00:00:00').split(':').map(Number);
  return new Date(y, (m || 1) - 1, dd || 1, hh || 0, mm || 0, ss || 0);
}
export function fmtDate(s: string, l: Lang) {
  return new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'short', year: 'numeric' }).format(parts(s));
}
export function fmtLongDate(s: string, l: Lang) {
  return new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'long', year: 'numeric' }).format(parts(s));
}
export function fmtDateTime(s: string, l: Lang) {
  return new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(parts(s));
}
export function fmtPeriod(p: string, l: Lang) {
  const s = new Intl.DateTimeFormat(locale(l), { month: 'long', year: 'numeric' }).format(parts(`${p}-01`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** today's date (from seed) with the real current Europe/Paris time of day */
export function nowStamp(today: string, tz = 'Europe/Paris') {
  const t = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
  return `${today}T${t.replace(/^24/, '00')}`;
}
