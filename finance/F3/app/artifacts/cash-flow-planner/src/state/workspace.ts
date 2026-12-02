/**
 * Workspace store: the single place where state changes happen.
 * - Persisted in localStorage; "Reset workspace" restores the seed (src/data/seed.ts).
 * - Every action checks the current role (src/domain/permissions.ts) and returns
 *   `{ ok: false, reasons }` instead of acting when the role or segregation of duties forbids it.
 * - Every action appends an immutable audit entry. Entries are never edited or deleted.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { brand } from '@/config/brand';
import {
  DEFAULT_USER_ID,
  PEOPLE,
  PRESET_SCENARIOS,
  RHONE_METRO_MOVEMENT_ID,
  SEED_AUDIT,
  SEED_INTEGRATIONS,
  SEED_NOTIFICATIONS,
  SEED_SCENARIOS,
  SOURCE_MOVEMENTS,
  TODAY,
  baseDrivers,
} from '@/data/seed';
import { analyzeScenario, cloneDrivers } from '@/domain/engine';
import {
  canCreateScenario,
  canDecidePlan,
  canEditBrief,
  canEditScenario,
  canExportAudit,
  canRefreshIntegration,
  canResetWorkspace,
  canSubmitPlan,
  personById,
} from '@/domain/permissions';
import type {
  AppNotification,
  AuditAction,
  AuditChange,
  AuditEntry,
  AuditRecordType,
  Denial,
  Integration,
  IntegrationId,
  Lang,
  MovementOverride,
  Person,
  PlanState,
  Scenario,
  ScenarioAnalysis,
  ScenarioDrivers,
} from '@/domain/types';

export interface WorkspaceState {
  version: number;
  currentUserId: string;
  language: Lang;
  selectedScenarioId: string;
  /** Saved scenarios (presets live in PRESET_SCENARIOS and are never stored) */
  scenarios: Scenario[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
  sidebarCollapsed: boolean;
  seq: number;
}

export type ActionResult = { ok: true; id?: string } | { ok: false; reasons: Denial[] };

const STORAGE_KEY = `${brand.shortName.toLowerCase()}-cashflow-workspace-v1`;
const STATE_VERSION = 2;

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function seedState(keep?: Pick<WorkspaceState, 'currentUserId' | 'language' | 'sidebarCollapsed'>): WorkspaceState {
  return {
    version: STATE_VERSION,
    currentUserId: keep?.currentUserId ?? DEFAULT_USER_ID,
    language: keep?.language ?? brand.defaultLanguage,
    selectedScenarioId: 'current',
    scenarios: clone(SEED_SCENARIOS),
    audit: clone(SEED_AUDIT),
    notifications: clone(SEED_NOTIFICATIONS),
    integrations: clone(SEED_INTEGRATIONS),
    sidebarCollapsed: keep?.sidebarCollapsed ?? false,
    seq: 1000,
  };
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (parsed?.version !== STATE_VERSION || !Array.isArray(parsed.scenarios) || !Array.isArray(parsed.audit)) return seedState();
    return parsed;
  } catch {
    return seedState();
  }
}

let state: WorkspaceState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: keep in memory */
  }
}

