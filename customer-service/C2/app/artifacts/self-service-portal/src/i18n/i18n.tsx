import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { dictionaries, type Dict, type Lang } from './translations';
import type { Change, VisitWindow } from '@/store/types';

const LANG_KEY = `${brand.shortName.toLowerCase()}-ssp-lang`;

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dict;
  locale: string;
  n: (v: number, digits?: number) => string;
  pct: (v: number, digits?: number) => string;
  date: (iso: string) => string;
  dateTime: (iso: string) => string;
  month: (key: string) => string;
  window: (w: VisitWindow) => string;
  value: (c: Change, side: 'before' | 'after') => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const s = localStorage.getItem(LANG_KEY);
    return s === 'en' || s === 'fr' ? s : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(LANG_KEY, l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const t = dictionaries[lang];
    const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const numLocale = lang === 'fr' ? 'fr-FR' : 'en-US';
    const n = (v: number, digits = 0) =>
      new Intl.NumberFormat(numLocale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    const pct = (v: number, digits = 0) =>
      new Intl.NumberFormat(numLocale, { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    const parse = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
    const date = (iso: string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(parse(iso));
    const dateTime = (iso: string) =>
      new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(parse(iso));
    const month = (key: string) =>
      new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(`${key}-15T12:00:00`));
    const win = (w: VisitWindow) =>
      `${new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(parse(w.date))} · ${w.start}–${w.end}`;
    const translateValue = (c: Change, side: 'before' | 'after') => {
      const v = c[side];
      if (v === null || v === undefined || v === '') return '—';
      const maps: Record<string, Record<string, string>> = {
        status: t.status,
        role: t.roles,
        topic: t.topics,
        reason: t.reasons,
        integration_status: t.integrationStatus,
      };
      const m = maps[c.field];
      if (m && v in m) return m[v];
      if (c.field === 'adoption') return pct(Number(v) / 100);
      if (c.field === 'records' || c.field === 'calls_freed' || c.field === 'hours_freed') return n(Number(v));
      if (c.field === 'last_sync') return dateTime(v);
      if (c.field === 'month') return month(v);
      return v;
    };
    return { lang, setLang, t, locale, n, pct, date, dateTime, month, window: win, value: translateValue };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n outside provider');
  return c;
}

export { fmt } from './translations';
