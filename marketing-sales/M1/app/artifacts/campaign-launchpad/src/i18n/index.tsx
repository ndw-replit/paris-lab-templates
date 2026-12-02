import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { translations, type Lang, type TKey } from "./translations";

const LANG_KEY = "kestrel-launchpad:lang";

type Vars = Record<string, string | number>;

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, vars?: Vars) => string;
  locale: string;
  num: (n: number, maxFrac?: number) => string;
  eur: (n: number) => string;
  eurK: (n: number) => string;
  date: (iso: string) => string;
  dateShort: (iso: string) => string;
  dateTime: (iso: string) => string;
  time: (iso: string) => string;
}

const Ctx = createContext<I18n | null>(null);

function initialLang(): Lang {
  const s = typeof window !== "undefined" ? window.localStorage.getItem(LANG_KEY) : null;
  return s === "fr" || s === "en" ? s : brand.defaultLanguage;
}

// Parse "YYYY-MM-DD" as a local date; full ISO strings as-is.
function toDate(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(iso);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const setLang = useCallback((l: Lang) => {
    window.localStorage.setItem(LANG_KEY, l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);

  const value = useMemo<I18n>(() => {
    const locale = lang === "fr" ? "fr-FR" : "en-GB";
    const dict = translations[lang];
    const t = (key: TKey, vars?: Vars) => {
      let s: string = dict[key] ?? key;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
      return s;
    };
    const num = (n: number, maxFrac = 1) =>
      new Intl.NumberFormat(locale, { maximumFractionDigits: maxFrac }).format(n);
    const eur = (n: number) => (lang === "fr" ? `${num(n, 2)}\u00a0€` : `€${num(n, 2)}`);
    const eurK = (n: number) => {
      const k = num(n / 1000, 1);
      return lang === "fr" ? `${k}\u00a0k€` : `€${k}k`;
    };
    const date = (iso: string) =>
      new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(toDate(iso));
    const dateShort = (iso: string) =>
      new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(toDate(iso));
    const dateTime = (iso: string) =>
      new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(toDate(iso));
    const time = (iso: string) =>
      new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(toDate(iso));
    return { lang, setLang, t, locale, num, eur, eurK, date, dateShort, dateTime, time };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n outside provider");
  return v;
}
