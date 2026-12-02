import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { brand, storageKey } from "@/config/brand";
import { en, fr, type TKey } from "@/i18n/translations";
import type { Lang } from "@/lib/types";

type Vars = Record<string, string | number>;

interface I18n {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Vars) => string;
  fmtDate: (d: Date | string, opts?: Intl.DateTimeFormatOptions) => string;
  fmtDateTime: (d: Date | string) => string;
  fmtTime: (d: Date | string) => string;
  fmtNumber: (n: number) => string;
  fmtEur: (n: number) => string;
}

const Ctx = createContext<I18n | null>(null);
const LANG_KEY = storageKey("lang");

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const s = localStorage.getItem(LANG_KEY);
    return s === "en" || s === "fr" ? s : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => setLangState(l), []);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    document.title = `${(lang === "fr" ? fr : en)["app.name"]} · ${brand.companyName}`;
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const dict = lang === "fr" ? fr : en;
    const locale = lang === "fr" ? "fr-FR" : "en-GB";
    const toDate = (d: Date | string) => (typeof d === "string" ? new Date(d) : d);
    return {
      lang, locale, setLang,
      t: (key, vars) => {
        let s = dict[key] ?? en[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
        return s;
      },
      fmtDate: (d, opts) => new Intl.DateTimeFormat(locale, opts ?? { day: "numeric", month: "short", year: "numeric" }).format(toDate(d)),
      fmtDateTime: (d) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(toDate(d)),
      fmtTime: (d) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(toDate(d)),
      fmtNumber: (n) => new Intl.NumberFormat(locale).format(n),
      fmtEur: (n) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", currencyDisplay: "code", maximumFractionDigits: 0 }).format(n),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useT outside LanguageProvider");
  return v;
}
