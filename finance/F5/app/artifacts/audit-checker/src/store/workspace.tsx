import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import * as seed from "@/data/seed";
import { LanguageContext } from "@/i18n/translations";
import { advanceClockFloor, nowIso } from "@/lib/clock";
import { domainForLine, evaluateLines } from "@/lib/rules";
import type {
  AuditAction, AuditChange, AuditEntry, CheckRun, Disposition, Evidence, EvidenceKind, ExceptionReview, Integration,
  IntegrationId, IntegrationStatus, Language, LineEvaluation, Notification, SourceLine, User, UserId,
} from "@/lib/types";

const STORAGE_KEY = "kestrel-audit-workspace:v1";

export interface WorkspaceData {
  currentUserId: UserId;
  language: Language;
  periodId: string;
  reviews: ExceptionReview[];
  evidence: Evidence[];
  checkRuns: CheckRun[];
  integrations: Integration[];
  notifications: Notification[];
  auditTrail: AuditEntry[];
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function seedState(user: UserId = seed.defaultUserId, language: Language = brand.defaultLanguage): WorkspaceData {
  return {
    currentUserId: user,
    language,
    periodId: seed.defaultPeriodId,
    reviews: clone(seed.reviews),
    evidence: clone(seed.evidence),
    checkRuns: clone(seed.checkRuns),
    integrations: clone(seed.integrations),
    notifications: clone(seed.notifications),
    auditTrail: clone(seed.auditTrail),
  };
}

function latestAt(s: WorkspaceData): string | undefined {
  return s.auditTrail.reduce<string | undefined>((m, a) => (!m || a.at > m ? a.at : m), undefined);
}

function load(): WorkspaceData {
  let state = seedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceData;
      if (parsed && Array.isArray(parsed.reviews) && seed.users.some((u) => u.id === parsed.currentUserId)) state = parsed;
    }
  } catch {
    /* ignore corrupt storage */
  }
  advanceClockFloor(latestAt(state));
  return state;
}

export const userById = (id: UserId | null | undefined): User | undefined => seed.users.find((u) => u.id === id);
const nextId = (prefix: string, ids: string[], pad = 3) => {
  const max = ids.reduce((m, id) => Math.max(m, Number(id.replace(/\D/g, "")) || 0), 0);
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
};

function withAudit(s: WorkspaceData, action: AuditAction, recordType: AuditEntry["recordType"], recordId: string, changes: AuditChange[], actor?: UserId): WorkspaceData {
  const u = userById(actor ?? s.currentUserId)!;
  const entry: AuditEntry = { id: nextId("AU-", s.auditTrail.map((a) => a.id), 4), at: nowIso(), userId: u.id, role: u.role, action, recordType, recordId, changes };
  return { ...s, auditTrail: [...s.auditTrail, entry] };
}

function notify(s: WorkspaceData, kind: Notification["kind"], params: Notification["params"], recordId?: string): WorkspaceData {
  const n: Notification = { id: nextId("N-", s.notifications.map((x) => x.id)), at: nowIso(), kind, params, recordId, read: false };
  return { ...s, notifications: [n, ...s.notifications] };
}

const replaceReview = (s: WorkspaceData, r: ExceptionReview): WorkspaceData => ({ ...s, reviews: s.reviews.map((x) => (x.id === r.id ? r : x)) });
const short = (v: string) => (v.length > 90 ? v.slice(0, 87) + "…" : v);

export interface ReviewFields {
  disposition: Disposition | null;
  note: string;
  proposedRecoverableEur: number | null;
}

function applySave(s: WorkspaceData, id: string, f: ReviewFields): { state: WorkspaceData; changed: boolean } {
  const r = s.reviews.find((x) => x.id === id);
  if (!r) return { state: s, changed: false };
  const isNew = r.status === "not_started";
  const reopen = r.status === "rejected";
  const changes: AuditChange[] = [];
  if (isNew || reopen) changes.push({ field: "status", before: r.status, after: "draft" });
  if (f.disposition !== r.disposition) changes.push({ field: "disposition", before: r.disposition, after: f.disposition });
  if (f.note.trim() !== r.note.trim()) changes.push({ field: "note", before: r.note ? short(r.note) : null, after: f.note ? short(f.note) : null });
  if (f.proposedRecoverableEur !== r.proposedRecoverableEur)
    changes.push({ field: "proposedRecoverableEur", before: r.proposedRecoverableEur == null ? null : String(r.proposedRecoverableEur), after: f.proposedRecoverableEur == null ? null : String(f.proposedRecoverableEur) });
  if (changes.length === 0) return { state: s, changed: false };
  const at = nowIso();
  const nr: ExceptionReview = {
    ...r,
    disposition: f.disposition,
    note: f.note,
    proposedRecoverableEur: f.proposedRecoverableEur,
    status: isNew || reopen ? "draft" : r.status,
    createdBy: r.createdBy ?? s.currentUserId,
    createdAt: r.createdAt ?? at,
    lastEditedBy: s.currentUserId,
    lastEditedAt: at,
    submittedBy: reopen ? null : r.submittedBy,
    submittedAt: reopen ? null : r.submittedAt,
    decidedBy: reopen ? null : r.decidedBy,
    decidedAt: reopen ? null : r.decidedAt,
  };
  return { state: withAudit(replaceReview(s, nr), isNew ? "create" : "edit", "review", id, changes), changed: true };
}

