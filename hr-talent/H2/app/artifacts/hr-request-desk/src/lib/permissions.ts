import type { HRRequest, Packet, PersonId, RoleId } from "@/lib/types";
import type { TKey } from "@/i18n/translations";
import { PEOPLE } from "@/data/seed";
import { isScopedType } from "@/lib/routing";

export type PermAction =
  | "view" | "prepare" | "editNotes" | "draftAI" | "editPacket" | "submit" | "assign"
  | "editRouting" | "allowance" | "confirmDirector" | "decide" | "grant" | "refresh" | "export" | "basics";

export type Cell = "yes" | "no" | "all" | "scoped" | "assignAdviser" | "assignSelf" | "sod";

export const PERMISSION_ROWS: PermAction[] = [
  "view", "prepare", "editNotes", "draftAI", "editPacket", "submit", "assign", "editRouting",
  "allowance", "confirmDirector", "decide", "grant", "refresh", "export", "basics",
];

export const ROLE_ORDER: RoleId[] = ["director", "adviser", "coordinator", "audit"];

const packetRow = { director: "no", adviser: "all", coordinator: "scoped", audit: "no" } as const;

export const MATRIX: Record<PermAction, Record<RoleId, Cell>> = {
  view: { director: "yes", adviser: "yes", coordinator: "yes", audit: "yes" },
  prepare: packetRow,
  editNotes: packetRow,
  draftAI: packetRow,
  editPacket: packetRow,
  submit: packetRow,
  assign: { director: "no", adviser: "assignAdviser", coordinator: "assignSelf", audit: "no" },
  editRouting: { director: "no", adviser: "yes", coordinator: "no", audit: "no" },
  allowance: { director: "no", adviser: "yes", coordinator: "no", audit: "no" },
  confirmDirector: { director: "yes", adviser: "no", coordinator: "no", audit: "no" },
  decide: { director: "sod", adviser: "no", coordinator: "no", audit: "no" },
  grant: { director: "no", adviser: "no", coordinator: "no", audit: "no" },
  refresh: { director: "yes", adviser: "yes", coordinator: "no", audit: "no" },
  export: { director: "yes", adviser: "no", coordinator: "no", audit: "yes" },
  basics: { director: "yes", adviser: "yes", coordinator: "yes", audit: "yes" },
};

export function roleOf(pid: PersonId): RoleId {
  return PEOPLE.find((p) => p.id === pid)!.roleId;
}

const DENY_REASON: Partial<Record<PermAction, TKey>> = {
  prepare: "reason.directorReviews",
  editNotes: "reason.directorReviews",
  draftAI: "reason.directorReviews",
  editPacket: "reason.directorReviews",
  submit: "reason.directorReviews",
  assign: "reason.directorReviews",
  editRouting: "reason.routingAdviser",
  allowance: "reason.allowanceAdviser",
  confirmDirector: "reason.directorOnly",
  decide: "reason.decideDirector",
  grant: "reason.notThroughDesk",
  refresh: "reason.refresh",
  export: "reason.export",
};

/** Returns a translation key explaining why the action is blocked, or null when allowed. */
export function can(pid: PersonId, action: PermAction, req?: HRRequest): TKey | null {
  const role = roleOf(pid);
  const cell = MATRIX[action][role];
  if (action === "grant") return "reason.notThroughDesk";
  if (cell === "no") {
    if (role === "audit") return "reason.readOnly";
    if (role === "coordinator" && (action === "editRouting" || action === "allowance")) return DENY_REASON[action]!;
    return DENY_REASON[action] ?? "reason.readOnly";
  }
  if ((cell === "scoped" || cell === "assignSelf") && req && !isScopedType(req.type)) return "reason.coordinatorScope";
  return null;
}

export function assignBlock(pid: PersonId, req: HRRequest, target: PersonId): TKey | null {
  const base = can(pid, "assign", req);
  if (base) return base;
  const role = roleOf(pid);
  if (target !== "amelie" && target !== "lucie") return "reason.assignTargets";
  if (target === "lucie" && !isScopedType(req.type)) return "reason.coordinatorScope";
  if (role === "coordinator" && target !== pid) return "reason.assignSelfOnly";
  return null;
}

export function packetEditBlock(pid: PersonId, req: HRRequest, p: Packet): TKey | null {
  const r = can(pid, "editPacket", req);
  if (r) return r;
  if (p.status === "submitted") return "reason.packetSubmitted";
  if (p.status === "approved") return "reason.packetApproved";
  return null;
}

export function submitBlock(pid: PersonId, req: HRRequest, p: Packet, text: string): TKey | null {
  const r = can(pid, "submit", req);
  if (r) return r;
  if (p.status === "rejected") return "reason.reviseFirst";
  if (p.status !== "draft") return "reason.packetSubmitted";
  if (!text.trim()) return "validation.textRequired";
  return null;
}

export function sodBlock(pid: PersonId, p: Packet): TKey | null {
  if (p.lastEditedBy === pid) return "sod.lastEdited";
  if (p.createdBy === pid) return "sod.prepared";
  return null;
}

/** SoD is evaluated first, independently of role permissions. */
export function decideBlock(pid: PersonId, req: HRRequest, p: Packet): TKey | null {
  const sod = sodBlock(pid, p);
  if (sod) return sod;
  const r = can(pid, "decide", req);
  if (r) return r;
  if (p.status !== "submitted") return "reason.notSubmitted";
  return null;
}

export function reviseBlock(pid: PersonId, req: HRRequest, p: Packet): TKey | null {
  const r = can(pid, "editPacket", req);
  if (r) return r;
  if (p.status !== "rejected") return "reason.notRejected";
  return null;
}

export function routeEditBlock(pid: PersonId, req: HRRequest, p: Packet): TKey | null {
  const r = can(pid, "editRouting", req);
  if (r) return r;
  if (p.status === "submitted" || p.status === "approved") return "reason.routeLockedPacket";
  if (req.route === "budget" && !req.allowance) return "reason.allowanceFirst";
  return null;
}

export function allowanceBlock(pid: PersonId, req: HRRequest): TKey | null {
  const r = can(pid, "allowance", req);
  if (r) return r;
  if (req.type !== "training") return "reason.trainingOnly";
  return null;
}

export function confirmDirectorBlock(pid: PersonId, req: HRRequest): TKey | null {
  const r = can(pid, "confirmDirector", req);
  if (r) return r;
  if (req.route !== "director") return "reason.notDirectorRoute";
  if (req.directorConfirmed) return "reason.alreadyConfirmed";
  return null;
}
