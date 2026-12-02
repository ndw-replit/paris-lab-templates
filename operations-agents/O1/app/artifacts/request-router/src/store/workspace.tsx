import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import {
  DEFAULT_PERSON_ID,
  PEOPLE,
  SEED_AUDIT,
  SEED_INTEGRATIONS,
  SEED_NOTIFICATIONS,
  SEED_REQUESTS,
  type AuditAction,
  type AuditChange,
  type AuditEntry,
  type Integration,
  type IntegrationId,
  type IntegrationStatus,
  type NotificationItem,
  type OpsRequest,
  type Person,
  type PersonId,
  type RequestType,
  type RoleId,
} from '@/data/seed';
import { computeRoute, isBookingEligible, nextBookingSlot } from '@/domain/rules';
import { appNow } from '@/domain/clock';
import { check, type PermissionAction } from '@/domain/permissions';

export type Language = 'en' | 'fr';

export interface WorkspaceState {
  requests: OpsRequest[];
  audit: AuditEntry[];
  integrations: Integration[];
  notifications: NotificationItem[];
  personId: PersonId;
  language: Language;
}

export interface EditPatch {
  type?: RequestType;
  amountEur?: number;
  safetyRelated?: boolean;
  owner?: PersonId;
  explanation?: string;
}

const STORAGE_KEY = `${brand.storageKey}:workspace:v1`;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function seedState(personId: PersonId, language: Language): WorkspaceState {
  return {
    requests: clone(SEED_REQUESTS),
    audit: clone(SEED_AUDIT),
    integrations: clone(SEED_INTEGRATIONS),
    notifications: clone(SEED_NOTIFICATIONS),
    personId,
    language,
  };
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as WorkspaceState;
      if (s && Array.isArray(s.requests) && Array.isArray(s.audit)) return s;
    }
  } catch {
    /* fall through to seed */
  }
  return seedState(DEFAULT_PERSON_ID, brand.defaultLanguage);
}

export function personById(id: PersonId): Person {
  return PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];
}

type Action =
  | { type: 'edit'; id: string; patch: EditPatch; mode: 'edit' | 'ai_draft'; actor: PersonId; ts: string; ts2: string }
  | { type: 'submit'; id: string; actor: PersonId; ts: string }
  | { type: 'approve'; id: string; actor: PersonId; ts: string }
  | { type: 'reject'; id: string; actor: PersonId; ts: string; reason: string }
  | { type: 'book'; ids: string[]; actor: PersonId; ts: string }
  | { type: 'switch'; to: PersonId; ts: string }
  | { type: 'refresh_start'; id: IntegrationId }
  | { type: 'refresh_done'; id: IntegrationId; actor: PersonId; ts: string; before: IntegrationStatus }
  | { type: 'reset'; ts: string }
  | { type: 'export'; actor: PersonId; ts: string }
  | { type: 'lang'; language: Language }
  | { type: 'read_all' }
  | { type: 'read'; id: string };

interface NewEntry {
  timestamp: string;
  actorId: PersonId;
  roleId?: RoleId;
  action: AuditAction;
  recordId: string;
  changes: AuditChange[];
  note?: string;
}

function addAudit(s: WorkspaceState, e: NewEntry): WorkspaceState {
  const seq = s.audit.reduce((m, a) => Math.max(m, a.seq), 0) + 1;
  const entry: AuditEntry = {
    ...e,
    roleId: e.roleId ?? personById(e.actorId).roleId,
    id: `AUD-${1000 + seq}`,
    seq,
  };
  return { ...s, audit: [...s.audit, entry] };
}

function notify(s: WorkspaceState, ts: string, messageKey: string, params: Record<string, string>, href: string): WorkspaceState {
  const item: NotificationItem = { id: `N-${ts}-${messageKey}-${params.id ?? ''}`, timestamp: ts, messageKey, params, href, read: false };
  return { ...s, notifications: [item, ...s.notifications].slice(0, 5) };
}

function replaceRequest(s: WorkspaceState, next: OpsRequest): WorkspaceState {
  return { ...s, requests: s.requests.map((r) => (r.id === next.id ? next : r)) };
}

