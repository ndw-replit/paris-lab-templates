import type { TKey } from '@/i18n/translations';
import type { Person, RefreshItem, Role } from './types';

export type Permission =
  | 'view' | 'edit_checklist' | 'edit_hypothesis' | 'assign_owner' | 'open_refresh' | 'edit_content'
  | 'submit' | 'approve' | 'export_pack' | 'export_audit' | 'refresh_integrations' | 'reset';

export const ROLES: Role[] = ['director', 'content_manager', 'seo_specialist', 'internal_audit'];

/** Single source of truth: which roles hold each permission. */
export const PERMISSION_MATRIX: Record<Permission, Role[]> = {
  view: ['director', 'content_manager', 'seo_specialist', 'internal_audit'],
  edit_checklist: ['content_manager', 'seo_specialist'],
  edit_hypothesis: ['seo_specialist'],
  assign_owner: ['content_manager'],
  open_refresh: ['content_manager', 'seo_specialist'],
  edit_content: ['content_manager', 'seo_specialist'],
  submit: ['content_manager', 'seo_specialist'],
  approve: ['director'],
  export_pack: ['director'],
  export_audit: ['internal_audit'],
  refresh_integrations: ['director', 'content_manager', 'seo_specialist'],
  reset: ['director', 'content_manager', 'seo_specialist'],
};
export const PERMISSIONS = Object.keys(PERMISSION_MATRIX) as Permission[];

export interface Check { allowed: boolean; reason?: TKey }
export const ALLOWED: Check = { allowed: true };

export function roleHas(role: Role, perm: Permission): boolean {
  return PERMISSION_MATRIX[perm].includes(role);
}

/** Segregation of duties: creator or last editor may not decide on the item. */
export function isSodBlocked(person: Person, refresh: RefreshItem): boolean {
  return refresh.createdBy === person.id || refresh.lastEditedBy === person.id;
}

export function can(person: Person, perm: Permission, ctx?: { refresh?: RefreshItem }): Check {
  if (perm === 'approve' && ctx?.refresh && isSodBlocked(person, ctx.refresh)) {
    return { allowed: false, reason: 'reason.sod' };
  }
  if (roleHas(person.role, perm)) return ALLOWED;
  if (person.role === 'internal_audit') return { allowed: false, reason: 'reason.readOnly' };
  return { allowed: false, reason: `reason.${perm}` as TKey };
}
