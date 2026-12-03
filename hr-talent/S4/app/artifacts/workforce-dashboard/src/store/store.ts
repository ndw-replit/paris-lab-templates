import { useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import { defaultPersonId, optionRates, people, seedAudit, seedDecisions, seedIntegrations, seedNotifications, staffingNeeds } from "@/data/seed";
import type { AppNotification, AuditAction, AuditChange, AuditEntry, Decision, Integration, IntegrationId, NeedId, PersonId, PlannerInputs } from "@/data/types";
import type { Lang } from "@/i18n/translations";
import { can, canDecision, type Gate } from "@/lib/permissions";
import { nowIso } from "@/lib/format";
import { defaultInputs, optimise } from "../../../../lib/api-zod/src/business-rules";

export interface Data { decisions: Decision[]; planner: Record<NeedId, PlannerInputs>; audit: AuditEntry[]; notifications: AppNotification[]; integrations: Integration[] }
export interface State { data: Data; prefs: { lang: Lang; personId: PersonId; sidebarCollapsed: boolean }; persistenceError: boolean }
const seedData = (): Data => JSON.parse(JSON.stringify({
  decisions: seedDecisions, planner: Object.fromEntries(staffingNeeds.map(n => [n.id, defaultInputs(n)])), audit: seedAudit, notifications: seedNotifications, integrations: seedIntegrations,
}));
function load(): State {
  const fallback: State = { data: seedData(), prefs: { lang: brand.defaultLanguage, personId: defaultPersonId, sidebarCollapsed: false }, persistenceError: false };
  try {
    const saved = localStorage.getItem(brand.storageKey);
    if (!saved) return fallback;
    const value = JSON.parse(saved) as State;
    if (!value.data?.decisions || !value.data.planner || !people.some(p => p.id === value.prefs?.personId) || !["en", "fr"].includes(value.prefs.lang)) return { ...fallback, persistenceError: true };
    value.data.integrations = value.data.integrations.map(i => ({ ...i, status: i.restingStatus }));
    return { ...value, persistenceError: false };
  } catch { return { ...fallback, persistenceError: true }; }
}
let state = load();
export const getState = () => state;
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  try { localStorage.setItem(brand.storageKey, JSON.stringify(next)); state.persistenceError = false; }
  catch { state = { ...next, persistenceError: true }; }
  listeners.forEach(l => l());
}
export function useAppState() { return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l); }; }, () => state); }
export const getPerson = (id: PersonId) => people.find(p => p.id === id)!;
export const useCurrentPerson = () => getPerson(useAppState().prefs.personId);
const me = () => getPerson(state.prefs.personId);
let seq = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`;
export type Result = { ok: boolean; reasonKey: Gate["reasonKey"] };
const ok: Result = { ok: true, reasonKey: null };
const no = (gate: Gate): Result => ({ ok: false, reasonKey: gate.reasonKey });
function audit(data: Data, action: AuditAction, record: AuditEntry["record"], changes: AuditChange[] = [], actor = me()): Data {
  const entry: AuditEntry = { id: uid("AUD"), at: nowIso(), personId: actor.id, role: actor.role, action, record, changes };
  return { ...data, audit: [entry, ...data.audit] };
}
const recordFor = (d: Decision): AuditEntry["record"] => ({ type: "decision", id: d.id, label: d.needId });
function patchDecision(before: Decision, after: Decision, action: AuditAction, changes: AuditChange[], notify = false) {
  let data = audit({ ...state.data, decisions: state.data.decisions.map(d => d.id === after.id ? after : d) }, action, recordFor(after), changes);
  if (notify && (after.status === "submitted" || after.status === "approved" || after.status === "rejected")) {
    data = { ...data, notifications: [{ id: uid("NTF"), at: nowIso(), kind: after.status, read: false, params: { scope: after.needId, recordId: after.id } }, ...data.notifications] };
  }
  set({ ...state, data });
}
export const actions = {
  setLang(lang: Lang) { set({ ...state, prefs: { ...state.prefs, lang } }); },
  toggleSidebar() { set({ ...state, prefs: { ...state.prefs, sidebarCollapsed: !state.prefs.sidebarCollapsed } }); },
  switchPerson(id: PersonId): Result {
    if (!people.some(p => p.id === id)) return { ok: false, reasonKey: "role" };
    if (id === state.prefs.personId) return ok;
    const data = audit(state.data, "role_switch", { type: "person", id, label: getPerson(id).name }, [{ field: "person", before: me().name, after: getPerson(id).name }]);
    set({ ...state, data, prefs: { ...state.prefs, personId: id } }); return ok;
  },
  reset(): Result {
    const data = audit(seedData(), "reset", { type: "workspace", id: "WORKSPACE", label: brand.companyName });
    set({ ...state, data }); return ok;
  },
  markAllRead() { set({ ...state, data: { ...state.data, notifications: state.data.notifications.map(n => ({ ...n, read: true })) } }); },
  setInputs(needId: NeedId, input: PlannerInputs): Result {
    const gate = can(me(), "adjust_sliders", { scope: needId });
    if (!gate.allowed) return no(gate);
    const need = staffingNeeds.find(n => n.id === needId)!;
    try { optimise(need, optionRates, input); } catch { return { ok: false, reasonKey: "infeasible" }; }
    const before = state.data.planner[needId];
    const changes: AuditChange[] = (Object.keys(input) as (keyof PlannerInputs)[]).filter(k => input[k] !== before[k]).map(field => ({ field, before: String(before[field]), after: String(input[field]) }));
    if (!changes.length) return ok;
    set({ ...state, data: audit({ ...state.data, planner: { ...state.data.planner, [needId]: { ...input } } }, "slider_change", { type: "planner", id: needId, label: needId }, changes) });
    return ok;
  },
  saveDecision(needId: NeedId, inputs: PlannerInputs, text?: string, fromAi = false): Result {
    const before = state.data.decisions.find(d => d.needId === needId)!;
    const gate = canDecision(me(), fromAi ? "ai_draft" : "edit", before);
    if (!gate.allowed) return no(gate);
    const need = staffingNeeds.find(n => n.id === needId)!;
    let result;
    try { result = optimise(need, optionRates, inputs); } catch { return { ok: false, reasonKey: "infeasible" }; }
    if (!result.feasible) return { ok: false, reasonKey: "infeasible" };
    const after: Decision = {
      ...before, inputs: { ...inputs }, result, status: "draft", text: text ?? "", textCode: text === undefined ? "seed_recommendation" : undefined,
      lastEditedBy: me().id, lastEditedAt: nowIso(), submittedAt: null, decidedAt: null, decidedBy: null, comment: "", commentCode: undefined, aiDrafted: before.aiDrafted || fromAi,
    };
    const changes: AuditChange[] = [{ field: "status", before: before.status, after: "draft" }, { field: "mix", before: JSON.stringify(before.result.mix), after: JSON.stringify(result.mix) }, { field: "totalCost", before: String(before.result.totalCost), after: String(result.totalCost) }, { field: "saving", before: String(before.result.saving), after: String(result.saving) }];
    for (const field of ["durationMonths", "startsInMonths", "inCountryMin"] as const) if (before.inputs[field] !== inputs[field]) changes.push({ field, before: String(before.inputs[field]), after: String(inputs[field]) });
    if (text !== undefined) changes.push({ field: "text", before: before.textCode ? undefined : before.text.slice(0, 150), after: text.slice(0, 150) });
    patchDecision(before, after, fromAi ? "ai_draft" : "edit", changes); return ok;
  },
  submitDecision(id: string): Result {
    const before = state.data.decisions.find(d => d.id === id)!;
    const gate = canDecision(me(), "submit", before);
    if (!gate.allowed) return no(gate);
    patchDecision(before, { ...before, status: "submitted", submittedAt: nowIso() }, "submit", [{ field: "status", before: before.status, after: "submitted" }], true);
    return ok;
  },
  decide(id: string, status: "approved" | "rejected", comment: string): Result {
    const before = state.data.decisions.find(d => d.id === id)!;
    const gate = canDecision(me(), status === "approved" ? "approve" : "reject", before);
    if (!gate.allowed) return no(gate);
    if (!comment.trim()) return { ok: false, reasonKey: "comment" };
    patchDecision(before, { ...before, status, decidedAt: nowIso(), decidedBy: me().id, comment: comment.trim(), commentCode: undefined }, status === "approved" ? "approve" : "reject", [{ field: "status", before: before.status, after: status }, { field: "comment", after: comment.trim() }], true);
    return ok;
  },
  refreshIntegration(id: IntegrationId, onDone: () => void): Result {
    const gate = can(me(), "refresh_integrations");
    if (!gate.allowed) return no(gate);
    const integration = state.data.integrations.find(i => i.id === id)!;
    if (integration.status === "syncing") return { ok: false, reasonKey: "syncing" };
    const actor = me();
    set({ ...state, data: { ...state.data, integrations: state.data.integrations.map(i => i.id === id ? { ...i, status: "syncing" } : i) } });
    setTimeout(() => {
      const data = { ...state.data, integrations: state.data.integrations.map(i => i.id === id ? { ...i, status: i.restingStatus, lastSync: nowIso() } : i) };
      set({ ...state, data: audit(data, "integration_refresh", { type: "integration", id, label: id }, [], actor) }); onDone();
    }, 800);
    return ok;
  },
};
