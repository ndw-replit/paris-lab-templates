/**
 * Roles, permission matrix and every action check (including segregation of duties).
 * UI rule: actions a role can't perform stay visible but disabled, with a tooltip built from `Check.reasons`
 * (translation keys `deny.<code>` with params).
 */
import { PEOPLE } from '@/data/seed';
import type { Check, Denial, Permission, PermissionLevel, Person, RoleId, Scenario } from '@/domain/types';

export const ROLES: RoleId[] = ['cfo', 'treasury', 'procurement', 'audit'];

/** Permission order as shown in Admin > Roles & permissions (labels: `permission.<id>`) */
export const PERMISSIONS: Permission[] = [
  'viewAll',
  'compareScenarios',
  'editForecastDrivers',
  'editSupplierRuns',
  'saveScenario',
  'draftBrief',
  'submitPlan',
  'approvePlan',
  'refreshIntegrations',
  'exportAudit',
  'resetWorkspace',
  'switchRole',
];

/**
 * The full matrix. 'limited' cells have a note key `permissionNote.<permission>.<role>`.
 * CFO may adjust scenario inputs for what-if comparisons — which is exactly why segregation of duties
 * matters: if the CFO edits a plan, the CFO can no longer approve it.
 */
export const PERMISSION_MATRIX: Record<Permission, Record<RoleId, PermissionLevel>> = {
  viewAll: { cfo: 'full', treasury: 'full', procurement: 'full', audit: 'full' },
  compareScenarios: { cfo: 'full', treasury: 'full', procurement: 'full', audit: 'full' },
  editForecastDrivers: { cfo: 'limited', treasury: 'full', procurement: 'none', audit: 'none' },
  editSupplierRuns: { cfo: 'limited', treasury: 'full', procurement: 'full', audit: 'none' },
  saveScenario: { cfo: 'limited', treasury: 'full', procurement: 'limited', audit: 'none' },
  draftBrief: { cfo: 'none', treasury: 'full', procurement: 'limited', audit: 'none' },
  submitPlan: { cfo: 'none', treasury: 'full', procurement: 'limited', audit: 'none' },
  approvePlan: { cfo: 'full', treasury: 'none', procurement: 'none', audit: 'none' },
  refreshIntegrations: { cfo: 'full', treasury: 'full', procurement: 'none', audit: 'none' },
  exportAudit: { cfo: 'full', treasury: 'none', procurement: 'none', audit: 'full' },
  resetWorkspace: { cfo: 'full', treasury: 'full', procurement: 'full', audit: 'none' },
  switchRole: { cfo: 'full', treasury: 'full', procurement: 'full', audit: 'full' },
};

/** Cells with a 'limited' level and their note keys (for the matrix legend) */
export const LIMITED_NOTES: Partial<Record<Permission, Partial<Record<RoleId, string>>>> = {
  editForecastDrivers: { cfo: 'permissionNote.whatIf' },
  editSupplierRuns: { cfo: 'permissionNote.whatIf' },
  saveScenario: { cfo: 'permissionNote.whatIf', procurement: 'permissionNote.supplierOnly' },
  draftBrief: { procurement: 'permissionNote.supplierOnly' },
  submitPlan: { procurement: 'permissionNote.supplierOnly' },
};

export const personById = (id: string): Person => PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];

const ok: Check = { allowed: true, reasons: [] };
const deny = (...reasons: Denial[]): Check => ({ allowed: false, reasons });
const d = (code: Denial['code'], params: Denial['params'] = {}): Denial => ({ code, params });

function roleGate(user: Person, permission: Permission): Denial | null {
  const level = PERMISSION_MATRIX[permission][user.role];
  if (level !== 'none') return null;
  if (user.role === 'audit') return d('readOnlyRole', { role: user.role });
  return d('roleNotPermitted', { role: user.role, permission });
}

export function hasPermission(user: Person, permission: Permission): boolean {
  return PERMISSION_MATRIX[permission][user.role] !== 'none';
}

/** Generic check with no record context */
export function canDo(user: Person, permission: Permission): Check {
  const gate = roleGate(user, permission);
  return gate ? deny(gate) : ok;
}