function setState(next: WorkspaceState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function getState(): WorkspaceState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** --- Clock: planning date is Friday 27 Nov 2026; time of day is the real local time --- */
function isoLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function appNow(): string {
  const real = new Date();
  const [y, m, d] = TODAY.split('-').map(Number);
  const stamp = new Date(y, m - 1, d, real.getHours(), real.getMinutes(), real.getSeconds());
  const last = state.audit[state.audit.length - 1]?.timestamp;
  if (last && new Date(last).getTime() >= stamp.getTime()) {
    return isoLocal(new Date(new Date(last).getTime() + 1000));
  }
  return isoLocal(stamp);
}

/** --- Selectors --- */

export function currentUser(s: WorkspaceState = state): Person {
  return personById(s.currentUserId);
}

export function allScenarios(s: WorkspaceState = state): Scenario[] {
  return [...PRESET_SCENARIOS, ...s.scenarios];
}

export function findScenario(id: string, s: WorkspaceState = state): Scenario | undefined {
  return allScenarios(s).find((x) => x.id === id);
}

/** --- Internal helpers --- */

function nextId(prefix: string, s: WorkspaceState): [string, number] {
  const seq = s.seq + 1;
  return [`${prefix}-${seq}`, seq];
}

function audit(
  s: WorkspaceState,
  action: AuditAction,
  recordType: AuditRecordType,
  recordId: string,
  recordLabel: string,
  changes: AuditChange[] = [],
  note?: string,
  recordLabelKey?: string,
): WorkspaceState {
  const user = currentUser(s);
  const [id, seq] = nextId('a', s);
  const labelKey = recordLabelKey ?? (recordType === 'scenario' || recordType === 'plan' || recordType === 'brief' ? s.scenarios.find((x) => x.id === recordId)?.nameKey : undefined);
  const entry: AuditEntry = { id, timestamp: appNow(), userId: user.id, role: user.role, action, recordType, recordId, recordLabel, recordLabelKey: labelKey, changes, note };
  return { ...s, seq, audit: [...s.audit, entry] };
}

/** Notification param for a scenario name: translated at render time when the scenario has a nameKey */
const scenarioParam = (sc: Scenario): Record<string, string> => (sc.nameKey ? { scenarioKey: sc.nameKey } : { scenario: sc.name });

function notify(s: WorkspaceState, n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): WorkspaceState {
  const [id, seq] = nextId('n', s);
  const item: AppNotification = { ...n, id, timestamp: appNow(), read: false };
  return { ...s, seq, notifications: [item, ...s.notifications].slice(0, 5) };
}

const denied = (reasons: Denial[]): ActionResult => ({ ok: false, reasons });

const sumPayroll = (d: ScenarioDrivers) => d.payrollAdjustments.reduce((a, p) => a + p.amount, 0);

/** Field-level diff between two driver sets, with which permission groups the change touches */
export function diffDrivers(before: ScenarioDrivers, after: ScenarioDrivers): { changes: AuditChange[]; forecast: boolean; supplier: boolean } {
  const changes: AuditChange[] = [];
  let forecast = false;
  let supplier = false;
  const push = (c: AuditChange, group: 'forecast' | 'supplier') => {
    changes.push(c);
    if (group === 'forecast') forecast = true;
    else supplier = true;
  };
  const b = before;
  const a = after;
  if (b.rhoneMetro.week !== a.rhoneMetro.week) push({ field: 'rhoneMetroWeek', subject: 'Rhone Metro Authority', before: { kind: 'week', value: b.rhoneMetro.week }, after: { kind: 'week', value: a.rhoneMetro.week } }, 'forecast');
  if (b.rhoneMetro.amount !== a.rhoneMetro.amount) push({ field: 'rhoneMetroAmount', subject: 'Rhone Metro Authority', before: { kind: 'eurK', value: b.rhoneMetro.amount }, after: { kind: 'eurK', value: a.rhoneMetro.amount } }, 'forecast');
  if (b.rhoneMetro.chaseCostEur !== a.rhoneMetro.chaseCostEur) push({ field: 'chaseCost', subject: 'Rhone Metro Authority', before: { kind: 'eur', value: b.rhoneMetro.chaseCostEur }, after: { kind: 'eur', value: a.rhoneMetro.chaseCostEur } }, 'forecast');
  if (b.supplierDeferral.amount !== a.supplierDeferral.amount) push({ field: 'supplierAmount', before: { kind: 'eurK', value: b.supplierDeferral.amount }, after: { kind: 'eurK', value: a.supplierDeferral.amount } }, 'supplier');
  if (b.supplierDeferral.fromWeek !== a.supplierDeferral.fromWeek) push({ field: 'supplierFromWeek', before: { kind: 'week', value: b.supplierDeferral.fromWeek }, after: { kind: 'week', value: a.supplierDeferral.fromWeek } }, 'supplier');
  if (b.supplierDeferral.toWeek !== a.supplierDeferral.toWeek) push({ field: 'supplierToWeek', before: { kind: 'week', value: b.supplierDeferral.toWeek }, after: { kind: 'week', value: a.supplierDeferral.toWeek } }, 'supplier');
  if (b.supplierDeferral.costEur !== a.supplierDeferral.costEur) push({ field: 'supplierCost', before: { kind: 'eur', value: b.supplierDeferral.costEur }, after: { kind: 'eur', value: a.supplierDeferral.costEur } }, 'supplier');
  if (JSON.stringify(b.payrollAdjustments) !== JSON.stringify(a.payrollAdjustments)) push({ field: 'payrollAdjustments', before: { kind: 'eurK', value: sumPayroll(b) }, after: { kind: 'eurK', value: sumPayroll(a) } }, 'forecast');
  if (b.facility.amount !== a.facility.amount) push({ field: 'facilityAmount', before: { kind: 'eurK', value: b.facility.amount }, after: { kind: 'eurK', value: a.facility.amount } }, 'forecast');
  if (b.facility.drawWeek !== a.facility.drawWeek) push({ field: 'facilityDrawWeek', before: { kind: 'week', value: b.facility.drawWeek }, after: { kind: 'week', value: a.facility.drawWeek } }, 'forecast');
  if (b.facility.repayWeek !== a.facility.repayWeek) push({ field: 'facilityRepayWeek', before: { kind: 'week', value: b.facility.repayWeek }, after: { kind: 'week', value: a.facility.repayWeek } }, 'forecast');
  if (b.facility.ratePct !== a.facility.ratePct) push({ field: 'facilityRate', before: { kind: 'percent', value: b.facility.ratePct }, after: { kind: 'percent', value: a.facility.ratePct } }, 'forecast');
  const ids = new Set([...Object.keys(b.movementOverrides), ...Object.keys(a.movementOverrides)]);
  for (const id of ids) {
    const src = SOURCE_MOVEMENTS.find((m) => m.id === id);
    if (!src) continue;
    const group = src.category === 'supplierRun' ? 'supplier' : 'forecast';
    const ob = b.movementOverrides[id] ?? {};
    const oa = a.movementOverrides[id] ?? {};
    const subj = { subject: src.counterparty ?? undefined, subjectCategory: src.category, subjectWeek: src.week };
    const wb = ob.week ?? src.week;
    const wa = oa.week ?? src.week;
    if (wb !== wa) push({ field: 'movementWeek', ...subj, before: { kind: 'week', value: wb }, after: { kind: 'week', value: wa } }, group);
    const ab = ob.amount ?? src.amount;
    const aa = oa.amount ?? src.amount;
    if (ab !== aa) push({ field: 'movementAmount', ...subj, before: { kind: 'eurK', value: ab }, after: { kind: 'eurK', value: aa } }, group);
  }
  return { changes, forecast, supplier };
}

function truncate(text: string, max = 240): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** --- Actions --- */

export function switchRole(userId: string): ActionResult {
  const prev = currentUser();
  const next = PEOPLE.find((p) => p.id === userId);
  if (!next || next.id === prev.id) return { ok: true };
  let s: WorkspaceState = { ...state, currentUserId: next.id };
  s = audit(s, 'roleSwitch', 'role', next.id, next.name, [
    { field: 'person', before: { kind: 'text', value: prev.name }, after: { kind: 'text', value: next.name } },
    { field: 'role', before: { kind: 'role', value: prev.role }, after: { kind: 'role', value: next.role } },
  ]);
  setState(s);
  return { ok: true };
}

export function setLanguage(language: Lang): void {
  if (language !== state.language) setState({ ...state, language });
}

export function selectScenario(id: string): void {
  if (findScenario(id) && id !== state.selectedScenarioId) setState({ ...state, selectedScenarioId: id });
}

export function setSidebarCollapsed(collapsed: boolean): void {
  setState({ ...state, sidebarCollapsed: collapsed });
}

/** Save a new scenario (from the planner or as an editable copy of a preset) */
export function createScenario(input: { name: string; description?: string; drivers: ScenarioDrivers; basedOn: string }): ActionResult {
  const user = currentUser();
  const check = canCreateScenario(user);
  if (!check.allowed) return denied(check.reasons);
  const name = input.name.trim();
  if (!name) return denied([{ code: 'nameRequired', params: {} }]);
  const origin = findScenario(input.basedOn);
  const fromDrivers = origin?.drivers ?? baseDrivers();
  const diff = diffDrivers(fromDrivers, input.drivers);
  if (diff.forecast && user.role === 'procurement') {
    return denied([{ code: 'roleNotPermitted', params: { role: user.role, permission: 'editForecastDrivers' } }]);
  }
  const [id, seq] = nextId('sc', state);
  const now = appNow();
  const scenario: Scenario = {
    id,
    kind: 'saved',
    name,
    description: input.description?.trim() ?? '',
    basedOn: input.basedOn,
    drivers: cloneDrivers(input.drivers),
    createdBy: user.id,
    createdAt: now,
    lastEditedBy: user.id,
    lastEditedAt: now,
    plan: { status: 'draft' },
  };
  let s: WorkspaceState = { ...state, seq, scenarios: [...state.scenarios, scenario], selectedScenarioId: id };
  const changes: AuditChange[] = [{ field: 'name', before: { kind: 'none' }, after: { kind: 'text', value: name } }, ...diff.changes];
  s = audit(s, 'create', 'scenario', id, name, changes);
  setState(s);
  return { ok: true, id };
}

function patchScenario(s: WorkspaceState, id: string, patch: Partial<Scenario>): WorkspaceState {
  return { ...s, scenarios: s.scenarios.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
}

/** Replace a saved scenario's drivers (planner save, drawer edits). Rejected plans return to Draft. */
export function updateScenarioDrivers(id: string, drivers: ScenarioDrivers): ActionResult {
  const user = currentUser();
  const sc = findScenario(id);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const diff = diffDrivers(sc.drivers, drivers);
  if (diff.changes.length === 0) return { ok: true, id };
  const reasons: Denial[] = [];
  if (diff.forecast) {
    const c = canEditScenario(user, sc, 'forecast');
    if (!c.allowed) reasons.push(...c.reasons);
  }
  if (diff.supplier) {
    const c = canEditScenario(user, sc, 'supplier');
    if (!c.allowed) reasons.push(...c.reasons);
  }
  if (reasons.length) return denied(reasons);
  const now = appNow();
  const changes = [...diff.changes];
  let plan: PlanState | undefined = sc.plan;
  if (plan?.status === 'rejected') {
    changes.unshift({ field: 'status', before: { kind: 'status', value: 'rejected' }, after: { kind: 'status', value: 'draft' } });
    plan = { status: 'draft', brief: plan.brief, briefAiDrafted: plan.briefAiDrafted, briefUpdatedBy: plan.briefUpdatedBy, briefUpdatedAt: plan.briefUpdatedAt };
  }
  let s = patchScenario(state, id, { drivers: cloneDrivers(drivers), lastEditedBy: user.id, lastEditedAt: now, plan });
  s = audit(s, 'edit', 'scenario', id, sc.name, changes);
  setState(s);
  return { ok: true, id };
}

/** Rename / redescribe a saved scenario */
export function renameScenario(id: string, name: string, description?: string): ActionResult {
  const user = currentUser();
  const sc = findScenario(id);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canEditScenario(user, sc, user.role === 'procurement' ? 'supplier' : 'forecast');
  if (!check.allowed) return denied(check.reasons);
  const trimmed = name.trim();
  if (!trimmed) return denied([{ code: 'nameRequired', params: {} }]);
  let s = patchScenario(state, id, {
    name: trimmed,
    nameKey: undefined,
    description: description ?? sc.description,
    descriptionKey: description === undefined ? sc.descriptionKey : undefined,
    lastEditedBy: user.id,
    lastEditedAt: appNow(),
  });
  s = audit(s, 'edit', 'scenario', id, trimmed, [{ field: 'name', before: sc.nameKey ? { kind: 'textKey', value: sc.nameKey } : { kind: 'text', value: sc.name }, after: { kind: 'text', value: trimmed } }]);
  setState(s);
  return { ok: true, id };
}

/**
 * Edit one movement in a scenario (week and/or amount) without touching the source forecast.
 * The Rhone Metro receipt maps to the Rhone Metro driver; supplier runs need supplier-run rights.
 * Passing an override equal to the source value clears it.
 */
export function setMovementOverride(scenarioId: string, movementId: string, override: MovementOverride): ActionResult {
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const src = SOURCE_MOVEMENTS.find((m) => m.id === movementId);
  if (!src) return { ok: true };
  const drivers = cloneDrivers(sc.drivers);
  if (movementId === RHONE_METRO_MOVEMENT_ID) {
    if (override.week !== undefined) drivers.rhoneMetro.week = override.week;
    if (override.amount !== undefined) drivers.rhoneMetro.amount = override.amount;
  } else {
    const cur = { ...(drivers.movementOverrides[movementId] ?? {}), ...override };
    if (cur.week === src.week) delete cur.week;
    if (cur.amount === src.amount) delete cur.amount;
    if (cur.week === undefined && cur.amount === undefined) delete drivers.movementOverrides[movementId];
    else drivers.movementOverrides[movementId] = cur;
  }
  return updateScenarioDrivers(scenarioId, drivers);
}

/** Revert one movement to its source value in this scenario */
export function clearMovementOverride(scenarioId: string, movementId: string): ActionResult {
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const drivers = cloneDrivers(sc.drivers);
  if (movementId === RHONE_METRO_MOVEMENT_ID) {
    drivers.rhoneMetro = { ...baseDrivers().rhoneMetro, chaseCostEur: drivers.rhoneMetro.chaseCostEur };
  } else {
    delete drivers.movementOverrides[movementId];
  }
  return updateScenarioDrivers(scenarioId, drivers);
}

/** Add a payroll adjustment (EUR k, positive = extra payment) to a saved scenario */
export function addPayrollAdjustment(scenarioId: string, week: number, amount: number, note?: string): ActionResult {
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const drivers = cloneDrivers(sc.drivers);
  drivers.payrollAdjustments.push({ id: `pa-${state.seq + 1}`, week, amount, note });
  return updateScenarioDrivers(scenarioId, drivers);
}

export function removePayrollAdjustment(scenarioId: string, adjustmentId: string): ActionResult {
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const drivers = cloneDrivers(sc.drivers);
  drivers.payrollAdjustments = drivers.payrollAdjustments.filter((p) => p.id !== adjustmentId);
  return updateScenarioDrivers(scenarioId, drivers);
}

/** Log that an AI draft of the treasury brief was generated (call after a successful API response) */
export function recordAiDraft(scenarioId: string, model: string): ActionResult {
  const user = currentUser();
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canEditBrief(user, sc);
  if (!check.allowed) return denied(check.reasons);
  const s = audit(state, 'aiDraft', 'brief', sc.id, sc.name, [], model);
  setState(s);
  return { ok: true };
}

/** Save the (edited) treasury brief on the scenario's plan. Saving makes the user the last editor. */
export function saveBrief(scenarioId: string, text: string, aiDrafted: boolean): ActionResult {
  const user = currentUser();
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canEditBrief(user, sc);
  if (!check.allowed) return denied(check.reasons);
  const now = appNow();
  const plan: PlanState = { ...(sc.plan ?? { status: 'draft' }), brief: text, briefAiDrafted: aiDrafted, briefUpdatedBy: user.id, briefUpdatedAt: now };
  let s = patchScenario(state, scenarioId, { plan, lastEditedBy: user.id, lastEditedAt: now });
  s = audit(s, 'edit', 'brief', sc.id, sc.name, [
    { field: 'brief', before: sc.plan?.brief ? { kind: 'text', value: truncate(sc.plan.brief) } : { kind: 'none' }, after: { kind: 'text', value: truncate(text) } },
  ]);
  setState(s);
  return { ok: true };
}

export function submitPlan(scenarioId: string, note?: string): ActionResult {
  const user = currentUser();
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canSubmitPlan(user, sc);
  if (!check.allowed) return denied(check.reasons);
  const before = sc.plan?.status ?? 'draft';
  const now = appNow();
  const plan: PlanState = { ...(sc.plan ?? { status: 'draft' }), status: 'submitted', submittedBy: user.id, submittedAt: now, submissionNote: note?.trim() || undefined, submissionNoteKey: undefined, decidedBy: undefined, decidedAt: undefined, decisionNote: undefined, decisionNoteKey: undefined };
  let s = patchScenario(state, scenarioId, { plan });
  s = audit(s, 'submit', 'plan', sc.id, sc.name, [{ field: 'status', before: { kind: 'status', value: before }, after: { kind: 'status', value: 'submitted' } }], note?.trim() || undefined);
  s = notify(s, { type: 'planSubmitted', params: { ...scenarioParam(sc), person: user.name }, href: `/planner?scenario=${sc.id}` });
  setState(s);
  return { ok: true };
}

/** Approve: changes status only. It never draws funds or moves a payment. */
export function approvePlan(scenarioId: string, note?: string): ActionResult {
  const user = currentUser();
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canDecidePlan(user, sc);
  if (!check.allowed) return denied(check.reasons);
  const now = appNow();
  const plan: PlanState = { ...(sc.plan as PlanState), status: 'approved', decidedBy: user.id, decidedAt: now, decisionNote: note?.trim() || undefined, decisionNoteKey: undefined };
  let s = patchScenario(state, scenarioId, { plan });
  s = audit(s, 'approve', 'plan', sc.id, sc.name, [{ field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'approved' } }], note?.trim() || undefined);
  s = notify(s, { type: 'planApproved', params: { ...scenarioParam(sc), person: user.name }, href: `/planner?scenario=${sc.id}` });
  setState(s);
  return { ok: true };
}

/** Reject: a reason is required */
export function rejectPlan(scenarioId: string, reason: string): ActionResult {
  const user = currentUser();
  const sc = findScenario(scenarioId);
  if (!sc) return denied([{ code: 'presetReadOnly', params: {} }]);
  const check = canDecidePlan(user, sc);
  if (!check.allowed) return denied(check.reasons);
  const why = reason.trim();
  if (!why) return denied([{ code: 'reasonRequired', params: {} }]);
  const now = appNow();
  const plan: PlanState = { ...(sc.plan as PlanState), status: 'rejected', decidedBy: user.id, decidedAt: now, decisionNote: why, decisionNoteKey: undefined };
  let s = patchScenario(state, scenarioId, { plan });
  s = audit(s, 'reject', 'plan', sc.id, sc.name, [{ field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'rejected' } }], why);
  s = notify(s, { type: 'planRejected', params: { ...scenarioParam(sc), person: user.name }, href: `/planner?scenario=${sc.id}` });
  setState(s);
  return { ok: true };
}

