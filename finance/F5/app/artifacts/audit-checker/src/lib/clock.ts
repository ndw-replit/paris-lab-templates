import { brand } from "@/config/brand";

/**
 * Workspace clock. The workspace "today" is fixed by brand.today (Friday 27 November 2026);
 * new actions are stamped with that date and the current local time of day.
 *
 * The clock never runs backwards relative to recorded history: if the real time of day is
 * earlier than the latest audit entry (e.g. a morning session after the seeded 10:06 entries),
 * new actions are stamped one minute after the latest entry so the append-only trail stays in order.
 */
let floorMs = 0;

/** Called by the workspace store with the timestamp of the latest recorded event. */
export function advanceClockFloor(iso: string | undefined): void {
  if (!iso) return;
  const t = Date.parse(iso);
  if (!Number.isNaN(t) && t > floorMs) floorMs = t;
}

export function now(): Date {
  const real = new Date();
  const [y, m, d] = brand.today.split("-").map(Number);
  const base = new Date(y, m - 1, d, real.getHours(), real.getMinutes(), real.getSeconds(), real.getMilliseconds());
  return base.getTime() > floorMs ? base : new Date(floorMs + 60_000);
}

export function nowIso(): string {
  return now().toISOString();
}
