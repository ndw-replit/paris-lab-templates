import { TODAY, type Obligation } from '@/data/seed';
import { addDays } from '@/lib/format';

export const scheduleDate = (o: Obligation): string | null => o.dueDate ?? o.nextOccurrence ?? null;

export const isReminderOverdue = (o: Obligation): boolean =>
  !!o.reminderDate && o.reminderDate < TODAY && o.execution !== 'done';

export const defaultReminder = (date: string | null | undefined): string | null => (date ? addDays(date, -14) : null);

export function sortByDate(a: Obligation, b: Obligation) {
  const da = scheduleDate(a) ?? '9999';
  const db = scheduleDate(b) ?? '9999';
  return da.localeCompare(db) || a.clauseRef.localeCompare(b.clauseRef, undefined, { numeric: true });
}