/** Simulated integration refresh: resolves after ~2 seconds, updates last sync and writes an audit entry */
export function refreshIntegration(id: IntegrationId): Promise<ActionResult> {
  const user = currentUser();
  const check = canRefreshIntegration(user);
  if (!check.allowed) return Promise.resolve(denied(check.reasons));
  return new Promise((resolve) => {
    setTimeout(() => {
      const integ = state.integrations.find((i) => i.id === id);
      if (!integ) return resolve({ ok: true });
      const now = appNow();
      const nextStatus = integ.status === 'warning' ? 'warning' : 'connected';
      const updated: Integration = { ...integ, lastSync: now, status: nextStatus, detailKey: nextStatus === 'warning' ? integ.detailKey : undefined };
      let s: WorkspaceState = { ...state, integrations: state.integrations.map((i) => (i.id === id ? updated : i)) };
      const changes: AuditChange[] = [{ field: 'lastSync', before: { kind: 'datetime', value: integ.lastSync }, after: { kind: 'datetime', value: now } }];
      if (integ.status !== nextStatus) changes.push({ field: 'integrationStatus', before: { kind: 'integrationStatus', value: integ.status }, after: { kind: 'integrationStatus', value: nextStatus } });
      changes.push({ field: 'recordsSynced', before: { kind: 'count', value: integ.recordsSynced }, after: { kind: 'count', value: updated.recordsSynced } });
      s = audit(s, 'integrationRefresh', 'integration', id, integ.name, changes);
      setState(s);
      resolve({ ok: true });
    }, 2000);
  });
}

