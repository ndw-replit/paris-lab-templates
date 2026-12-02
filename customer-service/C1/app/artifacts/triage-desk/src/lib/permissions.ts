import type { RoleKey } from "@/data/seed";

export type Permission =
  | "ticket.assignOwner" | "ticket.editTriage" | "reply.draft" | "reply.submit"
  | "reply.approve" | "update.approve" | "problem.assignOwner"
  | "problem.create" | "problem.edit" | "problem.link" | "update.draft" | "update.submit"
  | "audit.export" | "integration.refresh" | "workspace.reset" | "role.switch" | "view.all";

export const PERMISSION_GROUPS: { group: string; perms: Permission[] }[] = [
  { group: "tickets", perms: ["ticket.assignOwner", "ticket.editTriage", "reply.draft", "reply.submit"] },
  { group: "approvals", perms: ["reply.approve", "update.approve"] },
  { group: "problems", perms: ["problem.create", "problem.edit", "problem.link", "problem.assignOwner", "update.draft", "update.submit"] },
  { group: "governance", perms: ["audit.export", "integration.refresh", "workspace.reset", "role.switch", "view.all"] },
];

export const MATRIX: Record<Permission, RoleKey[]> = {
  "ticket.assignOwner": ["agent"],
  "ticket.editTriage": ["agent"],
  "reply.draft": ["agent"],
  "reply.submit": ["agent"],
  "reply.approve": ["lead"],
  "update.approve": ["lead"],
  "problem.assignOwner": ["lead"],
  "problem.create": ["coordinator"],
  "problem.edit": ["coordinator"],
  "problem.link": ["coordinator"],
  "update.draft": ["coordinator"],
  "update.submit": ["coordinator"],
  "audit.export": ["auditor"],
  "integration.refresh": ["lead", "agent", "coordinator"],
  "workspace.reset": ["lead", "agent", "coordinator", "auditor"],
  "role.switch": ["lead", "agent", "coordinator", "auditor"],
  "view.all": ["lead", "agent", "coordinator", "auditor"],
};

export const can = (role: RoleKey, p: Permission) => MATRIX[p].includes(role);

/** Returns null if allowed, otherwise an i18n descriptor for the reason. */
export function denial(role: RoleKey, p: Permission): { key: string; vars?: Record<string, string> } | null {
  if (can(role, p)) return null;
  if (role === "auditor") return { key: "deny.readonly" };
  const allowed = MATRIX[p];
  if (allowed.length === 1) return { key: "deny.only", vars: { roleKey: allowed[0], permKey: p } };
  return { key: "deny.generic", vars: { permKey: p } };
}

export interface SodItem { createdBy: string | null; lastEditedBy: string | null }
export const sodBlocked = (item: SodItem, person: string) =>
  item.createdBy === person || item.lastEditedBy === person;
