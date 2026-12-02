import type { RoleCode } from '@/data/types';
import type { TKey } from '@/i18n/translations';

export type ActionKey =
  | 'viewRecords'
  | 'createQuote'
  | 'editQuote'
  | 'duplicateQuote'
  | 'newVersion'
  | 'submitQuote'
  | 'draftProposal'
  | 'recordDirectorAuth'
  | 'approveQuote'
  | 'rejectQuote'
  | 'authoriseCfoDiscount'
  | 'openPrintView'
  | 'exportPdf'
  | 'exportAudit'
  | 'refreshIntegration'
  | 'switchRole'
  | 'resetWorkspace';

export const ACTIONS: ActionKey[] = [
  'viewRecords',
  'createQuote',
  'editQuote',
  'duplicateQuote',
  'newVersion',
  'submitQuote',
  'draftProposal',
  'recordDirectorAuth',
  'approveQuote',
  'rejectQuote',
  'authoriseCfoDiscount',
  'openPrintView',
  'exportPdf',
  'exportAudit',
  'refreshIntegration',
  'switchRole',
  'resetWorkspace',
];

export const ROLES: RoleCode[] = ['cfo', 'director', 'sales', 'audit'];

const allow = (list: ActionKey[]) =>
  Object.fromEntries(ACTIONS.map((a) => [a, list.includes(a)])) as Record<ActionKey, boolean>;

const common: ActionKey[] = ['viewRecords', 'openPrintView', 'switchRole', 'resetWorkspace'];
const maker: ActionKey[] = [
  'createQuote',
  'editQuote',
  'duplicateQuote',
  'newVersion',
  'submitQuote',
  'draftProposal',
  'exportPdf',
  'refreshIntegration',
];

/** role -> action -> allowed */
export const PERMISSIONS: Record<RoleCode, Record<ActionKey, boolean>> = {
  cfo: allow([
    ...common,
    'approveQuote',
    'rejectQuote',
    'authoriseCfoDiscount',
    'exportPdf',
    'exportAudit',
    'refreshIntegration',
  ]),
  director: allow([...common, ...maker, 'recordDirectorAuth']),
  sales: allow([...common, ...maker]),
  audit: allow([...common, 'exportAudit']),
};

export function can(role: RoleCode, action: ActionKey): boolean {
  return PERMISSIONS[role][action];
}

const pricingActions: ActionKey[] = [
  'createQuote',
  'editQuote',
  'duplicateQuote',
  'newVersion',
  'submitQuote',
  'draftProposal',
];

/** Translated reason key for a role that may not perform an action. */
export function denyReason(role: RoleCode, action: ActionKey): TKey {
  if (role === 'audit') return 'deny.readOnly';
  if (role === 'cfo' && pricingActions.includes(action)) return 'deny.cfoNoPricing';
  if (action === 'approveQuote' || action === 'rejectQuote' || action === 'authoriseCfoDiscount')
    return 'deny.onlyCfoApprove';
  if (action === 'recordDirectorAuth') return 'deny.onlyDirectorAuth';
  if (action === 'exportAudit') return 'deny.exportRestricted';
  return 'deny.notPermitted';
}
