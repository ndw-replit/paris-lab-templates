/** The cockpit's single notion of "today": the morning after the October close review. */
export const TODAY = '2026-11-27';

const pad = (n: number) => String(n).padStart(2, '0');

/** Timestamp for new actions: today's date with the real current time of day. */
export function nowStamp(): string {
  const d = new Date();
  return `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export const todayDate = () => new Date(`${TODAY}T12:00:00`);

export const isOverdue = (dueDate: string) => dueDate < TODAY;

export function parseStamp(value: string): Date {
  if (/^\d{4}-\d{2}$/.test(value)) return new Date(`${value}-15T12:00:00`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00`);
  return new Date(value);
}
