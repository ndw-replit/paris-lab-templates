import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { storageKey } from "@/config/brand";
import { createSeedState, PEOPLE } from "@/data/seed";
import { makeEntry, nowIso, uid } from "@/lib/audit";
import { defaultDestination, isPrepared } from "@/lib/routing";
import { can } from "@/lib/permissions";
import type { TKey } from "@/i18n/translations";
import type {
  AppState, AuditAction, AuditEntry, Destination, HRRequest, IntegrationId, MissingField,
  NotificationKey, Packet, Person, PersonId, RouteId,
} from "@/lib/types";

const STATE_KEY = storageKey("state:v1");
const PERSON_KEY = storageKey("person");

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.requests?.length && parsed.packets && parsed.audit) {
        // Any integration persisted mid-refresh returns to its resting status.
        parsed.integrations = parsed.integrations.map((i) => ({ ...i, status: i.baseStatus }));
        return parsed;
      }
    }
  } catch {
    /* fall back to seed */
  }
  return createSeedState();
}

function loadPerson(): PersonId {
  const p = localStorage.getItem(PERSON_KEY) as PersonId | null;
  return p && PEOPLE.some((x) => x.id === p) ? p : "amelie";
}

type Me = PersonId;
const addAudit = (s: AppState, me: Me, e: Omit<AuditEntry, "id" | "at" | "personId" | "roleId">): AppState => ({
  ...s, audit: [makeEntry(me, e), ...s.audit],
});
const patchReq = (s: AppState, id: string, fn: (r: HRRequest) => HRRequest): AppState => ({
  ...s, requests: s.requests.map((r) => (r.id === id ? fn(r) : r)),
});
const patchPacket = (s: AppState, id: string, fn: (p: Packet) => Packet): AppState => ({
  ...s, packets: { ...s.packets, [id]: fn(s.packets[id]) },
});
const withEvent = (p: Packet, by: Me, action: AuditAction, note?: string): Packet => ({
  ...p, events: [...p.events, { id: uid("e"), at: nowIso(), by, action, note }],
});

function ensurePrepared(s: AppState, id: string, me: Me): AppState {
  const p = s.packets[id];
  if (isPrepared(p)) return s;
  const req = s.requests.find((r) => r.id === id)!;
  let next = patchPacket(s, id, (pk) => withEvent({ ...pk, createdBy: me, lastEditedBy: me }, me, "create"));
  next = addAudit(next, me, { action: "create", record: id, field: "status", after: { kind: "status", value: "draft" } });
  if (!req.handler) {
    next = patchReq(next, id, (r) => ({ ...r, handler: me }));
    next = addAudit(next, me, { action: "assign_handler", record: id, field: "handler", before: { kind: "person", value: null }, after: { kind: "person", value: me } });
  }
  return next;
}

export interface PrepareResult { prepared: string[]; skipped: { id: string; reason: TKey }[] }

interface StoreValue {
  state: AppState;
  me: Person;
  switchPerson: (pid: PersonId) => void;
  prepare: (ids: string[]) => PrepareResult;
  saveNotes: (id: string, notes: string) => void;
  assignHandler: (id: string, pid: PersonId) => void;
  requestClarification: (id: string, field: MissingField) => void;
  savePacket: (id: string, text: string, dest: Destination) => void;
  applyAiDraft: (id: string, text: string, citation: string, missing: string[]) => void;
  submitPacket: (id: string, text: string, dest: Destination) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  revise: (id: string) => void;
  changeRoute: (id: string, to: RouteId, reason: string) => void;
  recordAllowance: (id: string, remaining: number, note: string) => void;
  confirmDirector: (id: string) => void;
  refreshIntegration: (id: IntegrationId, onDone?: () => void) => void;
  logExport: (rows: number) => void;
  reset: () => void;
  markAllRead: () => void;
  markRead: (id: NotificationKey) => void;
}

