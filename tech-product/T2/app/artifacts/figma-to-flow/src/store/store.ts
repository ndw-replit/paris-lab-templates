import { useSyncExternalStore } from "react";
import * as seed from "@/data/seed";
import type {
  A11yCheck, AuditAction, AuditEntry, Booking, Change, ChecklistRow, CheckKind, CheckResult, GapGroup,
  GroupId, Half, Integration, IntegrationId, Lang, Notification, Pack, Person, PersonId, RecordType, Screen, Severity, Task, Participant, Result,
} from "@/data/types";
import { brand } from "@/config/brand";
import { nowIso, nextWorkingDays } from "@/lib/clock";
import { approvalBlock, denyReason, type Permission } from "@/lib/permissions";
import type { TKey } from "@/i18n/translations";

const KEY = "figma-to-flow:v4";

export interface Prefs { lang: Lang; personId: PersonId; sidebarCollapsed: boolean; releaseId: string }
export interface State {
  bookings: Booking[]; screens: Screen[]; flowVersion: string; gapGroups: GapGroup[]; checklist: ChecklistRow[];
  a11y: A11yCheck[]; packs: Pack[]; integrations: Integration[]; notifications: Notification[];
  audit: AuditEntry[]; prefs: Prefs;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

function seedState(audit: AuditEntry[]): State {
  return {
    bookings: clone(seed.bookings), screens: clone(seed.screens), flowVersion: seed.FLOW_VERSION,
    gapGroups: clone(seed.gapGroups), checklist: clone(seed.checklist), a11y: clone(seed.a11yChecks),
    packs: clone(seed.packs), integrations: clone(seed.integrations), notifications: clone(seed.notifications),
    audit,
    prefs: { lang: brand.defaultLanguage, personId: "sofia", sidebarCollapsed: false, releaseId: "r10" },
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch { /* ignore corrupt storage */ }
  return seedState(clone(seed.auditSeed));
}

let state: State = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ }
  listeners.forEach((l) => l());
}

export function getState() { return state; }

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => sel(state),
  );
}

export const personById = (id: PersonId): Person => seed.people.find((p) => p.id === id)!;
export const currentPerson = () => personById(state.prefs.personId);
export const buildingById = (id: string) => seed.buildings.find((b) => b.id === id);

export type Result_ = { ok: true } | { ok: false; error: TKey };
const ok: Result_ = { ok: true };
const fail = (error: TKey): Result_ => ({ ok: false, error });

function guard(perm: Permission): TKey | null {
  return denyReason(currentPerson().role, perm);
}

function nextAuditId(audit: AuditEntry[]) {
  const max = audit.reduce((m, a) => Math.max(m, Number(a.id.split("-")[1]) || 0), 0);
  return `AUD-${String(max + 1).padStart(4, "0")}`;
}

function audit(s: State, action: AuditAction, recordType: RecordType, recordId: string, recordLabel: string, changes: Change[] = [], note?: string): AuditEntry[] {
  const p = currentPerson();
  const entry: AuditEntry = { id: nextAuditId(s.audit), at: nowIso(), personId: p.id, role: p.role, action, recordType, recordId, recordLabel, changes, note };
  return [...s.audit, entry];
}

function diff<T extends object>(before: T, after: Partial<T>, kinds: Partial<Record<keyof T, Change["kind"]>>): Change[] {
  const out: Change[] = [];
  for (const k of Object.keys(after) as (keyof T)[]) {
    const b = before[k], a = after[k];
    if (JSON.stringify(b) !== JSON.stringify(a)) {
      out.push({ field: String(k), kind: kinds[k] ?? "text", before: b == null ? null : String(b), after: a == null ? null : String(a) });
    }
  }
  return out;
}

/* ---------- preferences ---------- */
export function setLang(lang: Lang) { set({ ...state, prefs: { ...state.prefs, lang } }); }
export function setSidebar(c: boolean) { set({ ...state, prefs: { ...state.prefs, sidebarCollapsed: c } }); }
export function setRelease(id: string) { set({ ...state, prefs: { ...state.prefs, releaseId: id } }); }
export function markNotificationsRead() { set({ ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) }); }

export function switchPerson(id: PersonId) {
  const before = currentPerson();
  if (before.id === id) return;
  const s = { ...state, prefs: { ...state.prefs, personId: id } };
  const after = personById(id);
  const entry: AuditEntry = {
    id: nextAuditId(s.audit), at: nowIso(), personId: after.id, role: after.role, action: "role_switch",
    recordType: "person", recordId: after.id, recordLabel: after.name,
    changes: [{ field: "person", kind: "person", before: before.id, after: after.id }],
  };
  set({ ...s, audit: [...s.audit, entry] });
}

