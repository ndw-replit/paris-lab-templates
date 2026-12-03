import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { AS_OF_DEFAULT, createSeedState, people, type AuditEntry, type AuditChange, type IntegrationId, type IntegrationStatus, type Person, type PersonId, type RenewalPlan, type WorkspaceState } from '@/data/seed';
import { checkPermission, type PermissionAction } from '@/lib/domain';
export interface PlanDraft { notes: string; brief: string; briefGeneratedAt: string | null }
export function draftFromPlan(p: RenewalPlan): PlanDraft { return { notes: p.notes, brief: p.brief, briefGeneratedAt: p.briefGeneratedAt }; }
export const personById = (id: PersonId | null) => people.find((p) => p.id === id);
export function planLabel(plan: RenewalPlan): string { return plan.recordId; }
function nextTimestamp(audit: AuditEntry[]): string {
  const wall = new Date().toISOString().slice(11, 19);
  const now = `${AS_OF_DEFAULT}T${wall}`;
  const last = audit.reduce((max, e) => e.timestamp > max ? e.timestamp : max, '');
  return now > last ? now : new Date(Date.parse(`${last}Z`) + 1000).toISOString().slice(0, 19);
}
function append(s: WorkspaceState, person: Person, action: AuditEntry['action'], recordId: string, recordLabel: string, changes: AuditChange[], recordType: AuditEntry['recordType'] = 'renewal_plan'): WorkspaceState {
  const timestamp = nextTimestamp(s.audit);
  return { ...s, audit: [...s.audit, { id: `AUD-${s.audit.length + 1}`, timestamp, personId: person.id, role: person.role, action, recordType, recordId, recordLabel, changes }] };
}
function differences(plan: RenewalPlan, draft: PlanDraft): AuditChange[] {
  return (['notes', 'brief'] as const).filter((field) => plan[field] !== draft[field]).map((field) => ({ field, before: { kind: 'text', value: plan[field] }, after: { kind: 'text', value: draft[field] } }));
}
function can(person: Person, action: PermissionAction, plan?: RenewalPlan) { return checkPermission(person, action, plan).allowed; }
function edit(s: WorkspaceState, person: Person, id: string, draft: PlanDraft) {
  const plan = s.renewalPlans.find((p) => p.id === id);
  if (!plan || !can(person, 'edit_plan', plan)) return s;
  const changes = differences(plan, draft);
  if (!changes.length) return s;
  const status = plan.status === 'rejected' ? 'draft' : plan.status;
  if (plan.status === 'rejected') changes.push({ field: 'status', before: { kind: 'status', value: 'rejected' }, after: { kind: 'status', value: 'draft' } });
  return append({ ...s, renewalPlans: s.renewalPlans.map((p) => p.id === id ? { ...p, ...draft, status, lastEditedBy: person.id, lastEditedAt: nextTimestamp(s.audit) } : p) }, person, 'edit', id, plan.recordId, changes);
}
interface WorkspaceApi {
  state: WorkspaceState; person: Person; setLanguage: (l: 'en' | 'fr') => void; switchPerson: (id: PersonId) => void;
  resetWorkspace: () => void; savePlan: (id: string, d: PlanDraft) => void; submitPlan: (id: string, d: PlanDraft | null) => void;
  approvePlan: (id: string) => void; rejectPlan: (id: string, reason: string) => void;
  recordAiDraft: (id: string, brief: string) => void; startRefresh: (id: IntegrationId) => void;
  finishRefresh: (id: IntegrationId, status: IntegrationStatus) => void; markRead: (id: string) => void; markAllRead: () => void;
}
const Ctx = createContext<WorkspaceApi | null>(null);
function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(brand.storageKey);
    if (raw) {
      const state = JSON.parse(raw) as WorkspaceState;
      if (state.version === 1 && state.renewalPlans?.length === 3) return { ...state, integrations: state.integrations.map((i) => ({ ...i, status: i.status === 'syncing' ? 'connected' : i.status })) };
    }
  } catch { /* Invalid local state is replaced by the source records. */ }
  return createSeedState(brand.defaultLanguage);
}
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(load);
  useEffect(() => { localStorage.setItem(brand.storageKey, JSON.stringify(state)); document.documentElement.lang = state.language; }, [state]);
  const person = people.find((p) => p.id === state.currentPersonId)!;
  const update = (fn: (s: WorkspaceState, p: Person) => WorkspaceState) => setState((s) => fn(s, people.find((p) => p.id === s.currentPersonId)!));
  const decide = (id: string, status: 'approved' | 'rejected', reason = '') => update((s, me) => {
    const p = s.renewalPlans.find((p) => p.id === id);
    if (!p || !can(me, status === 'approved' ? 'approve_plan' : 'reject_plan', p) || (status === 'rejected' && !reason.trim())) return s;
    const changes: AuditChange[] = [{ field: 'status', before: { kind: 'status', value: p.status }, after: { kind: 'status', value: status } }];
    if (status === 'rejected') changes.push({ field: 'rejectionReason', before: null, after: { kind: 'text', value: reason.trim() } });
    return append({ ...s, renewalPlans: s.renewalPlans.map((p) => p.id === id ? { ...p, status, decidedBy: me.id, decidedAt: nextTimestamp(s.audit), rejectionReason: status === 'rejected' ? reason.trim() : null } : p) }, me, status === 'approved' ? 'approve' : 'reject', id, p.recordId, changes);
  });
  const api = useMemo<WorkspaceApi>(() => ({
    state, person,
    setLanguage: (language) => setState((s) => ({ ...s, language })),
    switchPerson: (id) => update((s, me) => {
      if (me.id === id) return s;
      const next = people.find((p) => p.id === id)!;
      return append({ ...s, currentPersonId: id }, next, 'role_switch', 'workspace', brand.companyName, [{ field: 'role', before: { kind: 'role', value: me.role }, after: { kind: 'role', value: next.role } }], 'workspace');
    }),
    resetWorkspace: () => update((s, me) => {
      const fresh = createSeedState(s.language);
      // Reset restores business state but does not erase history.
      return append({ ...fresh, audit: s.audit, currentPersonId: me.id }, me, 'reset', 'workspace', brand.companyName, [], 'workspace');
    }),
    savePlan: (id, draft) => update((s, me) => edit(s, me, id, draft)),
    submitPlan: (id, draft) => update((s0, me) => {
      const s = draft ? edit(s0, me, id, draft) : s0;
      const p = s.renewalPlans.find((p) => p.id === id);
      if (!p || !can(me, 'submit_plan', p)) return s;
      return append({ ...s, renewalPlans: s.renewalPlans.map((p) => p.id === id ? { ...p, status: 'submitted', submittedBy: me.id, submittedAt: nextTimestamp(s.audit), rejectionReason: null } : p) }, me, 'submit', id, p.recordId, [{ field: 'status', before: { kind: 'status', value: p.status }, after: { kind: 'status', value: 'submitted' } }]);
    }),
    approvePlan: (id) => decide(id, 'approved'),
    rejectPlan: (id, reason) => decide(id, 'rejected', reason),
    recordAiDraft: (id, brief) => update((s, me) => {
      const p = s.renewalPlans.find((p) => p.id === id);
      if (!p || !can(me, 'ai_draft', p)) return s;
      const changed = edit(s, me, id, { notes: p.notes, brief, briefGeneratedAt: nextTimestamp(s.audit) });
      return append({ ...changed, integrations: changed.integrations.map((i) => i.id === 'replit_ai' ? { ...i, recordsSynced: i.recordsSynced + 1, lastSync: nextTimestamp(changed.audit) } : i) }, me, 'ai_draft', id, p.recordId, [{ field: 'brief', before: { kind: 'text', value: p.brief }, after: { kind: 'text', value: brief } }]);
    }),
    startRefresh: (id) => update((s, me) => can(me, 'refresh_integration') ? { ...s, integrations: s.integrations.map((i) => i.id === id ? { ...i, status: 'syncing' } : i) } : s),
    finishRefresh: (id, status) => update((s, me) => {
      const i = s.integrations.find((i) => i.id === id);
      if (!i || !can(me, 'refresh_integration')) return s;
      const ts = nextTimestamp(s.audit);
      return append({ ...s, integrations: s.integrations.map((i) => i.id === id ? { ...i, status, lastSync: ts } : i) }, me, 'integration_refresh', id, `integration.name.${id}`, [{ field: 'lastSync', before: { kind: 'datetime', value: i.lastSync }, after: { kind: 'datetime', value: ts } }], 'integration');
    }),
    markRead: (id) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => n.id === id ? { ...n, read: true } : n) })),
    markAllRead: () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
  }), [state]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
export function useWorkspace() { const ctx = useContext(Ctx); if (!ctx) throw new Error('Workspace provider is unavailable'); return ctx; }
