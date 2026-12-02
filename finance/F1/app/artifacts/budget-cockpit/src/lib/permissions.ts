import type { Commentary, CostCentre, Person, RoleId } from '@/data/seed';
import { costCentreById } from '@/lib/finance';
import type { TKey } from '@/i18n/translations';

export type Capability =
  | 'view'
  | 'month.select'
  | 'forecast.simulate'
  | 'commentary.draft'
  | 'commentary.ai'
  | 'commentary.submit'
  | 'commentary.approve'
  | 'scenario.save'
  | 'integration.refresh'
  | 'workspace.reset'
  | 'audit.export';

export type Grant = 'yes' | 'no' | 'scoped';

export const CAPABILITIES: Capability[] = [
  'view',
  'month.select',
  'forecast.simulate',
  'commentary.draft',
  'commentary.ai',
  'commentary.submit',
  'commentary.approve',
  'scenario.save',
  'integration.refresh',
  'workspace.reset',
  'audit.export',
];

export const ROLES: RoleId[] = ['cfo', 'fpa', 'owner', 'audit'];

/** Single source of truth: used by every guard and by the Admin matrix. */
export const PERMISSIONS: Record<RoleId, Record<Capability, Grant>> = {
  cfo: {
    view: 'yes', 'month.select': 'yes', 'forecast.simulate': 'yes',
    'commentary.draft': 'no', 'commentary.ai': 'no', 'commentary.submit': 'no',
    'commentary.approve': 'yes', 'scenario.save': 'yes', 'integration.refresh': 'yes',
    'workspace.reset': 'yes', 'audit.export': 'yes',
  },
  fpa: {
    view: 'yes', 'month.select': 'yes', 'forecast.simulate': 'yes',
    'commentary.draft': 'yes', 'commentary.ai': 'yes', 'commentary.submit': 'yes',
    'commentary.approve': 'no', 'scenario.save': 'yes', 'integration.refresh': 'yes',
    'workspace.reset': 'yes', 'audit.export': 'yes',
  },
  owner: {
    view: 'yes', 'month.select': 'yes', 'forecast.simulate': 'yes',
    'commentary.draft': 'scoped', 'commentary.ai': 'scoped', 'commentary.submit': 'scoped',
    'commentary.approve': 'no', 'scenario.save': 'no', 'integration.refresh': 'no',
    'workspace.reset': 'yes', 'audit.export': 'yes',
  },
  audit: {
    view: 'yes', 'month.select': 'yes', 'forecast.simulate': 'yes',
    'commentary.draft': 'no', 'commentary.ai': 'no', 'commentary.submit': 'no',
    'commentary.approve': 'no', 'scenario.save': 'no', 'integration.refresh': 'no',
    'workspace.reset': 'no', 'audit.export': 'yes',
  },
};

export interface Check {
  ok: boolean;
  reason?: TKey;
  params?: Record<string, string>;
}

const OK: Check = { ok: true };

const DENY_REASON: Partial<Record<Capability, TKey>> = {
  'commentary.draft': 'perm.cfoNoDraft',
  'commentary.ai': 'perm.cfoNoDraft',
  'commentary.submit': 'perm.cfoNoDraft',
  'commentary.approve': 'perm.onlyCfoApprove',
  'scenario.save': 'perm.noScenario',
  'integration.refresh': 'perm.noRefresh',
  'workspace.reset': 'perm.noReset',
};

export function can(user: Person, cap: Capability, cc?: CostCentre): Check {
  const role = user.roleId ?? 'audit';
  const grant = PERMISSIONS[role][cap];
  if (grant === 'yes') return OK;
  if (grant === 'scoped') {
    if (cc && cc.id === user.costCentreId) return OK;
    return {
      ok: false,
      reason: 'perm.scope',
      params: { name: user.name, cc: costCentreById(user.costCentreId ?? '')?.name ?? '' },
    };
  }
  if (role === 'audit') return { ok: false, reason: 'perm.readOnly' };
  if (cap === 'commentary.approve') return { ok: false, reason: 'perm.onlyCfoApprove' };
  return { ok: false, reason: DENY_REASON[cap] ?? 'perm.readOnly' };
}

/** Can the user change the commentary text (create, edit, AI draft, submit)? */
export function canEdit(user: Person, cc: CostCentre, c?: Commentary, cap: Capability = 'commentary.draft'): Check {
  const base = can(user, cap, cc);
  if (!base.ok) return base;
  if (c?.status === 'submitted') return { ok: false, reason: 'perm.lockedSubmitted' };
  if (c?.status === 'approved') return { ok: false, reason: 'perm.lockedApproved' };
  return OK;
}

/** Segregation of duties: the creator, last editor or submitter cannot decide. */
export function sodReason(user: Person, c: Commentary): TKey | null {
  if (c.submittedBy === user.id) return 'sod.submitted';
  if (c.lastEditedBy === user.id) return 'sod.edited';
  if (c.createdBy === user.id) return 'sod.created';
  return null;
}

/** Approve / reject: SoD is checked first so the person sees why. */
export function canDecide(user: Person, c: Commentary): Check {
  const sod = sodReason(user, c);
  if (sod) return { ok: false, reason: sod };
  const base = can(user, 'commentary.approve');
  if (!base.ok) return base;
  if (c.status !== 'submitted') return { ok: false, reason: 'perm.notSubmitted' };
  return OK;
}
