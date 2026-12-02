import type { Booking, PersonId, RoleId } from './types';

/** Every permission checked by the app. Order = order in the Admin matrix. */
export const PERMISSIONS = [
  'assets.view',
  'custody.view',
  'custody.manage',
  'labels.view',
  'labels.print',
  'bookings.view',
  'bookings.create',
  'bookings.edit',
  'bookings.submit',
  'bookings.approve',
  'bookings.reject',
  'ai.draft',
  'audit.view',
  'audit.export',
  'integrations.view',
  'integrations.refresh',
  'permissions.view',
  'workspace.reset',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES: RoleId[] = ['director', 'planner', 'coordinator', 'auditor'];

const ALL_ROLES: RoleId[] = ROLES;

/** Permission matrix (single source of truth for UI checks and the Admin page). */
export const PERMISSION_MATRIX: Record<Permission, RoleId[]> = {
  'assets.view': ALL_ROLES,
  'custody.view': ALL_ROLES,
  'custody.manage': ['coordinator'],
  'labels.view': ALL_ROLES,
  'labels.print': ['planner', 'coordinator'],
  'bookings.view': ALL_ROLES,
  'bookings.create': ['planner', 'coordinator'],
  'bookings.edit': ['planner', 'coordinator'],
  'bookings.submit': ['planner', 'coordinator'],
  'bookings.approve': ['director'],
  'bookings.reject': ['director'],
  'ai.draft': ['planner', 'coordinator'],
  'audit.view': ALL_ROLES,
  'audit.export': ['auditor'],
  'integrations.view': ALL_ROLES,
  'integrations.refresh': ['director', 'planner', 'coordinator'],
  'permissions.view': ALL_ROLES,
  'workspace.reset': ALL_ROLES,
};

export function roleCan(role: RoleId, permission: Permission): boolean {
  return PERMISSION_MATRIX[permission].includes(role);
}

export function rolesWith(permission: Permission): RoleId[] {
  return PERMISSION_MATRIX[permission];
}

/**
 * Why a booking action is blocked for a person (null = allowed).
 * - no_permission: the role lacks the permission (see rolesWith()).
 * - wrong_status: the booking is not in a status that allows the action.
 * - sod_creator / sod_editor: segregation of duties — the person created or
 *   last edited the booking, so they cannot approve or reject it.
 */
export type BookingBlock =
  | { reason: 'no_permission'; permission: Permission }
  | { reason: 'wrong_status'; status: Booking['status'] }
  | { reason: 'sod_creator' }
  | { reason: 'sod_editor' };

export function editBlock(booking: Booking, role: RoleId): BookingBlock | null {
  if (!roleCan(role, 'bookings.edit')) return { reason: 'no_permission', permission: 'bookings.edit' };
  if (booking.status !== 'draft' && booking.status !== 'rejected')
    return { reason: 'wrong_status', status: booking.status };
  return null;
}

export function submitBlock(booking: Booking, role: RoleId): BookingBlock | null {
  if (!roleCan(role, 'bookings.submit')) return { reason: 'no_permission', permission: 'bookings.submit' };
  if (booking.status !== 'draft') return { reason: 'wrong_status', status: booking.status };
  return null;
}

/** Shared by approve and reject: both are approval decisions. */
export function decisionBlock(
  booking: Booking,
  personId: PersonId,
  role: RoleId,
  permission: 'bookings.approve' | 'bookings.reject' = 'bookings.approve',
): BookingBlock | null {
  if (!roleCan(role, permission)) return { reason: 'no_permission', permission };
  if (booking.status !== 'submitted') return { reason: 'wrong_status', status: booking.status };
  if (booking.createdBy === personId) return { reason: 'sod_creator' };
  if (booking.lastEditedBy === personId) return { reason: 'sod_editor' };
  return null;
}