/** Defence in depth: the reducer re-checks the role matrix, site scope and segregation of duties. */
function allowed(actor: PersonId, action: PermissionAction, request?: OpsRequest): boolean {
  return check(personById(actor), action, request).allowed;
}

function reducer(s: WorkspaceState, a: Action): WorkspaceState {
  switch (a.type) {
    case 'edit': {
      const r = s.requests.find((x) => x.id === a.id);
      if (!r || r.booking.state === 'booked') return s;
      if (!allowed(a.actor, a.mode === 'ai_draft' ? 'run_ai' : 'edit_classification', r)) return s;
      const p = a.patch;
      const next: OpsRequest = { ...r, approval: { ...r.approval } };
      const changes: AuditChange[] = [];
      if (p.type !== undefined && p.type !== r.type) {
        changes.push({ field: 'type', kind: 'requestType', before: r.type, after: p.type });
        next.type = p.type;
      }
      if (p.amountEur !== undefined && p.amountEur !== r.amountEur) {
        changes.push({ field: 'amountEur', kind: 'amount', before: r.amountEur, after: p.amountEur });
        next.amountEur = p.amountEur;
      }
      if (p.safetyRelated !== undefined && p.safetyRelated !== r.safetyRelated) {
        changes.push({ field: 'safetyRelated', kind: 'boolean', before: r.safetyRelated, after: p.safetyRelated });
        next.safetyRelated = p.safetyRelated;
      }
      if (p.owner !== undefined && p.owner !== r.owner) {
        changes.push({ field: 'owner', kind: 'person', before: r.owner, after: p.owner });
        next.owner = p.owner;
      }
      const oldExp = r.approval.explanation ?? '';
      let explanationChanged = false;
      if (p.explanation !== undefined && p.explanation !== oldExp) {
        changes.push({ field: 'explanation', kind: 'text', before: oldExp || null, after: p.explanation || null });
        next.approval.explanation = p.explanation;
        explanationChanged = true;
      }
      if (changes.length === 0 && a.mode === 'edit') return s;

      const oldRoute = computeRoute(r);
      const newRoute = computeRoute(next);
      if (oldRoute !== newRoute) changes.push({ field: 'route', kind: 'route', before: oldRoute, after: newRoute });

      const oldStatus = r.approval.status;
      let created = false;
      if (newRoute === 'standard') {
        if (oldStatus !== 'not_required') {
          next.approval = { status: 'not_required', explanation: next.approval.explanation };
        }
      } else if (oldStatus === 'not_required') {
        next.approval = { status: 'draft', createdBy: a.actor, createdAt: a.ts, explanation: next.approval.explanation };
        created = true;
      } else if (oldStatus !== 'draft') {
        next.approval = {
          ...next.approval,
          status: 'draft',
          submittedBy: undefined,
          submittedAt: undefined,
          decidedBy: undefined,
          decidedAt: undefined,
          rejectionReason: undefined,
        };
      }
      if (next.approval.status !== oldStatus) {
        changes.push({ field: 'approvalStatus', kind: 'approvalStatus', before: oldStatus, after: next.approval.status });
      }
      const editTs = created ? a.ts2 : a.ts;
      next.approval.lastEditedBy = a.actor;
      next.approval.lastEditedAt = editTs;
      if (a.mode === 'ai_draft') next.approval.aiDrafted = true;
      else if (explanationChanged) next.approval.aiDrafted = false;

      let st = replaceRequest(s, next);
      if (created) {
        st = addAudit(st, {
          timestamp: a.ts,
          actorId: a.actor,
          action: 'create',
          recordId: r.id,
          changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'not_required', after: 'draft' }],
        });
      }
      st = addAudit(st, { timestamp: editTs, actorId: a.actor, action: a.mode, recordId: r.id, changes });
      if (created) {
        st = notify(st, a.ts, 'notifications.draftCreated', { id: r.id, person: personById(a.actor).name }, `/inbox?request=${r.id}`);
      }
      return st;
    }
    case 'submit': {
      const r = s.requests.find((x) => x.id === a.id);
      if (!r || computeRoute(r) === 'standard') return s;
      if (r.approval.status !== 'draft' && r.approval.status !== 'rejected') return s;
      if (!allowed(a.actor, 'submit_routing', r)) return s;
      const next: OpsRequest = {
        ...r,
        approval: { ...r.approval, status: 'submitted', submittedBy: a.actor, submittedAt: a.ts, decidedBy: undefined, decidedAt: undefined },
      };
      let st = replaceRequest(s, next);
      st = addAudit(st, {
        timestamp: a.ts,
        actorId: a.actor,
        action: 'submit',
        recordId: r.id,
        changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: r.approval.status, after: 'submitted' }],
      });
      return notify(st, a.ts, 'notifications.submitted', { id: r.id, person: personById(a.actor).name }, '/queue?tab=manager');
    }
    case 'approve':
    case 'reject': {
      const r = s.requests.find((x) => x.id === a.id);
      if (!r || r.approval.status !== 'submitted') return s;
      if (!allowed(a.actor, 'approve_routing', r)) return s;
      if (a.type === 'reject' && !a.reason.trim()) return s;
      const status = a.type === 'approve' ? 'approved' : 'rejected';
      const next: OpsRequest = {
        ...r,
        approval: {
          ...r.approval,
          status,
          decidedBy: a.actor,
          decidedAt: a.ts,
          rejectionReason: a.type === 'reject' ? a.reason : undefined,
        },
      };
      let st = replaceRequest(s, next);
      st = addAudit(st, {
        timestamp: a.ts,
        actorId: a.actor,
        action: a.type,
        recordId: r.id,
        changes: [{ field: 'approvalStatus', kind: 'approvalStatus', before: 'submitted', after: status }],
        note: a.type === 'reject' ? a.reason : undefined,
      });
      return notify(
        st,
        a.ts,
        a.type === 'approve' ? 'notifications.approved' : 'notifications.rejected',
        { id: r.id, person: personById(a.actor).name },
        a.type === 'approve' ? '/queue?tab=booking' : `/inbox?request=${r.id}`,
      );
    }
    case 'book': {
      const slot = nextBookingSlot();
      let st = s;
      let count = 0;
      for (const id of a.ids) {
        const r = st.requests.find((x) => x.id === id);
        if (!r || !isBookingEligible(r) || !allowed(a.actor, 'book_request', r)) continue;
        count++;
        st = replaceRequest(st, { ...r, booking: { state: 'booked', bookedBy: a.actor, bookedAt: a.ts, scheduledFor: slot } });
        st = addAudit(st, {
          timestamp: a.ts,
          actorId: a.actor,
          action: 'book',
          recordId: id,
          changes: [
            { field: 'bookingState', kind: 'bookingState', before: 'unbooked', after: 'booked' },
            { field: 'scheduledFor', kind: 'datetime', before: null, after: slot },
          ],
        });
      }
      if (count === 0) return st;
      return notify(st, a.ts, 'notifications.booked', { id: a.ids[0], count: String(count), person: personById(a.actor).name }, '/queue?tab=booking');
    }
    case 'switch': {
      if (a.to === s.personId || !allowed(s.personId, 'switch_role')) return s;
      const from = personById(s.personId);
      const to = personById(a.to);
      const st = addAudit(s, {
        timestamp: a.ts,
        actorId: from.id,
        roleId: from.roleId,
        action: 'role_switch',
        recordId: to.id,
        changes: [
          { field: 'person', kind: 'person', before: from.id, after: to.id },
          { field: 'role', kind: 'role', before: from.roleId, after: to.roleId },
        ],
      });
      return { ...st, personId: to.id };
    }
    case 'refresh_start':
      return { ...s, integrations: s.integrations.map((i) => (i.id === a.id ? { ...i, status: 'syncing' } : i)) };
    case 'refresh_done': {
      const i = s.integrations.find((x) => x.id === a.id);
      if (!i || !allowed(a.actor, 'refresh_integration')) return s;
      const changes: AuditChange[] = [];
      if (a.before !== 'connected') {
        changes.push({ field: 'integrationStatus', kind: 'integrationStatus', before: a.before, after: 'connected' });
      }
      changes.push({ field: 'lastSyncAt', kind: 'datetime', before: i.lastSyncAt, after: a.ts });
      const st: WorkspaceState = {
        ...s,
        integrations: s.integrations.map((x) => (x.id === a.id ? { ...x, status: 'connected', lastSyncAt: a.ts, detailKey: undefined } : x)),
      };
      return addAudit(st, { timestamp: a.ts, actorId: a.actor, action: 'integration_refresh', recordId: a.id, changes });
    }
    case 'reset': {
      if (!allowed(s.personId, 'reset_workspace')) return s;
      const st = seedState(s.personId, s.language);
      return addAudit(st, { timestamp: a.ts, actorId: s.personId, action: 'reset', recordId: 'workspace', changes: [] });
    }
    case 'export':
      if (!allowed(a.actor, 'export_audit')) return s;
      return addAudit(s, { timestamp: a.ts, actorId: a.actor, action: 'export', recordId: 'audit', changes: [] });
    case 'lang':
      return { ...s, language: a.language };
    case 'read_all':
      return { ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) };
    case 'read':
      return { ...s, notifications: s.notifications.map((n) => (n.id === a.id ? { ...n, read: true } : n)) };
    default:
      return s;
  }
}

