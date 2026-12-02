import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { buildSeed, DEFAULT_PERSON_ID, HIRES, PEOPLE, TODAY } from "@/data/seed";
import { check, type Action, type Ctx, type Denial } from "@/lib/permissions";
import { useT } from "@/i18n";
import type {
  AnswerRecord, AuditEntry, IntegrationKey, Person, Plan, TaskKey, TaskStatus, Val, WorkspaceData,
} from "./types";

const DATA_KEY = "kestrel-onboarding-hub:workspace:v2";
const PERSON_KEY = "kestrel-onboarding-hub:person";

/** TODAY's date combined with the current local time of day. */
export const nowStamp = () => `${TODAY}T${format(new Date(), "HH:mm:ss")}`;

function load(): WorkspaceData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) return JSON.parse(raw) as WorkspaceData;
  } catch { /* fall through to seed */ }
  return buildSeed();
}

type NewEntry = Omit<AuditEntry, "id" | "ts" | "person" | "role">;
export type PlannerChange = Partial<Record<TaskKey, { due: string | null; owner: string | null }>>;
const txt = (value: string | null | undefined): Val[] => (value ? [{ kind: "text", value }] : []);
const person = (value: string | null | undefined): Val[] => (value ? [{ kind: "person", value }] : []);
const date = (value: string | null | undefined): Val[] => (value ? [{ kind: "date", value }] : []);
const st = (value: string): Val[] => [{ kind: "status", value }];

interface Store {
  data: WorkspaceData;
  me: Person;
  can: (action: Action, ctx?: Ctx) => Denial | null;
  switchPerson: (id: string) => void;
  assignBuddy: (hireId: string, name: string) => boolean;
  recordSafetyDate: (hireId: string, iso: string) => boolean;
  setTaskStatus: (hireId: string, key: TaskKey, status: TaskStatus) => boolean;
  savePlannerChanges: (hireId: string, changes: PlannerChange) => number;
  saveReminder: (hireId: string, reminder: { subject: string; body: string }) => boolean;
  submitPlan: (hireId: string) => boolean;
  decidePlan: (hireId: string, approve: boolean, reason?: string) => boolean;
  saveAnswerDraft: (a: Pick<AnswerRecord, "hireId" | "question" | "answer" | "citations" | "covered" | "model">) => string | null;
  editAnswer: (id: string, text: string) => boolean;
  submitAnswer: (id: string) => boolean;
  decideAnswer: (id: string, approve: boolean, reason?: string) => boolean;
  attachAnswer: (hireId: string, answerId: string) => boolean;
  refreshIntegration: (key: IntegrationKey, label: string) => boolean;
  recordExport: (count: number) => boolean;
  reset: () => void;
  markNotificationsRead: () => void;
}

