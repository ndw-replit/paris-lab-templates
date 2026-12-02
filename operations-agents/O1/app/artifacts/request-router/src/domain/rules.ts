/**
 * Routing rules (from "Operations / Request approval rules.md"):
 * A site manager must approve any request over EUR 5,000 and any
 * safety-related request. Everything else follows the standard flow:
 * the operations coordinator books it within one working day.
 *
 * Rules are visible in the UI but not editable.
 */
import { RULES, TODAY, type OpsRequest, type Route } from '@/data/seed';

export type RuleId = 'value' | 'safety';

/** Rules triggered by a request's current classification. */
export function triggeredRules(r: Pick<OpsRequest, 'amountEur' | 'safetyRelated'>): RuleId[] {
  const rules: RuleId[] = [];
  if (r.amountEur > RULES.approvalThresholdEur) rules.push('value');
  if (RULES.safetyRequiresApproval && r.safetyRelated) rules.push('safety');
  return rules;
}

/** Route: safety wins over value when both apply; otherwise standard. */
export function computeRoute(r: Pick<OpsRequest, 'amountEur' | 'safetyRelated'>): Route {
  const rules = triggeredRules(r);
  if (rules.includes('safety')) return 'safety';
  if (rules.includes('value')) return 'value';
  return 'standard';
}

export function needsManagerApproval(r: Pick<OpsRequest, 'amountEur' | 'safetyRelated'>): boolean {
  return computeRoute(r) !== 'standard';
}

/** Only standard requests or approved exceptions can be booked. */
export function isBookingEligible(r: OpsRequest): boolean {
  if (r.booking.state === 'booked') return false;
  if (r.sourceStatus !== 'open') return false;
  return computeRoute(r) === 'standard' || r.approval.status === 'approved';
}

/* ---------------------------- Working days ---------------------------- */

function toDate(isoDate: string): Date {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isWorkingDay(d: Date): boolean {
  const wd = d.getDay();
  return wd !== 0 && wd !== 6;
}

/** Add n working days (Mon–Fri) to an ISO date or timestamp; returns YYYY-MM-DD. */
export function addWorkingDays(iso: string, n: number): string {
  const d = toDate(iso);
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    if (isWorkingDay(d)) added++;
  }
  return toIsoDate(d);
}

/** Date by which a standard request must be booked (received + 1 working day). */
export function bookByDate(r: Pick<OpsRequest, 'receivedAt'>): string {
  return addWorkingDays(r.receivedAt, RULES.standardBookingWorkingDays);
}

/** Next working day after today — the slot used when booking now. */
export function nextBookingSlot(): string {
  return addWorkingDays(TODAY, 1);
}

export type SlaState = 'overdue' | 'due_today' | 'on_track';

export function slaState(r: Pick<OpsRequest, 'receivedAt'>, today: string = TODAY): SlaState {
  const due = bookByDate(r);
  if (due < today) return 'overdue';
  if (due === today) return 'due_today';
  return 'on_track';
}
