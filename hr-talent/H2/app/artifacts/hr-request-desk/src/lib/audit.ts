import { APP_TODAY } from "@/data/seed";
import type { AuditEntry, PersonId } from "@/lib/types";
import { roleOf } from "@/lib/permissions";

/** 27 Nov 2026 combined with the real current time of day. */
export function appNow(): Date {
  const r = new Date();
  return new Date(APP_TODAY.year, APP_TODAY.monthIndex, APP_TODAY.day, r.getHours(), r.getMinutes(), r.getSeconds(), r.getMilliseconds());
}

export const nowIso = () => appNow().toISOString();

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 6)}`;
}

export function makeEntry(personId: PersonId, e: Omit<AuditEntry, "id" | "at" | "personId" | "roleId">): AuditEntry {
  return { id: uid("a"), at: nowIso(), personId, roleId: roleOf(personId), ...e };
}

export function localDateKey(iso: string): string {
  const d = new Date(iso);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
