import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { brand, type Language } from '@/config/brand';
import { parseLocal } from '@/domain/clock';
import { translations, type TranslationKey } from './translations';

const LANG_STORAGE_KEY = 'ap-inbox:language';

export type TParams = Record<string, string | number>;
export type TFunction = (key: TranslationKey, params?: TParams) => string;

export interface Formatters {
  /** €16,240 / 16 240 € */
  money: (value: number) => string;
  /** +12.0% / +12,0 % */
  pct: (value: number, signed?: boolean) => string;
  number: (value: number) => string;
  /** 24 Oct 2026 / 24 oct. 2026 */
  date: (iso: string) => string;
  /** 24 Oct / 24 oct. */
  dateShort: (iso: string) => string;
  /** 27 Nov 2026, 14:05 */
  dateTime: (iso: string) => string;
  time: (iso: string) => string;
}

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TFunction;
  fmt: Formatters;
  locale: string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadLang(): Language {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    if (v === 'en' || v === 'fr') return v;
  } catch {
    /* storage unavailable */
  }
  return brand.defaultLanguage;
}

export function translate(lang: Language, key: TranslationKey, params?: TParams): string {
  const template: string = translations[lang][key] ?? translations.en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`,
  );
}

export function makeFormatters(lang: Language): Formatters {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const moneyFmt = (v: number) =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(v);
  const pctFmt = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const numFmt = new Intl.NumberFormat(locale);
  const dateFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  const dateShortFmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const dateTimeFmt = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const timeFmt = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
  return {
    money: moneyFmt,
    pct: (v, signed = true) => {
      const body = pctFmt.format(v);
      const sign = signed && v > 0 ? '+' : '';
      return lang === 'fr' ? `${sign}${body} %` : `${sign}${body}%`;
    },
    number: (v) => numFmt.format(v),
    date: (iso) => dateFmt.format(parseLocal(iso)),
    dateShort: (iso) => dateShortFmt.format(parseLocal(iso)),
    dateTime: (iso) => dateTimeFmt.format(parseLocal(iso)),
    time: (iso) => timeFmt.format(parseLocal(iso)),
  };
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(loadLang);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = next;
  }, []);

  const value = useMemo<I18nContextValue>(() => {
    document.documentElement.lang = lang;
    return {
      lang,
      setLang,
      t: (key, params) => translate(lang, key, params),
      fmt: makeFormatters(lang),
      locale: lang === 'fr' ? 'fr-FR' : 'en-GB',
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
