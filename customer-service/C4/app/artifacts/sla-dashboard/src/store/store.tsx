import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as seed from '@/data/seed';
import { evidenceTickets, queueOf, scenario, ticketClocks } from '@/lib/sla';
import type {
  ActionPlan, AppNotification, AuditAction, AuditEntry, AuditValue, Integration,
  Person, PlannerState, PlanType, QueueName, Ticket,
} from '@/types';

const KEY = 'kestrel-sla-workspace-v1';

export interface WorkspaceState {
  version: 1;
  tickets: Ticket[];
  plans: ActionPlan[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
  planner: PlannerState;
  currentPersonId: string;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
export function seedState(): WorkspaceState {
  return clone({
    version: 1,
    tickets: seed.tickets,
    plans: seed.plans,
    audit: seed.audit,
    notifications: seed.notifications,
    integrations: seed.integrations,
    planner: seed.plannerDefaults,
    currentPersonId: seed.defaultPersonId,
  });
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as WorkspaceState;
      if (s.version === 1 && Array.isArray(s.plans)) return s;
    }
  } catch {
    /* fall back to seed */
  }
  return seedState();
}

/** Timestamps for new entries: 27 Nov 2026 at the real time-of-day, always after the latest entry. */
function stamp(audit: AuditEntry[]): string {
  const n = new Date();
  const d = new Date(2026, 10, 27, n.getHours(), n.getMinutes(), n.getSeconds());
  const last = audit.reduce((m, a) => Math.max(m, +new Date(a.ts)), 0);
  return new Date(Math.max(+d, last + 1000)).toISOString();
}

const none: AuditValue = { kind: 'none' };
const status = (v: ActionPlan['status']): AuditValue => ({ kind: 'status', value: v });
const text = (v: string): AuditValue => ({ kind: 'text', value: v });

export interface PlanInput {
  queue: QueueName;
  title: string;
  actionText: string;
  riskNote: string;
  owner: string;
  due: string;
  planType: PlanType;
  technician: string;
  capacity: number;
  aiDrafted?: boolean;
}

