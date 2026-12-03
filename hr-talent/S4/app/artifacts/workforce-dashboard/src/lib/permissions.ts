import type { Decision, NeedId, Person, Role } from "@/data/types";
export type PermAction = "view_figures" | "adjust_sliders" | "draft_decision" | "submit_decision" | "approve_decision" | "export_audit" | "refresh_integrations" | "reset_workspace" | "switch_role";
export type Grant = "all" | "saudi" | "none";
export type ReasonKey = "role" | "scope" | "sod" | "locked" | "notSubmitted" | "notDraft" | "emptyText" | "unsaved" | "syncing" | "infeasible" | "comment";
export interface Gate { allowed: boolean; reasonKey: ReasonKey | null }
export const PERM_ACTIONS: PermAction[] = ["view_figures", "adjust_sliders", "draft_decision", "submit_decision", "approve_decision", "export_audit", "refresh_integrations", "reset_workspace", "switch_role"];
export const ROLES: Role[] = ["compensation_manager", "workforce_analyst", "saudi_operations_manager", "finance_partner"];
export const MATRIX: Record<Role, Record<PermAction, Grant>> = {
  compensation_manager: { view_figures: "all", adjust_sliders: "none", draft_decision: "none", submit_decision: "none", approve_decision: "all", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  workforce_analyst: { view_figures: "all", adjust_sliders: "all", draft_decision: "all", submit_decision: "all", approve_decision: "none", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  saudi_operations_manager: { view_figures: "all", adjust_sliders: "saudi", draft_decision: "saudi", submit_decision: "saudi", approve_decision: "none", export_audit: "none", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
  finance_partner: { view_figures: "all", adjust_sliders: "none", draft_decision: "none", submit_decision: "none", approve_decision: "none", export_audit: "all", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
};
export const allowed: Gate = { allowed: true, reasonKey: null };
const denied = (reasonKey: ReasonKey): Gate => ({ allowed: false, reasonKey });
export function can(person: Person, action: PermAction, ctx?: { scope?: NeedId }): Gate {
  const grant = MATRIX[person.role][action];
  return grant === "none" ? denied("role") : grant === "saudi" && ctx?.scope !== "saudi" ? denied("scope") : allowed;
}
export const isSodBlocked = (person: Person, d: Decision) => person.id === d.createdBy || person.id === d.lastEditedBy;
export function canDecision(person: Person, op: "edit" | "ai_draft" | "submit" | "approve" | "reject", d: Decision): Gate {
  if (op === "approve" || op === "reject") {
    if (d.status !== "submitted") return denied("notSubmitted");
    if (isSodBlocked(person, d)) return denied("sod");
    return can(person, "approve_decision", { scope: d.needId });
  }
  const gate = can(person, op === "submit" ? "submit_decision" : "draft_decision", { scope: d.needId });
  if (!gate.allowed) return gate;
  if (d.status === "submitted" || d.status === "approved") return denied("locked");
  if (op === "submit") {
    if (d.status !== "draft") return denied("notDraft");
    if (!d.text.trim() && !d.textCode) return denied("emptyText");
    if (!d.result.feasible) return denied("infeasible");
  }
  return allowed;
}
