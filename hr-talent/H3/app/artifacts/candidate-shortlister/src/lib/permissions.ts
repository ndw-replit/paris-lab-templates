import { PERMISSION_MATRIX, PEOPLE } from '@/data/seed';
import type { Decision, Permission, Person, PersonId } from '@/lib/types';

export function can(person: Person, permission: Permission): boolean {
  return PERMISSION_MATRIX[person.role].includes(permission);
}

export function personById(id: PersonId | undefined): Person | undefined {
  return PEOPLE.find((p) => p.id === id);
}

export interface Gate {
  allowed: boolean;
  /** translation key explaining why not */
  reason?: string;
}

/** Role-based reason key for a denied permission. */
export function denyKey(person: Person, permission: Permission): string {
  if (person.role === 'internal_audit') return 'deny.readOnly';
  return `deny.${permission}`;
}

export function gate(person: Person, permission: Permission): Gate {
  return can(person, permission) ? { allowed: true } : { allowed: false, reason: denyKey(person, permission) };
}

/** Segregation of duties: creator or last editor may not approve or reject. */
export function sodKey(person: Person, d: Decision): string | null {
  if (d.lastEditedBy === person.id) return 'sod.edited';
  if (d.createdBy === person.id) return 'sod.created';
  return null;
}

export interface DecisionGates {
  editRecommendation: Gate;
  editAssessment: Gate;
  runAi: Gate;
  submit: Gate;
  approve: Gate;
  reject: Gate;
  revise: Gate;
  sod: string | null;
}

function draftOnly(person: Person, d: Decision, perm: Permission): Gate {
  if (!can(person, perm)) return gate(person, perm);
  if (d.status !== 'draft') return { allowed: false, reason: 'gate.lockedDraftOnly' };
  return { allowed: true };
}

function decideGate(person: Person, d: Decision, perm: Permission, sod: string | null): Gate {
  if (d.status !== 'submitted') return { allowed: false, reason: 'gate.notSubmitted' };
  if (sod) return { allowed: false, reason: sod };
  return gate(person, perm);
}

export function decisionGates(person: Person, d: Decision): DecisionGates {
  const sod = sodKey(person, d);
  let revise: Gate = gate(person, 'revise_rejected');
  if (revise.allowed && d.status !== 'rejected') revise = { allowed: false, reason: 'gate.notRejected' };
  return {
    editRecommendation: draftOnly(person, d, 'draft_recommendation'),
    editAssessment: draftOnly(person, d, 'edit_assessment'),
    runAi: draftOnly(person, d, 'run_ai_assessment'),
    submit: draftOnly(person, d, 'submit_decision'),
    approve: decideGate(person, d, 'approve_decision', sod),
    reject: decideGate(person, d, 'reject_decision', sod),
    revise,
    sod: d.status === 'submitted' ? sod : null,
  };
}
