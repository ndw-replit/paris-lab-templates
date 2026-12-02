import { CLOSE, PEOPLE, type Task, type TaskStatus } from '@/data/seed';

export type Category = 'done' | 'blocked' | 'late' | 'in_progress' | 'not_started';
export const CATEGORIES: Category[] = ['done', 'in_progress', 'not_started', 'late', 'blocked'];

export const isLate = (t: Task, day = CLOSE.currentDay) => t.status !== 'done' && t.dueDay < day;
export const isBlocked = (t: Task) => t.status === 'blocked';

export function categoryOf(t: Task): Category {
  if (t.status === 'done') return 'done';
  if (t.status === 'blocked') return 'blocked';
  if (isLate(t)) return 'late';
  return t.status;
}

export function stats(tasks: Task[]) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const late = tasks.filter((t) => isLate(t));
  const blocked = tasks.filter(isBlocked);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const dueTodayOpen = tasks.filter((t) => t.dueDay === CLOSE.currentDay && t.status !== 'done');
  return { total, done, pct, late, blocked, dueTodayOpen };
}

export const personName = (id: string) => PEOPLE.find((p) => p.id === id)?.name ?? id;
export const personById = (id: string) => PEOPLE.find((p) => p.id === id);
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const STATUSES: TaskStatus[] = ['not_started', 'in_progress', 'blocked', 'done'];

export function nowStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${CLOSE.today}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function dayDate(day: number): Date {
  const d = CLOSE.days.find((x) => x.day === day);
  return new Date(`${d?.date ?? CLOSE.today}T12:00:00`);
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
