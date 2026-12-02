import type { Deal, Person, Plan, RoleKey } from '@/data/seed';
import type { Dict } from '@/i18n/translations';

export type PermAction =
  | 'viewPipeline'
  | 'logActivity'
  | 'editNextStep'
  | 'assignOwner'
  | 'scheduleTask'
  | 'useAi'
  | 'editPlan'
  | 'submitPlan'
  | 'approvePlan'
  | 'saveDigest'
  | 'exportDigest'
  | 'refreshIntegration'
  | 'exportAudit'
  | 'resetWorkspace';

export type ReasonKey = keyof Dict['reasons'];
export interface CanResult {
  allowed: boolean;
  reasonKey?: ReasonKey;
}

const OK: CanResult = { allowed: true };
const no = (reasonKey: ReasonKey): CanResult => ({ allowed: false, reasonKey });

const DEAL_ACTIONS: PermAction[] = ['logActivity', 'editNextStep', 'assignOwner', 'scheduleTask', 'useAi', 'editPlan', 'submitPlan'];

/** The single permission check used by every action in the app. */
export function can(person: Person, action: PermAction, ctx: { deal?: Deal; plan?: Plan | null } = {}): CanResult {
  const role = person.role;
  if (action === 'viewPipeline' || action === 'resetWorkspace') return OK;

  if (action === 'approvePlan') {
    const plan = ctx.plan;
    if (plan && (plan.createdBy === person.id || plan.lastEditedBy === person.id)) return no('sod');
    if (role === 'audit') return no('readOnlyAudit');
    if (role !== 'cfo') return no('onlyCfoApproves');
    if (!plan || plan.status !== 'submitted') return no('planNotSubmitted');
    return OK;
  }

  if (action === 'exportAudit') return role === 'cfo' || role === 'audit' ? OK : no('exportAuditDenied');
  if (role === 'audit') return no('readOnlyAudit');

  if (DEAL_ACTIONS.includes(action)) {
    const deal = ctx.deal;
    if (!deal || deal.ownerId !== person.id) return no(action === 'logActivity' ? 'onlyDealOwnerActivity' : 'onlyDealOwner');
    const plan = ctx.plan;
    if (action === 'editPlan' || action === 'useAi') {
      if (plan && (plan.status === 'submitted' || plan.status === 'approved')) return no('planLocked');
    }
    if (action === 'submitPlan') {
      if (!plan) return no('planMissing');
      if (plan.status !== 'draft') return no(plan.status === 'rejected' ? 'planNotDraft' : 'planLocked');
    }
    return OK;
  }

  if (action === 'saveDigest') return role === 'salesDirector' ? OK : no('onlySalesDirectorDigest');
  if (action === 'exportDigest') return role === 'cfo' || role === 'salesDirector' ? OK : no('exportDigestDenied');
  if (action === 'refreshIntegration') return OK;
  return OK;
}

export type ScopeKey = keyof Dict['scopes'];

/** Documented matrix shown on the Admin page. Mirrors can() above. */
export const PERMISSION_MATRIX: { action: PermAction; scopes: Record<RoleKey, ScopeKey> }[] = [
  { action: 'viewPipeline', scopes: { cfo: 'all', salesDirector: 'all', serviceDirector: 'all', audit: 'all' } },
  { action: 'logActivity', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'editNextStep', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'assignOwner', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'scheduleTask', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'useAi', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'editPlan', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'submitPlan', scopes: { cfo: 'denied', salesDirector: 'own', serviceDirector: 'clinique', audit: 'denied' } },
  { action: 'approvePlan', scopes: { cfo: 'notOwn', salesDirector: 'denied', serviceDirector: 'denied', audit: 'denied' } },
  { action: 'saveDigest', scopes: { cfo: 'denied', salesDirector: 'all', serviceDirector: 'denied', audit: 'denied' } },
  { action: 'exportDigest', scopes: { cfo: 'all', salesDirector: 'all', serviceDirector: 'denied', audit: 'denied' } },
  { action: 'refreshIntegration', scopes: { cfo: 'all', salesDirector: 'all', serviceDirector: 'all', audit: 'denied' } },
  { action: 'exportAudit', scopes: { cfo: 'all', salesDirector: 'denied', serviceDirector: 'denied', audit: 'all' } },
  { action: 'resetWorkspace', scopes: { cfo: 'all', salesDirector: 'all', serviceDirector: 'all', audit: 'all' } },
];
