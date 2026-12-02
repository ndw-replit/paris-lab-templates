/**
 * Workspace store: current person, UI language and all mutable data
 * (bookings, custody, integrations, notifications, audit trail).
 * Persisted in localStorage; "Reset workspace" restores the seed.
 *
 * Every mutating action checks the current role (and segregation of duties for
 * approvals) and appends an immutable audit entry. Actions never modify an
 * asset's lastService / nextServiceDue, so a booking can never clear an
 * overdue flag or mark a service done.
 */
import { useSyncExternalStore } from 'react';
import { brand, type Lang } from '@/config/brand';
import {
  ASSETS,
  DEFAULT_PERSON_ID,
  PEOPLE,
  TECHNICIANS,
  TODAY,
  createSeedWorkspace,
} from '@/data/seed';
import { appNow, isOverdue } from './dates';
import {
  decisionBlock,
  editBlock,
  roleCan,
  submitBlock,
  type BookingBlock,
  type Permission,
} from './permissions';
import type {
  AppNotification,
  Asset,
  AuditChange,
  AuditEntry,
  Booking,
  BookingOrigin,
  IntegrationId,
  Person,
  PersonId,
  RoleId,
  TechnicianId,
  WorkspaceData,
} from './types';

const KEY_DATA = `${brand.storageKeyPrefix}.workspace.v1`;
const KEY_PERSON = `${brand.storageKeyPrefix}.person`;
const KEY_LANG = `${brand.storageKeyPrefix}.language`;

export interface AppState {
  personId: PersonId;
  language: Lang;
  data: WorkspaceData;
  /** Integrations currently spinning after a Refresh click (not persisted). */
  refreshing: IntegrationId[];
}

