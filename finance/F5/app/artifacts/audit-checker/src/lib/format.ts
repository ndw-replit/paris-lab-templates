import { brand } from "@/config/brand";
import type { Language } from "./types";

const loc = (l: Language) => (l === "fr" ? "fr-FR" : "en-GB");

export function fmtMoney(n: number, l: Language, digits = 2): string {
  return new Intl.NumberFormat(loc(l), { style: "currency", currency: brand.currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** Date-only source values (YYYY-MM-DD): formatted without timezone shift. */
export function fmtDay(d: string, l: Language): string {
  return new Intl.DateTimeFormat(loc(l), { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
}

export function fmtDateTime(iso: string, l: Language): string {
  return new Intl.DateTimeFormat(loc(l), { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: brand.timeZone }).format(new Date(iso));
}

export function fmtTime(iso: string, l: Language): string {
  return new Intl.DateTimeFormat(loc(l), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: brand.timeZone }).format(new Date(iso));
}

/** YYYY-MM-DD of an ISO timestamp in the workspace timezone. */
export function parisDay(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: brand.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function emailFor(name: string): string {
  const clean = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().split(/\s+/);
  return `${clean.join(".")}@${brand.emailDomain}`;
}

export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]): void {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + body], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