export function resetWorkspace(): Result_ {
  const e = guard("workspace.reset"); if (e) return fail(e);
  const p = currentPerson();
  const fresh = seedState(state.audit);
  const entry: AuditEntry = { id: nextAuditId(state.audit), at: nowIso(), personId: p.id, role: p.role, action: "reset", recordType: "workspace", recordId: "workspace", recordLabel: brand.productName, changes: [] };
  set({ ...fresh, prefs: { ...fresh.prefs, personId: p.id }, audit: [...state.audit, entry] });
  return ok;
}

/* ---------- slots ---------- */
export const slotKey = (date: string, half: Half) => `${date}:${half}`;
export const SLOT_DAYS = () => nextWorkingDays(10);
export function allSlots(): string[] { return SLOT_DAYS().flatMap((d) => [slotKey(d, "am"), slotKey(d, "pm")]); }
export function takenSlots(excludeBookingId?: string): Set<string> {
  const taken = new Set(seed.blockedSlots);
  state.bookings.forEach((b) => { if (b.status !== "cancelled" && b.id !== excludeBookingId) taken.add(slotKey(b.date, b.half)); });
  return taken;
}
export function nearestAvailable(key: string, excludeBookingId?: string): string | null {
  const slots = allSlots(); const taken = takenSlots(excludeBookingId);
  const i = slots.indexOf(key);
  for (let d = 1; d < slots.length; d++) {
    for (const j of [i + d, i - d]) if (j >= 0 && j < slots.length && !taken.has(slots[j])) return slots[j];
  }
  return null;
}
export function nextReference(): string {
  const max = state.bookings.reduce((m, b) => Math.max(m, Number(b.id.split("-")[1]) || 0), 200);
  return `BKG-${max + 1}`;
}
export function technicianFor(category: Booking["category"]): string {
  const map: Record<Booking["category"], string> = { heating: "Luc Faure", electrical: "Emma Laurent", plumbing: "Luc Faure", lifts: "Karim Benali", locks: "Chloe Martin", ventilation: "Karim Benali" };
  return map[category];
}

/* ---------- bookings ---------- */
export function saveBooking(b: Omit<Booking, "id" | "createdAt" | "createdBy" | "status">): Result_ & { id?: string } {
  const e = guard("booking.manage"); if (e) return fail(e);
  if (takenSlots().has(slotKey(b.date, b.half))) return fail("booking.moveErr");
  const id = nextReference();
  const booking: Booking = { ...b, id, status: "received", createdAt: nowIso(), createdBy: currentPerson().id };
  set({ ...state, bookings: [...state.bookings, booking], audit: audit(state, "create", "booking", id, id, [{ field: "status", kind: "bookingStatus", before: null, after: "received" }, { field: "slot", kind: "slot", before: null, after: slotKey(b.date, b.half) }]) });
  return { ok: true, id };
}
export function cancelBooking(id: string, reason: string): Result_ {
  const e = guard("booking.manage"); if (e) return fail(e);
  if (!reason.trim()) return fail("booking.cancelErr");
  const b = state.bookings.find((x) => x.id === id)!;
  set({ ...state, bookings: state.bookings.map((x) => x.id === id ? { ...x, status: "cancelled", cancelReason: reason.trim() } : x), audit: audit(state, "cancel", "booking", id, id, [{ field: "status", kind: "bookingStatus", before: b.status, after: "cancelled" }], reason.trim()) });
  return ok;
}
export function moveBooking(id: string, key: string): Result_ {
  const e = guard("booking.manage"); if (e) return fail(e);
  if (takenSlots(id).has(key)) return fail("booking.moveErr");
  const b = state.bookings.find((x) => x.id === id)!;
  const [date, half] = key.split(":") as [string, Half];
  set({ ...state, bookings: state.bookings.map((x) => x.id === id ? { ...x, date, half } : x), audit: audit(state, "move", "booking", id, id, [{ field: "slot", kind: "slot", before: slotKey(b.date, b.half), after: key }]) });
  return ok;
}

