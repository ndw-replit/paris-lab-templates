import { TODAY } from '@/data/seed';
import { can } from '@/lib/permissions';
import type { CallReason, ItemStatus, Person, VisitWindow } from '@/store/types';

export function nowTs(): string {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, '0');
  return `${TODAY}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const windowCode = (w: VisitWindow) => `${w.date} ${w.start}–${w.end}`;
export const sameWindow = (a: VisitWindow, b: VisitWindow) =>
  a.date === b.date && a.start === b.start && a.end === b.end;

export type Block = 'role' | 'sodCreated' | 'sodEdited' | 'notSubmitted' | null;

interface GovernedLike {
  status: ItemStatus;
  createdBy: string;
  lastEditedBy: string;
}

export function sodBlock(item: GovernedLike, person: Person): 'sodCreated' | 'sodEdited' | null {
  if (item.createdBy === person.name) return 'sodCreated';
  if (item.lastEditedBy === person.name) return 'sodEdited';
  return null;
}

export function decisionBlock(item: GovernedLike, person: Person): Block {
  if (!can(person.role, 'approve_reject')) return 'role';
  const sod = sodBlock(item, person);
  if (sod) return sod;
  if (item.status !== 'submitted') return 'notSubmitted';
  return null;
}

export const isEditable = (s: ItemStatus) => s === 'draft' || s === 'rejected';

export function demand(reasons: CallReason[]) {
  const calls = reasons.reduce((a, r) => a + r.calls, 0);
  const inScope = reasons.filter((r) => r.inScope);
  const inScopeCalls = inScope.reduce((a, r) => a + r.calls, 0);
  const inScopeMinutes = Math.round(inScope.reduce((a, r) => a + r.calls * r.aht, 0));
  const totalMinutes = Math.round(reasons.reduce((a, r) => a + r.calls * r.aht, 0));
  return {
    calls,
    inScopeCalls,
    inScopeMinutes,
    totalMinutes,
    share: inScopeCalls / calls,
    inScopeHours: Math.round(inScopeMinutes / 60),
  };
}

export function freed(inScopeCalls: number, inScopeMinutes: number, adoptionPct: number) {
  const a = adoptionPct / 100;
  return { calls: Math.round(inScopeCalls * a), hours: Math.round((inScopeMinutes * a) / 60) };
}