const ALL_EVALS = evaluateLines(seed.sourceLines, seed.enrichment);

interface WorkspaceApi {
  data: WorkspaceData;
  user: User;
  lines: SourceLine[];
  evaluations: LineEvaluation[];
  evalById: Record<string, LineEvaluation>;
  periodReviews: ExceptionReview[];
  drawerLineId: string | null;
  openLine: (id: string) => void;
  closeLine: () => void;
  setLanguage: (l: Language) => void;
  setPeriod: (p: string) => void;
  switchUser: (id: UserId) => void;
  saveReview: (id: string, f: ReviewFields) => boolean;
  submitReview: (id: string, f: ReviewFields) => void;
  approveReview: (id: string) => void;
  rejectReview: (id: string, reason: string) => void;
  attachEvidence: (reviewId: string, e: { name: string; kind: EvidenceKind; description: string }) => void;
  recordAiDraft: (reviewId: string, draft: { note: string; disposition: Disposition; currentNote: string | null; currentDisposition: Disposition | null }) => void;
  runChecks: () => CheckRun;
  startSync: (id: IntegrationId) => IntegrationStatus;
  finishSync: (id: IntegrationId, restore: IntegrationStatus) => void;
  recordExport: (recordId: string) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  reset: () => void;
}

const Ctx = createContext<WorkspaceApi | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(load);
  const [drawerLineId, setDrawer] = useState<string | null>(null);
  const ref = useRef(data);
  ref.current = data;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* quota */ }
    document.documentElement.lang = data.language;
  }, [data]);

  const mutate = useCallback((fn: (s: WorkspaceData) => WorkspaceData) => {
    const next = fn(ref.current);
    advanceClockFloor(next.auditTrail[next.auditTrail.length - 1]?.at);
    ref.current = next;
    setData(next);
  }, []);

  const user = userById(data.currentUserId)!;
  const lines = useMemo(() => seed.sourceLines.filter((l) => l.date.startsWith(data.periodId)), [data.periodId]);
  const evaluations = useMemo(() => ALL_EVALS.filter((e) => lines.some((l) => l.line_id === e.lineId)), [lines]);
  const evalById = useMemo(() => Object.fromEntries(evaluations.map((e) => [e.lineId, e])), [evaluations]);
  const periodReviews = useMemo(() => data.reviews.filter((r) => lines.some((l) => l.line_id === r.lineId)), [data.reviews, lines]);

  const api: WorkspaceApi = {
    data, user, lines, evaluations, evalById, periodReviews, drawerLineId,
    openLine: (id) => setDrawer(id),
    closeLine: () => setDrawer(null),
    setLanguage: (language) => mutate((s) => ({ ...s, language })),
    setPeriod: (periodId) => mutate((s) => ({ ...s, periodId })),
    switchUser: (id) =>
      mutate((s) => {
        if (id === s.currentUserId) return s;
        const a = userById(s.currentUserId)!;
        const b = userById(id)!;
        const logged = withAudit(s, "role_switch", "user", b.id, [
          { field: "user", before: a.name, after: b.name },
          { field: "role", before: a.role, after: b.role },
        ]);
        return { ...logged, currentUserId: id };
      }),
    saveReview: (id, f) => {
      let changed = false;
      mutate((s) => {
        const r = applySave(s, id, f);
        changed = r.changed;
        return r.state;
      });
      return changed;
    },
    submitReview: (id, f) =>
      mutate((s) => {
        let st = applySave(s, id, f).state;
        const r = st.reviews.find((x) => x.id === id)!;
        const at = nowIso();
        st = replaceReview(st, { ...r, status: "submitted", submittedBy: st.currentUserId, submittedAt: at });
        st = withAudit(st, "submit", "review", id, [{ field: "status", before: r.status, after: "submitted" }]);
        return notify(st, "review_submitted", { lineId: r.lineId, user: userById(st.currentUserId)!.name }, id);
      }),
    approveReview: (id) =>
      mutate((s) => {
        const r = s.reviews.find((x) => x.id === id)!;
        let st = replaceReview(s, { ...r, status: "approved", decidedBy: s.currentUserId, decidedAt: nowIso(), rejectionReason: null });
        st = withAudit(st, "approve", "review", id, [{ field: "status", before: r.status, after: "approved" }]);
        return notify(st, "review_approved", { lineId: r.lineId, user: userById(s.currentUserId)!.name }, id);
      }),
    rejectReview: (id, reason) =>
      mutate((s) => {
        const r = s.reviews.find((x) => x.id === id)!;
        const st = replaceReview(s, { ...r, status: "rejected", decidedBy: s.currentUserId, decidedAt: nowIso(), rejectionReason: reason });
        return withAudit(st, "reject", "review", id, [
          { field: "status", before: r.status, after: "rejected" },
          { field: "rejectionReason", before: r.rejectionReason, after: reason },
        ]);
      }),
    attachEvidence: (reviewId, e) =>
      mutate((s) => {
        const r = s.reviews.find((x) => x.id === reviewId)!;
        const ev: Evidence = { id: nextId("EV-", s.evidence.map((x) => x.id)), lineId: r.lineId, name: e.name, kind: e.kind, source: "reviewer", description: e.description, addedBy: s.currentUserId, addedAt: nowIso() };
        const st = replaceReview({ ...s, evidence: [...s.evidence, ev] }, { ...r, evidenceIds: [...r.evidenceIds, ev.id] });
        return withAudit(st, "attach_evidence", "review", reviewId, [{ field: "evidence", before: null, after: e.name }]);
      }),
    recordAiDraft: (reviewId, draft) =>
      mutate((s) => {
        const r = s.reviews.find((x) => x.id === reviewId)!;
        // Records what the AI proposed; nothing is applied to the review until the person saves or submits.
        const changes: AuditChange[] = [{ field: "note", before: draft.currentNote ? short(draft.currentNote) : null, after: short(draft.note) }];
        if (draft.disposition !== draft.currentDisposition) changes.push({ field: "disposition", before: draft.currentDisposition, after: draft.disposition });
        return withAudit(replaceReview(s, { ...r, aiDrafted: true }), "ai_draft", "review", reviewId, changes);
      }),
    runChecks: () => {
      let run!: CheckRun;
      mutate((s) => {
        const lns = seed.sourceLines.filter((l) => l.date.startsWith(s.periodId));
        const evals = evaluateLines(lns, seed.enrichment);
        const failing = evals.filter((e) => e.failedRuleIds.length > 0);
        const prev = s.checkRuns.find((r) => r.period === s.periodId);
        const n = s.checkRuns.filter((r) => r.period === s.periodId).length + 1;
        run = { id: `RUN-${s.periodId}-${String(n).padStart(2, "0")}`, period: s.periodId, ranAt: nowIso(), ranBy: s.currentUserId, linesEvaluated: lns.length, rulesEvaluated: 6, evaluations: lns.length * 6, exceptions: failing.length };
        const newReviews: ExceptionReview[] = failing
          .filter((e) => !s.reviews.some((r) => r.lineId === e.lineId))
          .map((e) => {
            const line = lns.find((l) => l.line_id === e.lineId)!;
            return {
              id: `EXR-1${e.lineId.slice(1)}`, lineId: e.lineId, ruleId: e.failedRuleIds[0], domain: domainForLine(line), status: "not_started", disposition: null, note: "", proposedRecoverableEur: null,
              evidenceIds: s.evidence.filter((x) => x.lineId === e.lineId).map((x) => x.id), aiDrafted: false, createdBy: null, createdAt: null, lastEditedBy: null, lastEditedAt: null,
              submittedBy: null, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null,
            };
          });
        let st: WorkspaceData = { ...s, checkRuns: [run, ...s.checkRuns], reviews: [...s.reviews, ...newReviews] };
        st = withAudit(st, "run_checks", "run", run.id, [{ field: "exceptions", before: prev ? String(prev.exceptions) : null, after: String(run.exceptions) }]);
        return notify(st, "checks_completed", { lines: run.linesEvaluated, exceptions: run.exceptions }, run.id);
      });
      return run;
    },
    startSync: (id) => {
      const prev = ref.current.integrations.find((i) => i.id === id)!.status;
      mutate((s) => ({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: "syncing" } : i)) }));
      return prev === "syncing" ? "connected" : prev;
    },
    finishSync: (id, restore) =>
      mutate((s) => {
        const i = s.integrations.find((x) => x.id === id)!;
        const at = nowIso();
        const st = { ...s, integrations: s.integrations.map((x) => (x.id === id ? { ...x, status: restore, lastSyncAt: at } : x)) };
        return withAudit(st, "integration_refresh", "integration", id, [{ field: "lastSync", before: i.lastSyncAt, after: at }]);
      }),
    recordExport: (recordId) => mutate((s) => withAudit(s, "export", "report", recordId, [])),
    markRead: (id) => mutate((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    markAllRead: () => mutate((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    reset: () =>
      mutate((s) => {
        const fresh = seedState(s.currentUserId, s.language);
        return withAudit(fresh, "reset", "workspace", "workspace", []);
      }),
  };

  return (
    <Ctx.Provider value={api}>
      <LanguageContext.Provider value={data.language}>{children}</LanguageContext.Provider>
    </Ctx.Provider>
  );
}

export function useWorkspace(): WorkspaceApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWorkspace outside provider");
  return v;
}

export const lineById = (id: string) => seed.sourceLines.find((l) => l.line_id === id);
export const evalForLine = (id: string) => ALL_EVALS.find((e) => e.lineId === id);
