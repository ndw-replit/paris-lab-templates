import { format, parseISO } from 'date-fns';
import { enGB, fr as frLocale } from 'date-fns/locale';
import { brand } from '@/config/brand';
import type { Lang } from '@/lib/types';
import { dictionaries, type Dict } from './translations';

const brandParams: Record<string, string> = {
  company: brand.companyName,
  product: brand.pilotProductName,
  app: brand.appName,
};

export function interpolate(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => {
    if (k in params) return String(params[k]);
    if (k in brandParams) return brandParams[k];
    return m;
  });
}

function brandDeep<T>(v: T): T {
  if (typeof v === 'string') {
    return v.replace(/\{(company|product|app)\}/g, (_, k: string) => brandParams[k]) as T;
  }
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) out[k] = brandDeep(x);
    return out as T;
  }
  return v;
}

const branded: Record<Lang, Dict> = {
  en: brandDeep(dictionaries.en),
  fr: brandDeep(dictionaries.fr),
};

export const getDict = (lang: Lang): Dict => branded[lang];

export const locales = { en: enGB, fr: frLocale } as const;

export type DateKind = 'date' | 'dateTime' | 'time' | 'short' | 'day' | 'weekday';
const patterns: Record<Lang, Record<DateKind, string>> = {
  en: { date: 'd MMM yyyy', dateTime: 'd MMM yyyy, HH:mm', time: 'HH:mm', short: 'd MMM', day: 'EEE d MMM', weekday: 'EEEE d MMMM' },
  fr: { date: 'd MMM yyyy', dateTime: "d MMM yyyy, HH'h'mm", time: "HH'h'mm", short: 'd MMM', day: 'EEE d MMM', weekday: 'EEEE d MMMM' },
};

export function formatDate(lang: Lang, iso: string, kind: DateKind = 'date'): string {
  try {
    const d = iso.length === 10 ? parseISO(iso + 'T00:00:00') : parseISO(iso);
    return format(d, patterns[lang][kind], { locale: locales[lang] });
  } catch {
    return iso;
  }
}
