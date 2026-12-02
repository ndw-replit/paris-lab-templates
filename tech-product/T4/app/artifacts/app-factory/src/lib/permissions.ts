import type { RoleCode } from '@/data/types';

export const ROLES: RoleCode[] = ['it_director', 'pm', 'planner', 'audit'];

export type PermAction =
  | 'editOwnership'
  | 'editUsage'
  | 'addIssue'
  | 'exportInventory'
  | 'changeThreshold'
  | 'createRequest'
  | 'editRequest'
  | 'runAiDraft'
  | 'submitRequest'
  | 'decideRequest'
  | 'markLive'
  | 'recordHours'
  | 'refreshIntegration'
  | 'exportAudit'
  | 'resetWorkspace'
  | 'switchRole'
  | 'toggleLanguage';

/** The single permission definition: action -> roles allowed. */
export const PERMISSIONS: Record<PermAction, RoleCode[]> = {
  editOwnership: ['pm'],
  editUsage: ['pm', 'planner'],
  addIssue: ['pm', 'planner'],
  exportInventory: ['it_director', 'pm', 'planner', 'audit'],
  changeThreshold: ['it_director'],
  createRequest: ['pm', 'planner'],
  editRequest: ['pm', 'planner'],
  runAiDraft: ['pm', 'planner'],
  submitRequest: ['pm', 'planner'],
  decideRequest: ['it_director'],
  markLive: ['pm'],
  recordHours: ['pm', 'planner'],
  refreshIntegration: ['it_director', 'pm', 'planner'],
  exportAudit: ['it_director', 'audit'],
  resetWorkspace: ['it_director', 'pm', 'planner'],
  switchRole: ['it_director', 'pm', 'planner', 'audit'],
  toggleLanguage: ['it_director', 'pm', 'planner', 'audit'],
};

export const PERM_GROUPS: { group: 'inventory' | 'requests' | 'hours' | 'platform'; actions: PermAction[] }[] = [
  { group: 'inventory', actions: ['editOwnership', 'editUsage', 'addIssue', 'exportInventory', 'changeThreshold'] },
  { group: 'requests', actions: ['createRequest', 'editRequest', 'runAiDraft', 'submitRequest', 'decideRequest'] },
  { group: 'hours', actions: ['markLive', 'recordHours'] },
  { group: 'platform', actions: ['refreshIntegration', 'exportAudit', 'resetWorkspace', 'switchRole', 'toggleLanguage'] },
];

export function can(role: RoleCode, action: PermAction): boolean {
  return PERMISSIONS[action].includes(role);
}
