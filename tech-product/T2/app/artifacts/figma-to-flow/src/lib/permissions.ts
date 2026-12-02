import type { Pack, PersonId, RoleCode } from "@/data/types";
import type { TKey } from "@/i18n/translations";

export type Permission =
  | "flow.edit" | "gaps.edit" | "a11y.edit" | "booking.manage" | "research.edit" | "research.ai"
  | "pack.draft" | "pack.submit" | "pack.approve" | "integration.refresh" | "audit.export" | "workspace.reset";

/** The single permission map. Used by every button and re-checked inside every store mutation. */
export const PERMISSIONS: Record<Permission, RoleCode[]> = {
  "flow.edit": ["designer"],
  "gaps.edit": ["designer"],
  "a11y.edit": ["designer"],
  "booking.manage": ["researcher"],
  "research.edit": ["designer", "researcher"],
  "research.ai": ["researcher"],
  "pack.draft": ["designer", "researcher"],
  "pack.submit": ["designer", "researcher"],
  "pack.approve": ["director"],
  "integration.refresh": ["director", "designer", "researcher"],
  "audit.export": ["director", "auditor"],
  "workspace.reset": ["director", "designer", "researcher"],
};

export const PERMISSION_LIST = Object.keys(PERMISSIONS) as Permission[];
export const ROLES: RoleCode[] = ["director", "designer", "researcher", "auditor"];

export function can(role: RoleCode, perm: Permission): boolean {
  return PERMISSIONS[perm].includes(role);
}

/** Translation key explaining why, or null when allowed. */
export function denyReason(role: RoleCode, perm: Permission): TKey | null {
  if (can(role, perm)) return null;
  if (role === "auditor") return "deny.readOnly";
  return `deny.${perm}` as TKey;
}

/** Approval check including segregation of duties (SoD message takes priority). */
export function approvalBlock(role: RoleCode, personId: PersonId, pack: Pack): TKey | null {
  if (pack.lastEditedBy === personId) return "deny.sodEdited";
  if (pack.createdBy === personId) return "deny.sodCreated";
  const r = denyReason(role, "pack.approve");
  if (r) return r;
  if (pack.status !== "submitted") return "deny.notSubmitted";
  return null;
}
