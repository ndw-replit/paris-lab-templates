import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { translations, type Lang, type TKey } from "./translations";

const LS_KEY = "kestrel-abb:lang";

type Params = Record<string, string | number>;

interface I18nCtx {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: TKey, params?: Params) => string;
  tx: (key: string, params?: Params) => string;
  fmtMoney: (n: number) => string;
  fmtNumber: (n: number) => string;
  fmtDate: (iso: string, style?: "short" | "long" | "weekday" | "dayMonth" | "full") => string;
  fmtDateTime: (iso: string) => string;
  fmtTime: (iso: string) => string;
}

const Ctx = createContext<I18nCtx | null>(null);

function interpolate(s: string, params?: Params) {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

function parseIso(iso: string): Date {
  // Treat dates as local wall-clock; avoid timezone shifts.
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }
  const [date, time = "00:00:00"] = iso.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm, ss] = time.split(":").map((x) => Number(x) || 0);
  return new Date(y, m - 1, d, hh, mm, ss);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const s = typeof localStorage !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    return s === "fr" || s === "en" ? s : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(LS_KEY, l);
    document.documentElement.lang = l;
  }, []);

  const value = useMemo<I18nCtx>(() => {
    const locale = lang === "fr" ? "fr-FR" : "en-GB";
    const dict = translations[lang] as Record<string, string>;
    const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    const num = new Intl.NumberFormat(locale);
    const styles: Record<string, Intl.DateTimeFormatOptions> = {
      short: { day: "numeric", month: "short", year: "numeric" },
      long: { day: "numeric", month: "long", year: "numeric" },
      weekday: { weekday: "short", day: "numeric", month: "short" },
      dayMonth: { day: "numeric", month: "short" },
      full: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    };
    const tx = (key: string, params?: Params) => interpolate(dict[key] ?? (translations.en as Record<string, string>)[key] ?? key, params);
    return {
      lang,
      locale,
      setLang,
      t: (key: TKey, params?: Params) => tx(key, params),
      tx,
      fmtMoney: (n) => money.format(n),
      fmtNumber: (n) => num.format(n),
      fmtDate: (iso, style = "short") => (iso ? new Intl.DateTimeFormat(locale, styles[style]).format(parseIso(iso)) : ""),
      fmtDateTime: (iso) =>
        new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(parseIso(iso)),
      fmtTime: (iso) => new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(parseIso(iso)),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}

export { parseIso };
