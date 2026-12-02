import { can, type Check } from './permissions';
import type { Person, RefreshItem, RefreshStatus } from './types';

export const EDITABLE: RefreshStatus[] = ['backlog', 'draft', 'rejected'];

export const latestVersion = (r?: RefreshItem) => (r && r.versions.length ? r.versions[r.versions.length - 1] : undefined);

export function guardEdit(person: Person, r?: RefreshItem): Check {
  const c = can(person, 'edit_content');
  if (!c.allowed) return c;
  if (r && !EDITABLE.includes(r.status)) return { allowed: false, reason: 'reason.locked' };
  return c;
}

export function guardSubmit(person: Person, r: RefreshItem | undefined, dirty: boolean): Check {
  const c = can(person, 'submit');
  if (!c.allowed) return c;
  if (!r || r.versions.length === 0) return { allowed: false, reason: 'reason.noVersion' };
  if (dirty) return { allowed: false, reason: 'reason.unsaved' };
  if (r.status !== 'draft') return { allowed: false, reason: 'reason.alreadySubmitted' };
  return c;
}

/** Approve / reject: role + segregation of duties (SoD takes precedence) + state. */
export function guardDecide(person: Person, r: RefreshItem): Check {
  const c = can(person, 'approve', { refresh: r });
  if (!c.allowed) return c;
  if (r.status !== 'submitted') return { allowed: false, reason: 'reason.notSubmitted' };
  return c;
}

/** Status after saving a new version. */
export const statusAfterSave = (): RefreshStatus => 'draft';