function load(): AppState {
  let data: WorkspaceData = createSeedWorkspace();
  let personId: PersonId = DEFAULT_PERSON_ID;
  let language: Lang = brand.defaultLanguage;
  try {
    const raw = localStorage.getItem(KEY_DATA);
    if (raw) data = JSON.parse(raw) as WorkspaceData;
    const p = localStorage.getItem(KEY_PERSON) as PersonId | null;
    if (p && PEOPLE.some((x) => x.id === p)) personId = p;
    const l = localStorage.getItem(KEY_LANG) as Lang | null;
    if (l === 'en' || l === 'fr') language = l;
  } catch {
    data = createSeedWorkspace();
  }
  return { personId, language, data, refreshing: [] };
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist(next: AppState) {
  try {
    localStorage.setItem(KEY_DATA, JSON.stringify(next.data));
    localStorage.setItem(KEY_PERSON, next.personId);
    localStorage.setItem(KEY_LANG, next.language);
  } catch {
    /* storage full or unavailable: keep in-memory state */
  }
}

function setState(updater: (s: AppState) => AppState) {
  state = updater(state);
  persist(state);
  listeners.forEach((l) => l());
}

export function getState(): AppState {
  return state;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Subscribe a component to the whole app state. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

// ---------------------------------------------------------------------------
// Lookups (static data)

export const ASSET_BY_ID: Record<string, Asset> = Object.fromEntries(ASSETS.map((a) => [a.id, a]));
export const PERSON_BY_ID: Record<PersonId, Person> = Object.fromEntries(
  PEOPLE.map((p) => [p.id, p]),
) as Record<PersonId, Person>;
export const TECHNICIAN_BY_ID = Object.fromEntries(TECHNICIANS.map((t) => [t.id, t])) as Record<
  TechnicianId,
  (typeof TECHNICIANS)[number]
>;

export function currentPerson(s: AppState = state): Person {
  return PERSON_BY_ID[s.personId];
}

export function currentRole(s: AppState = state): RoleId {
  return currentPerson(s).role;
}

export function can(permission: Permission, s: AppState = state): boolean {
  return roleCan(currentRole(s), permission);
}

/** Hook: current person, role and a permission checker bound to the latest state. */
export function useCurrentUser() {
  const s = useAppState();
  const person = currentPerson(s);
  return {
    person,
    role: person.role,
    can: (permission: Permission) => roleCan(person.role, permission),
  };
}

// ---------------------------------------------------------------------------
// Action results

export type ActionError =
  | { reason: 'blocked'; block: BookingBlock }
  | { reason: 'no_permission'; permission: Permission }
  | { reason: 'not_found' }
  | { reason: 'invalid'; field: string }
  | { reason: 'already_checked_out' }
  | { reason: 'not_checked_out' };

export type ActionResult<T = undefined> = { ok: true; value: T } | { ok: false; error: ActionError };

const ok = <T>(value: T): ActionResult<T> => ({ ok: true, value });
const fail = <T = undefined>(error: ActionError): ActionResult<T> => ({ ok: false, error });

function deny<T = undefined>(permission: Permission): ActionResult<T> {
  return fail({ reason: 'no_permission', permission });
}

// ---------------------------------------------------------------------------
// Internal helpers

type NewAudit = Omit<AuditEntry, 'id' | 'seq' | 'timestamp' | 'personId' | 'role'> & {
  personId?: PersonId;
  role?: RoleId;
};

function lastTimestamp(data: WorkspaceData): string | undefined {
  return data.audit.length ? data.audit[data.audit.length - 1].timestamp : undefined;
}

/** Appends one audit entry (append-only: entries are never edited or removed). */
function withAudit(s: AppState, data: WorkspaceData, entry: NewAudit, timestamp: string): WorkspaceData {
  const seq = (data.audit.length ? data.audit[data.audit.length - 1].seq : 0) + 1;
  const person = entry.personId ?? s.personId;
  const role = entry.role ?? PERSON_BY_ID[person].role;
  const full: AuditEntry = {
    ...entry,
    id: `AU-${seq.toString().padStart(4, '0')}`,
    seq,
    timestamp,
    personId: person,
    role,
  };
  return { ...data, audit: [...data.audit, full] };
}

function withNotification(
  data: WorkspaceData,
  n: Omit<AppNotification, 'id' | 'read'>,
): WorkspaceData {
  const id = `NT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return { ...data, notifications: [{ ...n, id, read: false }, ...data.notifications].slice(0, 20) };
}

function findBooking(id: string): Booking | undefined {
  return state.data.bookings.find((b) => b.id === id);
}

function replaceBooking(data: WorkspaceData, booking: Booking): WorkspaceData {
  return { ...data, bookings: data.bookings.map((b) => (b.id === booking.id ? booking : b)) };
}

// ---------------------------------------------------------------------------
// Session actions

export function switchPerson(personId: PersonId): void {
  if (personId === state.personId) return;
  setState((s) => {
    const from = PERSON_BY_ID[s.personId];
    const to = PERSON_BY_ID[personId];
    const ts = appNow(lastTimestamp(s.data));
    const data = withAudit(
      s,
      s.data,
      {
        personId: to.id,
        role: to.role,
        action: 'role_switch',
        recordType: 'session',
        recordId: to.name,
        changes: [
          { field: 'person', type: 'person', before: from.id, after: to.id },
          { field: 'role', type: 'role', before: from.role, after: to.role },
        ],
      },
      ts,
    );
    return { ...s, personId, data };
  });
}

export function setLanguage(language: Lang): void {
  setState((s) => ({ ...s, language }));
}

export function markAllNotificationsRead(): void {
  setState((s) => ({
    ...s,
    data: { ...s.data, notifications: s.data.notifications.map((n) => ({ ...n, read: true })) },
  }));
}

export function resetWorkspace(): ActionResult {
  if (!can('workspace.reset')) return deny('workspace.reset');
  setState((s) => {
    const seed = createSeedWorkspace();
    const ts = appNow(lastTimestamp(seed));
    const data = withAudit(
      s,
      seed,
      {
        action: 'reset',
        recordType: 'workspace',
        recordId: brand.companyName,
        noteKey: 'seed_restored',
        changes: [],
      },
      ts,
    );
    return { ...s, data, refreshing: [] };
  });
  return ok(undefined);
}

// ---------------------------------------------------------------------------
// Booking actions

export interface BookingInput {
  assetId: string;
  technicianId: TechnicianId;
  /** "YYYY-MM-DDTHH:mm" */
  slotStart: string;
  durationHours: number;
  scope: string;
  notes: string;
  origin?: Extract<BookingOrigin, 'planner' | 'ai_draft'>;
}

function validateBookingFields(input: Partial<BookingInput>): ActionError | null {
  if (input.assetId !== undefined && !ASSET_BY_ID[input.assetId]) return { reason: 'invalid', field: 'asset' };
  if (input.technicianId !== undefined && !TECHNICIAN_BY_ID[input.technicianId])
    return { reason: 'invalid', field: 'technician' };
  if (input.slotStart !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.slotStart)) return { reason: 'invalid', field: 'slot' };
    if (input.slotStart.slice(0, 10) < TODAY) return { reason: 'invalid', field: 'slot_past' };
  }
  if (input.durationHours !== undefined && !(input.durationHours > 0 && input.durationHours <= 12))
    return { reason: 'invalid', field: 'duration' };
  if (input.scope !== undefined && input.scope.trim().length === 0) return { reason: 'invalid', field: 'scope' };
  return null;
}

/** Creates a Draft booking. Never touches the asset's service dates. */
export function createBooking(input: BookingInput): ActionResult<Booking> {
  if (!can('bookings.create')) return deny('bookings.create');
  const invalid = validateBookingFields(input);
  if (invalid) return fail(invalid);
  let created!: Booking;
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    const asset = ASSET_BY_ID[input.assetId];
    created = {
      id: `BK-${s.data.nextBookingNumber}`,
      assetId: asset.id,
      site: asset.site,
      technicianId: input.technicianId,
      slotStart: input.slotStart,
      durationHours: input.durationHours,
      scope: input.scope.trim(),
      notes: input.notes.trim(),
      status: 'draft',
      origin: input.origin ?? 'planner',
      createdBy: s.personId,
      createdAt: ts,
      lastEditedBy: s.personId,
      lastEditedAt: ts,
    };
    let data: WorkspaceData = {
      ...s.data,
      bookings: [...s.data.bookings, created],
      nextBookingNumber: s.data.nextBookingNumber + 1,
    };
    data = withAudit(
      s,
      data,
      {
        action: 'create',
        recordType: 'booking',
        recordId: created.id,
        noteKey: created.origin === 'ai_draft' ? 'from_ai_draft' : undefined,
        changes: [
          { field: 'status', type: 'status', before: null, after: 'draft' },
          { field: 'asset', type: 'text', before: null, after: created.assetId },
          { field: 'slot', type: 'datetime', before: null, after: created.slotStart },
          { field: 'technician', type: 'technician', before: null, after: created.technicianId },
          { field: 'scope', type: 'text', before: null, after: created.scope },
        ],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(created);
}

export type BookingPatch = Partial<Pick<Booking, 'technicianId' | 'slotStart' | 'durationHours' | 'scope' | 'notes'>>;

/**
 * Edits a Draft (or Rejected, which returns it to Draft). Used for form edits
 * and drag-to-reschedule on the calendar. Submitted/Approved bookings are locked.
 */
export function updateBooking(id: string, patch: BookingPatch): ActionResult<Booking> {
  const booking = findBooking(id);
  if (!booking) return fail({ reason: 'not_found' });
  const block = editBlock(booking, currentRole());
  if (block) return fail({ reason: 'blocked', block });
  const invalid = validateBookingFields(patch);
  if (invalid) return fail(invalid);

  const changes: AuditChange[] = [];
  const next: Booking = { ...booking };
  if (patch.technicianId !== undefined && patch.technicianId !== booking.technicianId) {
    changes.push({ field: 'technician', type: 'technician', before: booking.technicianId, after: patch.technicianId });
    next.technicianId = patch.technicianId;
  }
  if (patch.slotStart !== undefined && patch.slotStart !== booking.slotStart) {
    changes.push({ field: 'slot', type: 'datetime', before: booking.slotStart, after: patch.slotStart });
    next.slotStart = patch.slotStart;
  }
  if (patch.durationHours !== undefined && patch.durationHours !== booking.durationHours) {
    changes.push({
      field: 'duration',
      type: 'number',
      before: String(booking.durationHours),
      after: String(patch.durationHours),
    });
    next.durationHours = patch.durationHours;
  }
  if (patch.scope !== undefined && patch.scope.trim() !== booking.scope) {
    changes.push({ field: 'scope', type: 'text', before: booking.scope, after: patch.scope.trim() });
    next.scope = patch.scope.trim();
  }
  if (patch.notes !== undefined && patch.notes.trim() !== booking.notes) {
    changes.push({ field: 'notes', type: 'text', before: booking.notes || null, after: patch.notes.trim() || null });
    next.notes = patch.notes.trim();
  }
  if (changes.length === 0) return ok(booking);
  if (booking.status === 'rejected') {
    changes.unshift({ field: 'status', type: 'status', before: 'rejected', after: 'draft' });
    next.status = 'draft';
  }

  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    next.lastEditedBy = s.personId;
    next.lastEditedAt = ts;
    let data = replaceBooking(s.data, next);
    data = withAudit(s, data, { action: 'edit', recordType: 'booking', recordId: id, changes }, ts);
    return { ...s, data };
  });
  return ok(next);
}

export function submitBooking(id: string): ActionResult<Booking> {
  const booking = findBooking(id);
  if (!booking) return fail({ reason: 'not_found' });
  const block = submitBlock(booking, currentRole());
  if (block) return fail({ reason: 'blocked', block });
  let next!: Booking;
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    next = { ...booking, status: 'submitted', submittedBy: s.personId, submittedAt: ts };
    let data = replaceBooking(s.data, next);
    data = withAudit(
      s,
      data,
      {
        action: 'submit',
        recordType: 'booking',
        recordId: id,
        changes: [{ field: 'status', type: 'status', before: booking.status, after: 'submitted' }],
      },
      ts,
    );
    data = withNotification(data, {
      kind: 'booking_submitted',
      at: ts,
      params: { bookingId: id, assetId: booking.assetId, person: PERSON_BY_ID[s.personId].name },
      href: '/approvals',
    });
    return { ...s, data };
  });
  return ok(next);
}

export function approveBooking(id: string): ActionResult<Booking> {
  const booking = findBooking(id);
  if (!booking) return fail({ reason: 'not_found' });
  const block = decisionBlock(booking, state.personId, currentRole(), 'bookings.approve');
  if (block) return fail({ reason: 'blocked', block });
  let next!: Booking;
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    next = { ...booking, status: 'approved', decidedBy: s.personId, decidedAt: ts, rejectionReason: undefined };
    let data = replaceBooking(s.data, next);
    data = withAudit(
      s,
      data,
      {
        action: 'approve',
        recordType: 'booking',
        recordId: id,
        changes: [{ field: 'status', type: 'status', before: 'submitted', after: 'approved' }],
      },
      ts,
    );
    data = withNotification(data, {
      kind: 'booking_approved',
      at: ts,
      params: { bookingId: id, assetId: booking.assetId, person: PERSON_BY_ID[s.personId].name },
      href: '/planner',
    });
    return { ...s, data };
  });
  return ok(next);
}

export function rejectBooking(id: string, reason: string): ActionResult<Booking> {
  const booking = findBooking(id);
  if (!booking) return fail({ reason: 'not_found' });
  const block = decisionBlock(booking, state.personId, currentRole(), 'bookings.reject');
  if (block) return fail({ reason: 'blocked', block });
  if (reason.trim().length === 0) return fail({ reason: 'invalid', field: 'reason' });
  let next!: Booking;
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    next = { ...booking, status: 'rejected', decidedBy: s.personId, decidedAt: ts, rejectionReason: reason.trim() };
    let data = replaceBooking(s.data, next);
    data = withAudit(
      s,
      data,
      {
        action: 'reject',
        recordType: 'booking',
        recordId: id,
        changes: [
          { field: 'status', type: 'status', before: 'submitted', after: 'rejected' },
          { field: 'reason', type: 'text', before: null, after: reason.trim() },
        ],
      },
      ts,
    );
    data = withNotification(data, {
      kind: 'booking_rejected',
      at: ts,
      params: { bookingId: id, assetId: booking.assetId, person: PERSON_BY_ID[s.personId].name },
      href: '/approvals',
    });
    return { ...s, data };
  });
  return ok(next);
}

// ---------------------------------------------------------------------------
// Custody actions

export function checkOutAsset(assetId: string, holder: string, expectedReturn: string): ActionResult {
  if (!can('custody.manage')) return deny('custody.manage');
  const custody = state.data.custody[assetId];
  if (!custody) return fail({ reason: 'not_found' });
  if (custody.status === 'checked_out') return fail({ reason: 'already_checked_out' });
  if (holder.trim().length === 0) return fail({ reason: 'invalid', field: 'holder' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedReturn) || expectedReturn < TODAY)
    return fail({ reason: 'invalid', field: 'expected_return' });
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    let data: WorkspaceData = {
      ...s.data,
      custody: {
        ...s.data.custody,
        [assetId]: {
          ...custody,
          status: 'checked_out',
          holder: holder.trim(),
          expectedReturn,
          since: ts,
          updatedBy: s.personId,
        },
      },
      custodyEvents: [
        {
          id: `CE-${(s.data.custodyEvents.length + 1).toString().padStart(4, '0')}`,
          assetId,
          type: 'check_out',
          holder: holder.trim(),
          expectedReturn,
          at: ts,
          by: s.personId,
        },
        ...s.data.custodyEvents,
      ],
    };
    data = withAudit(
      s,
      data,
      {
        action: 'check_out',
        recordType: 'asset',
        recordId: assetId,
        changes: [
          { field: 'custody', type: 'custody', before: 'checked_in', after: 'checked_out' },
          { field: 'holder', type: 'text', before: null, after: holder.trim() },
          { field: 'expected_return', type: 'date', before: null, after: expectedReturn },
        ],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(undefined);
}

export function checkInAsset(assetId: string): ActionResult {
  if (!can('custody.manage')) return deny('custody.manage');
  const custody = state.data.custody[assetId];
  if (!custody) return fail({ reason: 'not_found' });
  if (custody.status !== 'checked_out') return fail({ reason: 'not_checked_out' });
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    let data: WorkspaceData = {
      ...s.data,
      custody: {
        ...s.data.custody,
        [assetId]: { status: 'checked_in', site: custody.site, since: ts, updatedBy: s.personId },
      },
      custodyEvents: [
        {
          id: `CE-${(s.data.custodyEvents.length + 1).toString().padStart(4, '0')}`,
          assetId,
          type: 'check_in',
          at: ts,
          by: s.personId,
        },
        ...s.data.custodyEvents,
      ],
    };
    data = withAudit(
      s,
      data,
      {
        action: 'check_in',
        recordType: 'asset',
        recordId: assetId,
        changes: [
          { field: 'custody', type: 'custody', before: 'checked_out', after: 'checked_in' },
          { field: 'holder', type: 'text', before: custody.holder ?? null, after: null },
        ],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(undefined);
}

// ---------------------------------------------------------------------------
// Labels, AI, integrations, export

/** Call right before window.print() for the selected QR labels. */
export function recordLabelPrint(assetIds: string[]): ActionResult {
  if (!can('labels.print')) return deny('labels.print');
  const unique = Array.from(new Set(assetIds)).filter((id) => ASSET_BY_ID[id]);
  if (unique.length === 0) return fail({ reason: 'invalid', field: 'labels' });
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    const data = withAudit(
      s,
      s.data,
      {
        action: 'print_labels',
        recordType: 'asset',
        recordId: unique.length <= 3 ? unique.join(', ') : `${unique[0]} … ${unique[unique.length - 1]} (${unique.length})`,
        changes: [{ field: 'labels', type: 'asset_list', before: null, after: unique.join(', ') }],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(undefined);
}

/** Call after the AI draft request succeeds (the draft itself is not saved until bookings are created). */
export function recordAiDraft(assetIds: string[], model: string): ActionResult<string> {
  if (!can('ai.draft')) return deny('ai.draft');
  let planId = '';
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    const count = s.data.aiDraftsGenerated + 1;
    planId = `SP-${count.toString().padStart(3, '0')}`;
    let data: WorkspaceData = {
      ...s.data,
      aiDraftsGenerated: count,
      integrations: s.data.integrations.map((i) =>
        i.id === 'replit_ai' ? { ...i, lastSync: ts, recordsSynced: count } : i,
      ),
    };
    data = withAudit(
      s,
      data,
      {
        action: 'ai_draft',
        recordType: 'service_plan',
        recordId: planId,
        changes: [
          { field: 'assets', type: 'asset_list', before: null, after: assetIds.join(', ') },
          { field: 'model', type: 'text', before: null, after: model },
        ],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(planId);
}

/** Simulated refresh: spins ~2 s, then updates last sync time and writes an audit entry. */
export async function refreshIntegration(id: IntegrationId): Promise<ActionResult> {
  if (!can('integrations.refresh')) return deny('integrations.refresh');
  if (state.refreshing.includes(id)) return ok(undefined);
  const actingPerson = state.personId;
  setState((s) => ({ ...s, refreshing: [...s.refreshing, id] }));
  await new Promise((r) => setTimeout(r, 2000));
  setState((s) => {
    const before = s.data.integrations.find((i) => i.id === id);
    if (!before) return { ...s, refreshing: s.refreshing.filter((x) => x !== id) };
    const ts = appNow(lastTimestamp(s.data));
    const records =
      id === 'sap'
        ? ASSETS.length
        : id === 'm365'
          ? s.data.bookings.length
          : id === 'gmail'
            ? ASSETS.filter(isOverdue).length
            : s.data.aiDraftsGenerated;
    const status = id === 'gmail' ? 'warning' : 'connected';
    const after = { ...before, lastSync: ts, recordsSynced: records, status } as typeof before;
    const changes: AuditChange[] = [
      { field: 'last_sync', type: 'datetime', before: before.lastSync, after: ts },
    ];
    if (before.status !== status)
      changes.push({ field: 'integration_status', type: 'integration_status', before: before.status, after: status });
    if (before.recordsSynced !== records)
      changes.push({ field: 'records_synced', type: 'number', before: String(before.recordsSynced), after: String(records) });
    let data: WorkspaceData = {
      ...s.data,
      integrations: s.data.integrations.map((i) => (i.id === id ? after : i)),
    };
    data = withAudit(
      s,
      data,
      { personId: actingPerson, action: 'integration_refresh', recordType: 'integration', recordId: id, changes },
      ts,
    );
    return { ...s, data, refreshing: s.refreshing.filter((x) => x !== id) };
  });
  return ok(undefined);
}

/** Call when the audit CSV is downloaded. */
export function recordAuditExport(rowCount: number): ActionResult {
  if (!can('audit.export')) return deny('audit.export');
  setState((s) => {
    const ts = appNow(lastTimestamp(s.data));
    const data = withAudit(
      s,
      s.data,
      {
        action: 'export',
        recordType: 'audit_trail',
        recordId: 'CSV',
        changes: [{ field: 'rows', type: 'number', before: null, after: String(rowCount) }],
      },
      ts,
    );
    return { ...s, data };
  });
  return ok(undefined);
}
