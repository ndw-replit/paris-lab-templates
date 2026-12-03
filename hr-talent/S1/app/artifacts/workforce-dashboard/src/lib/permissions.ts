import type { Person, Role, Scope, Summary } from "@/data/types";
export type PermAction = "view_figures" | "draft_summary" | "edit_summary" | "submit_summary" | "approve_summary" | "save_scenario" | "delete_scenario" | "export_audit" | "refresh_integrations" | "reset_workspace" | "switch_role";
export type Grant = "all" | "saudi" | "none";
export type ReasonKey = "role" | "scope" | "sod" | "locked" | "notSubmitted" | "notDraft" | "unsaved" | "emptyText" | "syncing" | "exists" | "invalid" | "inUse";
export interface Gate { allowed: boolean; reasonKey: ReasonKey | null }
export const PERM_ACTIONS: PermAction[] = ["view_figures", "draft_summary", "edit_summary", "submit_summary", "approve_summary", "save_scenario", "delete_scenario", "export_audit", "refresh_integrations", "reset_workspace", "switch_role"];
export const ROLES: Role[] = ["manager", "analyst", "operations", "finance"];
export const MATRIX: Record<Role, Record<PermAction, Grant>> = {
  manager: { view_figures: "all", draft_summary: "none", edit_summary: "none", submit_summary: "none", approve_summary: "all", save_scenario: "all", delete_scenario: "all", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  analyst: { view_figures: "all", draft_summary: "all", edit_summary: "all", submit_summary: "all", approve_summary: "none", save_scenario: "all", delete_scenario: "all", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  operations: { view_figures: "all", draft_summary: "saudi", edit_summary: "saudi", submit_summary: "saudi", approve_summary: "none", save_scenario: "saudi", delete_scenario: "saudi", export_audit: "none", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
  finance: { view_figures: "all", draft_summary: "none", edit_summary: "none", submit_summary: "none", approve_summary: "none", save_scenario: "none", delete_scenario: "none", export_audit: "all", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
};
const ok: Gate = { allowed: true, reasonKey: null };
const no = (reasonKey: ReasonKey): Gate => ({ allowed: false, reasonKey });
export function can(person: Person, action: PermAction, ctx?: { scope?: Scope }): Gate {
  const g = MATRIX[person.role][action];
  if (g === "none") return no("role");
  if (g === "saudi" && ctx?.scope && ctx.scope !== "saudi") return no("scope");
  return ok;
}
export type SummaryOp = "edit" | "ai_draft" | "submit" | "approve" | "reject";
export const isSodBlocked = (person: Person, s: Summary) => s.createdBy === person.id || s.lastEditedBy === person.id;
export function canSummary(person: Person, op: SummaryOp, s: Summary): Gate {
  const ctx = { scope: s.scope };
  if (op === "approve" || op === "reject") {
    if (s.status !== "submitted") return no("notSubmitted");
    if (isSodBlocked(person, s)) return no("sod");
    return can(person, "approve_summary", ctx);
  }
  const g = can(person, op === "edit" ? "edit_summary" : op === "ai_draft" ? "draft_summary" : "submit_summary", ctx);
  if (!g.allowed) return g;
  if (s.status === "submitted" || s.status === "approved") return no("locked");
  if (op === "submit" && s.status !== "draft") return no("notDraft");
  if (op === "submit" && !s.text.trim()) return no("emptyText");
  return ok;
}
