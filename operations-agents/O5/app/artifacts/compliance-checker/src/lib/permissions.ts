import type { Gap, Person, RoleCode } from '@/lib/types';
import type { TKey } from '@/i18n/translations';
import { personName } from '@/data/seed';

export type PermAction =
  | 'view' | 'run_checks' | 'edit_request' | 'ai_draft' | 'attach_evidence' | 'assign_owner'
  | 'edit_due_date' | 'submit_packet' | 'approve_reject' | 'refresh_integrations' | 'export_audit' | 'reset_workspace';

export const PERM_ACTIONS: PermAction[] = [
  'view', 'run_checks', 'edit_request', 'ai_draft', 'attach_evidence', 'assign_owner',
  'edit_due_date', 'submit_packet', 'approve_reject', 'refresh_integrations', 'export_audit', 'reset_workspace',
];

export interface PermResult { allowed: boolean; reasonKey?: TKey; vars?: Record<string, string> }

const OK: PermResult = { allowed: true };
const no = (reasonKey: TKey, vars?: Record<string, string>): PermResult => ({ allowed: false, reasonKey, vars });

const PACKET_ACTIONS: PermAction[] = ['edit_request', 'ai_draft', 'attach_evidence', 'assign_owner', 'edit_due_date', 'submit_packet'];

export function can(person: Person, action: PermAction, gap?: Gap | null): PermResult {
  const role = person.role;
  if (action === 'view') return OK;
  if (role === 'auditor' && action !== 'export_audit') return no('reason.readOnly');
  switch (action) {
    case 'run_checks':
      return role === 'analyst' ? OK : no('reason.analystOnly');
    case 'approve_reject':
      return role === 'director' ? OK : no('reason.directorOnly');
    case 'refresh_integrations':
    case 'reset_workspace':
      return OK;
    case 'export_audit':
      return role === 'auditor' || role === 'director' ? OK : no('reason.exportRoles');
    default:
      if (PACKET_ACTIONS.includes(action)) {
        if (role === 'analyst') return OK;
        if (role === 'legal') return !gap || gap.rule === 'dpa' ? (gap ? OK : OK) : no('reason.dpaOnly');
        return no('reason.directorNoEdit');
      }
      return no('reason.readOnly');
  }
}

export type MatrixValue = 'allowed' | 'dpa_only' | 'denied';
export function matrixValue(role: RoleCode, action: PermAction): MatrixValue {
  if (role === 'legal' && PACKET_ACTIONS.includes(action)) return 'dpa_only';
  const p = { id: 'x', firstName: '', lastName: '', role };
  return can(p, action).allowed ? 'allowed' : 'denied';
}

/** Packet-level lock independent of role. */
export function packetLock(gap: Gap): PermResult {
  if (gap.resolvedAt) return no('reason.resolvedLocked');
  if (gap.packet.approvalStatus === 'submitted') return no('reason.awaiting');
  return OK;
}

export function canEditPacket(person: Person, gap: Gap, action: PermAction = 'edit_request'): PermResult {
  const r = can(person, action, gap);
  if (!r.allowed) return r;
  return packetLock(gap);
}

export function canSubmit(person: Person, gap: Gap): PermResult {
  const r = canEditPacket(person, gap, 'submit_packet');
  if (!r.allowed) return r;
  if (gap.packet.approvalStatus !== 'draft') return no('reason.editToDraft');
  if (!gap.packet.requestText.trim()) return no('reason.emptyRequest');
  return OK;
}

export interface SodBlock { name: string; kind: 'created' | 'edited' }
export function sodBlock(person: Person, gap: Gap): SodBlock | null {
  if (gap.packet.lastEditedBy === person.id) return { name: personName(person.id), kind: 'edited' };
  if (gap.packet.createdBy === person.id) return { name: personName(person.id), kind: 'created' };
  return null;
}

export function canDecide(person: Person, gap: Gap): PermResult {
  const sod = sodBlock(person, gap);
  if (sod) return no(sod.kind === 'edited' ? 'reason.sodEdited' : 'reason.sodCreated', { name: sod.name });
  const r = can(person, 'approve_reject', gap);
  if (!r.allowed) return r;
  if (gap.resolvedAt) return no('reason.resolvedLocked');
  if (gap.packet.approvalStatus !== 'submitted') return no('reason.notSubmitted');
  return OK;
}
