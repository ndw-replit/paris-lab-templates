export const TODAY = "2026-11-27";
export const TOMORROW = "2026-11-28";
export const DEADLINE_ISO = "2026-11-27T18:00:00";

/** App "now": Friday 27 November 2026 combined with the real local time of day. */
export function now(): Date {
  const real = new Date();
  return new Date(2026, 10, 27, real.getHours(), real.getMinutes(), real.getSeconds());
}

export function nowIso(): string {
  const d = now();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${TODAY}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function parseLocal(iso: string): Date {
  const [d, t = "00:00:00"] = iso.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi, s = 0] = t.split(":").map(Number);
  return new Date(y, mo - 1, da, h, mi, s);
}

export function toMin(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}
export function fromMin(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function locale(lang: "en" | "fr") {
  return lang === "fr" ? "fr-FR" : "en-GB";
}

export function formatDate(iso: string, lang: "en" | "fr") {
  const d = parseLocal(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return new Intl.DateTimeFormat(locale(lang), { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function formatDateTime(iso: string, lang: "en" | "fr") {
  const d = parseLocal(iso);
  const day = new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short" }).format(d);
  const time = new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit" }).format(d);
  return `${day} ${time}`;
}

export function formatTime(iso: string, lang: "en" | "fr") {
  return new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit" }).format(parseLocal(iso));
}

/** minutes until 18:00 today (negative when past) */
export function minutesToDeadline(deadlineIso = DEADLINE_ISO) {
  return Math.round((parseLocal(deadlineIso).getTime() - now().getTime()) / 60000);
}
