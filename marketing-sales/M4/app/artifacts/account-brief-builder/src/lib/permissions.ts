import type { RoleId, SectionCode } from "@/data/types";
import type { TKey } from "@/i18n/translations";

export type PermAction =
  | "meeting.create"
  | "meeting.reschedule"
  | "meeting.assignPreparer"
  | "prep.create"
  | "prep.reschedule"
  | "prep.setOwner"
  | "prep.complete"
  | "brief.aiDraft"
  | "brief.edit"
  | "brief.submit"
  | "brief.approve"
  | "brief.export"
  | "note.add"
  | "evidence.editNote"
  | "facts.editImported"
  | "integration.refresh"
  | "audit.export"
  | "workspace.reset";

export type PermLevel = "allowed" | "limited" | "denied";
export interface PermCell {
  level: PermLevel;
  scopeKey?: TKey;
}

export const ROLES: RoleId[] = ["cfo", "sales_director", "ops_director", "internal_audit"];

const A = (scopeKey?: TKey): PermCell => ({ level: "allowed", scopeKey });
const L = (scopeKey: TKey): PermCell => ({ level: "limited", scopeKey });
const D = (scopeKey?: TKey): PermCell => ({ level: "denied", scopeKey });

/** The single source of truth: action x role. */
export const PERMISSION_MATRIX: Record<PermAction, Record<RoleId, PermCell>> = {
  "meeting.create": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "meeting.reschedule": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "meeting.assignPreparer": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "prep.create": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "prep.reschedule": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "prep.setOwner": { cfo: D(), sales_director: A(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "prep.complete": { cfo: D(), sales_director: A(), ops_director: L("perm.scope.ownTasks"), internal_audit: D("perm.scope.readOnly") },
  "brief.aiDraft": { cfo: D(), sales_director: A("perm.scope.anyAccount"), ops_director: L("perm.scope.assignedOnly"), internal_audit: D("perm.scope.readOnly") },
  "brief.edit": { cfo: L("perm.scope.risksOnly"), sales_director: A("perm.scope.anyAccount"), ops_director: L("perm.scope.opsSections"), internal_audit: D("perm.scope.readOnly") },
  "brief.submit": { cfo: D(), sales_director: A("perm.scope.anyAccount"), ops_director: L("perm.scope.assignedOnly"), internal_audit: D("perm.scope.readOnly") },
  "brief.approve": { cfo: L("perm.scope.segregation"), sales_director: D(), ops_director: D(), internal_audit: D("perm.scope.readOnly") },
  "brief.export": { cfo: A(), sales_director: A(), ops_director: A(), internal_audit: D("perm.scope.readOnly") },
  "note.add": { cfo: A(), sales_director: A(), ops_director: A(), internal_audit: D("perm.scope.readOnly") },
  "evidence.editNote": { cfo: D(), sales_director: A(), ops_director: L("perm.scope.opsNotes"), internal_audit: D("perm.scope.readOnly") },
  "facts.editImported": { cfo: D("perm.scope.nobody"), sales_director: D("perm.scope.nobody"), ops_director: D("perm.scope.nobody"), internal_audit: D("perm.scope.nobody") },
  "integration.refresh": { cfo: A(), sales_director: A(), ops_director: A(), internal_audit: D("perm.scope.readOnly") },
  "audit.export": { cfo: A(), sales_director: D(), ops_director: D(), internal_audit: A() },
  "workspace.reset": { cfo: A("perm.scope.confirm"), sales_director: A("perm.scope.confirm"), ops_director: A("perm.scope.confirm"), internal_audit: A("perm.scope.confirm") },
};

export const PERMISSION_GROUPS: { key: TKey; actions: PermAction[] }[] = [
  { key: "perm.group.meetings", actions: ["meeting.create", "meeting.reschedule", "meeting.assignPreparer", "prep.create", "prep.reschedule", "prep.setOwner", "prep.complete"] },
  { key: "perm.group.briefs", actions: ["brief.aiDraft", "brief.edit", "brief.submit", "brief.approve", "brief.export"] },
  { key: "perm.group.evidence", actions: ["note.add", "evidence.editNote", "facts.editImported"] },
  { key: "perm.group.governance", actions: ["integration.refresh", "audit.export", "workspace.reset"] },
];

export interface PermContext {
  personId?: string;
  preparerId?: string | null;
  taskOwnerId?: string;
  section?: SectionCode;
  createdById?: string;
  lastEditorId?: string;
  noteArea?: "commercial" | "operational";
}

export interface PermResult {
  allowed: boolean;
  reasonKey?: TKey;
  reasonParams?: Record<string, string>;
}

const OPS_SECTIONS: SectionCode[] = ["stakeholderQuestions", "talkingPoints", "questions"];

export function can(role: RoleId | null, action: PermAction, ctx: PermContext = {}): PermResult {
  if (!role) return { allowed: false, reasonKey: "reason.readOnly" };
  const cell = PERMISSION_MATRIX[action][role];
  if (action === "facts.editImported") return { allowed: false, reasonKey: "reason.imported" };
  if (cell.level === "denied") {
    if (role === "internal_audit") return { allowed: false, reasonKey: "reason.readOnly" };
    return { allowed: false, reasonKey: "reason.role", reasonParams: { role: `role.${role}` } };
  }
  if (cell.level === "allowed") return { allowed: true };

  // limited: evaluate scope
  switch (action) {
    case "brief.aiDraft":
    case "brief.submit":
      return ctx.preparerId && ctx.preparerId === ctx.personId ? { allowed: true } : { allowed: false, reasonKey: "reason.notPreparer" };
    case "brief.edit":
      if (!ctx.section) return { allowed: true };
      if (role === "cfo") return ctx.section === "risks" ? { allowed: true } : { allowed: false, reasonKey: "reason.risksOnly" };
      if (role === "ops_director") return OPS_SECTIONS.includes(ctx.section) ? { allowed: true } : { allowed: false, reasonKey: "reason.opsSections" };
      return { allowed: true };
    case "prep.complete":
      return ctx.taskOwnerId === ctx.personId ? { allowed: true } : { allowed: false, reasonKey: "reason.notTaskOwner" };
    case "brief.approve":
      if (ctx.personId && (ctx.lastEditorId === ctx.personId || ctx.createdById === ctx.personId)) return { allowed: false, reasonKey: "reason.sod" };
      return { allowed: true };
    case "evidence.editNote":
      return ctx.noteArea === "operational" ? { allowed: true } : { allowed: false, reasonKey: "reason.opsNotesOnly" };
    default:
      return { allowed: true };
  }
}
