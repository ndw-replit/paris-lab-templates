import { useMemo } from 'react';
import { translations, type TKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { toUtc } from '@/lib/domain';

export type Lang = 'en' | 'fr';
export type Params = Record<string, string | number>;

export function makeT(lang: Lang) {
  const dict = translations[lang];
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const nf = new Intl.NumberFormat(locale);
  const t = (key: TKey, params?: Params) => {
    const s = dict[key] ?? translations.en[key] ?? key;
    return params ? s.replace(/\{(\w+)\}/g, (_, k: string) => (k in params ? String(params[k]) : `{${k}}`)) : s;
  };
  const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const dayFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthShortFmt = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  const wdFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const wdLongFmt = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fmtDate = (d: string | null | undefined) => (d ? dateFmt.format(new Date(toUtc(d))) : '—');
  return {
    t,
    lang,
    locale,
    fmtDate,
    fmtDay: (d: string) => dayFmt.format(new Date(toUtc(d))),
    fmtLongDate: (d: string) => wdLongFmt.format(new Date(toUtc(d))),
    fmtWeekday: (d: string) => wdFmt.format(new Date(toUtc(d))),
    fmtMonth: (m: string) => monthFmt.format(new Date(toUtc(`${m}-01`))),
    fmtMonthShort: (m: string) => monthShortFmt.format(new Date(toUtc(`${m}-01`))),
    fmtDateTime: (ts: string | null | undefined) => (ts ? `${fmtDate(ts.slice(0, 10))}, ${ts.slice(11, 16)}` : '—'),
    fmtTime: (ts: string) => ts.slice(11, 16),
    fmtNum: (n: number) => nf.format(n),
    fmtMoney: (n: number) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n),
  };
}

export type Translator = ReturnType<typeof makeT>;

export function useT(): Translator {
  const { state } = useWorkspace();
  return useMemo(() => makeT(state.language), [state.language]);
}