/* ---------- flow ---------- */
export function updateScreen(id: string, patch: Pick<Screen, "copy" | "notes">): Result_ {
  const e = guard("flow.edit"); if (e) return fail(e);
  const s0 = state.screens.find((s) => s.id === id)!;
  const changes = diff(s0, patch, {});
  if (!changes.length) return fail("common.noChanges");
  set({ ...state, screens: state.screens.map((s) => s.id === id ? { ...s, ...patch } : s), audit: audit(state, "edit", "screen", id, s0.figmaFrame, changes) });
  return ok;
}
export function setFlowVersion(v: string): Result_ {
  const e = guard("flow.edit"); if (e) return fail(e);
  if (!v.trim() || v === state.flowVersion) return fail("common.noChanges");
  set({ ...state, flowVersion: v.trim(), audit: audit(state, "edit", "flow", "flow", "Kestrel Fix 1.0", [{ field: "flowVersion", kind: "text", before: state.flowVersion, after: v.trim() }]) });
  return ok;
}

/* ---------- gaps ---------- */
export function updateGroup(id: GroupId, patch: { owner: string | null; severity: Severity }): Result_ {
  const e = guard("gaps.edit"); if (e) return fail(e);
  const g = state.gapGroups.find((x) => x.id === id)!;
  const changes = diff(g, patch, { owner: "text", severity: "severity" });
  if (!changes.length) return fail("common.noChanges");
  set({ ...state, gapGroups: state.gapGroups.map((x) => x.id === id ? { ...x, ...patch } : x), audit: audit(state, "edit", "gap_group", id, g.jiraKey, changes) });
  return ok;
}
export function updateRow(id: string, patch: Pick<ChecklistRow, "errorCopy" | "evidence" | "owner" | "severity" | "status">): Result_ {
  const e = guard("gaps.edit"); if (e) return fail(e);
  const r = state.checklist.find((x) => x.id === id)!;
  const changes = diff(r, patch, { severity: "severity", status: "gapStatus" });
  if (!changes.length) return fail("common.noChanges");
  set({ ...state, checklist: state.checklist.map((x) => x.id === id ? { ...x, ...patch } : x), audit: audit(state, "edit", "checklist_row", id, id, changes) });
  return ok;
}
export function recordCheck(screenId: string, kind: CheckKind, result: CheckResult, note: string): Result_ {
  const e = guard("a11y.edit"); if (e) return fail(e);
  const c = state.a11y.find((x) => x.screenId === screenId && x.kind === kind)!;
  const p = currentPerson();
  const changes: Change[] = [{ field: "result", kind: "checkResult", before: c.result, after: result }];
  if (note !== c.note) changes.push({ field: "note", kind: "text", before: c.note || null, after: note || null });
  set({ ...state, a11y: state.a11y.map((x) => x === c ? { ...x, result, note, by: p.id, at: nowIso() } : x), audit: audit(state, "edit", "a11y_check", `${screenId}:${kind}`, `${screenId}:${kind}`, changes) });
  return ok;
}

/* ---------- research packs ---------- */
export const currentDraft = (s: State) => [...s.packs].reverse().find((p) => p.status === "draft");

function packChanges(before: { tasks: Task[]; participants: Participant[]; results: Record<string, Result> }, after: typeof before): Change[] {
  const out: Change[] = [];
  const push = (field: string, kind: Change["kind"], b: string | null | undefined, a: string | null | undefined) => {
    const bb = b ?? null, aa = a ?? null;
    if (bb !== aa) out.push({ field, kind, before: bb || null, after: aa || null });
  };
  after.tasks.forEach((t) => {
    const o = before.tasks.find((x) => x.key === t.key);
    push(`task:${t.key}:title`, "text", o?.title, t.title);
    push(`task:${t.key}:scenario`, "text", o?.scenario, t.scenario);
    push(`task:${t.key}:successCriteria`, "text", o?.successCriteria.filter(Boolean).join(" | "), t.successCriteria.filter(Boolean).join(" | "));
    push(`task:${t.key}:linkedGaps`, "groups", o?.linkedGaps.join(", "), t.linkedGaps.join(", "));
  });
  after.participants.forEach((p) => {
    const o = before.participants.find((x) => x.id === p.id);
    push(`participant:${p.id}:name`, "text", o?.name, p.name);
    push(`participant:${p.id}:building`, "text", o?.building, p.building);
    push(`participant:${p.id}:session`, "datetime", o?.session, p.session);
    push(`participant:${p.id}:status`, "participantStatus", o?.status, p.status);
  });
  const keys = new Set([...Object.keys(before.results), ...Object.keys(after.results)]);
  keys.forEach((k) => {
    const o = before.results[k], n = after.results[k];
    const [pid, task] = k.split(":");
    push(`result:${pid}:${task}:outcome`, "outcome", o?.outcome ?? "not_run", n?.outcome ?? "not_run");
    push(`result:${pid}:${task}:notes`, "text", o?.notes, n?.notes);
    push(`result:${pid}:${task}:gaps`, "groups", o?.gaps.join(", "), n?.gaps.join(", "));
  });
  return out;
}

