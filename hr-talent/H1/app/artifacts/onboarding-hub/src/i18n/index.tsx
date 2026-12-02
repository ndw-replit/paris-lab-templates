import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { enGB, fr as frLocale } from "date-fns/locale";
import { brand } from "@/config/brand";
import type { Lang } from "@/state/types";
import { translations, VALUE_LABELS_FR, type TKey } from "./translations";

const LANG_KEY = "kestrel-onboarding-hub:lang";
type Params = Record<string, string | number>;
type DateStyle = "short" | "long" | "day" | "dayShort" | "month" | "time" | "datetime";

interface I18nValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey, params?: Params) => string;
  fmt: (iso: string | null | undefined, style?: DateStyle) => string;
  /** Display label for an HR data value (job title, course) in the current language. */
  tv: (value: string) => string;
}
const Ctx = createContext<I18nValue | null>(null);

const PATTERNS: Record<DateStyle, string> = {
  short: "d MMM yyyy", long: "EEEE d MMMM yyyy", day: "EEE d MMM", dayShort: "EEE d",
  month: "MMMM yyyy", time: "HH:mm", datetime: "d MMM yyyy, HH:mm",
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const s = typeof localStorage !== "undefined" ? localStorage.getItem(LANG_KEY) : null;
    return s === "en" || s === "fr" ? s : brand.defaultLanguage;
  });
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(LANG_KEY, l);
    document.documentElement.lang = l;
    setLangState(l);
  }, []);
  const value = useMemo<I18nValue>(() => {
    const dict = translations[lang];
    const locale = lang === "fr" ? frLocale : enGB;
    return {
      lang, setLang,
      t: (key, params) => {
        const s = dict[key] ?? key;
        return params ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`)) : s;
      },
      fmt: (iso, style = "short") => (iso ? format(parseISO(iso), PATTERNS[style], { locale }) : ""),
      tv: (v) => (lang === "fr" ? VALUE_LABELS_FR[v] ?? v : v),
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useT must be used inside I18nProvider");
  return v;
}
export type { TKey };
