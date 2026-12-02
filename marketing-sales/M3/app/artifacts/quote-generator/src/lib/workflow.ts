import type { Person, Quote, Version } from '@/data/types';
import type { TKey } from '@/i18n/translations';
import { can, denyReason, type ActionKey } from '@/lib/permissions';
import { requiredAuthority } from '@/lib/pricing';

export interface Check {
  ok: boolean;
  reason?: TKey;
  /** true when the block is due to segregation of duties */
  sod?: boolean;
}

const OK: Check = { ok: true };
const no = (reason: TKey, sod = false): Check => ({ ok: false, reason, sod });

export function latestVersion(q: Quote): Version {
  return q.versions[q.versions.length - 1];
}

export function roleCheck(person: Person, action: ActionKey): Check {
  return can(person.role, action) ? OK : no(denyReason(person.role, action));
}

export function isMakerOf(person: Person, v: Version): boolean {
  return v.createdBy === person.id || v.lastEditedBy === person.id;
}

export function canCreate(person: Person): Check {
  return roleCheck(person, 'createQuote');
}

export function canEdit(person: Person, v: Version | undefined): Check {
  const r = roleCheck(person, 'editQuote');
  if (!r.ok) return r;
  if (v && v.status !== 'draft' && v.status !== 'rejected') return no('deny.locked');
  return OK;
}

export function canDuplicate(person: Person): Check {
  return roleCheck(person, 'duplicateQuote');
}

export function canNewVersion(person: Person, q: Quote): Check {
  const r = roleCheck(person, 'newVersion');
  if (!r.ok) return r;
  if (latestVersion(q).status === 'draft') return no('deny.newVersionExists');
  return OK;
}

export function canSubmit(person: Person, v: Version): Check {
  const r = roleCheck(person, 'submitQuote');
  if (!r.ok) return r;
  if (v.status !== 'draft') return no('deny.notDraft');
  if (v.lines.length === 0) return no('deny.noLines');
  if (requiredAuthority(v.discountPercent) === 'director' && !v.directorAuth) return no('deny.needsDirectorAuth');
  return OK;
}

export function canDirectorAuth(person: Person, v: Version): Check {
  const r = roleCheck(person, 'recordDirectorAuth');
  if (!r.ok) return r;
  if (requiredAuthority(v.discountPercent) !== 'director') return no('deny.authNotRequired');
  if (v.directorAuth) return no('deny.alreadyAuthorised');
  if (v.status !== 'draft') return no('deny.authNotDraft');
  if (isMakerOf(person, v)) return no('deny.sodAuth', true);
  return OK;
}

export function canDecide(person: Person, v: Version, action: 'approveQuote' | 'rejectQuote'): Check {
  // On a submitted version, segregation of duties is reported first so a maker always sees why they cannot approve their own work.
  if (v.status === 'submitted' && person.role !== 'audit' && isMakerOf(person, v)) return no('deny.sodApprove', true);
  const r = roleCheck(person, action);
  if (!r.ok) return r;
  if (v.status !== 'submitted') return no('deny.notSubmitted');
  return OK;
}

export function canExportPdf(person: Person, v: Version): Check {
  const r = roleCheck(person, 'exportPdf');
  if (!r.ok) return r;
  if (v.status !== 'approved') return no('deny.pdfNotApproved');
  return OK;
}

export function directorAuthState(v: Version): 'notRequired' | 'pending' | 'recorded' {
  if (requiredAuthority(v.discountPercent) !== 'director') return v.directorAuth ? 'recorded' : 'notRequired';
  return v.directorAuth ? 'recorded' : 'pending';
}

export function versionUpdatedAt(v: Version): string {
  return [v.lastEditedAt, v.submitted?.at, v.directorAuth?.at, v.decision?.at]
    .filter((x): x is string => !!x)
    .sort()
    .slice(-1)[0];
}
