/**
 * The app clock. The calendar date is always TODAY (Friday 27 Nov 2026);
 * only the time of day moves. Never read the real calendar date elsewhere.
 */
import { TODAY } from '@/data/seed';

const loadedAt = Date.now();
const FLOOR_SECONDS = 9 * 3600 + 31 * 60; // 09:31
const MAX_SECONDS = 23 * 3600 + 59 * 60 + 59;
let lastIssued = '';

const pad = (n: number) => String(n).padStart(2, '0');

function fromSeconds(sec: number): string {
  const s = Math.min(sec, MAX_SECONDS);
  return `${TODAY}T${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

function toSeconds(iso: string): number {
  if (!iso.startsWith(TODAY)) return -1;
  const [h, m, s] = iso.slice(11, 19).split(':').map(Number);
  return (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
}

/**
 * ISO timestamp on TODAY using the local time of day. Before 09:31 it is
 * 09:31 plus the time elapsed since page load. Always strictly later than
 * `latestAudit` and than any timestamp previously issued.
 */
export function appNow(latestAudit?: string): string {
  const d = new Date();
  let sec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  if (sec < FLOOR_SECONDS) sec = FLOOR_SECONDS + Math.floor((Date.now() - loadedAt) / 1000);
  for (const ref of [latestAudit, lastIssued]) {
    if (!ref) continue;
    const r = toSeconds(ref);
    if (r >= sec) sec = r + 1;
  }
  const out = fromSeconds(sec);
  lastIssued = out;
  return out;
}

/** Parse the app's local ISO strings (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS) as local time. */
export function parseIso(iso: string): Date {
  const [d, tm = '00:00:00'] = iso.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [h, mi, s] = tm.split(':').map(Number);
  return new Date(y, m - 1, day, h || 0, mi || 0, s || 0);
}