export interface WorkspaceActions {
  editRequest: (id: string, patch: EditPatch, mode?: 'edit' | 'ai_draft') => void;
  submit: (id: string) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  book: (ids: string[]) => void;
  switchPerson: (to: PersonId) => void;
  refreshIntegration: (id: IntegrationId) => Promise<void>;
  reset: () => void;
  logExport: () => void;
  setLanguage: (l: Language) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
}

interface Ctx {
  state: WorkspaceState;
  person: Person;
  refreshing: IntegrationId[];
  actions: WorkspaceActions;
}

const WorkspaceContext = createContext<Ctx | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [refreshing, setRefreshing] = useState<IntegrationId[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or disabled */
    }
  }, [state]);

  const actions = useMemo<WorkspaceActions>(() => {
    const latest = () => stateRef.current.audit.reduce((m, e) => (e.timestamp > m ? e.timestamp : m), '');
    const now = () => appNow(latest());
    const actor = () => stateRef.current.personId;
    return {
      editRequest: (id, patch, mode = 'edit') => {
        const ts = now();
        const ts2 = appNow(ts);
        dispatch({ type: 'edit', id, patch, mode, actor: actor(), ts, ts2 });
      },
      submit: (id) => dispatch({ type: 'submit', id, actor: actor(), ts: now() }),
      approve: (id) => dispatch({ type: 'approve', id, actor: actor(), ts: now() }),
      reject: (id, reason) => dispatch({ type: 'reject', id, actor: actor(), ts: now(), reason }),
      book: (ids) => dispatch({ type: 'book', ids, actor: actor(), ts: now() }),
      switchPerson: (to) => dispatch({ type: 'switch', to, ts: now() }),
      refreshIntegration: (id) => {
        const integ = stateRef.current.integrations.find((i) => i.id === id);
        const before: IntegrationStatus = integ?.status ?? 'connected';
        const by = actor();
        if (!check(personById(by), 'refresh_integration').allowed) return Promise.resolve();
        dispatch({ type: 'refresh_start', id });
        setRefreshing((r) => [...r, id]);
        return new Promise<void>((resolve) => {
          window.setTimeout(() => {
            dispatch({ type: 'refresh_done', id, actor: by, ts: now(), before });
            setRefreshing((r) => r.filter((x) => x !== id));
            resolve();
          }, 2000);
        });
      },
      reset: () => dispatch({ type: 'reset', ts: now() }),
      logExport: () => dispatch({ type: 'export', actor: actor(), ts: now() }),
      setLanguage: (language) => dispatch({ type: 'lang', language }),
      markAllRead: () => dispatch({ type: 'read_all' }),
      markRead: (id) => dispatch({ type: 'read', id }),
    };
  }, []);

  const value = useMemo<Ctx>(
    () => ({ state, person: personById(state.personId), refreshing, actions }),
    [state, refreshing, actions],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): Ctx {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
