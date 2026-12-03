import { PEOPLE, PERMISSION_MATRIX } from '../data/seed.ts';
import type { OpenRole, Permission, Person, PersonId, Proposal } from './types.ts';
export interface Gate { allowed: boolean; reason?: string }
export const personById = (id?: PersonId) => PEOPLE.find((person) => person.id === id);
export const can = (person: Person, permission: Permission) => PERMISSION_MATRIX[person.role].includes(permission);
export function permissionGate(person: Person, permission: Permission, role?: OpenRole): Gate {
  if (!can(person, permission)) return { allowed: false, reason: person.role === 'productivity_manager' ? 'deny.readOnly' : 'deny.role' };
  if (role && person.role === 'operations_manager' && role.location !== 'Saudi Arabia') return { allowed: false, reason: 'deny.location' };
  return { allowed: true };
}
export function proposalGate(person: Person, permission: Permission, role: OpenRole, proposal: Proposal): Gate {
  // Check the maker guard independently of role so its reason stays explicit.
  if ((permission === 'approve_proposal' || permission === 'reject_proposal')
    && (proposal.createdBy === person.id || proposal.lastEditedBy === person.id)) {
    return { allowed: false, reason: 'deny.sod' };
  }
  const gate = permissionGate(person, permission, role);
  if (!gate.allowed) return gate;
  if (['draft_proposal', 'run_ai', 'submit_proposal'].includes(permission) && proposal.status !== 'draft') return { allowed: false, reason: 'deny.draft' };
  if (['approve_proposal', 'reject_proposal'].includes(permission) && proposal.status !== 'submitted') return { allowed: false, reason: 'deny.submitted' };
  return { allowed: true };
}
