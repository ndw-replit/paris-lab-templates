import type { PersonId, RoleKey } from './types';

/**
 * Every user action is guarded by one of these permissions.
 * The Admin > Roles & permissions tab renders this matrix directly.
 */
export const PERMISSIONS = [
  'feedback.view',
  'feedback.classify',
  'theme.prioritize',
  'story.create',
  'story.edit',
  'booking.view',
  'booking.create',
  'booking.update',
  'brief.view',
  'brief.edit',
  'brief.aiDraft',
  'brief.submit',
  'brief.pilotScope',
  'brief.approve',
  'audit.view',
  'audit.export',
  'admin.view',
  'integration.refresh',
  'workspace.reset',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Groups used to lay out the permission matrix. */
export const PERMISSION_GROUPS: { group: string; permissions: Permission[] }[] = [
  {
    group: 'feedback',
    permissions: [
      'feedback.view',
      'feedback.classify',
      'theme.prioritize',
      'story.create',
      'story.edit',
    ],
  },
  {
    group: 'booking',
    permissions: ['booking.view', 'booking.create', 'booking.update'],
  },
  {
    group: 'brief',
    permissions: [
      'brief.view',
      'brief.edit',
      'brief.aiDraft',
      'brief.submit',
      'brief.pilotScope',
      'brief.approve',
    ],
  },
  {
    group: 'governance',
    permissions: [
      'audit.view',
      'audit.export',
      'admin.view',
      'integration.refresh',
      'workspace.reset',
    ],
  },
];

export const ROLE_PERMISSIONS: Record<RoleKey, Permission[]> = {
  // Sofia Rinaldi — approves or rejects product briefs; reads feedback and booking journeys.
  itDirector: [
    'feedback.view',
    'booking.view',
    'brief.view',
    'brief.approve',
    'audit.view',
    'admin.view',
    'integration.refresh',
    'workspace.reset',
  ],
  // Camille Roux — creates, edits and submits briefs; manages themes, stories and pilot scope; creates and updates bookings.
  productManager: [
    'feedback.view',
    'feedback.classify',
    'theme.prioritize',
    'story.create',
    'story.edit',
    'booking.view',
    'booking.create',
    'booking.update',
    'brief.view',
    'brief.edit',
    'brief.aiDraft',
    'brief.submit',
    'brief.pilotScope',
    'audit.view',
    'admin.view',
    'integration.refresh',
    'workspace.reset',
  ],
  // Nadia Haddad — classifies feedback, edits stories and bookings; drafts and submits briefs.
  customerServiceLead: [
    'feedback.view',
    'feedback.classify',
    'story.edit',
    'booking.view',
    'booking.update',
    'brief.view',
    'brief.edit',
    'brief.aiDraft',
    'brief.submit',
    'audit.view',
    'admin.view',
    'workspace.reset',
  ],
  // Paul Girard — read-only everywhere; can export the audit trail.
  internalAudit: [
    'feedback.view',
    'booking.view',
    'brief.view',
    'audit.view',
    'audit.export',
    'admin.view',
  ],
};

export function roleCan(role: RoleKey, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Segregation of duties: whoever created or last edited an item can't approve or reject it.
 */
export function blockedBySegregation(
  personId: PersonId,
  item: { createdBy: PersonId; updatedBy: PersonId },
): boolean {
  return item.createdBy === personId || item.updatedBy === personId;
}
