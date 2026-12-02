import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { TODAY } from '@/data/seed';
import type { Asset } from './types';

export const TODAY_DATE = parseISO(TODAY);

/** Days past the next-service due date as of TODAY (0 when not overdue). */
export function daysOverdue(asset: Pick<Asset, 'nextServiceDue'>): number {
  return Math.max(0, differenceInCalendarDays(TODAY_DATE, parseISO(asset.nextServiceDue)));
}

/** Overdue = next service due date is before TODAY. Bookings never change this. */
export function isOverdue(asset: Pick<Asset, 'nextServiceDue'>): boolean {
  return asset.nextServiceDue < TODAY;
}

/** Days until due (negative when overdue). */
export function daysUntilDue(asset: Pick<Asset, 'nextServiceDue'>): number {
  return differenceInCalendarDays(parseISO(asset.nextServiceDue), TODAY_DATE);
}

/** Not overdue and due on or before TODAY + horizonDays. */
export function isDueWithin(asset: Pick<Asset, 'nextServiceDue'>, horizonDays: number): boolean {
  if (isOverdue(asset)) return false;
  return asset.nextServiceDue <= format(addDays(TODAY_DATE, horizonDays), 'yyyy-MM-dd');
}

/** Difference in days between a booking slot and the asset's due date (positive = after due). */
export function bookingVsDueDays(slotStart: string, nextServiceDue: string): number {
  return differenceInCalendarDays(parseISO(slotStart), parseISO(nextServiceDue));
}

/**
 * App clock: TODAY's date combined with the device's current time of day, so
 * every new audit entry is dated 27 Nov 2026. Always later than `after`
 * (the previous audit timestamp) to keep the trail strictly ordered.
 */
export function appNow(after?: string): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  let candidate = `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  if (after && candidate <= after) {
    const next = new Date(parseISO(after).getTime() + 1000);
    candidate = format(next, "yyyy-MM-dd'T'HH:mm:ss");
  }
  return candidate;
}
