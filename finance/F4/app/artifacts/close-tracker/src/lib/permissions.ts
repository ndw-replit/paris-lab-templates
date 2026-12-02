import type { Communication, Person, RoleCode, Task } from '@/data/seed';
import type { TKey } from '@/i18n/translations';

export type Action =
  | 'task.status'
  | 'task.evidence'
  | 'task.blocker'
  | 'task.due'
  | 'task.owner'
  | 'task.chase'
  | 'statusnote.create'
  | 'comm.create'
  | 'comm.edit'
  | 'comm.ai'
  | 'comm.submit'
  | 'comm.approve'
  | 'comm.reject'
  | 'audit.view'
  | 'audit.export'
  | 'integration.refresh'
  | 'workspace.reset';

export type Level = 'yes' | 'own' | 'no';

export const MATRIX_ROLES: RoleCode[] = ['cfo', 'senior_accountant', 'management_accountant', 'internal_audit'];

// Anne Leroy (AP & Treasury) is not selectable in the role switcher; her level is still defined so
// every role is covered: she may update her own tasks and read the audit trail, nothing else.
const r = (cfo: Level, senior: Level, mgmt: Level, audit: Level, ap: Level = 'no'): Record<RoleCode, Level> => ({
  cfo, senior_accountant: senior, management_accountant: mgmt, internal_audit: audit, ap_accountant: ap,
});

export const MATRIX: Record<Action, Record<RoleCode, Level>> = {
  'task.status': r('own', 'own', 'own', 'no', 'own'),
  'task.evidence': r('own', 'own', 'own', 'no', 'own'),
  'task.blocker': r('own', 'own', 'own', 'no', 'own'),
  'task.due': r('own', 'own', 'own', 'no', 'own'),
  'task.owner': r('own', 'own', 'own', 'no', 'own'),
  'task.chase': r('no', 'yes', 'yes', 'no'),
  'statusnote.create': r('no', 'yes', 'yes', 'no'),
  'comm.create': r('no', 'yes', 'yes', 'no'),
  'comm.edit': r('no', 'yes', 'yes', 'no'),
  'comm.ai': r('no', 'yes', 'yes', 'no'),
  'comm.submit': r('no', 'yes', 'yes', 'no'),
  'comm.approve': r('yes', 'no', 'no', 'no'),
  'comm.reject': r('yes', 'no', 'no', 'no'),
  'audit.view': r('yes', 'yes', 'yes', 'yes', 'yes'),
  'audit.export': r('yes', 'no', 'no', 'yes'),
  'integration.refresh': r('yes', 'yes', 'yes', 'no'),
  'workspace.reset': r('yes', 'yes', 'yes', 'yes', 'yes'),
};

export const MATRIX_ACTIONS = Object.keys(MATRIX) as Action[];

const ROLE_REASON: Partial<Record<Action, TKey>> = {
  'task.chase': 'reason.draftersOnly',
  'statusnote.create': 'reason.draftersOnly',
  'comm.create': 'reason.draftersOnly',
  'comm.edit': 'reason.draftersOnly',
  'comm.ai': 'reason.draftersOnly',
  'comm.submit': 'reason.draftersOnly',
  'comm.approve': 'reason.cfoOnly',
  'comm.reject': 'reason.cfoOnly',
  'audit.export': 'reason.exportRoles',
  'integration.refresh': 'reason.readOnly',
};

export interface Check {
  allowed: boolean;
  reasonKey?: TKey;
}

export type RecordArg = Task | Communication | undefined;

const isTask = (x: RecordArg): x is Task => !!x && 'ownerId' in x;
const isComm = (x: RecordArg): x is Communication => !!x && 'recipientEmail' in x;

export function can(person: Person, action: Action, record?: RecordArg): Check {
  const level = MATRIX[action][person.role];

  // Segregation of duties takes precedence over the role reason.
  if ((action === 'comm.approve' || action === 'comm.reject') && isComm(record) && record.status === 'submitted') {
    if (record.createdBy === person.id || record.lastEditedBy === person.id) {
      return { allowed: false, reasonKey: 'reason.sod' };
    }
  }

  if (level === 'no') {
    if (person.role === 'internal_audit') return { allowed: false, reasonKey: 'reason.readOnly' };
    return { allowed: false, reasonKey: ROLE_REASON[action] ?? 'reason.notAllowed' };
  }

  if (level === 'own' && isTask(record) && record.ownerId !== person.id) {
    return { allowed: false, reasonKey: 'reason.ownerOnly' };
  }

  if (action === 'task.chase' && isTask(record) && record.status === 'done') {
    return { allowed: false, reasonKey: 'reason.taskDone' };
  }
  if (action === 'comm.edit' || action === 'comm.ai') {
    if (isComm(record) && record.status !== 'draft' && record.status !== 'rejected') {
      return { allowed: false, reasonKey: 'reason.notEditable' };
    }
  }
  if (action === 'comm.submit' && isComm(record) && record.status !== 'draft') {
    return { allowed: false, reasonKey: 'reason.onlyDraftSubmit' };
  }
  if ((action === 'comm.approve' || action === 'comm.reject') && isComm(record) && record.status !== 'submitted') {
    return { allowed: false, reasonKey: 'reason.notSubmitted' };
  }
  return { allowed: true };
}
