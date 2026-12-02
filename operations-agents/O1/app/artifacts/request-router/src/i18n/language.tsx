import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useWorkspace, type Language } from '@/store/workspace';
import { parseIso } from '@/domain/clock';
import { interpolate, translations, type TKey } from '@/i18n/translations';

export interface Formatters {
  /** 27 Nov */
  date: (iso: string) => string;
  /** Fri 27 Nov */
  dateShort: (iso: string) => string;
  /** Friday 27 November 2026 */
  dateLong: (iso: string) => string;
  /** 09:31 */
  time: (iso: string) => string;
  /** 27 Nov, 09:31 */
  dateTime: (iso: string) => string;
  eur: (n: number) => string;
  num: (n: number) => string;
}

interface I18n {
  lang: Language;
  locale: string;
  setLang: (l: Language) => void;
  /** Translate a key with {param} interpolation. Unknown keys fall back to English, then the key. */
  t: (key: TKey | (string & {}), params?: Record<string, string | number>) => string;
  fmt: Formatters;
}

const LanguageContext = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { state, actions } = useWorkspace();
  const lang = state.language;

  const value = useMemo<I18n>(() => {
    const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const dict = translations[lang] as Record<string, string>;
    const fallback = translations.en as Record<string, string>;
    const df = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o);
    const fDate = df({ day: 'numeric', month: 'short' });
    const fShort = df({ weekday: 'short', day: 'numeric', month: 'short' });
    const fLong = df({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const fTime = df({ hour: '2-digit', minute: '2-digit' });
    const fEur = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const fNum = new Intl.NumberFormat(locale);
    const fmt: Formatters = {
      date: (iso) => fDate.format(parseIso(iso)),
      dateShort: (iso) => fShort.format(parseIso(iso)),
      dateLong: (iso) => fLong.format(parseIso(iso)),
      time: (iso) => fTime.format(parseIso(iso)),
      dateTime: (iso) => `${fDate.format(parseIso(iso))}, ${fTime.format(parseIso(iso))}`,
      eur: (n) => fEur.format(n),
      num: (n) => fNum.format(n),
    };
    return {
      lang,
      locale,
      setLang: actions.setLanguage,
      t: (key, params) => interpolate(dict[key] ?? fallback[key] ?? key, params),
      fmt,
    };
  }, [lang, actions]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}
