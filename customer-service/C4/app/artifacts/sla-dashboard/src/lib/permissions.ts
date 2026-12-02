import type { ActionPlan, PlanType, RoleKey } from '@/types';
import type { TKey } from '@/i18n/translations';

export const PERMISSIONS = [
  'view_all',
  'assign_owner',
  'draft_queue_plans',
  'draft_cover_plans',
  'ai_draft',
  'adjust_capacity',
  'toggle_storm',
  'save_scenario',
  'approve_plans',
  'refresh_integrations',
  'export_audit',
  'reset_workspace',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLES: RoleKey[] = ['cs_lead', 'duty_manager', 'planner', 'auditor'];

/** Single source of truth. The Admin matrix renders this object. */
export const MATRIX: Record<RoleKey, Permission[]> = {
  cs_lead: ['view_all', 'assign_owner', 'toggle_storm', 'approve_plans', 'refresh_integrations', 'export_audit', 'reset_workspace'],
  duty_manager: ['view_all', 'assign_owner', 'draft_queue_plans', 'ai_draft', 'toggle_storm', 'save_scenario', 'refresh_integrations', 'export_audit', 'reset_workspace'],
  planner: ['view_all', 'draft_cover_plans', 'ai_draft', 'adjust_capacity', 'toggle_storm', 'save_scenario', 'refresh_integrations', 'export_audit', 'reset_workspace'],
  auditor: ['view_all', 'export_audit', 'reset_workspace'],
};

export const can = (role: RoleKey, perm: Permission) => MATRIX[role].includes(perm);

/** Returns null if allowed, else the translation key explaining why not. */
export function deny(role: RoleKey, perm: Permission): TKey | null {
  if (can(role, perm)) return null;
  if (role === 'auditor') return 'deny.readonly';
  return `deny.${perm}` as TKey;
}

export const draftPermFor = (type: PlanType): Permission =>
  type === 'queue_action' ? 'draft_queue_plans' : 'draft_cover_plans';

/** Which plan type a role saves by default; null if they cannot save plans. */
export function planTypeFor(role: RoleKey): PlanType | null {
  if (can(role, 'draft_queue_plans')) return 'queue_action';
  if (can(role, 'draft_cover_plans')) return 'oncall_cover';
  return null;
}

export function denyCreate(role: RoleKey): TKey | null {
  if (planTypeFor(role)) return null;
  return role === 'auditor' ? 'deny.readonly' : 'deny.draft_plans';
}

export function denyEdit(role: RoleKey, plan: ActionPlan): TKey | null {
  const d = deny(role, draftPermFor(plan.planType));
  if (d) return d;
  if (plan.status !== 'draft' && plan.status !== 'rejected') return 'deny.notEditable';
  return null;
}

export function denySubmit(role: RoleKey, plan: ActionPlan): TKey | null {
  const d = deny(role, draftPermFor(plan.planType));
  if (d) return d;
  if (plan.status !== 'draft') return 'deny.notDraft';
  return null;
}

/** Segregation of duties: creator or last editor cannot decide. */
export function sodBlock(person: string, plan: ActionPlan): TKey | null {
  if (plan.lastEditedBy === person) return 'deny.sodEdited';
  if (plan.createdBy === person) return 'deny.sodCreated';
  return null;
}

export function denyDecide(role: RoleKey, person: string, plan: ActionPlan): TKey | null {
  const d = deny(role, 'approve_plans');
  if (d) return d;
  if (plan.status !== 'submitted') return 'deny.notSubmitted';
  return sodBlock(person, plan);
}

export function denyAssignPlanOwner(role: RoleKey, plan: ActionPlan): TKey | null {
  const d = deny(role, 'assign_owner');
  if (d) return d;
  if (plan.status === 'approved' || plan.status === 'rejected') return 'deny.closed';
  return null;
}