const StoreCtx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [personId, setPersonId] = useState<PersonId>(loadPerson);
  const meRef = useRef(personId);
  meRef.current = personId;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  }, [state]);
  useEffect(() => {
    localStorage.setItem(PERSON_KEY, personId);
  }, [personId]);

  const update = useCallback((fn: (s: AppState, me: Me) => AppState) => {
    const me = meRef.current;
    setState((s) => fn(s, me));
  }, []);

  const actions = useMemo(() => ({
    switchPerson: (pid: PersonId) => {
      const prev = meRef.current;
      if (prev === pid) return;
      meRef.current = pid;
      setPersonId(pid);
      setState((s) => addAudit(s, pid, { action: "role_switch", record: "@workspace", field: "person", before: { kind: "person", value: prev }, after: { kind: "person", value: pid } }));
    },
    prepare: (ids: string[]): PrepareResult => {
      const me = meRef.current;
      const s0 = stateRef.current;
      const prepared: string[] = [];
      const skipped: { id: string; reason: TKey }[] = [];
      for (const id of ids) {
        const req = s0.requests.find((r) => r.id === id)!;
        const block = can(me, "prepare", req);
        if (block) skipped.push({ id, reason: block });
        else if (isPrepared(s0.packets[id])) skipped.push({ id, reason: "reason.alreadyPrepared" });
        else prepared.push(id);
      }
      if (prepared.length) setState((s) => prepared.reduce((acc, id) => ensurePrepared(acc, id, me), s));
      return { prepared, skipped };
    },
    saveNotes: (id: string, notes: string) => update((s, me) => {
      const before = s.requests.find((r) => r.id === id)!.notes;
      if (before === notes) return s;
      const next = patchReq(s, id, (r) => ({ ...r, notes }));
      return addAudit(next, me, { action: "edit", record: id, field: "notes", before: { kind: "text", value: before }, after: { kind: "text", value: notes } });
    }),
    assignHandler: (id: string, pid: PersonId) => update((s, me) => {
      const before = s.requests.find((r) => r.id === id)!.handler;
      if (before === pid) return s;
      const next = patchReq(s, id, (r) => ({ ...r, handler: pid }));
      return addAudit(next, me, { action: "assign_handler", record: id, field: "handler", before: { kind: "person", value: before }, after: { kind: "person", value: pid } });
    }),
    requestClarification: (id: string, field: MissingField) => update((s, me) => {
      const p = s.packets[id];
      if (p.clarificationsRequested.includes(field)) return s;
      let next = patchPacket(s, id, (pk) => withEvent({ ...pk, clarificationsRequested: [...pk.clarificationsRequested, field] }, me, "clarification_request"));
      next = addAudit(next, me, { action: "clarification_request", record: id, field: "clarification", after: { kind: "missing", value: field } });
      return next;
    }),
    savePacket: (id: string, text: string, dest: Destination) => update((s, me) => {
      let next = ensurePrepared(s, id, me);
      const p = next.packets[id];
      if (p.text === text && p.destination === dest) return next;
      next = patchPacket(next, id, (pk) => withEvent({ ...pk, text, destination: dest, lastEditedBy: me }, me, "edit"));
      if (p.text !== text) next = addAudit(next, me, { action: "edit", record: id, field: "text", before: { kind: "text", value: p.text }, after: { kind: "text", value: text } });
      if (p.destination !== dest) next = addAudit(next, me, { action: "edit", record: id, field: "destination", before: { kind: "destination", value: p.destination }, after: { kind: "destination", value: dest } });
      return next;
    }),
    applyAiDraft: (id: string, text: string, citation: string, missing: string[]) => update((s, me) => {
      let next = ensurePrepared(s, id, me);
      const p = next.packets[id];
      next = patchPacket(next, id, (pk) => withEvent({ ...pk, text, aiCitation: citation, missingInformation: missing, lastEditedBy: me }, me, "ai_draft", citation));
      return addAudit(next, me, { action: "ai_draft", record: id, field: "text", before: { kind: "text", value: p.text }, after: { kind: "text", value: text }, note: citation });
    }),
    submitPacket: (id: string, text: string, dest: Destination) => update((s, me) => {
      let next = ensurePrepared(s, id, me);
      const p = next.packets[id];
      if (p.text !== text || p.destination !== dest) {
        next = patchPacket(next, id, (pk) => withEvent({ ...pk, text, destination: dest, lastEditedBy: me }, me, "edit"));
        if (p.text !== text) next = addAudit(next, me, { action: "edit", record: id, field: "text", before: { kind: "text", value: p.text }, after: { kind: "text", value: text } });
        if (p.destination !== dest) next = addAudit(next, me, { action: "edit", record: id, field: "destination", before: { kind: "destination", value: p.destination }, after: { kind: "destination", value: dest } });
      }
      const at = nowIso();
      next = patchPacket(next, id, (pk) => withEvent({ ...pk, status: "submitted", submittedBy: me, submittedAt: at, decidedBy: null, decidedAt: null, rejectionReason: null }, me, "submit"));
      return addAudit(next, me, { action: "submit", record: id, field: "status", before: { kind: "status", value: p.status }, after: { kind: "status", value: "submitted" } });
    }),
    approve: (id: string) => update((s, me) => {
      const at = nowIso();
      const next = patchPacket(s, id, (pk) => withEvent({ ...pk, status: "approved", decidedBy: me, decidedAt: at }, me, "approve"));
      return addAudit(next, me, { action: "approve", record: id, field: "status", before: { kind: "status", value: "submitted" }, after: { kind: "status", value: "approved" } });
    }),
    reject: (id: string, reason: string) => update((s, me) => {
      const at = nowIso();
      const next = patchPacket(s, id, (pk) => withEvent({ ...pk, status: "rejected", decidedBy: me, decidedAt: at, rejectionReason: reason }, me, "reject", reason));
      return addAudit(next, me, { action: "reject", record: id, field: "status", before: { kind: "status", value: "submitted" }, after: { kind: "status", value: "rejected" }, note: reason });
    }),
    revise: (id: string) => update((s, me) => {
      const next = patchPacket(s, id, (pk) => withEvent({ ...pk, status: "draft" }, me, "revise"));
      return addAudit(next, me, { action: "revise", record: id, field: "status", before: { kind: "status", value: "rejected" }, after: { kind: "status", value: "draft" } });
    }),
    changeRoute: (id: string, to: RouteId, reason: string) => update((s, me) => {
      const req = s.requests.find((r) => r.id === id)!;
      if (req.route === to) return s;
      let next = patchReq(s, id, (r) => ({ ...r, route: to, directorConfirmed: to === "director" ? r.directorConfirmed : null }));
      const p = next.packets[id];
      if (p.status === "draft" || p.status === "rejected") next = patchPacket(next, id, (pk) => withEvent({ ...pk, destination: defaultDestination(to) }, me, "route_change", reason));
      return addAudit(next, me, { action: "route_change", record: id, field: "route", before: { kind: "route", value: req.route }, after: { kind: "route", value: to }, note: reason });
    }),
    recordAllowance: (id: string, remaining: number, note: string) => update((s, me) => {
      const prev = s.requests.find((r) => r.id === id)!.allowance;
      const next = patchReq(s, id, (r) => ({ ...r, allowance: { remaining, note, by: me, at: nowIso() } }));
      return addAudit(next, me, {
        action: "allowance_evidence", record: id, field: "allowance",
        before: prev ? { kind: "amount", value: prev.remaining } : undefined,
        after: { kind: "amount", value: remaining }, note,
      });
    }),
    confirmDirector: (id: string) => update((s, me) => {
      const next = patchReq(s, id, (r) => ({ ...r, directorConfirmed: { by: me, at: nowIso() } }));
      return addAudit(next, me, { action: "confirm_director_routing", record: id, field: "route", after: { kind: "route", value: "director" } });
    }),
    refreshIntegration: (id: IntegrationId, onDone?: () => void) => {
      const me = meRef.current;
      setState((s) => ({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: "syncing" } : i)) }));
      window.setTimeout(() => {
        setState((s) => {
          const int = s.integrations.find((i) => i.id === id)!;
          const next = { ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: i.baseStatus, lastSync: nowIso() } : i)) };
          return addAudit(next, me, { action: "integration_refresh", record: int.name, field: "integrationStatus", before: { kind: "integrationStatus", value: "syncing" }, after: { kind: "integrationStatus", value: int.baseStatus } });
        });
        onDone?.();
      }, 2000);
    },
    logExport: (rows: number) => update((s, me) => addAudit(s, me, { action: "export", record: "@audit", field: "rows", after: { kind: "count", value: rows } })),
    reset: () => update((_s, me) => addAudit(createSeedState(), me, { action: "reset", record: "@workspace", field: "workspace" })),
    markAllRead: () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    markRead: (id: NotificationKey) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  }), [update]);

  const me = PEOPLE.find((p) => p.id === personId)!;
  const value = useMemo(() => ({ state, me, ...actions }), [state, me, actions]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreCtx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}

export function personName(pid: PersonId | null | undefined): string | null {
  if (!pid) return null;
  return PEOPLE.find((p) => p.id === pid)?.name ?? null;
}
