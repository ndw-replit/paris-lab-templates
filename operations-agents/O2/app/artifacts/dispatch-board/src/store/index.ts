import { useMemo, useSyncExternalStore } from "react";
import {
  AUDIT,
  CREWS,
  INTEGRATIONS,
  JOBS,
  PEOPLE,
  PROPOSALS,
  type AuditAction,
  type AuditEntry,
  type AuditValue,
  type Crew,
  type Integration,
  type Job,
  type Person,
  type Progress,
  type Proposal,
} from "@/data/seed";
import { brand } from "@/config/brand";
import { DEADLINE_ISO, TOMORROW, nowIso } from "@/lib/clock";
import { applyProposal, approvalPlan, buildWorld, evaluateDate, type World } from "@/lib/checks";

const KEY = "kestrel-dispatch-board:workspace:v1";
const PERSON_KEY = "kestrel-dispatch-board:person";
const LANG_KEY = "kestrel-dispatch-board:lang";

export type Lang = "en" | "fr";

export interface Workspace {
  jobs: Job[];
  crews: Crew[];
  proposals: Proposal[];
  audit: AuditEntry[];
  integrations: Integration[];
  readNotifs: string[];
}

export interface AppState extends Workspace {
  personId: string;
  lang: Lang;
  date: string;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function seedWorkspace(): Workspace {
  return {
    jobs: clone(JOBS),
    crews: clone(CREWS),
    proposals: clone(PROPOSALS),
    audit: clone(AUDIT),
    integrations: clone(INTEGRATIONS),
    readNotifs: [],
  };
}

function load(): AppState {
  let ws = seedWorkspace();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) ws = { ...ws, ...JSON.parse(raw) };
  } catch {
    /* ignore corrupt storage */
  }
  const personId = localStorage.getItem(PERSON_KEY) ?? "claire";
  const lang = (localStorage.getItem(LANG_KEY) as Lang) ?? brand.defaultLanguage;
  return { ...ws, personId: PEOPLE.some((p) => p.id === personId) ? personId : "claire", lang, date: TOMORROW };
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  const { personId, lang, date: _d, ...ws } = state;
  void _d;
  localStorage.setItem(KEY, JSON.stringify(ws));
  localStorage.setItem(PERSON_KEY, personId);
  localStorage.setItem(LANG_KEY, lang);
}

function set(patch: Partial<AppState>) {
  if (patch.audit) auditSeq = 0;
  state = { ...state, ...patch };
  persist();
  listeners.forEach((l) => l());
}

export function getState() {
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function personById(id: string): Person {
  return PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];
}

export function useCurrentPerson(): Person {
  const s = useAppState();
  return personById(s.personId);
}

export function useApprovedWorld(): World {
  const s = useAppState();
  return useMemo(() => buildWorld(s.jobs, s.crews), [s.jobs, s.crews]);
}

export function useEvaluation(date: string) {
  const world = useApprovedWorld();
  return useMemo(() => evaluateDate(world, date), [world, date]);
}

/* ---------------- audit ---------------- */
/** Entries built but not yet committed; reset whenever the audit list is written. */
let auditSeq = 0;
function audit(action: AuditAction, record: string, before?: Record<string, AuditValue>, after?: Record<string, AuditValue>): AuditEntry {
  const me = personById(state.personId);
  const last = state.audit.reduce((m, e) => Math.max(m, Number(e.id.split("-")[1]) || 0), 0);
  const n = last + 1 + auditSeq++;
  return {
    id: `AUD-${String(n).padStart(4, "0")}`,
    ts: nowIso(),
    personId: me.id,
    role: me.role,
    action,
    record,
    ...(before ? { before } : {}),
    ...(after ? { after } : {}),
  };
}

/* ---------------- actions ---------------- */
export function setLang(lang: Lang) {
  set({ lang });
}
export function setDate(date: string) {
  set({ date });
}

export function switchPerson(id: string) {
  if (id === state.personId) return;
  const prev = personById(state.personId);
  const next = personById(id);
  const entry = audit("role_switch", next.name, { person: prev.name, role: prev.role }, { person: next.name, role: next.role });
  entry.personId = next.id;
  entry.role = next.role;
  set({ personId: id, audit: [...state.audit, entry] });
}

export function resetWorkspace() {
  const ws = seedWorkspace();
  state = { ...state, ...ws };
  const entry = audit("reset", "Workspace", undefined, { proposals: ws.proposals.length, jobs: ws.jobs.length });
  set({ audit: [...ws.audit, entry] });
}

export function markNotifsRead(ids: string[]) {
  set({ readNotifs: Array.from(new Set([...state.readNotifs, ...ids])) });
}

export function snapshot(p: Proposal): Record<string, AuditValue> {
  const out: Record<string, AuditValue> = {
    crew: p.proposedCrewId,
    vehicle: p.proposedVehicleId,
    note: p.note,
  };
  if (p.resourceChanges) {
    for (const [k, v] of Object.entries(p.resourceChanges)) out[k] = v ?? null;
  }
  for (const d of p.dependencies) out[`dep:${d.optionId}`] = d.confirmed;
  return out;
}

function nextId() {
  const max = state.proposals.reduce((m, p) => Math.max(m, Number(p.id.split("-")[1]) || 100), 100);
  return `CHG-${max + 1}`;
}

export type ProposalDraft = Pick<
  Proposal,
  "type" | "jobIds" | "conflicts" | "targetCrewId" | "proposedCrewId" | "proposedVehicleId" | "dependencies" | "note"
