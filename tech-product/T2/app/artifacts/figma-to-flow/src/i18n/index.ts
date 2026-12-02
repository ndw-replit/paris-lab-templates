import { useCallback, useMemo } from "react";
import { translations, type TKey } from "./translations";
import { useStore } from "@/store/store";
import { personById } from "@/store/store";
import type { Change, Lang, PersonId } from "@/data/types";
import { nowIso } from "@/lib/clock";

export type { TKey };

export function translate(lang: Lang, key: TKey, params?: Record<string, string | number>): string {
  let s = translations[lang][key] ?? translations.en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function makeFormatters(lang: Lang) {
  const loc = lang === "fr" ? "fr-FR" : "en-GB";
  const t = (key: TKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const date = (iso: string) => new Date(iso.length === 10 ? iso + "T12:00" : iso).toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric" });
  const dayShort = (iso: string) => new Date(iso + "T12:00").toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short" });
  const dateTime = (iso: string) => new Date(iso).toLocaleString(loc, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const time = (iso: string) => new Date(iso).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
  const slot = (key: string) => {
    const [d, h] = key.split(":");
    return `${dayShort(d)} · ${t(h === "am" ? "half.am" : "half.pm")}`;
  };
  const num = (n: number, digits = 0) => n.toLocaleString(loc, { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const rel = (iso: string) => {
    const diff = (new Date(iso).getTime() - new Date(nowIso()).getTime()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });
    const abs = Math.abs(diff);
    if (abs < 60) return t("common.justNow");
    if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
    return rtf.format(Math.round(diff / 86400), "day");
  };
  const value = (c: Pick<Change, "kind">, v: string | null): string => {
    if (v == null || v === "") return "—";
    switch (c.kind) {
      case "severity": return t(`sev.${v}` as TKey);
      case "gapStatus": return t(`gap.${v}` as TKey);
      case "bookingStatus": return t(`bstatus.${v}` as TKey);
      case "checkResult": return t(`result.${v}` as TKey);
      case "packStatus": return t(`pack.${v}` as TKey);
      case "integrationStatus": return t(`int.${v}` as TKey);
      case "outcome": return t(`outcome.${v}` as TKey);
      case "participantStatus": return t(`pstatus.${v}` as TKey);
      case "category": return t(`cat.${v}` as TKey);
      case "person": { const p = personById(v as PersonId); return p ? `${p.name} (${t(`role.${p.role}` as TKey)})` : v; }
      case "slot": return slot(v);
      case "groups": return v.split(",").map((g) => g.trim()).filter(Boolean).map((g) => translations.en[`group.${g}` as TKey] ? t(`group.${g}` as TKey) : g).join(", ") || "—";
      case "datetime": return dateTime(v);
      default: return v;
    }
  };
  const single = (f: string) => {
    const k = `field.${f}` as TKey;
    return translations.en[k] ? t(k) : f;
  };
  /** Field codes are either "status" or compound "task:book:title" / "participant:P1:name" / "result:P1:book:outcome". */
  const fieldLabel = (f: string) => {
    const [scope, ...rest] = f.split(":");
    if (scope === "task" && rest.length === 2) return `${single("task")} ${t(`task.${rest[0]}` as TKey)} · ${single(rest[1])}`;
    if (scope === "participant" && rest.length === 2) return `${single("participant")} ${rest[0]} · ${single(rest[1])}`;
    if (scope === "result" && rest.length === 3) return `${single("result")} ${rest[0]} · ${t(`task.${rest[1]}` as TKey)} · ${single(rest[2])}`;
    return single(f);
  };
  return { t, date, dayShort, dateTime, time, slot, num, rel, value, fieldLabel, loc, lang };
}

export function useI18n() {
  const lang = useStore((s) => s.prefs.lang);
  return useMemo(() => makeFormatters(lang), [lang]);
}

export function useT() {
  const { t } = useI18n();
  return useCallback(t, [t]);
}
