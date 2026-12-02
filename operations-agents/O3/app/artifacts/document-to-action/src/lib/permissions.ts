import type { Obligation, RoleKey } from '@/data/seed';
import { ROLE_PERSON } from '@/data/seed';
import type { TKey } from '@/i18n/translations';

export type PermAction =
  | 'viewAll'
  | 'upload'
  | 'extract'
  | 'editObligation'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'updateExecution'
  | 'editRenewalNotice'
  | 'exportAudit'
  | 'refreshIntegration'
  | 'switchRole'
  | 'toggleLanguage'
  | 'resetWorkspace';

export const PERM_ACTIONS: PermAction[] = [
  'viewAll',
  'upload',
  'extract',
  'editObligation',
  'submit',
  'approve',
  'reject',
  'updateExecution',
  'editRenewalNotice',
  'exportAudit',
  'refreshIntegration',
  'switchRole',
  'toggleLanguage',
  'resetWorkspace',
];

export interface PermResult {
  allowed: boolean;
  reasonKey: TKey | null;
}

const ok: PermResult = { allowed: true, reasonKey: null };
const no = (reasonKey: TKey): PermResult => ({ allowed: false, reasonKey });

const OPEN_TO_ALL: PermAction[] = ['viewAll', 'switchRole', 'toggleLanguage', 'resetWorkspace'];

/** Single permission gate used by every action button in the app. */
export function can(role: RoleKey, action: PermAction, record?: Obligation): PermResult {
  if (OPEN_TO_ALL.includes(action)) return ok;
  if (action === 'exportAudit') return role === 'auditor' ? ok : no('perm.onlyAuditor');
  if (role === 'auditor') return no('perm.readOnly');

  const personId = ROLE_PERSON[role];

  switch (action) {
    case 'refreshIntegration':
      return ok;
    case 'upload':
      return role === 'legal' ? ok : no('perm.onlyLegalUpload');
    case 'extract':
      return role === 'legal' || role === 'coordinator' ? ok : no('perm.onlyLegalCoordinator');
    case 'editRenewalNotice':
      return role === 'legal' ? ok : no('perm.onlyLegalNotice');
    case 'editObligation':
    case 'submit': {
      if (role !== 'legal' && role !== 'coordinator') return no('perm.directorNoDraft');
      if (!record) return ok;
      if (record.status === 'approved') return no('perm.lockedApproved');
      if (record.status === 'submitted') return no(action === 'submit' ? 'perm.alreadySubmitted' : 'perm.lockedSubmitted');
      if (action === 'submit') {
        if (record.status === 'rejected') return no('perm.editRejectedFirst');
        if (record.needsReview) return no('perm.needsReview');
      }
      return ok;
    }
    case 'approve':
    case 'reject': {
      if (role !== 'director') return no('perm.onlyDirector');
      if (!record) return ok;
      if (record.status !== 'submitted') return no('perm.notSubmitted');
      if (record.createdBy === personId || record.lastEditedBy === personId) return no('perm.sod');
      return ok;
    }
    case 'updateExecution': {
      if (role !== 'coordinator') return no('perm.onlyCoordinator');
      if (!record) return ok;
      if (record.status !== 'approved') return no('perm.notApproved');
      return ok;
    }
    default:
      return no('perm.readOnly');
  }
}

export function sodReason(role: RoleKey, record: Obligation): 'created' | 'edited' | null {
  if (role !== 'director' || record.status !== 'submitted') return null;
  const pid = ROLE_PERSON[role];
  if (record.lastEditedBy === pid) return 'edited';
  if (record.createdBy === pid) return 'created';
  return null;
}
