import { useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import {
  defaultPersonId, people, seedAudit, seedIntegrations, seedNotifications, seedScenarios, seedSummaries,
} from "@/data/seed";
import type {
  AppNotification, AuditAction, AuditChange, AuditEntry, IntegrationId, Integration, Month, Person, PersonId,
  Scenario, Scope, Summary, SiteName,
} from "@/data/types";
import type { Lang } from "@/i18n/translations";
import { can, canSummary, type Gate } from "@/lib/permissions";
import { nowIso } from "@/lib/format";
import { siteCode } from "@/lib/workforce";

const KEY = "kestrel-workforce:v1";

export interface Data {
  summaries: Summary[]; scenarios: Scenario[]; audit: AuditEntry[]; notifications: AppNotification[]; integrations: Integration[];
}
export interface Prefs { lang: Lang; personId: PersonId; sidebarCollapsed: boolean }
export interface State { data: Data; prefs: Prefs }

const seedData = (): Data => JSON.parse(JSON.stringify({
  summaries: seedSummaries, scenarios: seedScenarios, audit: seedAudit, notifications: seedNotifications, integrations: seedIntegrations,
}));

function load(): State {
  const fallback: State = { data: seedData(), prefs: { lang: brand.defaultLanguage, personId: defaultPersonId, sidebarCollapsed: false } };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const s = JSON.parse(raw) as State;
    if (!s.data || !s.prefs) return fallback;
    s.data.integrations = s.data.integrations.map((i) => ({ ...i, status: i.restingStatus }));
    return s;
  } catch {
    return fallback;
  }
}

