import type { Lead, Pack, Person, RoleCode } from "@/store/types";

export type PermAction =
  | "view_all"
  | "edit_campaign"
  | "create_lead"
  | "assign_owner"
  | "log_activity"
  | "update_outcome"
  | "save_scenario"
  | "draft_ai"
  | "edit_openers"
  | "submit_pack"
  | "approve_pack"
  | "refresh_integrations"
  | "export_audit"
  | "reset_workspace";

export type Grant = "yes" | "no" | "assigned";

export const PERM_ACTIONS: PermAction[] = [
  "view_all",
  "edit_campaign",
  "create_lead",
  "assign_owner",
  "log_activity",
  "update_outcome",
  "save_scenario",
  "draft_ai",
  "edit_openers",
  "submit_pack",
  "approve_pack",
  "refresh_integrations",
  "export_audit",
  "reset_workspace",
];

export const ROLES: RoleCode[] = ["director", "campaign_manager", "sales_exec", "audit"];

// Source-of-truth matrix.
export const MATRIX: Record<PermAction, Record<RoleCode, Grant>> = {
  view_all: { director: "yes", campaign_manager: "yes", sales_exec: "yes", audit: "yes" },
  edit_campaign: { director: "no", campaign_manager: "yes", sales_exec: "no", audit: "no" },
  create_lead: { director: "no", campaign_manager: "yes", sales_exec: "no", audit: "no" },
  assign_owner: { director: "no", campaign_manager: "yes", sales_exec: "no", audit: "no" },
  log_activity: { director: "no", campaign_manager: "no", sales_exec: "yes", audit: "no" },
  update_outcome: { director: "no", campaign_manager: "no", sales_exec: "yes", audit: "no" },
  save_scenario: { director: "no", campaign_manager: "yes", sales_exec: "yes", audit: "no" },
  draft_ai: { director: "no", campaign_manager: "yes", sales_exec: "assigned", audit: "no" },
  edit_openers: { director: "no", campaign_manager: "yes", sales_exec: "assigned", audit: "no" },
  submit_pack: { director: "no", campaign_manager: "yes", sales_exec: "yes", audit: "no" },
  approve_pack: { director: "yes", campaign_manager: "no", sales_exec: "no", audit: "no" },
  refresh_integrations: { director: "yes", campaign_manager: "yes", sales_exec: "no", audit: "no" },
  export_audit: { director: "yes", campaign_manager: "no", sales_exec: "no", audit: "yes" },
  reset_workspace: { director: "yes", campaign_manager: "yes", sales_exec: "yes", audit: "no" },
};

export type DenyReason =
  | "readOnly"
  | "onlyCampaignManager"
  | "onlyCampaignManagerCopy"
  | "onlySalesExec"
  | "onlyDirector"
  | "onlyDirectorOrAudit"
  | "onlyManagerOrSales"
  | "onlyManagerOrDirector"
  | "assignedElsewhere"
  | "packLocked"
  | "sod"
  | "notSubmitted"
  | "openersIncomplete"
  | "notAllowed";

export interface PermContext {
  lead?: Lead | null;
  pack?: Pack | null;
}

export interface PermResult {
  ok: boolean;
  reason?: DenyReason;
}

const roleReason: Partial<Record<PermAction, DenyReason>> = {
  edit_campaign: "onlyCampaignManagerCopy",
  create_lead: "onlyCampaignManager",
  assign_owner: "onlyCampaignManager",
  log_activity: "onlySalesExec",
  update_outcome: "onlySalesExec",
  save_scenario: "onlyManagerOrSales",
  draft_ai: "onlyManagerOrSales",
  edit_openers: "onlyManagerOrSales",
  submit_pack: "onlyManagerOrSales",
  approve_pack: "onlyDirector",
  refresh_integrations: "onlyManagerOrDirector",
  export_audit: "onlyDirectorOrAudit",
  reset_workspace: "notAllowed",
};

export function isSodBlocked(person: Person, pack: Pack): boolean {
  return pack.createdBy === person.id || pack.lastEditedBy === person.id;
}

export function can(person: Person, action: PermAction, ctx: PermContext = {}): PermResult {
  const grant = MATRIX[action][person.role];
  // Segregation of duties is the most specific reason a maker cannot approve their own pack.
  if (action === "approve_pack" && ctx.pack && person.role !== "audit" && isSodBlocked(person, ctx.pack)) {
    return { ok: false, reason: "sod" };
  }
  if (grant === "no") {
    if (person.role === "audit" && action !== "export_audit") return { ok: false, reason: "readOnly" };
    return { ok: false, reason: roleReason[action] ?? "notAllowed" };
  }
  if (grant === "assigned" && ctx.lead && ctx.lead.ownerId !== person.id) {
    return { ok: false, reason: "assignedElsewhere" };
  }
  if ((action === "edit_openers" || action === "draft_ai" || action === "submit_pack") && ctx.pack) {
    if (ctx.pack.status === "submitted" || ctx.pack.status === "approved") return { ok: false, reason: "packLocked" };
  }
  if (action === "approve_pack" && ctx.pack) {
    if (isSodBlocked(person, ctx.pack)) return { ok: false, reason: "sod" };
    if (ctx.pack.status !== "submitted") return { ok: false, reason: "notSubmitted" };
  }
  return { ok: true };
}
