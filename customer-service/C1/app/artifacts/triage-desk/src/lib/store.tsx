import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  buildSeed, SNAPSHOT_MS, USERS, at,
  type ActionType, type ApprovalItem, type AuditEntry, type Integration, type Problem, type RecordType,
  type RoleKey, type Stage, type Ticket, type WorkspaceState,
} from "@/data/seed";
import { can, denial, sodBlocked, type Permission } from "@/lib/permissions";
import { useI18n } from "@/i18n";

const STATE_KEY = "triage-desk:state:v1";
const SEEDED_KEY = "triage-desk:seededAt";
const ROLE_KEY = "triage-desk:role";

function seededAt(): number {
  const v = Number(localStorage.getItem(SEEDED_KEY));
  if (v) return v;
  const now = Date.now();
  localStorage.setItem(SEEDED_KEY, String(now));
  return now;
}
export const appNowIso = () => new Date(SNAPSHOT_MS + Math.max(0, Date.now() - seededAt())).toISOString();

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) return JSON.parse(raw) as WorkspaceState;
  } catch { /* fall through */ }
  seededAt();
  return buildSeed();
}

const snippet = (s: string) => (s.length > 60 ? `${s.slice(0, 60)}…` : s);
const textVal = (s: string) => (s ? `${s.length} · “${snippet(s)}”` : "—");

export interface ApprovalRef { kind: "reply" | "update"; id: string }