function useWorkspaceValue() {
  const [state, setState] = useState<WorkspaceState>(load);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);

  const me: Person = seed.people.find((p) => p.id === state.currentPersonId) ?? seed.people[1];

  const withAudit = useCallback(
    (s: WorkspaceState, action: AuditAction, record: string, before: AuditValue, after: AuditValue, person?: Person): WorkspaceState => {
      const p = person ?? seed.people.find((x) => x.id === s.currentPersonId)!;
      const entry: AuditEntry = {
        id: `A-${String(s.audit.length + 1).padStart(4, '0')}-${Date.now().toString(36).slice(-4)}`,
        ts: stamp(s.audit),
        person: p.name,
        role: p.role,
        action,
        record,
        before,
        after,
      };
      return { ...s, audit: [...s.audit, entry] };
    },
    [],
  );

  const nowIso = () => stamp(stateRef.current.audit);

  const setPerson = useCallback((id: string) => {
    setState((s) => {
      if (s.currentPersonId === id) return s;
      const from = seed.people.find((p) => p.id === s.currentPersonId)!;
      const to = seed.people.find((p) => p.id === id)!;
      const next = { ...s, currentPersonId: id };
      return withAudit(next, 'role_switch', to.name, { kind: 'text', value: from.name }, { kind: 'text', value: to.name }, to);
    });
  }, [withAudit]);

  const assignTicketOwner = useCallback((ticketId: string, owner: string | null) => {
    setState((s) => {
      const t = s.tickets.find((x) => x.id === ticketId);
      if (!t || t.proposedOwner === owner) return s;
      const next = { ...s, tickets: s.tickets.map((x) => (x.id === ticketId ? { ...x, proposedOwner: owner } : x)) };
      return withAudit(next, 'assign_owner', ticketId, t.proposedOwner ? text(t.proposedOwner) : none, owner ? text(owner) : none);
    });
  }, [withAudit]);

  const createPlan = useCallback((input: PlanInput, submit: boolean, fromScenario = false): string => {
    const s0 = stateRef.current;
    const maxId = s0.plans.reduce((m, p) => Math.max(m, Number(p.id.replace('AP-', ''))), 100);
    const id = `AP-${maxId + 1}`;
    setState((s) => {
      const ts = stamp(s.audit);
      const clocks = ticketClocks(s.tickets, seed.queues);
      const sc = scenario(s.tickets, s.planner);
      const plan: ActionPlan = {
        id,
        queue: input.queue,
        title: input.title,
        actionText: input.actionText,
        riskNote: input.riskNote,
        cover: { technician: input.technician, capacity: input.capacity },
        owner: input.owner,
        due: input.due,
        assumptions: { storm: s.planner.storm, demand: sc.demand, capacity: s.planner.capacity, uncovered: sc.uncovered },
        planType: input.planType,
        status: submit ? 'submitted' : 'draft',
        createdBy: me.name,
        createdAt: ts,
        lastEditedBy: me.name,
        lastEditedAt: ts,
        submittedAt: submit ? ts : null,
        decidedBy: null,
        decidedAt: null,
        rejectionReason: null,
        evidence: { facts: { ...queueOf(seed.queues, input.queue) }, tickets: evidenceTickets(clocks, input.queue), capturedAt: ts },
        aiDrafted: input.aiDrafted,
      };
      let next: WorkspaceState = { ...s, plans: [plan, ...s.plans] };
      if (fromScenario) next = withAudit(next, 'scenario_save', id, none, text(input.title));
      next = withAudit(next, 'create', id, none, status('draft'));
      if (submit) next = withAudit(next, 'submit', id, status('draft'), status('submitted'));
      return next;
    });
    return id;
  }, [me.name, withAudit]);

  const updatePlan = useCallback((id: string, patch: Partial<PlanInput>) => {
    setState((s) => {
      const p = s.plans.find((x) => x.id === id);
      if (!p) return s;
      const ts = stamp(s.audit);
      const updated: ActionPlan = {
        ...p,
        title: patch.title ?? p.title,
        actionText: patch.actionText ?? p.actionText,
        riskNote: patch.riskNote ?? p.riskNote,
        owner: patch.owner ?? p.owner,
        due: patch.due ?? p.due,
        cover: { technician: patch.technician ?? p.cover.technician, capacity: patch.capacity ?? p.cover.capacity },
        aiDrafted: patch.aiDrafted ?? p.aiDrafted,
        status: 'draft',
        rejectionReason: p.status === 'rejected' ? p.rejectionReason : null,
        lastEditedBy: me.name,
        lastEditedAt: ts,
      };
      const next = { ...s, plans: s.plans.map((x) => (x.id === id ? updated : x)) };
      return withAudit(next, 'edit', id, status(p.status), status('draft'));
    });
  }, [me.name, withAudit]);

  const transition = useCallback((id: string, to: ActionPlan['status'], action: AuditAction, reason?: string) => {
    setState((s) => {
      const p = s.plans.find((x) => x.id === id);
      if (!p) return s;
      const ts = stamp(s.audit);
      const updated: ActionPlan = {
        ...p,
        status: to,
        submittedAt: to === 'submitted' ? ts : p.submittedAt,
        decidedBy: to === 'approved' || to === 'rejected' ? me.name : p.decidedBy,
        decidedAt: to === 'approved' || to === 'rejected' ? ts : p.decidedAt,
        rejectionReason: to === 'rejected' ? reason ?? null : to === 'submitted' ? null : p.rejectionReason,
      };
      let next: WorkspaceState = { ...s, plans: s.plans.map((x) => (x.id === id ? updated : x)) };
      if (to === 'submitted') {
        next = {
          ...next,
          notifications: [
            { id: `N-${Date.now()}`, key: 'awaiting', params: { plan: id }, ts, read: false, target: { kind: 'plan', id } } as AppNotification,
            ...next.notifications,
          ].slice(0, 8),
        };
      }
      return withAudit(next, action, id, status(p.status), status(to));
    });
  }, [me.name, withAudit]);

  const submitPlan = useCallback((id: string) => transition(id, 'submitted', 'submit'), [transition]);
  const approvePlan = useCallback((id: string) => transition(id, 'approved', 'approve'), [transition]);
  const rejectPlan = useCallback((id: string, reason: string) => transition(id, 'rejected', 'reject', reason), [transition]);

  const assignPlanOwner = useCallback((id: string, owner: string) => {
    setState((s) => {
      const p = s.plans.find((x) => x.id === id);
      if (!p || p.owner === owner) return s;
      const ts = stamp(s.audit);
      const next = {
        ...s,
        plans: s.plans.map((x) => (x.id === id ? { ...x, owner, lastEditedBy: me.name, lastEditedAt: ts } : x)),
      };
      return withAudit(next, 'assign_owner', id, text(p.owner), text(owner));
    });
  }, [me.name, withAudit]);

  const logAiDraft = useCallback((queue: QueueName) => {
    setState((s) => {
      const next = {
        ...s,
        integrations: s.integrations.map((i) =>
          i.id === 'replit_ai' ? { ...i, records: i.records + 1, lastSync: stamp(s.audit) } : i,
        ),
      };
      return withAudit(next, 'ai_draft', queue, none, none);
    });
  }, [withAudit]);

  const setPlanner = useCallback((patch: Partial<PlannerState>) => {
    setState((s) => ({ ...s, planner: { ...s.planner, ...patch } }));
  }, []);

  const refreshIntegration = useCallback((id: Integration['id']) => {
    setState((s) => {
      const i = s.integrations.find((x) => x.id === id);
      if (!i) return s;
      const ts = stamp(s.audit);
      const next = {
        ...s,
        integrations: s.integrations.map((x) => (x.id === id ? { ...x, status: 'connected' as const, lastSync: ts } : x)),
      };
      return withAudit(next, 'integration_refresh', i.name, { kind: 'integration', value: i.status }, { kind: 'integration', value: 'connected' });
    });
  }, [withAudit]);

  const markAllRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);
  const markRead = useCallback((id: string) => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  }, []);

  const reset = useCallback(() => {
    const fresh = seedState();
    const p = seed.people.find((x) => x.id === stateRef.current.currentPersonId)!;
    setState(withAudit(fresh, 'reset', 'Workspace', none, none, p));
  }, [withAudit]);

  return {
    state, me, queues: seed.queues, people: seed.people, technicians: seed.technicians, agents: seed.agents,
    nowIso, setPerson, assignTicketOwner, createPlan, updatePlan, submitPlan, approvePlan, rejectPlan,
    assignPlanOwner, logAiDraft, setPlanner, refreshIntegration, markAllRead, markRead, reset,
  };
}

export type Workspace = ReturnType<typeof useWorkspaceValue>;
const StoreContext = createContext<Workspace | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useWorkspaceValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}

/** Derived helpers */
export function useClocks() {
  const { state, queues } = useStore();
  return useMemo(() => ticketClocks(state.tickets, queues), [state.tickets, queues]);
}

/** People who can own execution: staff + agents + technicians */
export function ownerOptions() {
  const staff = seed.people.filter((p) => p.role !== 'auditor').map((p) => p.name);
  return Array.from(new Set([...staff, ...seed.agents, ...seed.technicians.map((t) => t.name)]));
}
