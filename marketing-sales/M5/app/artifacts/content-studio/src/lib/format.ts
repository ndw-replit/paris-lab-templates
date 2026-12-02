import type { Language } from '@/config/brand';
import { parseStamp } from './clock';

const loc = (l: Language) => (l === 'fr' ? 'fr-FR' : 'en-GB');
const minus = (s: string) => s.replace(/^-/, '\u2212');

export const fmtNum = (n: number, l: Language) => minus(new Intl.NumberFormat(loc(l)).format(n));
export const fmtSigned = (n: number, l: Language) => minus(new Intl.NumberFormat(loc(l), { signDisplay: 'exceptZero' }).format(n));
export const fmtPct = (n: number, l: Language, signed = true) =>
  minus(new Intl.NumberFormat(loc(l), { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: signed ? 'exceptZero' : 'auto' }).format(n / 100));
export const fmtDate = (s: string, l: Language) =>
  new Intl.DateTimeFormat(loc(l), { day: 'numeric', month: 'short', year: 'numeric' }).format(parseStamp(s));
export const fmtDateTime = (s: string, l: Language) =>
  `${fmtDate(s, l)}, ${new Intl.DateTimeFormat(loc(l), { hour: '2-digit', minute: '2-digit' }).format(parseStamp(s))}`;
export const fmtTime = (s: string, l: Language) =>
  new Intl.DateTimeFormat(loc(l), { hour: '2-digit', minute: '2-digit' }).format(parseStamp(s));
export const fmtMonth = (d: Date, l: Language) => new Intl.DateTimeFormat(loc(l), { month: 'long', year: 'numeric' }).format(d);
