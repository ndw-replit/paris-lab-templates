import type { PersonId, Review, RoleKey } from '@/data/seed';
import { personById } from '@/data/seed';
import type { TKey } from '@/i18n/translations';

export type Action =
  | 'edit_review'
  | 'run_ai'
  | 'submit_review'
  | 'approve_review'
  | 'reject_review'
  | 'return_to_draft'
  | 'assign_owner'
  | 'coaching_create'
  | 'coaching_edit'
  | 'coaching_schedule'
  | 'coaching_complete'
  | 'export_audit'
  | 'refresh_integrations'
  | 'switch_role';

export const ACTIONS: Action[] = [
  'edit_review', 'run_ai', 'submit_review', 'approve_review', 'reject_review', 'return_to_draft', 'assign_owner',
  'coaching_create', 'coaching_edit', 'coaching_schedule', 'coaching_complete', 'export_audit', 'refresh_integrations', 'switch_role',
];

export const ROLES: RoleKey[] = ['lead', 'analyst', 'coach', 'hr'];

const MATRIX: Record<RoleKey, Action[]> = {
  lead: ['approve_review', 'reject_review', 'return_to_draft', 'coaching_schedule', 'assign_owner', 'export_audit', 'refresh_integrations', 'switch_role'],
  analyst: ['edit_review', 'run_ai', 'submit_review', 'coaching_create', 'coaching_edit', 'assign_owner', 'refresh_integrations', 'switch_role'],
  coach: ['edit_review', 'run_ai', 'submit_review', 'coaching_edit', 'coaching_schedule', 'coaching_complete', 'switch_role'],
  hr: ['export_audit', 'switch_role'],
};

export function can(role: RoleKey, action: Action): boolean {
  return MATRIX[role].includes(action);
}

type T = (k: TKey, v?: Record<string, string | number>) => string;
export interface Check {
  allowed: boolean;
  reason: string;
}

const ok: Check = { allowed: true, reason: '' };

export function check(person: PersonId, action: Action, t: T, review?: Review): Check {
  const role = personById(person).role;
  const roleName = t(`role_${role}` as TKey);

  // Segregation of duties is checked first so the maker sees the explicit reason.
  if (review && (action === 'approve_review' || action === 'reject_review')) {
    const verb = action === 'approve_review' ? 'approve' : 'reject';
    if (review.submittedBy === person) return { allowed: false, reason: t(`reason_sod_submit_${verb}` as TKey) };
    if (review.lastEditedBy === person) return { allowed: false, reason: t(`reason_sod_edit_${verb}` as TKey) };
  }

  if (!can(role, action)) {
    return { allowed: false, reason: role === 'hr' ? t('reason_readonly', { role: roleName }) : t('reason_role', { role: roleName }) };
  }

  if (review) {
    if (action === 'edit_review' || action === 'run_ai' || action === 'submit_review') {
      if (review.status === 'submitted') return { allowed: false, reason: t('reason_locked_submitted') };
      if (review.status === 'approved') return { allowed: false, reason: t('reason_locked_approved') };
    }
    if ((action === 'approve_review' || action === 'reject_review') && review.status !== 'submitted')
      return { allowed: false, reason: t('reason_not_submitted') };
    if (action === 'return_to_draft' && review.status !== 'approved') return { allowed: false, reason: t('reason_not_approved') };
  }
  return ok;
}
