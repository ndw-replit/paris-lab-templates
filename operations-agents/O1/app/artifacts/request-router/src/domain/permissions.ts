/**
 * Role permission matrix and action checks.
 * Every action in the UI must call `check()`; disabled controls show the
 * translated `reasonKey` (with `params`) as a tooltip.
 */
import type { OpsRequest, Person, RoleId, Site } from '@/data/seed';
import { computeRoute, isBookingEligible } from '@/domain/rules';

export const ROLE_IDS: RoleId[] = ['site_manager', 'ops_coordinator', 'site_coordinator', 'auditor'];

export type PermissionAction =
  | 'view_requests'
  | 'edit_classification'
  | 'run_ai'
  | 'submit_routing'
  | 'approve_routing'
  | 'book_request'
  | 'view_audit'
  | 'export_audit'
  | 'refresh_integration'
  | 'switch_role'
  | 'reset_workspace';

export const PERMISSION_ACTIONS: PermissionAction[] = [
  'view_requests',
  'edit_classification',
  'run_ai',
  'submit_routing',
  'approve_routing',
  'book_request',
  'view_audit',
  'export_audit',
  'refresh_integration',
  'switch_role',
  'reset_workspace',
];

/** 'all' = all four sites, 'lyon' = Lyon only, 'none' = not permitted. */
export type Scope = 'all' | 'lyon' | 'none';

export const PERMISSION_MATRIX: Record<PermissionAction, Record<RoleId, Scope>> = {
  view_requests: { site_manager: 'all', ops_coordinator: 'all', site_coordinator: 'all', auditor: 'all' },
  edit_classification: { site_manager: 'none', ops_coordinator: 'all', site_coordinator: 'lyon', auditor: 'none' },
  run_ai: { site_manager: 'none', ops_coordinator: 'all', site_coordinator: 'lyon', auditor: 'none' },
  submit_routing: { site_manager: 'none', ops_coordinator: 'all', site_coordinator: 'lyon', auditor: 'none' },
  approve_routing: { site_manager: 'all', ops_coordinator: 'none', site_coordinator: 'none', auditor: 'none' },
  book_request: { site_manager: 'none', ops_coordinator: 'all', site_coordinator: 'lyon', auditor: 'none' },
  view_audit: { site_manager: 'all', ops_coordinator: 'all', site_coordinator: 'all', auditor: 'all' },
  export_audit: { site_manager: 'all', ops_coordinator: 'none', site_coordinator: 'none', auditor: 'all' },
  refresh_integration: { site_manager: 'all', ops_coordinator: 'all', site_coordinator: 'none', auditor: 'none' },
  switch_role: { site_manager: 'all', ops_coordinator: 'all', site_coordinator: 'all', auditor: 'all' },
  reset_workspace: { site_manager: 'all', ops_coordinator: 'all', site_coordinator: 'all', auditor: 'all' },
};

export interface CheckResult {
  allowed: boolean;
  /** Translation key explaining why the action is blocked (tooltip / inline note) */
  reasonKey?: string;
  /** Interpolation params for reasonKey (data values, not translated) */
  params?: Record<string, string>;
  /** True when the block comes from segregation of duties (show it prominently on screen) */
  segregationOfDuties?: boolean;
}

const OK: CheckResult = { allowed: true };

function scopeAllows(scope: Scope, site?: Site): boolean {
  if (scope === 'all') return true;
  if (scope === 'none') return false;
  return site === undefined || site === 'Lyon';
}

/** Role-level denial reason (before any record-state checks). */
function roleReason(person: Person, action: PermissionAction, site?: Site): CheckResult | null {
  const scope = PERMISSION_MATRIX[action][person.roleId];
  if (scopeAllows(scope, site)) return null;
  if (scope === 'lyon') {
    return { allowed: false, reasonKey: 'perm.reason.siteScope', params: { site: 'Lyon' } };
  }
  if (person.roleId === 'auditor') return { allowed: false, reasonKey: 'perm.reason.auditorReadOnly' };
  switch (action) {
    case 'approve_routing':
      return { allowed: false, reasonKey: 'perm.reason.onlyManagerApproves' };
    case 'edit_classification':
    case 'run_ai':
    case 'submit_routing':
      return { allowed: false, reasonKey: 'perm.reason.managerNoEdit' };
    case 'book_request':
      return { allowed: false, reasonKey: 'perm.reason.managerNoBook' };
    case 'export_audit':
      return { allowed: false, reasonKey: 'perm.reason.exportRestricted' };
    case 'refresh_integration':
      return { allowed: false, reasonKey: 'perm.reason.refreshRestricted' };
    default:
      return { allowed: false, reasonKey: 'perm.reason.notPermitted' };
  }
}

/**
 * Check whether `person` can perform `action`, optionally on a specific request.
 * Combines the role matrix, site scope, record state and segregation of duties.
 */
export function check(person: Person, action: PermissionAction, request?: OpsRequest): CheckResult {
  const denied = roleReason(person, action, request?.site);
  if (denied) return denied;
  if (!request) return OK;

  const route = computeRoute(request);
  const a = request.approval;

  switch (action) {
    case 'edit_classification':
    case 'run_ai':
      if (request.booking.state === 'booked') return { allowed: false, reasonKey: 'perm.reason.booked' };
      return OK;

    case 'submit_routing':
      if (request.booking.state === 'booked') return { allowed: false, reasonKey: 'perm.reason.booked' };
      if (route === 'standard') return { allowed: false, reasonKey: 'perm.reason.standardNoSubmit' };
      if (a.status === 'submitted') return { allowed: false, reasonKey: 'perm.reason.alreadySubmitted' };
      if (a.status === 'approved') return { allowed: false, reasonKey: 'perm.reason.alreadyApproved' };
      if (!a.explanation || !a.explanation.trim()) {
        return { allowed: false, reasonKey: 'perm.reason.explanationRequired' };
      }
      return OK; // draft or rejected (after edits) can be (re)submitted

    case 'approve_routing':
      if (route === 'standard') return { allowed: false, reasonKey: 'perm.reason.standardNoApproval' };
      if (a.status !== 'submitted') return { allowed: false, reasonKey: 'perm.reason.notSubmitted' };
      if (a.createdBy === person.id) {
        return { allowed: false, reasonKey: 'perm.reason.sodCreated', segregationOfDuties: true };
      }
      if (a.lastEditedBy === person.id) {
        return { allowed: false, reasonKey: 'perm.reason.sodEdited', segregationOfDuties: true };
      }
      return OK;

    case 'book_request':
      if (request.booking.state === 'booked') return { allowed: false, reasonKey: 'perm.reason.alreadyBooked' };
      if (!isBookingEligible(request)) return { allowed: false, reasonKey: 'perm.reason.notBookable' };
      return OK;

    default:
      return OK;
  }
}