/** Count of AI briefs is shown on the Replit AI integration card */
export function bumpAiBriefCount(): void {
  setState({ ...state, integrations: state.integrations.map((i) => (i.id === 'replitAi' ? { ...i, recordsSynced: i.recordsSynced + 1, lastSync: appNow() } : i)) });
}

/** Log an audit-trail CSV export (call when the file is generated) */
export function logAuditExport(rowCount: number): ActionResult {
  const user = currentUser();
  const check = canExportAudit(user);
  if (!check.allowed) return denied(check.reasons);
  const s = audit(state, 'export', 'auditTrail', 'audit-trail', 'audit-trail.csv', [{ field: 'rows', before: { kind: 'none' }, after: { kind: 'count', value: rowCount } }]);
  setState(s);
  return { ok: true };
}

/** Restore the seed. Keeps the current person, language and sidebar state; logs the reset. */
export function resetWorkspace(): ActionResult {
  const user = currentUser();
  const check = canResetWorkspace(user);
  if (!check.allowed) return denied(check.reasons);
  let s = seedState({ currentUserId: state.currentUserId, language: state.language, sidebarCollapsed: state.sidebarCollapsed });
  s = audit(s, 'reset', 'workspace', 'workspace', brand.companyName);
  setState(s);
  return { ok: true };
}

export function markNotificationRead(id: string): void {
  setState({ ...state, notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
}

export function markAllNotificationsRead(): void {
  setState({ ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) });
}

/** --- React hooks --- */

/** Whole workspace state (re-renders on any change) */
export function useWorkspace(): WorkspaceState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function useCurrentUser(): Person {
  const s = useWorkspace();
  return currentUser(s);
}

export function useScenarios(): Scenario[] {
  const s = useWorkspace();
  return useMemo(() => allScenarios(s), [s.scenarios]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useScenario(id: string | undefined): Scenario | undefined {
  const all = useScenarios();
  return useMemo(() => (id ? all.find((x) => x.id === id) : undefined), [all, id]);
}

/** Memoised full analysis for a scenario (or arbitrary drivers, e.g. unsaved planner inputs) */
export function useAnalysis(drivers: ScenarioDrivers | undefined): ScenarioAnalysis | undefined {
  return useMemo(() => (drivers ? analyzeScenario(drivers) : undefined), [drivers]);
}