> & { resourceChanges?: Proposal["resourceChanges"]; aiDrafted?: boolean };

export function createProposal(d: ProposalDraft, ai = false): Proposal {
  const me = state.personId;
  const ts = nowIso();
  const p: Proposal = {
    ...d,
    aiDrafted: ai || !!d.aiDrafted,
    id: nextId(),
    createdBy: me,
    lastEditedBy: me,
    createdAt: ts,
    updatedAt: ts,
    deadline: DEADLINE_ISO,
    status: "draft",
  };
  const entries = [audit("create", p.id, undefined, { status: "draft", ...snapshot(p) })];
  if (ai) entries.push(audit("ai_draft", p.id, undefined, { crew: p.proposedCrewId, vehicle: p.proposedVehicleId }));
  set({ proposals: [...state.proposals, p], audit: [...state.audit, ...entries] });
  return p;
}

export function editProposal(id: string, changes: Partial<ProposalDraft>, ai = false): Proposal | undefined {
  const old = state.proposals.find((p) => p.id === id);
  if (!old) return;
  const updated: Proposal = {
    ...old,
    ...changes,
    aiDrafted: old.aiDrafted || ai,
    lastEditedBy: state.personId,
    updatedAt: nowIso(),
    status: old.status === "rejected" ? "draft" : old.status,
    rejectionReason: old.status === "rejected" ? undefined : old.rejectionReason,
  };
  const b = snapshot(old);
  const a = snapshot(updated);
  const before: Record<string, AuditValue> = {};
  const after: Record<string, AuditValue> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[k] !== b[k]) {
      before[k] = b[k] ?? null;
      after[k] = a[k] ?? null;
    }
  }
  if (old.status !== updated.status) {
    before.status = old.status;
    after.status = updated.status;
  }
  const entry = audit(ai ? "ai_draft" : "edit", id, before, after);
  set({ proposals: state.proposals.map((p) => (p.id === id ? updated : p)), audit: [...state.audit, entry] });
  return updated;
}

export function submitProposal(id: string) {
  const old = state.proposals.find((p) => p.id === id);
  if (!old) return;
  const entry = audit("submit", id, { status: old.status }, { status: "submitted" });
  set({
    proposals: state.proposals.map((p) => (p.id === id ? { ...p, status: "submitted", updatedAt: nowIso() } : p)),
    audit: [...state.audit, entry],
  });
}

export function approveProposal(id: string) {
  const p = state.proposals.find((x) => x.id === id);
  if (!p) return;
  const base = buildWorld(state.jobs, state.crews);
  const plan = approvalPlan(base, p);
  let jobs = state.jobs;
  let crews = state.crews;
  if (plan.applicable.length) {
    const after = applyProposal(base, p, plan.applicable);
    if (p.type === "reassignment") {
      jobs = state.jobs.map((j) => (plan.applicable.includes(j.id) ? { ...after.jobs.find((x) => x.id === j.id)! } : j));
    } else {
      const c = after.crews.find((x) => x.id === p.targetCrewId)!;
      crews = state.crews.map((x) =>
        x.id === p.targetCrewId
          ? { ...x, area: c.area, skill: c.skill, vehicleId: c.vehicleId, availFrom: c.availFrom, availTo: c.availTo }
          : x,
      );
    }
  }
  const unresolved = plan.blocked.map((b) => b.jobId);
  const entry = audit(
    "approve",
    id,
    { status: p.status },
    { status: "approved", applied: plan.applicable.join(", ") || null, unresolved: unresolved.join(", ") || null },
  );
  set({
    jobs,
    crews,
    proposals: state.proposals.map((x) =>
      x.id === id ? { ...x, status: "approved", updatedAt: nowIso(), applied: { applied: plan.applicable, unresolved } } : x,
    ),
    audit: [...state.audit, entry],
  });
  return { applied: plan.applicable, unresolved };
}

export function rejectProposal(id: string, reason: string) {
  const p = state.proposals.find((x) => x.id === id);
  if (!p) return;
  const entry = audit("reject", id, { status: p.status }, { status: "rejected", reason });
  set({
    proposals: state.proposals.map((x) => (x.id === id ? { ...x, status: "rejected", rejectionReason: reason, updatedAt: nowIso() } : x)),
    audit: [...state.audit, entry],
  });
}

export function updateProgress(jobId: string, progress: Progress) {
  const j = state.jobs.find((x) => x.id === jobId);
  if (!j || j.progress === progress) return;
  const entry = audit("progress_update", jobId, { progress: j.progress }, { progress });
  set({ jobs: state.jobs.map((x) => (x.id === jobId ? { ...x, progress } : x)), audit: [...state.audit, entry] });
}

export function refreshIntegration(id: string) {
  const i = state.integrations.find((x) => x.id === id);
  if (!i) return;
  const ts = nowIso();
  const entry = audit("integration_refresh", i.name, { lastSync: i.lastSync }, { lastSync: ts, records: i.records });
  set({ integrations: state.integrations.map((x) => (x.id === id ? { ...x, lastSync: ts } : x)), audit: [...state.audit, entry] });
}

/** Open (actionable) proposals touching a job */
export function openProposalForJob(proposals: Proposal[], jobId: string) {
  return proposals.find((p) => p.jobIds.includes(jobId) && (p.status === "draft" || p.status === "submitted" || p.status === "rejected"));
}