export function savePack(id: string, data: { tasks: Task[]; participants: Participant[]; results: Record<string, Result> }, aiApplied: boolean): Result_ {
  const e = guard("research.edit"); if (e) return fail(e);
  const p = state.packs.find((x) => x.id === id)!;
  if (p.status !== "draft") return fail("deny.notDraft");
  const changes = packChanges(p, data);
  if (!changes.length && !aiApplied) return fail("common.noChanges");
  const me = currentPerson().id;
  set({ ...state, packs: state.packs.map((x) => x.id === id ? { ...x, ...data, lastEditedBy: me, lastEditedAt: nowIso() } : x), audit: audit(state, aiApplied ? "ai_draft" : "edit", "research_pack", id, p.version, changes) });
  return ok;
}
export function submitPack(id: string): Result_ {
  const e = guard("pack.submit"); if (e) return fail(e);
  const p = state.packs.find((x) => x.id === id)!;
  if (p.status !== "draft") return fail("deny.notDraft");
  const snapshot = state.checklist.map((r) => ({ rowId: r.id, screenId: r.screenId, groupId: r.groupId, severity: r.severity, status: r.status }));
  const me = currentPerson().id;
  set({ ...state, packs: state.packs.map((x) => x.id === id ? { ...x, status: "submitted", snapshot, flowVersion: state.flowVersion, submittedBy: me, submittedAt: nowIso() } : x), audit: audit(state, "submit", "research_pack", id, p.version, [{ field: "status", kind: "packStatus", before: "draft", after: "submitted" }]) });
  return ok;
}
export function decidePack(id: string, approve: boolean, reason?: string): Result_ {
  const me = currentPerson();
  const p = state.packs.find((x) => x.id === id)!;
  const block = approvalBlock(me.role, me.id, p); if (block) return fail(block);
  if (!approve && !reason?.trim()) return fail("research.rejectErr");
  const status = approve ? "approved" : "rejected";
  set({ ...state, packs: state.packs.map((x) => x.id === id ? { ...x, status, decidedBy: me.id, decidedAt: nowIso(), rejectReason: approve ? undefined : reason!.trim() } : x), audit: audit(state, approve ? "approve" : "reject", "research_pack", id, p.version, [{ field: "status", kind: "packStatus", before: "submitted", after: status }], reason?.trim() || undefined) });
  return ok;
}
export function newPackVersion(fromId?: string): Result_ & { version?: string } {
  const e = guard("pack.draft"); if (e) return fail(e);
  if (currentDraft(state)) return fail("deny.notDraft");
  const last = state.packs[state.packs.length - 1];
  const base = state.packs.find((x) => x.id === fromId) ?? last;
  const n = Number(last.version.replace("v", "")) + 0.1;
  const version = `v${n.toFixed(1)}`;
  const me = currentPerson().id; const at = nowIso();
  const pack: Pack = {
    id: `pack-${version.replace(/\D/g, "")}-${state.packs.length}`, version, status: "draft", flowVersion: state.flowVersion,
    createdBy: me, createdAt: at, lastEditedBy: me, lastEditedAt: at,
    snapshot: state.checklist.map((r) => ({ rowId: r.id, screenId: r.screenId, groupId: r.groupId, severity: r.severity, status: r.status })),
    tasks: clone(base.tasks), participants: clone(base.participants), results: clone(base.results),
  };
  set({ ...state, packs: [...state.packs, pack], audit: audit(state, "create", "research_pack", pack.id, version, [{ field: "status", kind: "packStatus", before: null, after: "draft" }, { field: "basedOn", kind: "text", before: null, after: base.version }]) });
  return { ok: true, version };
}

/* ---------- integrations & audit ---------- */
export function refreshIntegration(id: IntegrationId): Result_ {
  const e = guard("integration.refresh"); if (e) return fail(e);
  const i = state.integrations.find((x) => x.id === id)!;
  set({ ...state, integrations: state.integrations.map((x) => x.id === id ? { ...x, status: "connected", lastSync: nowIso() } : x), audit: audit(state, "integration_refresh", "integration", id, id, i.status !== "connected" ? [{ field: "status", kind: "integrationStatus", before: i.status, after: "connected" }] : []) });
  return ok;
}
export function logExport(count: number): Result_ {
  const e = guard("audit.export"); if (e) return fail(e);
  set({ ...state, audit: audit(state, "export", "audit", "audit", "CSV", [{ field: "rows", kind: "text", before: null, after: String(count) }]) });
  return ok;
}
