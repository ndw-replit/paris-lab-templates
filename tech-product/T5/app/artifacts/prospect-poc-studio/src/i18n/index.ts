import { format } from 'date-fns';
import { enGB, fr } from 'date-fns/locale';
import { useMemo } from 'react';
import { now, parseDay, parseStamp } from '@/lib/clock';
import { useAppState } from '@/store/store';
import type { ConfigVersion, Configuration, Lang, TourStep } from '@/data/types';
import { translations, type TKey } from './translations';

export type Params = Record<string, string | number>;

export function translate(lang: Lang, key: TKey, params?: Params): string {
  let s: string = translations[lang][key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function makeI18n(lang: Lang) {
  const locale = lang === 'fr' ? fr : enGB;
  const t = (key: TKey, params?: Params) => translate(lang, key, params);
  const fmtDate = (iso: string) => (iso ? format(parseDay(iso), 'd MMM yyyy', { locale }) : '');
  const fmtDateTime = (iso: string) => (iso ? format(parseStamp(iso), 'd MMM yyyy HH:mm', { locale }) : '');
  const fmtShortDate = (iso: string) => format(parseDay(iso), 'd MMM', { locale });
  const fmtMonth = (d: Date) => format(d, 'LLLL yyyy', { locale });
  const fmtWeekday = (d: Date, pattern = 'EEE') => format(d, pattern, { locale });
  const fmtNumber = (n: number, digits = 0) =>
    new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(n);
  const fmtRelative = (iso: string) => {
    const diff = (now().getTime() - parseStamp(iso).getTime()) / 60000;
    if (diff < 1) return t('time.justNow');
    if (diff < 60) return t('time.minutesAgo', { n: Math.floor(diff) });
    if (diff < 60 * 24) return t('time.hoursAgo', { n: Math.floor(diff / 60) });
    if (diff < 60 * 24 * 7) return t('time.daysAgo', { n: Math.floor(diff / 1440) });
    return fmtDate(iso);
  };
  const configTitle = (c: Configuration) => c.title ?? (c.titleKey ? t(c.titleKey) : '');
  const stepTitle = (s: TourStep) => s.title ?? (s.titleKey ? t(s.titleKey) : '');
  const stepCallout = (s: TourStep) => s.callout ?? (s.calloutKey ? t(s.calloutKey) : '');
  const versionName = (v: ConfigVersion) => v.name ?? (v.nameKey ? t(v.nameKey) : '');
  const versionLabel = (v: ConfigVersion) => `v${v.number} · ${versionName(v)}`;
  return {
    lang,
    locale,
    t,
    fmtDate,
    fmtDateTime,
    fmtShortDate,
    fmtMonth,
    fmtWeekday,
    fmtNumber,
    fmtRelative,
    configTitle,
    stepTitle,
    stepCallout,
    versionName,
    versionLabel,
  };
}

export type I18n = ReturnType<typeof makeI18n>;

export function useI18n(): I18n {
  const { language } = useAppState();
  return useMemo(() => makeI18n(language), [language]);
}

export type { TKey };
