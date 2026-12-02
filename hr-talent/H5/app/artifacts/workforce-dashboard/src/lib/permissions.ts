import type { Person, Role, Summary } from "@/data/types";

export type PermAction =
  | "view_figures" | "draft_summary" | "edit_summary" | "submit_summary" | "approve_summary"
  | "save_scenario" | "export_audit" | "refresh_integrations" | "reset_workspace" | "switch_role";
export type Grant = "all" | "lyon_grenoble" | "none";
export type ReasonKey = "role" | "scope" | "sod" | "locked" | "notSubmitted" | "notDraft" | "unsaved" | "emptyText" | "syncing" | "exists";
export interface Gate { allowed: boolean; reasonKey: ReasonKey | null }

export const PERM_ACTIONS: PermAction[] = [
  "view_figures", "draft_summary", "edit_summary", "submit_summary", "approve_summary",
  "save_scenario", "export_audit", "refresh_integrations", "reset_workspace", "switch_role",
];
export const ROLES: Role[] = ["hr_director", "workforce_analyst", "field_ops_director", "cfo"];

export const MATRIX: Record<Role, Record<PermAction, Grant>> = {
  hr_director: { view_figures: "all", draft_summary: "none", edit_summary: "none", submit_summary: "none", approve_summary: "all", save_scenario: "all", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  workforce_analyst: { view_figures: "all", draft_summary: "all", edit_summary: "all", submit_summary: "all", approve_summary: "none", save_scenario: "all", export_audit: "none", refresh_integrations: "all", reset_workspace: "all", switch_role: "all" },
  field_ops_director: { view_figures: "all", draft_summary: "lyon_grenoble", edit_summary: "lyon_grenoble", submit_summary: "lyon_grenoble", approve_summary: "none", save_scenario: "lyon_grenoble", export_audit: "none", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
  cfo: { view_figures: "all", draft_summary: "none", edit_summary: "none", submit_summary: "none", approve_summary: "none", save_scenario: "none", export_audit: "all", refresh_integrations: "none", reset_workspace: "all", switch_role: "all" },
};

const ok: Gate = { allowed: true, reasonKey: null };
const no = (reasonKey: ReasonKey): Gate => ({ allowed: false, reasonKey });

export function can(person: Person, action: PermAction, ctx?: { scope?: string }): Gate {
  const g = MATRIX[person.role][action];
  if (g === "none") return no("role");
  if (g === "lyon_grenoble" && ctx?.scope && ctx.scope !== "Lyon" && ctx.scope !== "Grenoble") return no("scope");
  return ok;
}

export type SummaryOp = "edit" | "ai_draft" | "submit" | "approve" | "reject";

export function isSodBlocked(person: Person, s: Summary) {
  return s.createdBy === person.id || s.lastEditedBy === person.id;
}

export function canSummary(person: Person, op: SummaryOp, s: Summary): Gate {
  const scope = { scope: s.scope };
  if (op === "edit" || op === "ai_draft") {
    const g = can(person, op === "edit" ? "edit_summary" : "draft_summary", scope);
    if (!g.allowed) return g;
    if (s.status === "submitted" || s.status === "approved") return no("locked");
    return ok;
  }
  if (op === "submit") {
    const g = can(person, "submit_summary", scope);
    if (!g.allowed) return g;
    if (s.status !== "draft") return no(s.status === "rejected" ? "notDraft" : "locked");
    if (!s.text.trim()) return no("emptyText");
    return ok;
  }
  if (s.status !== "submitted") return no("notSubmitted");
  if (isSodBlocked(person, s)) return no("sod");
  return can(person, "approve_summary", scope);
}
