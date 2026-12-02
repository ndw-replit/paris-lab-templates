import type { TranslationKey } from '@/i18n/translations';
import type {
  Check,
  Invoice,
  MatchResult,
  Person,
  PersonId,
  Resolution,
  ResolutionAction,
  RoleCode,
} from './types';

export type PermissionCode =
  | 'invoice.view'
  | 'invoice.editFields'
  | 'invoice.linkPo'
  | 'invoice.addEvidence'
  | 'matching.run'
  | 'resolution.draft'
  | 'resolution.aiDraft'
  | 'resolution.edit'
  | 'resolution.submit'
  | 'resolution.approve'
  | 'resolution.reject'
  | 'audit.view'
  | 'audit.export'
  | 'integration.refresh'
  | 'workspace.reset'
  | 'role.switch';

export type Grant = 'full' | 'limited' | 'none';

/** Ordered list used by the Roles & permissions matrix. */
export const PERMISSION_GROUPS: { groupKey: TranslationKey; permissions: PermissionCode[] }[] = [
  { groupKey: 'permGroup.invoices', permissions: ['invoice.view', 'invoice.editFields', 'invoice.linkPo', 'invoice.addEvidence', 'matching.run'] },
  {
    groupKey: 'permGroup.resolutions',
    permissions: ['resolution.draft', 'resolution.aiDraft', 'resolution.edit', 'resolution.submit', 'resolution.approve', 'resolution.reject'],
  },
  { groupKey: 'permGroup.governance', permissions: ['audit.view', 'audit.export', 'integration.refresh', 'workspace.reset', 'role.switch'] },
];

export const ROLES: RoleCode[] = ['cfo', 'ap_accountant', 'procurement_lead', 'internal_audit'];

/** The full permission matrix. "limited" = Procurement Lead, supplier corrections only. */
export const PERMISSION_MATRIX: Record<RoleCode, Record<PermissionCode, Grant>> = {
  cfo: {
    'invoice.view': 'full',
    'invoice.editFields': 'none',
    'invoice.linkPo': 'none',
    'invoice.addEvidence': 'none',
    'matching.run': 'full',
    'resolution.draft': 'none',
    'resolution.aiDraft': 'none',
    'resolution.edit': 'none',
    'resolution.submit': 'none',
    'resolution.approve': 'full',
    'resolution.reject': 'full',
    'audit.view': 'full',
    'audit.export': 'full',
    'integration.refresh': 'full',
    'workspace.reset': 'full',
    'role.switch': 'full',
  },
  ap_accountant: {
    'invoice.view': 'full',
    'invoice.editFields': 'full',
    'invoice.linkPo': 'full',
    'invoice.addEvidence': 'full',
    'matching.run': 'full',
    'resolution.draft': 'full',
    'resolution.aiDraft': 'full',
    'resolution.edit': 'full',
    'resolution.submit': 'full',
    'resolution.approve': 'none',
    'resolution.reject': 'none',
    'audit.view': 'full',
    'audit.export': 'none',
    'integration.refresh': 'full',
    'workspace.reset': 'full',
    'role.switch': 'full',
  },
  procurement_lead: {
    'invoice.view': 'full',
    'invoice.editFields': 'none',
    'invoice.linkPo': 'full',
    'invoice.addEvidence': 'full',
    'matching.run': 'full',
    'resolution.draft': 'limited',
    'resolution.aiDraft': 'limited',
    'resolution.edit': 'limited',
    'resolution.submit': 'limited',
    'resolution.approve': 'none',
    'resolution.reject': 'none',
    'audit.view': 'full',
    'audit.export': 'none',
    'integration.refresh': 'full',
    'workspace.reset': 'full',
    'role.switch': 'full',
  },
  internal_audit: {
    'invoice.view': 'full',
    'invoice.editFields': 'none',
    'invoice.linkPo': 'none',
    'invoice.addEvidence': 'none',
    'matching.run': 'none',
    'resolution.draft': 'none',
    'resolution.aiDraft': 'none',
    'resolution.edit': 'none',
    'resolution.submit': 'none',
    'resolution.approve': 'none',
    'resolution.reject': 'none',
    'audit.view': 'full',
    'audit.export': 'full',
    'integration.refresh': 'none',
    'workspace.reset': 'full',
    'role.switch': 'full',
  },
};

/** Resolution actions each role may propose. */
export const ALLOWED_RESOLUTION_ACTIONS: Record<RoleCode, ResolutionAction[]> = {
  cfo: [],
  ap_accountant: ['hold', 'request_correction', 'confirm_po', 'release'],
  procurement_lead: ['request_correction'],
  internal_audit: [],
};

export const RESOLUTION_ACTIONS: ResolutionAction[] = ['hold', 'request_correction', 'confirm_po', 'release'];

/** Minimum length for an explicit release justification on a duplicate. */
export const MIN_RELEASE_JUSTIFICATION = 20;