/** True when a scenario involves supplier-run proposals (procurement's "related plans") */
export function isSupplierRelated(s: Scenario): boolean {
  if (s.drivers.supplierDeferral.amount > 0) return true;
  return Object.keys(s.drivers.movementOverrides).some((id) => id.includes('supplierRun'));
}

function lockCheck(s: Scenario): Denial | null {
  if (s.kind !== 'saved') return d('presetReadOnly');
  const st = s.plan?.status ?? 'draft';
  if (st === 'submitted' || st === 'approved') return d('planLocked', { status: st });
  return null;
}

/** Edit scenario inputs. group 'forecast' = receipts timing, payroll, facility, movement amounts/weeks; 'supplier' = supplier run proposals */
export function canEditScenario(user: Person, s: Scenario, group: 'forecast' | 'supplier'): Check {
  const gate = roleGate(user, group === 'forecast' ? 'editForecastDrivers' : 'editSupplierRuns');
  if (gate) return deny(gate);
  const lock = lockCheck(s);
  return lock ? deny(lock) : ok;
}

/** Work with planner inputs locally (what-if) — anyone who can edit at least one input group */
export function canUsePlannerInputs(user: Person, group: 'forecast' | 'supplier'): Check {
  const gate = roleGate(user, group === 'forecast' ? 'editForecastDrivers' : 'editSupplierRuns');
  return gate ? deny(gate) : ok;
}

/** Save a new scenario from the planner */
export function canCreateScenario(user: Person): Check {
  return canDo(user, 'saveScenario');
}

/** Draft (AI) or edit the treasury brief of a saved scenario's plan */
export function canEditBrief(user: Person, s: Scenario): Check {
  const gate = roleGate(user, 'draftBrief');
  if (gate) return deny(gate);
  if (s.kind !== 'saved') return deny(d('presetReadOnly'));
  if (user.role === 'procurement' && !isSupplierRelated(s)) return deny(d('procurementSupplierOnly'));
  const st = s.plan?.status ?? 'draft';
  if (st === 'approved') return deny(d('planLocked', { status: st }));
  return ok;
}

/** Submit the treasury action plan (Draft or Rejected -> Submitted) */
export function canSubmitPlan(user: Person, s: Scenario): Check {
  const gate = roleGate(user, 'submitPlan');
  if (gate) return deny(gate);
  if (s.kind !== 'saved') return deny(d('presetReadOnly'));
  if (user.role === 'procurement' && !isSupplierRelated(s)) return deny(d('procurementSupplierOnly'));
  const st = s.plan?.status ?? 'draft';
  if (st === 'submitted' || st === 'approved') return deny(d('planLocked', { status: st }));
  return ok;
}

/**
 * Approve or reject (Submitted -> Approved/Rejected).
 * Segregation of duties: whoever created or last edited the item can't approve it.
 * SoD reasons are listed first so the screen says so explicitly.
 */
export function canDecidePlan(user: Person, s: Scenario): Check {
  const reasons: Denial[] = [];
  if (s.kind === 'saved') {
    if (s.createdBy === user.id) reasons.push(d('sodCreator', { person: user.name }));
    else if (s.lastEditedBy === user.id) reasons.push(d('sodLastEditor', { person: user.name }));
  }
  const gate = roleGate(user, 'approvePlan');
  if (gate) reasons.push(gate);
  if (s.kind !== 'saved') reasons.push(d('presetReadOnly'));
  else {
    const st = s.plan?.status ?? 'draft';
    if (st === 'approved' || st === 'rejected') reasons.push(d('alreadyDecided', { status: st }));
    else if (st !== 'submitted') reasons.push(d('notSubmitted', { status: st }));
  }
  return reasons.length ? deny(...reasons) : ok;
}

export function canRefreshIntegration(user: Person): Check {
  return canDo(user, 'refreshIntegrations');
}

export function canExportAudit(user: Person): Check {
  return canDo(user, 'exportAudit');
}

export function canResetWorkspace(user: Person): Check {
  return canDo(user, 'resetWorkspace');
}
