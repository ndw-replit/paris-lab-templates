import { TODAY } from '@/data/seed';

/**
 * The app's "now": today's date from the seed (Friday 27 November 2026)
 * combined with the real local time of day. Returned as a local ISO string
 * without timezone (yyyy-mm-ddTHH:mm:ss), the format used everywhere in state.
 */
export function nowIso(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${TODAY}T${hh}:${mm}:${ss}`;
}

export function todayIso(): string {
  return TODAY;
}

/** Parses a local ISO date or datetime string into a Date (local time). */
export function parseLocal(iso: string): Date {
  return iso.length <= 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
}
