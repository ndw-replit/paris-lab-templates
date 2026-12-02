import { TODAY } from '@/data/seed';

const pad = (n: number) => String(n).padStart(2, '0');

/** Current timestamp on the app's TODAY, with the real time of day. */
export function nowStamp(): string {
  const d = new Date();
  return `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function parseStamp(s: string): Date {
  return new Date(s.length === 10 ? `${s}T00:00:00` : s);
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
