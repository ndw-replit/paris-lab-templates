import { useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import { baseSliders, defaultPersonId, inputs, people, seedAudit, seedIntegrations, seedNotifications, seedScenarios, seedSummaries } from "@/data/seed";
import type { AppNotification, AuditAction, AuditChange, AuditEntry, Integration, IntegrationId, LocationId, Metric, Person, PersonId, Quarter, Scenario, Scope, Sliders, Summary } from "@/data/types";
import { translations, type Lang } from "@/i18n/translations";
import { can, canSummary, type Gate } from "@/lib/permissions";
import { nowIso } from "@/lib/format";
import { computeCells } from "@/lib/workforce";
export interface Data { sliders: Sliders; activeScenarioId: string | null; scenarios: Scenario[]; summaries: Summary[]; audit: AuditEntry[]; notifications: AppNotification[]; integrations: Integration[] }
export interface Prefs { lang: Lang; personId: PersonId; sidebarCollapsed: boolean; quarter: Quarter; scope: Scope; metric: Metric }
export interface State { data: Data; prefs: Prefs }
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const seedData = (): Data => clone({ sliders: baseSliders, activeScenarioId: "SCN-BASE", scenarios: seedScenarios, summaries: seedSummaries, audit: seedAudit, notifications: seedNotifications, integrations: seedIntegrations });
function load(): State {
  const fallback: State = { data: seedData(), prefs: { lang: brand.defaultLanguage, personId: defaultPersonId, sidebarCollapsed: false, quarter: "Q4", scope: "all", metric: "headcount" } };
  try {
    const raw = localStorage.getItem(brand.storageKey); if (!raw) return fallback;
    const s = JSON.parse(raw) as State;
    if (!s.data?.sliders || !people.some(p => p.id === s.prefs?.personId)) return fallback;
    s.data.integrations = s.data.integrations.map(i => ({ ...i, status: i.restingStatus })); return s;
  } catch { return fallback; }
}
let state = load();
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  try { localStorage.setItem(brand.storageKey, JSON.stringify(state)); } catch { window.alert(translations[state.prefs.lang].common.storageError); }
  listeners.forEach(l => l());
}
export function useAppState() { return useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l); }, () => state); }
export const getPerson = (id: PersonId) => people.find(p => p.id === id)!;
const me = () => getPerson(state.prefs.personId);
export function useCurrentPerson(): Person { return getPerson(useAppState().prefs.personId); }
let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${seq++}`.toUpperCase();
export type Result = { ok: boolean; reasonKey: Gate["reasonKey"] };
const done = { ok: true, reasonKey: null } as const;
const denied = (g: Gate): Result => ({ ok: false, reasonKey: g.reasonKey });
function audit(d: Data, action: AuditAction, record: AuditEntry["record"], changes: AuditChange[] = [], person = me()): Data {
  return { ...d, audit: [{ id: uid("AUD"), at: nowIso(), personId: person.id, role: person.role, action, record, changes }, ...d.audit] };
}
const record = (s: Summary): AuditEntry["record"] => ({ type: "summary", id: s.id, label: s.scope, quarter: s.quarter });
function updateSummary(s: Summary, next: Summary, action: AuditAction, changes: AuditChange[]) {
  let d = audit({ ...state.data, summaries: state.data.summaries.map(x => x.id === s.id ? next : x) }, action, record(s), changes);
  if (action === "submit" || action === "approve" || action === "reject") {
    const kind = action === "submit" ? "submitted" : action === "approve" ? "approved" : "rejected";
    d = { ...d, notifications: [{ id: uid("NTF"), at: nowIso(), kind, read: false, params: { scope: s.scope, quarter: s.quarter, recordId: s.id } }, ...d.notifications] };
  }
  set({ ...state, data: d });
}
export const actions = {
  setLang(lang: Lang) { set({ ...state, prefs: { ...state.prefs, lang } }); },
  setView(prefs: Partial<Pick<Prefs, "quarter" | "scope" | "metric">>) { set({ ...state, prefs: { ...state.prefs, ...prefs } }); },
  toggleSidebar() { set({ ...state, prefs: { ...state.prefs, sidebarCollapsed: !state.prefs.sidebarCollapsed } }); },
  switchPerson(id: PersonId): Result {
    if (id === me().id) return done;
    const d = audit(state.data, "role_switch", { type: "person", id, label: getPerson(id).name }, [{ field: "person", before: me().name, after: getPerson(id).name }]);
    set({ data: d, prefs: { ...state.prefs, personId: id } }); return done;
  },
  reset(): Result {
    const d = { ...seedData(), audit: state.data.audit };
    set({ ...state, data: audit(d, "reset", { type: "workspace", id: "WORKSPACE", label: brand.companyName }), prefs: { ...state.prefs, quarter: "Q4", scope: "all", metric: "headcount" } }); return done;
  },
  markAllRead() { set({ ...state, data: { ...state.data, notifications: state.data.notifications.map(n => ({ ...n, read: true })) } }); },
  setSlider(location: LocationId, value: number): Result {
    const g = can(me(), "save_scenario", { scope: location }); if (!g.allowed) return denied(g);
    if (!Number.isInteger(value) || value < -30 || value > 30 || value % 5 !== 0) return { ok: false, reasonKey: "invalid" };
    if (state.data.sliders[location] === value) return done;
    const d = { ...state.data, sliders: { ...state.data.sliders, [location]: value }, activeScenarioId: null };
    set({ ...state, data: audit(d, "edit", { type: "activity", id: location, label: location }, [{ field: "activity", before: String(state.data.sliders[location]), after: String(value) }]) }); return done;
  },
  resetSliders(): Result {
    const scope = me().role === "operations" ? "saudi" : "all";
    const g = can(me(), "save_scenario", { scope }); if (!g.allowed) return denied(g);
    const sliders = scope === "saudi" ? { ...state.data.sliders, saudi: 0 } : { ...baseSliders };
    set({ ...state, data: audit({ ...state.data, sliders, activeScenarioId: scope === "all" ? "SCN-BASE" : null }, "edit", { type: "activity", id: "SLIDERS", label: scope }, [{ field: "activity", after: "0" }]) }); return done;
  },
  saveScenario(name: string): Result & { id?: string } {
    const scope = me().role === "operations" ? "saudi" : "all";
    const g = can(me(), "save_scenario", { scope }); if (!g.allowed) return denied(g);
    if (!name.trim()) return { ok: false, reasonKey: "emptyText" };
    if (state.data.scenarios.some(s => s.name.toLowerCase() === name.trim().toLowerCase())) return { ok: false, reasonKey: "exists" };
    const id = uid("SCN");
    // Saudi-only scenarios cannot capture other locations' changes.
    const sliders = scope === "saudi" ? { ...baseSliders, saudi: state.data.sliders.saudi } : clone(state.data.sliders);
    const s: Scenario = { id, name: name.trim(), sliders, scope, createdBy: me().id, createdAt: nowIso() };
    set({ ...state, data: audit({ ...state.data, scenarios: [...state.data.scenarios, s], sliders, activeScenarioId: id }, "create", { type: "scenario", id, label: s.name }) }); return { ...done, id };
  },
  loadScenario(id: string): Result {
    const s = state.data.scenarios.find(x => x.id === id)!;
    const g = can(me(), "save_scenario", { scope: s.scope }); if (!g.allowed) return denied(g);
    const sliders = me().role === "operations" ? { ...state.data.sliders, saudi: s.sliders.saudi } : clone(s.sliders);
    set({ ...state, data: audit({ ...state.data, sliders, activeScenarioId: id }, "load", { type: "scenario", id, label: s.nameKey ?? s.name }) }); return done;
  },
  deleteScenario(id: string): Result {
    const s = state.data.scenarios.find(x => x.id === id)!;
    const g = can(me(), "delete_scenario", { scope: s.scope }); if (!g.allowed) return denied(g);
    set({ ...state, data: audit({ ...state.data, scenarios: state.data.scenarios.filter(x => x.id !== id), activeScenarioId: state.data.activeScenarioId === id ? null : state.data.activeScenarioId }, "delete", { type: "scenario", id, label: s.nameKey ?? s.name }) }); return done;
  },
  createSummary(quarter: Quarter, scope: Scope, scenarioId: string): Result & { id?: string } {
    const g = can(me(), "draft_summary", { scope }); if (!g.allowed) return denied(g);
    const scenario = state.data.scenarios.find(s => s.id === scenarioId);
    if (!scenario) return { ok: false, reasonKey: "invalid" };
    if (me().role === "operations" && scenario.scope !== "saudi") return { ok: false, reasonKey: "scope" };
    const id = uid("PLAN"), now = nowIso();
    const s: Summary = { id, quarter, scope, scenarioId, scenarioName: scenario.name, scenarioKey: scenario.nameKey, sliders: clone(scenario.sliders), cells: computeCells(inputs, scenario.sliders), text: "", status: "draft", createdBy: me().id, createdAt: now, lastEditedBy: me().id, lastEditedAt: now, submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, aiDrafted: false };
    set({ ...state, data: audit({ ...state.data, summaries: [s, ...state.data.summaries] }, "create", record(s), [{ field: "status", after: "draft" }]) }); return { ...done, id };
  },
  saveSummary(id: string, text: string, fromAi: boolean): Result {
    const s = state.data.summaries.find(x => x.id === id)!;
    const g = canSummary(me(), fromAi ? "ai_draft" : "edit", s); if (!g.allowed) return denied(g);
    updateSummary(s, { ...s, text, textFr: undefined, status: "draft", lastEditedBy: me().id, lastEditedAt: nowIso(), aiDrafted: s.aiDrafted || fromAi }, fromAi ? "ai_draft" : "edit", [{ field: "text", before: s.text, after: text }, ...(s.status === "rejected" ? [{ field: "status" as const, before: s.status, after: "draft" }] : [])]); return done;
  },
  submitSummary(id: string): Result {
    const s = state.data.summaries.find(x => x.id === id)!;
    const g = canSummary(me(), "submit", s); if (!g.allowed) return denied(g);
    updateSummary(s, { ...s, status: "submitted", submittedAt: nowIso() }, "submit", [{ field: "status", before: s.status, after: "submitted" }]); return done;
  },
  approveSummary(id: string): Result {
    const s = state.data.summaries.find(x => x.id === id)!;
    const g = canSummary(me(), "approve", s); if (!g.allowed) return denied(g);
    updateSummary(s, { ...s, status: "approved", decidedBy: me().id, decidedAt: nowIso(), rejectionReason: null }, "approve", [{ field: "status", before: s.status, after: "approved" }]); return done;
  },
  rejectSummary(id: string, reason: string): Result {
    const s = state.data.summaries.find(x => x.id === id)!;
    const g = canSummary(me(), "reject", s); if (!g.allowed) return denied(g);
    if (!reason.trim()) return { ok: false, reasonKey: "emptyText" };
    updateSummary(s, { ...s, status: "rejected", decidedBy: me().id, decidedAt: nowIso(), rejectionReason: reason.trim() }, "reject", [{ field: "status", before: s.status, after: "rejected" }, { field: "reason", after: reason.trim() }]); return done;
  },
  refreshIntegration(id: IntegrationId, onDone: () => void): Result {
    const g = can(me(), "refresh_integrations"); if (!g.allowed) return denied(g);
    const it = state.data.integrations.find(i => i.id === id)!; if (it.status === "syncing") return { ok: false, reasonKey: "syncing" };
    const person = me();
    set({ ...state, data: { ...state.data, integrations: state.data.integrations.map(i => i.id === id ? { ...i, status: "syncing" } : i) } });
    setTimeout(() => {
      const d = { ...state.data, integrations: state.data.integrations.map(i => i.id === id ? { ...i, status: i.restingStatus, lastSync: nowIso() } : i) };
      set({ ...state, data: audit(d, "integration_refresh", { type: "integration", id, label: id }, [], person) }); onDone();
    }, 1000); return done;
  },
};
