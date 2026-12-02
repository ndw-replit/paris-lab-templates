import type { Role } from "@/data/seed";

export const ACTIONS = [
  "view_schedule",
  "draft_reassignment",
  "draft_resource",
  "draft_vehicle",
  "submit_change",
  "approve_change",
  "reject_change",
  "update_progress",
  "suggest_fix",
  "export_audit",
  "refresh_integration",
  "reset_workspace",
  "switch_role",
] as const;
export type Action = (typeof ACTIONS)[number];

export const ROLES: Role[] = ["director", "dispatcher", "fleet", "auditor"];

export const MATRIX: Record<Role, Action[]> = {
  director: ["view_schedule", "approve_change", "reject_change", "export_audit", "refresh_integration", "reset_workspace", "switch_role"],
  dispatcher: [
    "view_schedule",
    "draft_reassignment",
    "draft_resource",
    "submit_change",
    "update_progress",
    "suggest_fix",
    "refresh_integration",
    "reset_workspace",
    "switch_role",
  ],
  fleet: ["view_schedule", "draft_vehicle", "submit_change", "suggest_fix", "refresh_integration", "reset_workspace", "switch_role"],
  auditor: ["view_schedule", "export_audit", "reset_workspace", "switch_role"],
};

export function can(role: Role, action: Action): boolean {
  return MATRIX[role].includes(action);
}

/** Translation key + params explaining why an action is denied, or null if allowed. */
export function denyReason(role: Role, action: Action): { key: string; params?: Record<string, string> } | null {
  if (can(role, action)) return null;
  if (role === "auditor") return { key: "perm.readOnly" };
  return { key: "perm.notAllowed", params: { action } };
}