const ALLOW: Check = { allowed: true };
const deny = (reasonKey: TranslationKey, params?: Record<string, string | number>): Check => ({
  allowed: false,
  reasonKey,
  params,
});

export function grantFor(role: RoleCode, permission: PermissionCode): Grant {
  return PERMISSION_MATRIX[role][permission];
}

/** Role-level check with a short, specific reason when denied. */
export function checkPermission(person: Person, permission: PermissionCode): Check {
  if (grantFor(person.role, permission) !== 'none') return ALLOW;
  if (person.role === 'internal_audit') return deny('deny.readOnly');
  return deny(`deny.${permission}` as TranslationKey);
}

// ---------------------------------------------------------------------------
// Record-level checks (role + state + segregation of duties)
// ---------------------------------------------------------------------------

export function checkEditFields(person: Person): Check {
  return checkPermission(person, 'invoice.editFields');
}

export function checkLinkPo(person: Person, match: MatchResult | undefined): Check {
  const role = checkPermission(person, 'invoice.linkPo');
  if (!role.allowed) return role;
  if (!match?.flagged) return deny('deny.notException');
  return ALLOW;
}

export function checkAddEvidence(person: Person): Check {
  return checkPermission(person, 'invoice.addEvidence');
}

/** Can the person start a new resolution (manual or AI) for this invoice? */
export function checkCreateResolution(person: Person, match: MatchResult | undefined, existing: Resolution | undefined): Check {
  const role = checkPermission(person, 'resolution.draft');
  if (!role.allowed) return role;
  if (!match?.flagged) return deny('deny.notException');
  if (existing) return checkEditResolution(person, existing);
  return ALLOW;
}

export function checkAiDraft(person: Person, match: MatchResult | undefined, existing: Resolution | undefined): Check {
  const role = checkPermission(person, 'resolution.aiDraft');
  if (!role.allowed) return role;
  return checkCreateResolution(person, match, existing);
}

export function checkEditResolution(person: Person, resolution: Resolution): Check {
  const role = checkPermission(person, 'resolution.edit');
  if (!role.allowed) return role;
  if (resolution.status === 'submitted') return deny('deny.status.locked');
  if (resolution.status === 'approved') return deny('deny.status.final');
  if (person.role === 'procurement_lead' && resolution.action !== 'request_correction') {
    return deny('deny.procurement.actionLimited');
  }
  return ALLOW;
}

export function checkActionAllowed(person: Person, action: ResolutionAction): Check {
  if (ALLOWED_RESOLUTION_ACTIONS[person.role].includes(action)) return ALLOW;
  if (person.role === 'procurement_lead') return deny('deny.procurement.actionLimited');
  return checkPermission(person, 'resolution.draft');
}

/** Content rules that must hold before a resolution can be submitted or approved. */
export function checkResolutionContent(
  invoice: Invoice,
  match: MatchResult | undefined,
  draft: Pick<Resolution, 'action' | 'explanation' | 'releaseJustification'>,
): Check {
  if (!draft.explanation.trim()) return deny('deny.explanationRequired');
  if (match?.reason === 'duplicate' && draft.action === 'release') {
    if (draft.releaseJustification.trim().length < MIN_RELEASE_JUSTIFICATION) {
      return deny('deny.duplicateNeedsJustification');
    }
  }
  if (draft.action === 'confirm_po' && !(invoice.linkedPo ?? invoice.current.poNumber)) {
    return deny('deny.confirmPoNeedsLink');
  }
  return ALLOW;
}

export function checkSubmit(person: Person, invoice: Invoice, match: MatchResult | undefined, resolution: Resolution): Check {
  const role = checkPermission(person, 'resolution.submit');
  if (!role.allowed) return role;
  if (resolution.status === 'submitted') return deny('deny.status.alreadySubmitted');
  if (resolution.status === 'approved') return deny('deny.status.final');
  const action = checkActionAllowed(person, resolution.action);
  if (!action.allowed) return action;
  return checkResolutionContent(invoice, match, resolution);
}

/** Segregation of duties: the creator or last editor can never approve or reject. */
export function checkSegregation(personId: PersonId, resolution: Resolution): Check {
  if (resolution.createdBy === personId) return deny('deny.sod.creator');
  if (resolution.lastEditedBy === personId) return deny('deny.sod.editor');
  return ALLOW;
}

export function checkDecision(
  person: Person,
  resolution: Resolution,
  kind: 'approve' | 'reject',
  invoice?: Invoice,
  match?: MatchResult,
): Check {
  const sod = checkSegregation(person.id, resolution);
  // Segregation of duties is the more specific reason, so it is reported first.
  if (!sod.allowed) return sod;
  const role = checkPermission(person, kind === 'approve' ? 'resolution.approve' : 'resolution.reject');
  if (!role.allowed) return role;
  if (resolution.status !== 'submitted') {
    return deny(resolution.status === 'approved' ? 'deny.status.final' : 'deny.status.notSubmitted');
  }
  if (kind === 'approve' && invoice) return checkResolutionContent(invoice, match, resolution);
  return ALLOW;
}
