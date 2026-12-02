import type { TKey } from '@/i18n/translations';
import type { Proposal, RoleKey } from './types';

export type PermKey =
  | 'view'
  | 'run_matching'
  | 'choose_candidate'
  | 'edit_time'
  | 'submit_matched'
  | 'edit_comm'
  | 'record_gap'
  | 'ai_draft'
  | 'edit_cover'
  | 'submit_gap'
  | 'link_ops'
  | 'approve'
  | 'manager_review'
  | 'refresh'
  | 'export'
  | 'basic';

export const ROLES: RoleKey[] = ['lead', 'scheduler', 'procurement', 'auditor'];

export const MATRIX: Record<PermKey, RoleKey[]> = {
  view: ['lead', 'scheduler', 'procurement', 'auditor'],
  run_matching: ['scheduler'],
  choose_candidate: ['scheduler'],
  edit_time: ['scheduler'],
  submit_matched: ['scheduler'],
  edit_comm: ['scheduler'],
  record_gap: ['procurement'],
  ai_draft: ['procurement'],
  edit_cover: ['procurement'],
  submit_gap: ['procurement'],
  link_ops: ['procurement'],
  approve: ['lead'],
  manager_review: ['lead'],
  refresh: ['lead', 'scheduler', 'procurement'],
  export: ['lead', 'auditor'],
  basic: ['lead', 'scheduler', 'procurement', 'auditor'],
};

export const PERM_ORDER: PermKey[] = [
  'view',
  'run_matching',
  'choose_candidate',
  'edit_time',
  'submit_matched',
  'edit_comm',
  'record_gap',
  'ai_draft',
  'edit_cover',
  'submit_gap',
  'link_ops',
  'approve',
  'manager_review',
  'refresh',
  'export',
  'basic',
];

export interface Gate {
  ok: boolean;
  reason?: TKey;
}

export const can = (role: RoleKey, perm: PermKey) => MATRIX[perm].includes(role);

export function roleGate(role: RoleKey, perm: PermKey): Gate {
  if (can(role, perm)) return { ok: true };
  if (role === 'auditor') return { ok: false, reason: 'why_auditor' };
  const owners = MATRIX[perm];
  if (perm === 'export') return { ok: false, reason: 'why_export' };
  if (owners.includes('lead')) return { ok: false, reason: 'why_only_lead' };
  if (owners.includes('procurement')) return { ok: false, reason: 'why_only_procurement' };
  return { ok: false, reason: 'why_only_scheduler' };
}

export function lockGate(p: Proposal): Gate {
  if (p.status === 'Submitted') return { ok: false, reason: 'why_locked_submitted' };
  if (p.status === 'Approved') return { ok: false, reason: 'why_locked_approved' };
  return { ok: true };
}

/** Role first, then record lock. */
export function editGate(role: RoleKey, perm: PermKey, p: Proposal): Gate {
  const r = roleGate(role, perm);
  if (!r.ok) return r;
  return lockGate(p);
}

export function submitGate(role: RoleKey, p: Proposal, gap: boolean): Gate {
  const g = editGate(role, gap ? 'submit_gap' : 'submit_matched', p);
  if (!g.ok) return g;
  if (gap) {
    if (!p.coverType || !p.coverRequestText.trim()) return { ok: false, reason: 'why_need_cover' };
  } else if (!p.technicianId) return { ok: false, reason: 'why_need_tech' };
  return { ok: true };
}

export const sodApplies = (personId: string, p: Proposal) => p.createdBy === personId || p.lastEditedBy === personId;

export function decideGate(personId: string, role: RoleKey, p: Proposal): Gate & { sod: boolean } {
  const sod = sodApplies(personId, p);
  const r = roleGate(role, 'approve');
  if (!r.ok) return { ...r, sod };
  if (sod) return { ok: false, reason: 'why_sod', sod };
  if (p.status !== 'Submitted') return { ok: false, reason: 'why_not_submitted', sod };
  return { ok: true, sod };
}
