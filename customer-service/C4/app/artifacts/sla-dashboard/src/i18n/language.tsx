import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { translations, type TKey } from '@/i18n/translations';
import type { Lang } from '@/types';

const LANG_KEY = 'kestrel-sla-lang';
type Params = Record<string, string | number>;
export type TFn = (key: TKey, params?: Params) => string;

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TFn;
}

const LanguageContext = createContext<Ctx | null>(null);

export function translate(lang: Lang, key: TKey, params?: Params) {
  let s = translations[lang][key] ?? translations.en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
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
  const t = useCallback<TFn>((key, params) => translate(lang, key, params), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const c = useContext(LanguageContext);
  if (!c) throw new Error('LanguageProvider missing');
  return c;
}
export const useT = () => useLanguage().t;
