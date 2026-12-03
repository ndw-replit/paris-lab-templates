import type { Dict, Lang } from "@/i18n/translations";

const loc = (l: Lang) => (l === "fr" ? "fr-FR" : "en-GB");
export const fmtNum = (n: number, l: Lang) => new Intl.NumberFormat(loc(l)).format(n);
export const fmtSigned = (n: number, l: Lang) => (n > 0 ? "+" : n < 0 ? "-" : "") + fmtNum(Math.abs(n), l);
export const fmtPct = (r: number, l: Lang, signed = true) => {
  const v = new Intl.NumberFormat(loc(l), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(r * 100));
  const sign = signed ? (r > 0 ? "+" : r < 0 ? "-" : "") : "";
  return l === "fr" ? `${sign}${v}\u202f%` : `${sign}${v}%`;
};
export const parseLocal = (iso: string) => new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
export function fmtDate(iso: string, t: Dict) {
  const d = parseLocal(iso);
  return `${d.getDate()} ${t.months.short[d.getMonth()]} ${d.getFullYear()}`;
}
export function fmtTime(iso: string) {
  const d = parseLocal(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
export const fmtDateTime = (iso: string, t: Dict) => `${fmtDate(iso, t)}, ${fmtTime(iso)}`;
export function fmtMonth(ym: string, t: Dict, long = false) {
  const [y, m] = ym.split("-").map(Number);
  return `${(long ? t.months.long : t.months.short)[m - 1]} ${y}`;
}
export function nowIso() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `2026-12-03T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
export const scopeLabel = (scope: string, t: Dict) => (scope === "all" ? t.scope.all : t.locations[scope as keyof Dict["locations"]] ?? scope);
export const emailOf = (name: string, domain: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(" ").join(".") + "@" + domain;
