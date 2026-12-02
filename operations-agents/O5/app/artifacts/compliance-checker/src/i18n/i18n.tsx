import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand, storageKey, type Language } from '@/config/brand';
import { en, fr, type TKey } from '@/i18n/translations';
import { parseDate, parseTs } from '@/lib/dates';

type Vars = Record<string, string | number>;
interface I18n {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: TKey, vars?: Vars) => string;
  tk: (key: string, vars?: Vars) => string;
  locale: string;
  fmtDate: (iso: string | null | undefined) => string;
  fmtDateLong: (iso: string) => string;
  fmtDateTime: (ts: string) => string;
  fmtTime: (ts: string) => string;
  fmtNum: (n: number) => string;
  fmtEur: (n: number) => string;
}
const Ctx = createContext<I18n | null>(null);
const DICTS: Record<Language, Record<TKey, string>> = { en, fr };

function interp(s: string, vars?: Vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : '{' + k + '}'));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const v = localStorage.getItem(storageKey('lang'));
    return v === 'en' || v === 'fr' ? v : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Language) => {
    localStorage.setItem(storageKey('lang'), l);
    setLangState(l);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const dict = DICTS[lang];
    const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const dShort = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
    const dLong = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const dt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const tm = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
    const num = new Intl.NumberFormat(locale);
    const eur = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    const t = (key: TKey, vars?: Vars) => interp(dict[key] ?? key, vars);
    return {
      lang,
      setLang,
      t,
      tk: (key: string, vars?: Vars) => interp((dict as Record<string, string>)[key] ?? key, vars),
      locale,
      fmtDate: (iso) => (iso ? dShort.format(parseDate(iso)) : '—'),
      fmtDateLong: (iso) => dLong.format(parseDate(iso)),
      fmtDateTime: (ts) => dt.format(parseTs(ts)),
      fmtTime: (ts) => tm.format(parseTs(ts)),
      fmtNum: (n) => num.format(n),
      fmtEur: (n) => eur.format(n),
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}
