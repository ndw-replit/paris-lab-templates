import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand, storageKey, type Language } from '@/config/brand';
import { translations, type TKey } from '@/i18n/translations';
import { parseStamp } from '@/lib/today';

const LANG_KEY = storageKey('lang');

export type TFn = (key: TKey, params?: Record<string, string | number>) => string;

interface I18nValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: TFn;
  f: Formatters;
}

export interface Formatters {
  num: (n: number, digits?: number) => string;
  k: (n: number) => string;
  signedK: (n: number, digits?: number) => string;
  pct: (n: number, digits?: number) => string;
  plainPct: (n: number, digits?: number) => string;
  date: (iso: string) => string;
  dateTime: (iso: string) => string;
  time: (iso: string) => string;
  month: (m: string) => string;
  monthShort: (m: string) => string;
  monthLong: (m: string) => string;
  weekday: (iso: string) => string;
}

function makeFormatters(lang: Language): Formatters {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const nf = (d: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
  const num = (n: number, d = 0) => nf(d).format(n);
  const sign = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '');
  const pctSuffix = lang === 'fr' ? '\u00a0%' : '%';
  const dFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const tFmt = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const mFmt = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' });
  const msFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
  const mlFmt = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
  const wFmt = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // en-GB abbreviates September as "Sept"; the cockpit uses three-letter months.
  const fix = (s: string) => (lang === 'en' ? s.replace(/\bSept\b/g, 'Sep') : s);
  return {
    num,
    k: (n) => `${num(n)}\u00a0k€`,
    signedK: (n, d = 0) => `${sign(Number(n.toFixed(d)))}${num(Math.abs(n), d)}\u00a0k€`,
    pct: (n, d = 1) => `${sign(Number(n.toFixed(d)))}${num(Math.abs(n), d)}${pctSuffix}`,
    plainPct: (n, d = 0) => `${num(n, d)}${pctSuffix}`,
    date: (iso) => fix(dFmt.format(parseStamp(iso))),
    dateTime: (iso) => `${fix(dFmt.format(parseStamp(iso)))}, ${tFmt.format(parseStamp(iso))}`,
    time: (iso) => tFmt.format(parseStamp(iso)),
    month: (m) => fix(mFmt.format(parseStamp(m))),
    monthShort: (m) => fix(msFmt.format(parseStamp(m))),
    monthLong: (m) => mlFmt.format(parseStamp(m)),
    weekday: (iso) => wFmt.format(parseStamp(iso)),
  };
}

const I18nContext = createContext<I18nValue | null>(null);

function initialLang(): Language {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'en' || v === 'fr') return v;
  } catch {
    /* ignore */
  }
  return brand.defaultLanguage;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((l: Language) => setLangState(l), []);

  const t = useCallback<TFn>(
    (key, params) => {
      let s: string = translations[lang][key] ?? translations.en[key] ?? key;
      if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
      return s;
    },
    [lang],
  );

  const f = useMemo(() => makeFormatters(lang), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, f }), [lang, setLang, t, f]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
