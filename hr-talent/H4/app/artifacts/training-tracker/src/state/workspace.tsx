import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import {
  AS_OF_DEFAULT,
  createSeedState,
  people,
  planningOwners,
  trainingRecords,
  type AuditChange,
  type AuditEntry,
  type AuditValue,
  type IntegrationId,
  type IntegrationStatus,
  type Person,
  type PersonId,
  type RenewalPlan,
  type WorkspaceState,
} from '@/data/seed';
import { checkPermission, sessionFor, type PermissionAction } from '@/lib/domain';

export interface PlanDraft {
  proposedDate: string | null;
  provider: string | null;
  ownerId: string | null;
  notes: string;
  brief: string;
  briefGeneratedAt: string | null;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

function addSecond(ts: string): string {
  const [d, t = '00:00:00'] = ts.split('T');
  const [y, m, dd] = d.split('-').map(Number);
  const [h, mi, s] = t.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, dd, h, mi, (s || 0) + 1)).toISOString().slice(0, 19);
}

/** 2026-11-27 + wall-clock time, always strictly later than the newest entry. */
function nextTimestamp(audit: AuditEntry[]): string {
  const now = new Date();
  let ts = `${AS_OF_DEFAULT}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const max = audit.reduce((m, e) => (e.timestamp > m ? e.timestamp : m), '');
  if (ts <= max) ts = addSecond(max.length === 16 ? `${max}:00` : max);
  return ts;
}

function append(s: WorkspaceState, ts: string, e: Omit<AuditEntry, 'id' | 'timestamp'>): WorkspaceState {
  return { ...s, audit: [...s.audit, { ...e, id: `AUD-${pad(s.audit.length + 1, 4)}`, timestamp: ts }] };
}

export const ownerName = (id: string | null) => planningOwners.find((o) => o.id === id)?.name ?? null;
export const personById = (id: PersonId | null) => people.find((p) => p.id === id);

const vDate = (d: string | null): AuditValue => (d ? { kind: 'date', value: d } : { kind: 'unassigned' });
const vOwner = (id: string | null): AuditValue => (id ? { kind: 'text', value: ownerName(id) ?? id } : { kind: 'unassigned' });
const vText = (s: string | null): AuditValue => (s ? { kind: 'text', value: s } : { kind: 'empty' });

export function planLabel(plan: RenewalPlan): string {
  const r = trainingRecords.find((x) => x.id === plan.recordId);
  return r ? `${r.employee} — ${r.course}` : plan.id;
}

function diff(plan: RenewalPlan, d: PlanDraft): AuditChange[] {
  const c: AuditChange[] = [];
  if (plan.proposedDate !== d.proposedDate) c.push({ field: 'proposedDate', before: vDate(plan.proposedDate), after: vDate(d.proposedDate) });
  if (plan.provider !== d.provider) c.push({ field: 'provider', before: vText(plan.provider), after: vText(d.provider) });
  if (plan.ownerId !== d.ownerId) c.push({ field: 'owner', before: vOwner(plan.ownerId), after: vOwner(d.ownerId) });
  if (plan.notes !== d.notes) c.push({ field: 'notes', before: vText(plan.notes), after: vText(d.notes) });
  if (plan.brief !== d.brief) c.push({ field: 'brief', before: vText(plan.brief), after: vText(d.brief) });
  return c;
}

export function draftFromPlan(p: RenewalPlan): PlanDraft {
  return { proposedDate: p.proposedDate, provider: p.provider, ownerId: p.ownerId, notes: p.notes, brief: p.brief, briefGeneratedAt: p.briefGeneratedAt };
}

export function isDirty(p: RenewalPlan, d: PlanDraft): boolean {
  return diff(p, d).length > 0;
}

/** Every state change re-checks the current person's permission, even if the UI already did. */
function can(person: Person, action: PermissionAction, plan?: RenewalPlan): boolean {
  const record = plan ? trainingRecords.find((r) => r.id === plan.recordId) : undefined;
  return checkPermission(person, action, plan, record).allowed;
}

function editReducer(s: WorkspaceState, person: Person, planId: string, d: PlanDraft): WorkspaceState {
  const plan = s.renewalPlans.find((p) => p.id === planId);
  if (!plan) return s;
  const changes = diff(plan, d);
  if (changes.length === 0) return s;
  if (!can(person, 'edit_plan', plan)) return s;
  if (plan.ownerId !== d.ownerId && !can(person, 'assign_owner', plan)) return s;
  const wasRejected = plan.status === 'rejected';
  if (wasRejected) changes.unshift({ field: 'status', before: { kind: 'status', value: 'rejected' }, after: { kind: 'status', value: 'draft' } });
  const ts = nextTimestamp(s.audit);
  const record = trainingRecords.find((r) => r.id === plan.recordId);
  const updated: RenewalPlan = {
    ...plan,
    ...d,
    sessionId: record ? sessionFor(record.course, d.proposedDate)?.id ?? null : null,
    status: wasRejected ? 'draft' : plan.status,
    lastEditedBy: person.id,
    lastEditedAt: ts,
  };
  return append({ ...s, renewalPlans: s.renewalPlans.map((p) => (p.id === planId ? updated : p)) }, ts, {
    personId: person.id, role: person.role, action: 'edit', recordType: 'renewal_plan', recordId: plan.id, recordLabel: planLabel(plan), changes,
  });
}

interface WorkspaceApi {
  state: WorkspaceState;
  person: Person;
  setLanguage: (l: 'en' | 'fr') => void;
  setAsOf: (d: string) => void;
  switchPerson: (id: PersonId) => void;
  resetWorkspace: () => void;
  savePlan: (planId: string, d: PlanDraft) => void;
  submitPlan: (planId: string, d: PlanDraft | null) => void;
  approvePlan: (planId: string) => void;
  rejectPlan: (planId: string, reason: string) => void;
  recordAiDraft: (planId: string, brief: string) => void;
  startRefresh: (id: IntegrationId) => void;
  finishRefresh: (id: IntegrationId, status: IntegrationStatus) => string;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const Ctx = createContext<WorkspaceApi | null>(null);

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(brand.storageKey);
    if (raw) {
      const s = JSON.parse(raw) as WorkspaceState;
      if (s && s.version === 1 && Array.isArray(s.renewalPlans)) {
        // never persist a transient "syncing" state across reloads
        return { ...s, integrations: s.integrations.map((i) => (i.status === 'syncing' ? { ...i, status: i.id === 'sap' ? 'warning' : 'connected' } : i)) };
      }
    }
  } catch {
    /* fall through to seed */
  }
  return createSeedState(brand.defaultLanguage);
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(brand.storageKey, JSON.stringify(state));
    } catch {
      /* storage full or blocked */
    }
    document.documentElement.lang = state.language;
  }, [state]);

  const person = people.find((p) => p.id === state.currentPersonId) ?? people[1];

  const withPerson = useCallback(
    (fn: (s: WorkspaceState, me: Person) => WorkspaceState) =>
      setState((s) => fn(s, people.find((p) => p.id === s.currentPersonId) ?? people[1])),
    [],
  );

  const api = useMemo<WorkspaceApi>(
    () => ({
      state,
      person,
      setLanguage: (language) => setState((s) => ({ ...s, language })),
      setAsOf: (asOfDate) => setState((s) => ({ ...s, asOfDate })),
      switchPerson: (id) =>
        withPerson((s, me) => {
          if (me.id === id) return s;
          const next = people.find((p) => p.id === id)!;
          const ts = nextTimestamp(s.audit);
          return append({ ...s, currentPersonId: id }, ts, {
            personId: next.id, role: next.role, action: 'role_switch', recordType: 'workspace', recordId: 'workspace', recordLabel: brand.companyName,
            changes: [
              { field: 'person', before: { kind: 'text', value: me.name }, after: { kind: 'text', value: next.name } },
              { field: 'role', before: { kind: 'role', value: me.role }, after: { kind: 'role', value: next.role } },
            ],
          });
        }),
      resetWorkspace: () =>
        withPerson((s, me) => {
          const seed = createSeedState(brand.defaultLanguage);
          const fresh = { ...seed, language: s.language };
          const ts = nextTimestamp(fresh.audit);
          return append(fresh, ts, {
            personId: me.id, role: me.role, action: 'reset', recordType: 'workspace', recordId: 'workspace', recordLabel: brand.companyName, changes: [],
          });
        }),
      savePlan: (planId, d) => withPerson((s, me) => editReducer(s, me, planId, d)),
      submitPlan: (planId, d) =>
        withPerson((s0, me) => {
          const s = d ? editReducer(s0, me, planId, d) : s0;
          const plan = s.renewalPlans.find((p) => p.id === planId);
          if (!plan || plan.status !== 'draft' || !can(me, 'submit_plan', plan)) return s;
          const ts = nextTimestamp(s.audit);
          return append(
            { ...s, renewalPlans: s.renewalPlans.map((p) => (p.id === planId ? { ...p, status: 'submitted' as const, submittedBy: me.id, submittedAt: ts, decidedBy: null, decidedAt: null } : p)) },
            ts,
            { personId: me.id, role: me.role, action: 'submit', recordType: 'renewal_plan', recordId: plan.id, recordLabel: planLabel(plan),
              changes: [{ field: 'status', before: { kind: 'status', value: 'draft' }, after: { kind: 'status', value: 'submitted' } }] },
          );
        }),
      approvePlan: (planId) =>
        withPerson((s, me) => {
          const plan = s.renewalPlans.find((p) => p.id === planId);
          if (!plan || plan.status !== 'submitted' || !can(me, 'approve_plan', plan)) return s;
          const ts = nextTimestamp(s.audit);
          return append(
            { ...s, renewalPlans: s.renewalPlans.map((p) => (p.id === planId ? { ...p, status: 'approved' as const, decidedBy: me.id, decidedAt: ts, rejectionReason: null } : p)) },
            ts,
            { personId: me.id, role: me.role, action: 'approve', recordType: 'renewal_plan', recordId: plan.id, recordLabel: planLabel(plan),
              changes: [{ field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'approved' } }] },
          );
        }),
      rejectPlan: (planId, reason) =>
        withPerson((s, me) => {
          const plan = s.renewalPlans.find((p) => p.id === planId);
          if (!plan || plan.status !== 'submitted' || !reason.trim() || !can(me, 'reject_plan', plan)) return s;
          const ts = nextTimestamp(s.audit);
          return append(
            { ...s, renewalPlans: s.renewalPlans.map((p) => (p.id === planId ? { ...p, status: 'rejected' as const, decidedBy: me.id, decidedAt: ts, rejectionReason: reason.trim() } : p)) },
            ts,
            { personId: me.id, role: me.role, action: 'reject', recordType: 'renewal_plan', recordId: plan.id, recordLabel: planLabel(plan),
              changes: [
                { field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'rejected' } },
                { field: 'rejectionReason', before: vText(plan.rejectionReason), after: { kind: 'text', value: reason.trim() } },
              ] },
          );
        }),
      recordAiDraft: (planId, brief) =>
        withPerson((s, me) => {
          const plan = s.renewalPlans.find((p) => p.id === planId);
          if (!plan || !can(me, 'ai_draft', plan)) return s;
          const ts = nextTimestamp(s.audit);
          const integrations = s.integrations.map((i) => (i.id === 'replit_ai' ? { ...i, recordsSynced: i.recordsSynced + 1, lastSync: ts } : i));
          return append({ ...s, integrations }, ts, {
            personId: me.id, role: me.role, action: 'ai_draft', recordType: 'renewal_plan', recordId: plan.id, recordLabel: planLabel(plan),
            changes: [{ field: 'brief', before: vText(plan.brief), after: { kind: 'text', value: brief } }],
          });
        }),
      startRefresh: (id) => setState((s) => ({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: 'syncing' } : i)) })),
      finishRefresh: (id, status) => {
        let stamp = '';
        withPerson((s, me) => {
          const integ = s.integrations.find((i) => i.id === id);
          if (!integ) return s;
          if (!can(me, 'refresh_integration')) return { ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status } : i)) };
          const ts = nextTimestamp(s.audit);
          stamp = ts;
          return append({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status, lastSync: ts } : i)) }, ts, {
            personId: me.id, role: me.role, action: 'integration_refresh', recordType: 'integration', recordId: id, recordLabel: integ.name,
            changes: [
              { field: 'lastSync', before: { kind: 'datetime', value: integ.lastSync }, after: { kind: 'datetime', value: ts } },
              { field: 'integrationStatus', before: { kind: 'integrationStatus', value: status }, after: { kind: 'integrationStatus', value: status } },
            ],
          });
        });
        return stamp;
      },
      markRead: (id) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      markAllRead: () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    }),
    [state, person, withPerson],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useWorkspace(): WorkspaceApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
