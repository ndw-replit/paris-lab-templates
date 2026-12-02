import type { ApprovalStatus, Person, RoleKey } from "@/state/types";
import type { TKey } from "@/i18n/translations";

export type Action =
  | "view" | "assignBuddy" | "recordSafety" | "tickTasks" | "movePlanner" | "editPlan" | "submitPlan"
  | "decidePlan" | "askHandbook" | "editAnswer" | "decideAnswer" | "attachAnswer" | "exportAudit"
  | "refreshIntegrations" | "reset" | "switchRole";

/** all = allowed, nh01 = manager scope only, own = own records only, none = not allowed */
export type Grant = "all" | "nh01" | "own" | "none";
export const ROLES: RoleKey[] = ["hrDirector", "coordinator", "manager", "audit"];
export const MANAGER_SCOPE_HIRE = "NH-01";

export const PERMISSIONS: Record<Action, Record<RoleKey, Grant>> = {
  view: { hrDirector: "all", coordinator: "all", manager: "all", audit: "all" },
  assignBuddy: { hrDirector: "none", coordinator: "all", manager: "none", audit: "none" },
  recordSafety: { hrDirector: "none", coordinator: "all", manager: "nh01", audit: "none" },
  tickTasks: { hrDirector: "none", coordinator: "all", manager: "nh01", audit: "none" },
  movePlanner: { hrDirector: "none", coordinator: "all", manager: "none", audit: "none" },
  editPlan: { hrDirector: "none", coordinator: "all", manager: "nh01", audit: "none" },
  submitPlan: { hrDirector: "none", coordinator: "all", manager: "nh01", audit: "none" },
  decidePlan: { hrDirector: "all", coordinator: "none", manager: "none", audit: "none" },
  askHandbook: { hrDirector: "none", coordinator: "all", manager: "all", audit: "none" },
  editAnswer: { hrDirector: "none", coordinator: "all", manager: "own", audit: "none" },
  decideAnswer: { hrDirector: "all", coordinator: "none", manager: "none", audit: "none" },
  attachAnswer: { hrDirector: "none", coordinator: "all", manager: "nh01", audit: "none" },
  exportAudit: { hrDirector: "all", coordinator: "none", manager: "none", audit: "all" },
  refreshIntegrations: { hrDirector: "all", coordinator: "all", manager: "none", audit: "none" },
  reset: { hrDirector: "all", coordinator: "all", manager: "all", audit: "all" },
  switchRole: { hrDirector: "all", coordinator: "all", manager: "all", audit: "all" },
};
export const ACTIONS = Object.keys(PERMISSIONS) as Action[];

export interface Denial { key: TKey; params?: Record<string, string> }
export interface Ctx {
  hireId?: string; status?: ApprovalStatus; createdBy?: string; lastEditedBy?: string;
  reminderEmpty?: boolean; answerStatus?: ApprovalStatus;
}

const DECIDE: Action[] = ["decidePlan", "decideAnswer"];
const LOCKABLE: Action[] = ["assignBuddy", "recordSafety", "tickTasks", "movePlanner", "editPlan", "submitPlan", "editAnswer", "attachAnswer"];

function roleDenial(person: Person, action: Action): Denial {
  if (person.role === "audit") return { key: "deny_auditReadOnly" };
  if (DECIDE.includes(action)) return { key: "deny_onlyHr" };
  if (action === "assignBuddy" || action === "movePlanner") return { key: "deny_onlyCoordinator" };
  if (action === "exportAudit") return { key: "deny_exportRole" };
  if (action === "refreshIntegrations") return { key: "deny_refreshRole" };
  if (action === "askHandbook") return { key: "deny_askRole" };
  return { key: "deny_hrDirectorNoEdit" };
}

/** Returns null when allowed, or a translated reason when not. Used by UI and store. */
export function check(person: Person, action: Action, ctx: Ctx = {}): Denial | null {
  const grant = PERMISSIONS[action][person.role];
  if (DECIDE.includes(action)) {
    if (person.role === "audit") return roleDenial(person, action);
    if (ctx.status && ctx.status !== "submitted") return { key: "deny_notSubmitted" };
    if (person.name === ctx.createdBy || person.name === ctx.lastEditedBy) return { key: "deny_sod" };
    if (grant === "none") return roleDenial(person, action);
    return null;
  }
  if (grant === "none") return roleDenial(person, action);
  if (grant === "nh01" && ctx.hireId && ctx.hireId !== MANAGER_SCOPE_HIRE)
    return { key: "deny_managerScope", params: { name: person.name, hire: MANAGER_SCOPE_HIRE } };
  if (grant === "own" && ctx.createdBy && ctx.createdBy !== person.name) return { key: "deny_ownOnly", params: { name: person.name } };
  if (LOCKABLE.includes(action)) {
    if (ctx.status === "submitted") return { key: "deny_lockedSubmitted" };
    if (ctx.status === "approved") return { key: "deny_lockedApproved" };
  }
  if (action === "attachAnswer" && ctx.answerStatus && ctx.answerStatus !== "approved") return { key: "deny_attachApprovedOnly" };
  if (action === "submitPlan" && ctx.reminderEmpty) return { key: "deny_reminderRequired" };
  return null;
}

export function isSodBlocked(person: Person, item: { createdBy: string; lastEditedBy: string; status: ApprovalStatus }) {
  return item.status === "submitted" && (person.name === item.createdBy || person.name === item.lastEditedBy);
}
