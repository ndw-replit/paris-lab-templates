import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { translations, type Lang, type TKey } from '@/i18n/translations';

const LS_KEY = 'kestrel.qpg.lang';

export type TFn = (key: TKey, params?: Record<string, string | number>) => string;

export interface Formatters {
  money: (n: number) => string;
  number: (n: number) => string;
  percent: (n: number) => string;
  date: (s: string) => string;
  dateShort: (s: string) => string;
  dateTime: (s: string) => string;
  time: (s: string) => string;
  years: (n: number) => string;
}

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TFn;
  fmt: Formatters;
}

const Ctx = createContext<I18nCtx | null>(null);

function readLang(): Lang {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v === 'en' || v === 'fr') return v;
  } catch {
    /* ignore */
  }
  return brand.defaultLanguage;
}

export function makeFormatters(lang: Lang, t: TFn): Formatters {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const pct = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const d = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const ds = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const dt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const tm = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  const parse = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00` : s);
  return {
    money: (n) => money.format(Math.round(n)),
    number: (n) => num.format(n),
    percent: (n) => pct.format(n / 100),
    date: (s) => d.format(parse(s)),
    dateShort: (s) => ds.format(parse(s)),
    dateTime: (s) => dt.format(parse(s)),
    time: (s) => tm.format(parse(s)),
    years: (n) => (n === 1 ? t('common.year') : t('common.years', { n })),
  };
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LS_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<I18nCtx>(() => {
    const dict = translations[lang];
    const t: TFn = (key, params) => {
      let s = dict[key] ?? translations.en[key] ?? key;
      if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
      return s;
    };
    return { lang, setLang, t, fmt: makeFormatters(lang, t) };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n outside provider');
  return c;
}

export function useT(): TFn {
  return useI18n().t;
}
