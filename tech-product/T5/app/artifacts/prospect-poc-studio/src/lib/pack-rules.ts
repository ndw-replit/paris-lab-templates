import { can } from '@/lib/permissions';
import type { AppState, Pack, PersonId } from '@/data/types';
import type { I18n } from '@/i18n';
import { personById } from '@/store/selectors';

export const isLocked = (p: Pack) => p.status === 'submitted' || p.status === 'approved';

export function lockReason(p: Pack, i: I18n): string {
  return p.status === 'approved' ? i.t('pack.lockedApproved') : i.t('pack.lockedSubmitted');
}

/** Why the current person can't edit this pack (permission or lock), or null. */
export function editBlocker(p: Pack, person: PersonId, perm: 'draftTalkTrack' | 'editConfig', i: I18n): string | null {
  if (!can(person, perm)) return person === 'paul' ? i.t('deny.readOnly') : i.t(`deny.${perm}`);
  if (isLocked(p)) return lockReason(p, i);
  return null;
}

export function submitBlocker(s: AppState, p: Pack, person: PersonId, i: I18n): string | null {
  if (!can(person, 'submitPack')) return person === 'paul' ? i.t('deny.readOnly') : i.t('deny.submitPack');
  if (p.status === 'submitted') return i.t('pack.alreadySubmitted');
  if (p.status === 'approved') return i.t('pack.lockedApproved');
  const missing: string[] = [];
  if (!s.versions.some((v) => v.id === p.versionId)) missing.push(i.t('pack.missingVersion'));
  if (!p.talkTrack.trim()) missing.push(i.t('pack.missingTalkTrack'));
  if (missing.length) return i.t('pack.submitNeeds', { items: missing.join(', ') });
  return null;
}

export type Eligibility = { eligible: boolean; reason: 'role' | 'sodCreated' | 'sodEdited' | null };

/** Segregation of duties is checked first so a maker always sees why they can't approve their own pack. */
export function eligibility(p: Pack, person: PersonId): Eligibility {
  if (p.lastEditedBy === person) return { eligible: false, reason: 'sodEdited' };
  if (p.createdBy === person) return { eligible: false, reason: 'sodCreated' };
  if (!can(person, 'approvePack')) return { eligible: false, reason: 'role' };
  return { eligible: true, reason: null };
}

export function decisionBlocker(p: Pack, person: PersonId, i: I18n): string | null {
  const e = eligibility(p, person);
  if (e.reason === 'role') return person === 'paul' ? i.t('deny.readOnly') : i.t('deny.approvePack');
  if (e.reason === 'sodEdited') return i.t('sod.editedShort');
  if (e.reason === 'sodCreated') return i.t('sod.createdShort');
  if (p.status !== 'submitted') return i.t('pack.notSubmitted', { status: i.t(`status.${p.status}`) });
  return null;
}

export function roleOf(person: PersonId) {
  return personById(person).role;
}
