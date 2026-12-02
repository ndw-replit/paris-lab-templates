import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { dictionaries, type Lang } from "./translations";

const KEY = "triage-desk:lang";
type Vars = Record<string, string | number>;
interface I18n {
  lang: Lang; setLang: (l: Lang) => void; t: (key: string, vars?: Vars) => string;
  locale: string; fmtTime: (iso: string) => string; fmtDateTime: (iso: string) => string;
  fmtDate: (iso: string) => string; fmtHours: (h: number) => string;
}
const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const s = localStorage.getItem(KEY);
    return s === "en" || s === "fr" ? s : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);
  const value = useMemo<I18n>(() => {
    const dict = dictionaries[lang] as Record<string, string>;
    const locale = lang === "fr" ? "fr-FR" : "en-GB";
    const tz = "Europe/Paris";
    const t = (key: string, vars?: Vars) => {
      let s = dict[key] ?? (dictionaries.en as Record<string, string>)[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    };
    const tf = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: tz });
    const dtf = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: tz });
    const df = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz });
    const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    return {
      lang, setLang, t, locale,
      fmtTime: (iso) => tf.format(new Date(iso)),
      fmtDateTime: (iso) => dtf.format(new Date(iso)),
      fmtDate: (iso) => df.format(new Date(iso)),
      fmtHours: (h) => `${nf.format(h)} h`,
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}