const StoreCtx = createContext<Store | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [data, setData] = useState<WorkspaceData>(load);
  const [personId, setPersonId] = useState(() => localStorage.getItem(PERSON_KEY) ?? DEFAULT_PERSON_ID);
  const me = PEOPLE.find((p) => p.id === personId) ?? PEOPLE[1];
  const dataRef = useRef(data);
  const meRef = useRef(me);
  meRef.current = me;
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => { localStorage.setItem(DATA_KEY, JSON.stringify(data)); }, [data]);

  const commit = useCallback((fn: (d: WorkspaceData) => WorkspaceData) => {
    const next = fn(dataRef.current);
    dataRef.current = next;
    setData(next);
  }, []);

  const withAudit = (d: WorkspaceData, entries: NewEntry[], who: Person = meRef.current): WorkspaceData => {
    let seq = d.auditSeq;
    const ts = nowStamp();
    const added = entries.map((e) => ({ ...e, id: `AU-${String(++seq).padStart(4, "0")}`, ts, person: who.name, role: who.role }));
    return { ...d, audit: [...d.audit, ...added], auditSeq: seq };
  };

  const guard = (action: Action, ctx?: Ctx) => {
    const denial = check(meRef.current, action, ctx);
    if (denial) toast.error(tRef.current(denial.key, denial.params));
    return !denial;
  };

  /** Shared plan editor: permission check, rejected -> draft, lastEditedBy, audit. */
  const editPlan = (hireId: string, action: Action, mutate: (p: Plan) => { plan: Plan; entries: NewEntry[] } | null): boolean => {
    const p = dataRef.current.plans[hireId];
    if (!p || !guard(action, { hireId, status: p.status })) return false;
    const res = mutate(p);
    if (!res || res.entries.length === 0) return false;
    const plan: Plan = { ...res.plan, lastEditedBy: meRef.current.name };
    const entries = res.entries;
    if (p.status === "rejected") {
      plan.status = "draft";
      plan.rejectReason = null;
      entries.push({ action: "edit", record: { kind: "plan", ref: hireId }, field: "status", before: st("rejected"), after: st("draft") });
    }
    commit((d) => withAudit({ ...d, plans: { ...d.plans, [hireId]: plan } }, entries));
    return true;
  };

  const planRef = (hireId: string) => ({ kind: "plan" as const, ref: hireId });
  const ansRef = (id: string) => ({ kind: "answer" as const, ref: id });

  const store: Store = {
    data, me,
    can: (action, ctx) => check(me, action, ctx),
    switchPerson: (id) => {
      const next = PEOPLE.find((p) => p.id === id);
      const prev = meRef.current;
      if (!next || next.id === prev.id) return;
      commit((d) => withAudit(d, [{
        action: "roleSwitch", record: { kind: "session", ref: "" }, field: "role",
        before: [{ kind: "person", value: prev.name }, { kind: "role", value: prev.role }],
        after: [{ kind: "person", value: next.name }, { kind: "role", value: next.role }],
      }], prev));
      localStorage.setItem(PERSON_KEY, id);
      setPersonId(id);
      toast.success(tRef.current("toast_roleSwitched", { name: next.name, role: tRef.current(`role_${next.role}`) }));
    },
    assignBuddy: (hireId, name) => editPlan(hireId, "assignBuddy", (p) => {
      if (p.proposedBuddy === name) return null;
      const hire = hireId;
      const tasks = p.tasks.map((x) => (x.key === "buddy" ? { ...x, status: "scheduled" as TaskStatus, owner: name, due: x.due ?? startOf(hire) } : x));
      return { plan: { ...p, proposedBuddy: name, tasks }, entries: [{ action: "edit", record: planRef(hireId), field: "proposedBuddy", before: person(p.proposedBuddy), after: person(name) }] };
    }),
    recordSafetyDate: (hireId, iso) => editPlan(hireId, "recordSafety", (p) => {
      if (p.proposedSafetyDate === iso) return null;
      const tasks = p.tasks.map((x) => (x.key === "safety" && x.status !== "done" ? { ...x, status: "scheduled" as TaskStatus, due: iso } : x));
      return { plan: { ...p, proposedSafetyDate: iso, tasks }, entries: [{ action: "edit", record: planRef(hireId), field: "proposedSafetyDate", before: date(p.proposedSafetyDate), after: date(iso) }] };
    }),
    setTaskStatus: (hireId, key, status) => editPlan(hireId, "tickTasks", (p) => {
      const cur = p.tasks.find((x) => x.key === key);
      if (!cur || cur.status === status) return null;
      return {
        plan: { ...p, tasks: p.tasks.map((x) => (x.key === key ? { ...x, status } : x)) },
        entries: [{ action: "edit", record: planRef(hireId), field: "taskStatus", task: key, before: [{ kind: "taskStatus", value: cur.status }], after: [{ kind: "taskStatus", value: status }] }],
      };
    }),
    savePlannerChanges: (hireId, changes) => {
      let count = 0;
      const ok = editPlan(hireId, "movePlanner", (p) => {
        const entries: NewEntry[] = [];
        const tasks = p.tasks.map((x) => {
          const c = changes[x.key];
          if (!c) return x;
          if (c.due !== x.due) entries.push({ action: "edit", record: planRef(hireId), field: "taskDue", task: x.key, before: date(x.due), after: date(c.due) });
          if (c.owner !== x.owner) entries.push({ action: "edit", record: planRef(hireId), field: "taskOwner", task: x.key, before: person(x.owner), after: person(c.owner) });
          return { ...x, due: c.due, owner: c.owner, status: x.status === "notStarted" && c.due ? ("scheduled" as TaskStatus) : x.status };
        });
        count = entries.length;
        return { plan: { ...p, tasks }, entries };
      });
      return ok ? count : 0;
    },
    saveReminder: (hireId, reminder) => editPlan(hireId, "editPlan", (p) => {
      if (p.reminder.subject === reminder.subject && p.reminder.body === reminder.body) return null;
      return {
        plan: { ...p, reminder },
        entries: [{ action: "edit", record: planRef(hireId), field: "reminder", before: txt(p.reminder.subject), after: txt(reminder.subject) }],
      };
    }),
    submitPlan: (hireId) => {
      const p = dataRef.current.plans[hireId];
      if (!p || !guard("submitPlan", { hireId, status: p.status, reminderEmpty: !p.reminder.body.trim() })) return false;
      commit((d) => withAudit({ ...d, plans: { ...d.plans, [hireId]: { ...p, status: "submitted", rejectReason: null } } },
        [{ action: "submit", record: planRef(hireId), field: "status", before: st(p.status), after: st("submitted") }]));
      return true;
    },
    decidePlan: (hireId, approve, reason) => {
      const p = dataRef.current.plans[hireId];
      if (!p || !guard("decidePlan", { hireId, status: p.status, createdBy: p.createdBy, lastEditedBy: p.lastEditedBy })) return false;
      const status = approve ? "approved" : "rejected";
      const entries: NewEntry[] = [{ action: approve ? "approve" : "reject", record: planRef(hireId), field: "status", before: st(p.status), after: st(status) }];
      if (!approve) entries.push({ action: "reject", record: planRef(hireId), field: "rejectReason", after: txt(reason) });
      commit((d) => withAudit({ ...d, plans: { ...d.plans, [hireId]: { ...p, status, rejectReason: approve ? null : reason ?? null, decidedBy: meRef.current.name, decidedAt: nowStamp() } } }, entries));
      return true;
    },
    saveAnswerDraft: (a) => {
      if (!guard("askHandbook")) return null;
      const seq = dataRef.current.answerSeq + 1;
      const id = `HA-${String(seq).padStart(3, "0")}`;
      const rec: AnswerRecord = {
        ...a, id, status: "draft", aiDrafted: true, createdBy: meRef.current.name, lastEditedBy: meRef.current.name,
        createdAt: nowStamp(), rejectReason: null, decidedBy: null,
      };
      commit((d) => withAudit({
        ...d, answers: [...d.answers, rec], answerSeq: seq,
        integrations: d.integrations.map((i) => (i.key === "replitAi" ? { ...i, records: i.records + 1, lastSync: nowStamp() } : i)),
      }, [{ action: "aiDraft", record: ansRef(id), field: "status", after: st("draft") }]));
      return id;
    },
    editAnswer: (id, text) => {
      const a = dataRef.current.answers.find((x) => x.id === id);
      if (!a || !guard("editAnswer", { hireId: a.hireId, status: a.status, createdBy: a.createdBy })) return false;
      if (a.answer === text) return false;
      const entries: NewEntry[] = [{ action: "edit", record: ansRef(id), field: "answer", before: txt(a.answer), after: txt(text) }];
      const status = a.status === "rejected" ? "draft" : a.status;
      if (a.status === "rejected") entries.push({ action: "edit", record: ansRef(id), field: "status", before: st("rejected"), after: st("draft") });
      commit((d) => withAudit({ ...d, answers: d.answers.map((x) => (x.id === id ? { ...x, answer: text, status, lastEditedBy: meRef.current.name, rejectReason: status === "draft" ? null : x.rejectReason } : x)) }, entries));
      return true;
    },
    submitAnswer: (id) => {
      const a = dataRef.current.answers.find((x) => x.id === id);
      if (!a || !guard("editAnswer", { hireId: a.hireId, status: a.status, createdBy: a.createdBy })) return false;
      commit((d) => withAudit({ ...d, answers: d.answers.map((x) => (x.id === id ? { ...x, status: "submitted" } : x)) },
        [{ action: "submit", record: ansRef(id), field: "status", before: st(a.status), after: st("submitted") }]));
      return true;
    },
    decideAnswer: (id, approve, reason) => {
      const a = dataRef.current.answers.find((x) => x.id === id);
      if (!a || !guard("decideAnswer", { status: a.status, createdBy: a.createdBy, lastEditedBy: a.lastEditedBy })) return false;
      const status = approve ? "approved" : "rejected";
      const entries: NewEntry[] = [{ action: approve ? "approve" : "reject", record: ansRef(id), field: "status", before: st(a.status), after: st(status) }];
      if (!approve) entries.push({ action: "reject", record: ansRef(id), field: "rejectReason", after: txt(reason) });
      commit((d) => withAudit({ ...d, answers: d.answers.map((x) => (x.id === id ? { ...x, status, rejectReason: approve ? null : reason ?? null, decidedBy: meRef.current.name } : x)) }, entries));
      return true;
    },
    attachAnswer: (hireId, answerId) => {
      const p = dataRef.current.plans[hireId];
      const a = dataRef.current.answers.find((x) => x.id === answerId);
      if (!p || !a || !guard("attachAnswer", { hireId, status: p.status, answerStatus: a.status })) return false;
      if (p.attachedAnswers.includes(answerId)) return false;
      const entries: NewEntry[] = [{ action: "attach", record: planRef(hireId), field: "attachment", after: txt(answerId) }];
      const plan: Plan = { ...p, attachedAnswers: [...p.attachedAnswers, answerId], lastEditedBy: meRef.current.name };
      if (p.status === "rejected") {
        plan.status = "draft"; plan.rejectReason = null;
        entries.push({ action: "edit", record: planRef(hireId), field: "status", before: st("rejected"), after: st("draft") });
      }
      commit((d) => withAudit({ ...d, plans: { ...d.plans, [hireId]: plan } }, entries));
      return true;
    },
    refreshIntegration: (key, label) => {
      const i = dataRef.current.integrations.find((x) => x.key === key);
      if (!i || !guard("refreshIntegrations")) return false;
      const ts = nowStamp();
      const status = i.status === "syncing" ? "connected" : i.status;
      const records = key === "replitAi" ? dataRef.current.answers.length : i.records;
      commit((d) => withAudit({ ...d, integrations: d.integrations.map((x) => (x.key === key ? { ...x, lastSync: ts, status, records } : x)) }, [{
        action: "integrationRefresh", record: { kind: "integration", ref: label }, field: "lastSync",
        before: [...(i.lastSync ? [{ kind: "datetime" as const, value: i.lastSync }] : []), { kind: "integrationStatus", value: i.status }],
        after: [{ kind: "datetime", value: ts }, { kind: "integrationStatus", value: status }],
      }]));
      return true;
    },
    recordExport: (count) => {
      if (!guard("exportAudit")) return false;
      commit((d) => withAudit(d, [{ action: "export", record: { kind: "audit", ref: "" }, after: txt(String(count)) }]));
      return true;
    },
    reset: () => {
      if (!guard("reset")) return;
      commit(() => withAudit(buildSeed(), [{ action: "reset", record: { kind: "workspace", ref: "" } }]));
    },
    markNotificationsRead: () => commit((d) => ({ ...d, notificationsRead: true })),
  };

  const value = useMemo(() => store, [data, me]); // eslint-disable-line react-hooks/exhaustive-deps
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

const startOf = (hireId: string) => HIRES.find((h) => h.id === hireId)?.startDate ?? null;

export function useWorkspace() {
  const v = useContext(StoreCtx);
  if (!v) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return v;
}