let state: State = load();
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state);
}
export const getPerson = (id: PersonId) => people.find((p) => p.id === id)!;
export function useCurrentPerson(): Person {
  const s = useAppState();
  return getPerson(s.prefs.personId);
}

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`.toUpperCase();
const trunc = (s: string, n = 120) => (s.length > n ? s.slice(0, n) + "..." : s);

function audit(d: Data, action: AuditAction, record: AuditEntry["record"], changes: AuditChange[] = []): Data {
  const p = getPerson(state.prefs.personId);
  const e: AuditEntry = { id: uid("AUD"), at: nowIso(), personId: p.id, role: p.role, action, record, changes };
  return { ...d, audit: [e, ...d.audit] };
}
function notify(d: Data, n: Omit<AppNotification, "id" | "at" | "read">): Data {
  return { ...d, notifications: [{ ...n, id: uid("NTF"), at: nowIso(), read: false }, ...d.notifications] };
}
const sumRecord = (s: Summary) => ({ type: "summary" as const, id: s.id, label: s.scope, month: s.month });
const me = () => getPerson(state.prefs.personId);
const denied = (g: Gate) => ({ ok: false as const, reasonKey: g.reasonKey });
const done = { ok: true as const, reasonKey: null };
export type Result = { ok: boolean; reasonKey: Gate["reasonKey"] };

function patchSummary(id: string, fn: (s: Summary) => Summary, extra: (d: Data, before: Summary, after: Summary) => Data) {
  const before = state.data.summaries.find((s) => s.id === id)!;
  const after = fn(before);
  let d: Data = { ...state.data, summaries: state.data.summaries.map((s) => (s.id === id ? after : s)) };
  d = extra(d, before, after);
  set({ ...state, data: d });
}

export const actions = {
  setLang(lang: Lang) { set({ ...state, prefs: { ...state.prefs, lang } }); },
  toggleSidebar() { set({ ...state, prefs: { ...state.prefs, sidebarCollapsed: !state.prefs.sidebarCollapsed } }); },
  switchPerson(id: PersonId): Result {
    if (id === state.prefs.personId) return done;
    const prev = me();
    const next = getPerson(id);
    const d = audit(state.data, "role_switch", { type: "person", id, label: next.name }, [{ field: "person", before: prev.name, after: next.name }]);
    set({ data: d, prefs: { ...state.prefs, personId: id } });
    return done;
  },
  reset(): Result {
    const fresh = seedData();
    state = { ...state, data: fresh };
    set({ ...state, data: audit(fresh, "reset", { type: "workspace", id: "WORKSPACE", label: brand.companyName }) });
    return done;
  },
  markAllRead() {
    set({ ...state, data: { ...state.data, notifications: state.data.notifications.map((n) => ({ ...n, read: true })) } });
  },
  createSummary(month: Month, scope: Scope): Result & { id?: string } {
    const g = can(me(), "draft_summary", { scope });
    if (!g.allowed) return denied(g);
    const id = `SUM-${month}-${siteCode(scope)}`;
    if (state.data.summaries.some((s) => s.id === id)) return { ok: false, reasonKey: "exists", id };
    const now = nowIso();
    const s: Summary = {
      id, month, scope, text: "", scenarioId: null, status: "draft", createdBy: me().id, createdAt: now,
      lastEditedBy: me().id, lastEditedAt: now, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, aiDrafted: false,
    };
    let d: Data = { ...state.data, summaries: [s, ...state.data.summaries] };
    d = audit(d, "create", sumRecord(s), [{ field: "status", after: "draft" }]);
    set({ ...state, data: d });
    return { ...done, id };
  },
  saveSummary(id: string, text: string, scenarioId: string | null, fromAi: boolean): Result {
    const s = state.data.summaries.find((x) => x.id === id);
    if (!s) return { ok: false, reasonKey: "role" };
    const g = canSummary(me(), fromAi ? "ai_draft" : "edit", s);
    if (!g.allowed) return denied(g);
    patchSummary(id, (x) => ({
      ...x, text, scenarioId, status: "draft", lastEditedBy: me().id, lastEditedAt: nowIso(),
      aiDrafted: x.aiDrafted || fromAi, rejectionReason: x.status === "rejected" ? x.rejectionReason : null,
    }), (d, b, a) => {
      const ch: AuditChange[] = [];
      if (b.status !== a.status) ch.push({ field: "status", before: b.status, after: a.status });
      if (b.text !== a.text) ch.push({ field: "text", before: trunc(b.text), after: trunc(a.text) });
      if (b.scenarioId !== a.scenarioId) ch.push({ field: "scenario", before: b.scenarioId ?? "", after: a.scenarioId ?? "" });
      return audit(d, fromAi ? "ai_draft" : "edit", sumRecord(a), ch);
    });
    return done;
  },
  submitSummary(id: string): Result {
    const s = state.data.summaries.find((x) => x.id === id)!;
    const g = canSummary(me(), "submit", s);
    if (!g.allowed) return denied(g);
    patchSummary(id, (x) => ({ ...x, status: "submitted", submittedAt: nowIso(), decidedBy: null, decidedAt: null }), (d, b, a) =>
      notify(audit(d, "submit", sumRecord(a), [{ field: "status", before: b.status, after: a.status }]), { kind: "submitted", params: { scope: a.scope, month: a.month, recordId: a.id } }));
    return done;
  },
  approveSummary(id: string): Result {
    const s = state.data.summaries.find((x) => x.id === id)!;
    const g = canSummary(me(), "approve", s);
    if (!g.allowed) return denied(g);
    patchSummary(id, (x) => ({ ...x, status: "approved", decidedBy: me().id, decidedAt: nowIso(), rejectionReason: null }), (d, b, a) =>
      notify(audit(d, "approve", sumRecord(a), [{ field: "status", before: b.status, after: a.status }]), { kind: "approved", params: { scope: a.scope, month: a.month, recordId: a.id } }));
    return done;
  },
  rejectSummary(id: string, reason: string): Result {
    const s = state.data.summaries.find((x) => x.id === id)!;
    const g = canSummary(me(), "reject", s);
    if (!g.allowed) return denied(g);
    if (!reason.trim()) return { ok: false, reasonKey: "emptyText" };
    patchSummary(id, (x) => ({ ...x, status: "rejected", decidedBy: me().id, decidedAt: nowIso(), rejectionReason: reason.trim() }), (d, b, a) =>
      notify(audit(d, "reject", sumRecord(a), [{ field: "status", before: b.status, after: a.status }, { field: "reason", after: reason.trim() }]), { kind: "rejected", params: { scope: a.scope, month: a.month, recordId: a.id } }));
    return done;
  },
  saveScenario(input: Omit<Scenario, "id" | "createdBy" | "createdAt" | "openingMonth"> & { site: SiteName }): Result & { id?: string } {
    const g = can(me(), "save_scenario", { scope: input.site });
    if (!g.allowed) return denied(g);
    const n = state.data.scenarios.reduce((m, s) => Math.max(m, Number(s.id.split("-")[1]) || 0), 0) + 1;
    const sc: Scenario = { ...input, id: `SCN-${String(n).padStart(3, "0")}`, openingMonth: "2026-10", createdBy: me().id, createdAt: nowIso() };
    let d: Data = { ...state.data, scenarios: [sc, ...state.data.scenarios] };
    d = audit(d, "create", { type: "scenario", id: sc.id, label: sc.name }, [{ field: "fields", after: `${sc.site} · ${sc.openingActual} · +${sc.monthlyHires}/-${sc.monthlyLeavers} · ${sc.horizonMonths} · ${sc.threshold}` }]);
    set({ ...state, data: d });
    return { ...done, id: sc.id };
  },
  refreshIntegration(id: IntegrationId, onDone: () => void): Result {
    const g = can(me(), "refresh_integrations");
    if (!g.allowed) return denied(g);
    const it = state.data.integrations.find((i) => i.id === id)!;
    if (it.status === "syncing") return { ok: false, reasonKey: "syncing" };
    const by = me();
    set({ ...state, data: { ...state.data, integrations: state.data.integrations.map((i) => (i.id === id ? { ...i, status: "syncing" } : i)) } });
    setTimeout(() => {
      const d: Data = { ...state.data, integrations: state.data.integrations.map((i) => (i.id === id ? { ...i, status: i.restingStatus, lastSync: nowIso() } : i)) };
      const e: AuditEntry = { id: uid("AUD"), at: nowIso(), personId: by.id, role: by.role, action: "integration_refresh", record: { type: "integration", id, label: it.name }, changes: [] };
      set({ ...state, data: { ...d, audit: [e, ...d.audit] } });
      onDone();
    }, 2000);
    return done;
  },
};