interface Store {
  state: WorkspaceState; role: RoleKey; person: string;
  can: (p: Permission) => boolean;
  denyText: (p: Permission) => string | null;
  switchRole: (r: RoleKey) => void;
  reset: () => void;
  setTicketOwner: (id: string, owner: string | null) => void;
  saveTriageNote: (id: string, note: string) => void;
  saveItem: (ref: ApprovalRef, text: string, quiet?: boolean) => boolean;
  submitItem: (ref: ApprovalRef, text: string) => void;
  approveItem: (ref: ApprovalRef) => void;
  rejectItem: (ref: ApprovalRef, reason: string) => void;
  recordAiDraft: (ref: ApprovalRef, length: number) => void;
  createProblem: (input: { title: string; fault: string; ticketIds: string[] }) => string | null;
  updateProblem: (id: string, patch: Partial<Pick<Problem, "stage" | "causeHypothesis" | "investigationNotes">>) => void;
  setProblemOwner: (id: string, owner: string | null) => void;
  linkTicket: (problemId: string, ticketId: string, link: boolean) => void;
  refreshIntegration: (key: Integration["key"]) => void;
  exportAudit: () => boolean;
  getItem: (ref: ApprovalRef) => ApprovalItem | undefined;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [state, setState] = useState<WorkspaceState>(load);
  const [role, setRole] = useState<RoleKey>(() => {
    const r = localStorage.getItem(ROLE_KEY) as RoleKey | null;
    return r && r in USERS ? r : "lead";
  });
  const person = USERS[role].name;
  const ref = useRef(state);
  ref.current = state;
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => { localStorage.setItem(STATE_KEY, JSON.stringify(state)); }, [state]);

  const commit = useCallback((s: WorkspaceState) => { ref.current = s; setState(s); }, []);

  const denyText = useCallback((p: Permission) => {
    const d = denial(role, p);
    if (!d) return null;
    const v = d.vars ?? {};
    return tRef.current(d.key, {
      role: v.roleKey ? tRef.current(`role.${v.roleKey}`) : "",
      perm: v.permKey ? tRef.current(`perm.${v.permKey}`) : "",
    });
  }, [role]);

  const guard = useCallback((p: Permission) => {
    const d = denyText(p);
    if (d) { toast.error(tRef.current("toast.denied"), { description: d }); return false; }
    return true;
  }, [denyText]);

  const entry = useCallback((s: WorkspaceState, action: ActionType, recordType: RecordType, recordId: string,
    extra: Partial<AuditEntry> = {}, asRole: RoleKey = role): AuditEntry => ({
    id: `AU-${String(s.audit.length + 1).padStart(4, "0")}`, ts: appNowIso(),
    person: USERS[asRole].name, role: asRole, action, recordType, recordId, ...extra,
  }), [role]);

  const withAudit = (s: WorkspaceState, ...entries: AuditEntry[]) => ({ ...s, audit: [...s.audit, ...entries] });

  const patchTicket = (s: WorkspaceState, id: string, fn: (t: Ticket) => Ticket) =>
    ({ ...s, tickets: s.tickets.map((x) => (x.id === id ? fn(x) : x)) });
  const patchProblem = (s: WorkspaceState, id: string, fn: (p: Problem) => Problem) =>
    ({ ...s, problems: s.problems.map((x) => (x.id === id ? fn(x) : x)) });

  const getItem = useCallback((r: ApprovalRef) => r.kind === "reply"
    ? ref.current.tickets.find((x) => x.id === r.id)?.reply
    : ref.current.problems.find((x) => x.id === r.id)?.update, []);
  const patchItem = (s: WorkspaceState, r: ApprovalRef, fn: (i: ApprovalItem) => ApprovalItem) =>
    r.kind === "reply" ? patchTicket(s, r.id, (x) => ({ ...x, reply: fn(x.reply) }))
      : patchProblem(s, r.id, (x) => ({ ...x, update: fn(x.update) }));
  const draftPerm = (r: ApprovalRef): Permission => (r.kind === "reply" ? "reply.draft" : "update.draft");
  const submitPerm = (r: ApprovalRef): Permission => (r.kind === "reply" ? "reply.submit" : "update.submit");
  const approvePerm = (r: ApprovalRef): Permission => (r.kind === "reply" ? "reply.approve" : "update.approve");

  const store = useMemo<Store>(() => {
    const T = (k: string, v?: Record<string, string | number>) => tRef.current(k, v);
    const saveItem = (r: ApprovalRef, text: string, quiet = false) => {
      if (!guard(draftPerm(r))) return false;
      const s = ref.current;
      const item = getItem(r);
      if (!item) return false;
      if (item.status === "submitted" || item.status === "approved") { toast.error(T("deny.locked")); return false; }
      const now = appNowIso();
      const isNew = !item.createdBy;
      const entries: AuditEntry[] = [entry(s, isNew ? "create" : "edit", r.kind, r.id, { field: "text", before: textVal(item.text), after: textVal(text) })];
      if (item.status === "rejected") {
        entries.push({ ...entry(s, "edit", r.kind, r.id, { field: "status", before: "rejected", after: "draft" }), id: `AU-${String(s.audit.length + 2).padStart(4, "0")}` });
      }
      commit(withAudit(patchItem(s, r, (i) => ({
        ...i, text, status: "draft", createdBy: i.createdBy ?? person, lastEditedBy: person, lastEditedAt: now,
        rejectionReason: i.status === "rejected" ? null : i.rejectionReason,
      })), ...entries));
      if (!quiet) toast.success(T("toast.replySaved"), { description: r.id });
      return true;
    };
    return {
      state, role, person, getItem, denyText,
      can: (p) => can(role, p),
      switchRole: (r) => {
        if (r === role) return;
        const s = ref.current;
        commit(withAudit(s, entry(s, "role_switch", "session", USERS[r].name, { field: "role", before: role, after: r }, r)));
        localStorage.setItem(ROLE_KEY, r);
        setRole(r);
        toast.success(T("toast.roleSwitched", { person: USERS[r].name }), { description: T(`role.${r}`) });
      },
      reset: () => {
        localStorage.setItem(SEEDED_KEY, String(Date.now()));
        const s = buildSeed();
        commit(withAudit(s, entry(s, "reset", "workspace", "Triage Desk")));
        toast.success(T("toast.reset"));
      },
      setTicketOwner: (id, owner) => {
        if (!guard("ticket.assignOwner")) return;
        const s = ref.current;
        const tk = s.tickets.find((x) => x.id === id);
        if (!tk || tk.owner === owner) return;
        commit(withAudit(patchTicket(s, id, (x) => ({ ...x, owner })), entry(s, "edit", "ticket", id, { field: "owner", before: tk.owner, after: owner })));
        toast.success(T("toast.ownerSet"), { description: T("toast.ownerSetBody", { id, owner: owner ?? T("common.unassigned") }) });
      },
      saveTriageNote: (id, note) => {
        if (!guard("ticket.editTriage")) return;
        const s = ref.current;
        const tk = s.tickets.find((x) => x.id === id);
        if (!tk) return;
        commit(withAudit(patchTicket(s, id, (x) => ({ ...x, triageNote: note })), entry(s, "edit", "ticket", id, { field: "triageNote", before: textVal(tk.triageNote), after: textVal(note) })));
        toast.success(T("toast.noteSaved"), { description: id });
      },
      saveItem,
      submitItem: (r, text) => {
        if (!guard(submitPerm(r))) return;
        if (!text.trim()) { toast.error(T("deny.empty")); return; }
        const item = getItem(r);
        if (!item) return;
        if (text !== item.text || item.status === "rejected") { if (!saveItem(r, text, true)) return; }
        const s = ref.current;
        const prev = getItem(r)!;
        commit(withAudit(patchItem(s, r, (i) => ({ ...i, status: "submitted", submittedAt: appNowIso() })),
          entry(s, "submit", r.kind, r.id, { field: "status", before: prev.status, after: "submitted" })));
        toast.success(T("toast.submitted"), { description: T("toast.submittedBody", { id: r.id }) });
      },
      approveItem: (r) => {
        if (!guard(approvePerm(r))) return;
        const item = getItem(r);
        if (!item || item.status !== "submitted") return;
        if (sodBlocked(item, person)) { toast.error(T("sod.tooltip")); return; }
        const s = ref.current;
        commit(withAudit(patchItem(s, r, (i) => ({ ...i, status: "approved", decidedBy: person, decidedAt: appNowIso() })),
          entry(s, "approve", r.kind, r.id, { field: "status", before: "submitted", after: "approved" })));
        toast.success(T("toast.approved"), { description: T("toast.approvedBody", { id: r.id }) });
      },
      rejectItem: (r, reason) => {
        if (!guard(approvePerm(r))) return;
        const item = getItem(r);
        if (!item || item.status !== "submitted" || !reason.trim()) return;
        if (sodBlocked(item, person)) { toast.error(T("sod.tooltip")); return; }
        const s = ref.current;
        commit(withAudit(patchItem(s, r, (i) => ({ ...i, status: "rejected", decidedBy: person, decidedAt: appNowIso(), rejectionReason: reason.trim() })),
          entry(s, "reject", r.kind, r.id, { field: "status", before: "submitted", after: "rejected", note: reason.trim() })));
        toast(T("toast.rejected"), { description: r.id });
      },
      recordAiDraft: (r, length) => {
        const s = ref.current;
        commit(withAudit({
          ...s, integrations: s.integrations.map((i) => i.key === "replit_ai" ? { ...i, records: i.records + 1, lastSync: appNowIso() } : i),
        }, entry(s, "ai_draft", r.kind, r.id, { field: "text", after: String(length) })));
        toast.success(T("toast.aiDone"), { description: r.id });
      },
      createProblem: ({ title, fault, ticketIds }) => {
        if (!guard("problem.create")) return null;
        const s = ref.current;
        const taken = new Set(s.problems.flatMap((p) => p.linkedTicketIds));
        const ids = ticketIds.filter((x) => !taken.has(x));
        const id = `PR-${String(s.problems.length + 1).padStart(3, "0")}`;
        const p: Problem = {
          id, title, fault, stage: "new", owner: person, createdBy: person, createdAt: appNowIso(),
          linkedTicketIds: ids, causeStatus: "unconfirmed", causeHypothesis: "", investigationNotes: "",
          update: { status: "draft", text: "", createdBy: null, lastEditedBy: null, lastEditedAt: null, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, due: at("17:30") },
        };
        commit(withAudit({ ...s, problems: [...s.problems, p] }, entry(s, "create", "problem", id, { field: "linkedTickets", before: null, after: ids.join(", ") || "—" })));
        toast.success(T("toast.problemCreated"), { description: `${id} · ${title}` });
        return id;
      },
      updateProblem: (id, patch) => {
        if (!guard("problem.edit")) return;
        const s = ref.current;
        const p = s.problems.find((x) => x.id === id);
        if (!p) return;
        const entries: AuditEntry[] = [];
        (Object.keys(patch) as (keyof typeof patch)[]).forEach((k) => {
          const nv = patch[k] as string;
          if (nv !== p[k]) {
            const e = entry(s, "edit", "problem", id, {
              field: k, before: k === "stage" ? p[k] : textVal(p[k] as string), after: k === "stage" ? nv : textVal(nv),
            });
            e.id = `AU-${String(s.audit.length + 1 + entries.length).padStart(4, "0")}`;
            entries.push(e);
          }
        });
        if (!entries.length) return;
        commit(withAudit(patchProblem(s, id, (x) => ({ ...x, ...patch, stage: (patch.stage ?? x.stage) as Stage })), ...entries));
        toast.success(T("toast.problemSaved"), { description: id });
      },
      setProblemOwner: (id, owner) => {
        if (!guard("problem.assignOwner")) return;
        const s = ref.current;
        const p = s.problems.find((x) => x.id === id);
        if (!p || p.owner === owner) return;
        commit(withAudit(patchProblem(s, id, (x) => ({ ...x, owner })), entry(s, "edit", "problem", id, { field: "owner", before: p.owner, after: owner })));
        toast.success(T("toast.ownerSet"), { description: T("toast.ownerSetBody", { id, owner: owner ?? T("common.unassigned") }) });
      },
      linkTicket: (problemId, ticketId, link) => {
        if (!guard("problem.link")) return;
        const s = ref.current;
        const p = s.problems.find((x) => x.id === problemId);
        if (!p) return;
        if (link && s.problems.some((x) => x.linkedTicketIds.includes(ticketId))) return;
        const next = link ? [...p.linkedTicketIds, ticketId] : p.linkedTicketIds.filter((x) => x !== ticketId);
        commit(withAudit(patchProblem(s, problemId, (x) => ({ ...x, linkedTicketIds: next })),
          entry(s, "edit", "problem", problemId, { field: "linkedTickets", before: String(p.linkedTicketIds.length), after: String(next.length), note: `${link ? "+" : "−"} ${ticketId}` })));
        toast.success(T(link ? "toast.linked" : "toast.unlinked"), { description: `${ticketId} · ${problemId}` });
      },
      refreshIntegration: (key) => {
        if (!guard("integration.refresh")) return;
        const s = ref.current;
        const ig = s.integrations.find((x) => x.key === key)!;
        const now = appNowIso();
        commit(withAudit({
          ...s, integrations: s.integrations.map((x) => x.key === key ? { ...x, lastSync: now, status: x.status === "syncing" ? "connected" : x.status } : x),
        }, entry(s, "integration_refresh", "integration", ig.name, { field: "status", before: ig.status, after: ig.status === "syncing" ? "connected" : ig.status })));
        toast.success(T("toast.refreshed", { name: ig.name }), { description: T(`ad.purpose.${key}`) });
      },
      exportAudit: () => guard("audit.export"),
    };
  }, [state, role, person, guard, entry, commit, getItem, denyText]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}
