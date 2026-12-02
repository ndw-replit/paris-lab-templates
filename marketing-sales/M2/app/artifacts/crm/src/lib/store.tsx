import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { brandSlug } from '@/config/brand';
import {
  ACCOUNTS,
  DEFAULT_PERSON_ID,
  PEOPLE,
  ROLE_PEOPLE,
  STALE_THRESHOLD_DAYS,
  SYSTEM_ID,
  SYSTEM_NAME,
  TODAY,
  createSeed,
  type Account,
  type Activity,
  type ActivityType,
  type AppNotification,
  type AuditAction,
  type AuditEntry,
  type Deal,
  type FieldChange,
  type IntegrationId,
  type Person,
  type Plan,
  type RecordType,
  type Task,
  type Workspace,
} from '@/data/seed';
import { can, type CanResult, type PermAction } from './permissions';
import { daysBetween, isoWeek, nowStamp } from './format';

const WS_KEY = `${brandSlug}-crm.workspace.v1`;
const PERSON_KEY = `${brandSlug}-crm.person`;

export interface DealView {
  deal: Deal;
  account: Account;
  owner: Person;
  nextOwner?: Person;
  activities: Activity[];
  lastActivity: string;
  daysInactive: number;
  stale: boolean;
  plan: Plan | null;
  tasks: Task[];
}

export const personById = (id: string | undefined): Person | undefined => PEOPLE.find((p) => p.id === id);
export const personName = (id: string | undefined): string => (id === SYSTEM_ID ? SYSTEM_NAME : personById(id)?.name ?? '');
export const accountById = (id: string) => ACCOUNTS.find((a) => a.id === id)!;

function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(WS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.deals)) return parsed;
    }
  } catch {
    /* fall back to seed */
  }
  return createSeed();
}

function loadPerson(): string {
  try {
    const v = localStorage.getItem(PERSON_KEY);
    if (v && ROLE_PEOPLE.some((p) => p.id === v)) return v;
  } catch {
    /* ignore */
  }
  return DEFAULT_PERSON_ID;
}

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export function buildViews(ws: Workspace): DealView[] {
  return ws.deals.map((deal) => {
    const activities = ws.activities.filter((a) => a.dealId === deal.id).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const lastActivity = activities[0]?.date ?? '';
    const daysInactive = lastActivity ? Math.max(0, daysBetween(lastActivity, ws.asOf)) : 0;
    return {
      deal,
      account: accountById(deal.accountId),
      owner: personById(deal.ownerId)!,
      nextOwner: personById(deal.nextStepOwnerId),
      activities,
      lastActivity,
      daysInactive,
      stale: daysInactive > STALE_THRESHOLD_DAYS,
      plan: ws.plans.find((p) => p.dealId === deal.id) ?? null,
      tasks: ws.tasks.filter((t) => t.dealId === deal.id).sort((a, b) => (a.due < b.due ? -1 : 1)),
    };
  });
}

export interface PlanInput {
  ownerId: string;
  action: string;
  note: string;
  due: string;
  aiDrafted: boolean;
  aiModel?: string;
}

interface StoreApi {
  ws: Workspace;
  views: DealView[];
  person: Person;
  can: (action: PermAction, ctx?: { deal?: Deal; plan?: Plan | null }) => CanResult;
  setPerson: (id: string) => boolean;
  setAsOf: (iso: string) => void;
  logActivity: (dealId: string, input: { date: string; type: ActivityType; note: string }) => boolean;
  updateNextStep: (dealId: string, input: { text: string; due: string; ownerId: string }) => boolean;
  assignNextOwner: (dealId: string, ownerId: string) => boolean;
  scheduleTask: (dealId: string, input: { title: string; due: string; assigneeId: string }) => boolean;
  savePlan: (dealId: string, input: PlanInput, submit: boolean) => boolean;
  recordAiDraft: (dealId: string, model: string) => void;
  submitPlan: (dealId: string) => boolean;
  approvePlan: (dealId: string) => boolean;
  rejectPlan: (dealId: string, reason: string) => boolean;
  saveDigest: () => boolean;
  recordExport: (action: 'digestExported' | 'auditExported', label: string, rows: number) => void;
  refreshIntegration: (id: IntegrationId) => boolean;
  markAllRead: () => void;
  markRead: (id: string) => void;
  reset: () => void;
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace>(loadWorkspace);
  const [personId, setPersonId] = useState<string>(loadPerson);
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const person = personById(personId)!;
  const personRef = useRef(person);
  personRef.current = person;

  const commit = useCallback((fn: (s: Workspace) => Workspace) => {
    const next = fn(wsRef.current);
    wsRef.current = next;
    setWs(next);
    try {
      localStorage.setItem(WS_KEY, JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
  }, []);

  const entry = useCallback(
    (action: AuditAction, recordType: RecordType, recordLabel: string, changes: FieldChange[] = [], extra: Partial<AuditEntry> = {}): AuditEntry => {
      const p = personRef.current;
      return { id: uid('aud'), ts: nowStamp(), personId: p.id, role: p.role!, action, recordType, recordLabel, changes, ...extra };
    },
    [],
  );

  const check = useCallback((action: PermAction, ctx?: { deal?: Deal; plan?: Plan | null }) => can(personRef.current, action, ctx), []);

  const dealCtx = (dealId: string) => {
    const s = wsRef.current;
    const deal = s.deals.find((d) => d.id === dealId)!;
    const plan = s.plans.find((p) => p.dealId === dealId) ?? null;
    return { deal, plan };
  };

  const notify = (n: Omit<AppNotification, 'id' | 'ts' | 'read'>): AppNotification => ({ ...n, id: uid('ntf'), ts: nowStamp(), read: false });

  const api = useMemo<StoreApi>(() => {
    const setPerson = (id: string) => {
      const next = personById(id);
      if (!next || id === personRef.current.id) return false;
      const prev = personRef.current;
      const e: AuditEntry = {
        id: uid('aud'),
        ts: nowStamp(),
        personId: next.id,
        role: next.role!,
        action: 'roleSwitch',
        recordType: 'session',
        recordLabel: next.name,
        changes: [
          { field: 'person', kind: 'person', before: prev.id, after: next.id },
          { field: 'role', kind: 'role', before: prev.role, after: next.role },
        ],
      };
      personRef.current = next;
      setPersonId(id);
      try {
        localStorage.setItem(PERSON_KEY, id);
      } catch {
        /* ignore */
      }
      commit((s) => ({ ...s, audit: [...s.audit, e] }));
      return true;
    };

    const setAsOf = (iso: string) => commit((s) => ({ ...s, asOf: iso }));

    const logActivity: StoreApi['logActivity'] = (dealId, input) => {
      const { deal } = dealCtx(dealId);
      if (!check('logActivity', { deal }).allowed) return false;
      if (input.date > TODAY || !input.note.trim()) return false;
      const before = buildViews(wsRef.current).find((v) => v.deal.id === dealId)!.lastActivity;
      const act: Activity = { id: uid('act'), dealId, date: input.date, type: input.type, note: input.note.trim(), source: 'crm', createdBy: personRef.current.id, createdAt: nowStamp() };
      const after = input.date > before ? input.date : before;
      const changes: FieldChange[] = [
        { field: 'activityType', kind: 'activityType', after: input.type },
        { field: 'activityDate', kind: 'date', after: input.date },
        { field: 'activity', kind: 'text', after: act.note },
      ];
      if (after !== before) changes.push({ field: 'lastActivity', kind: 'date', before, after });
      commit((s) => ({ ...s, activities: [...s.activities, act], audit: [...s.audit, entry('activityLogged', 'deal', deal.name, changes)] }));
      return true;
    };

    const updateNextStep: StoreApi['updateNextStep'] = (dealId, input) => {
      const { deal, plan } = dealCtx(dealId);
      if (!check('editNextStep', { deal, plan }).allowed) return false;
      const changes: FieldChange[] = [];
      if (deal.nextStep !== input.text.trim()) changes.push({ field: 'nextStep', kind: 'text', before: deal.nextStep, after: input.text.trim() });
      if (deal.nextStepDue !== input.due) changes.push({ field: 'nextStepDue', kind: 'date', before: deal.nextStepDue, after: input.due });
      if (deal.nextStepOwnerId !== input.ownerId) changes.push({ field: 'nextStepOwner', kind: 'person', before: deal.nextStepOwnerId, after: input.ownerId });
      if (!changes.length) return true;
      commit((s) => ({
        ...s,
        deals: s.deals.map((d) => (d.id === dealId ? { ...d, nextStep: input.text.trim(), nextStepDue: input.due, nextStepOwnerId: input.ownerId } : d)),
        audit: [...s.audit, entry('nextStepEdited', 'deal', deal.name, changes)],
      }));
      return true;
    };

    const assignNextOwner: StoreApi['assignNextOwner'] = (dealId, ownerId) => {
      const { deal } = dealCtx(dealId);
      if (!check('assignOwner', { deal }).allowed) return false;
      if (deal.nextStepOwnerId === ownerId) return true;
      commit((s) => ({
        ...s,
        deals: s.deals.map((d) => (d.id === dealId ? { ...d, nextStepOwnerId: ownerId } : d)),
        audit: [...s.audit, entry('nextStepEdited', 'deal', deal.name, [{ field: 'nextStepOwner', kind: 'person', before: deal.nextStepOwnerId, after: ownerId }])],
      }));
      return true;
    };

    const scheduleTask: StoreApi['scheduleTask'] = (dealId, input) => {
      const { deal } = dealCtx(dealId);
      if (!check('scheduleTask', { deal }).allowed) return false;
      const task: Task = { id: uid('tsk'), dealId, title: input.title.trim(), due: input.due, assigneeId: input.assigneeId, createdBy: personRef.current.id, createdAt: nowStamp() };
      commit((s) => ({
        ...s,
        tasks: [...s.tasks, task],
        audit: [
          ...s.audit,
          entry('taskScheduled', 'deal', deal.name, [
            { field: 'task', kind: 'text', after: task.title },
            { field: 'taskDue', kind: 'date', after: task.due },
            { field: 'assignee', kind: 'person', after: task.assigneeId },
          ]),
        ],
      }));
      return true;
    };

    const savePlan: StoreApi['savePlan'] = (dealId, input, submit) => {
      const { deal, plan } = dealCtx(dealId);
      if (!check('editPlan', { deal, plan }).allowed) return false;
      const me = personRef.current.id;
      const ts = nowStamp();
      const entries: AuditEntry[] = [];
      let next: Plan;
      if (!plan) {
        next = { id: uid('pln'), dealId, ownerId: input.ownerId, action: input.action.trim(), note: input.note.trim(), due: input.due, status: 'draft', aiDrafted: input.aiDrafted, aiModel: input.aiModel, createdBy: me, createdAt: ts, lastEditedBy: me, lastEditedAt: ts };
        entries.push(
          entry('create', 'plan', deal.name, [
            { field: 'status', kind: 'status', after: 'draft' },
            { field: 'planOwner', kind: 'person', after: next.ownerId },
            { field: 'planAction', kind: 'text', after: next.action },
            { field: 'planDue', kind: 'date', after: next.due },
            { field: 'aiDrafted', kind: 'bool', after: String(next.aiDrafted) },
          ]),
        );
      } else {
        const changes: FieldChange[] = [];
        if (plan.status !== 'draft') changes.push({ field: 'status', kind: 'status', before: plan.status, after: 'draft' });
        if (plan.ownerId !== input.ownerId) changes.push({ field: 'planOwner', kind: 'person', before: plan.ownerId, after: input.ownerId });
        if (plan.action !== input.action.trim()) changes.push({ field: 'planAction', kind: 'text', before: plan.action, after: input.action.trim() });
        if (plan.note !== input.note.trim()) changes.push({ field: 'planNote', kind: 'text', before: plan.note, after: input.note.trim() });
        if (plan.due !== input.due) changes.push({ field: 'planDue', kind: 'date', before: plan.due, after: input.due });
        const ai = plan.aiDrafted || input.aiDrafted;
        if (ai !== plan.aiDrafted) changes.push({ field: 'aiDrafted', kind: 'bool', before: String(plan.aiDrafted), after: String(ai) });
        next = { ...plan, ownerId: input.ownerId, action: input.action.trim(), note: input.note.trim(), due: input.due, status: 'draft', aiDrafted: ai, aiModel: input.aiModel ?? plan.aiModel, lastEditedBy: me, lastEditedAt: ts, rejectionReason: plan.status === 'rejected' ? plan.rejectionReason : undefined };
        if (changes.length) entries.push(entry('edit', 'plan', deal.name, changes));
      }
      const notes: AppNotification[] = [];
      if (submit) {
        next = { ...next, status: 'submitted', submittedBy: me, submittedAt: ts, decidedAt: undefined, decidedBy: undefined };
        entries.push(entry('submit', 'plan', deal.name, [{ field: 'status', kind: 'status', before: 'draft', after: 'submitted' }]));
        notes.push(notify({ kind: 'planSubmitted', person: personRef.current.name, deal: deal.name, href: `/recovery?plan=${dealId}` }));
      }
      commit((s) => ({
        ...s,
        plans: plan ? s.plans.map((p) => (p.id === plan.id ? next : p)) : [...s.plans, next],
        audit: [...s.audit, ...entries],
        notifications: [...notes, ...s.notifications],
      }));
      return true;
    };

    const recordAiDraft = (dealId: string, model: string) => {
      const { deal } = dealCtx(dealId);
      commit((s) => ({ ...s, audit: [...s.audit, entry('aiDraft', 'plan', deal.name, [{ field: 'aiDrafted', kind: 'text', after: model }])] }));
    };

    const submitPlan = (dealId: string) => {
      const { deal, plan } = dealCtx(dealId);
      if (!plan || !check('submitPlan', { deal, plan }).allowed) return false;
      const ts = nowStamp();
      commit((s) => ({
        ...s,
        plans: s.plans.map((p) => (p.id === plan.id ? { ...p, status: 'submitted', submittedBy: personRef.current.id, submittedAt: ts } : p)),
        audit: [...s.audit, entry('submit', 'plan', deal.name, [{ field: 'status', kind: 'status', before: plan.status, after: 'submitted' }])],
        notifications: [notify({ kind: 'planSubmitted', person: personRef.current.name, deal: deal.name, href: `/recovery?plan=${dealId}` }), ...s.notifications],
      }));
      return true;
    };

    const approvePlan = (dealId: string) => {
      const { deal, plan } = dealCtx(dealId);
      if (!plan || !check('approvePlan', { deal, plan }).allowed) return false;
      const ts = nowStamp();
      const me = personRef.current.id;
      const dealChanges: FieldChange[] = [
        { field: 'nextStep', kind: 'text', before: deal.nextStep, after: plan.action },
        { field: 'nextStepDue', kind: 'date', before: deal.nextStepDue, after: plan.due },
        { field: 'nextStepOwner', kind: 'person', before: deal.nextStepOwnerId, after: plan.ownerId },
      ];
      commit((s) => ({
        ...s,
        plans: s.plans.map((p) => (p.id === plan.id ? { ...p, status: 'approved', decidedBy: me, decidedAt: ts, rejectionReason: undefined } : p)),
        deals: s.deals.map((d) => (d.id === dealId ? { ...d, nextStep: plan.action, nextStepDue: plan.due, nextStepOwnerId: plan.ownerId } : d)),
        audit: [
          ...s.audit,
          entry('approve', 'plan', deal.name, [{ field: 'status', kind: 'status', before: 'submitted', after: 'approved' }]),
          entry('nextStepEdited', 'deal', deal.name, dealChanges),
        ],
        notifications: [notify({ kind: 'planApproved', person: personRef.current.name, deal: deal.name, href: `/recovery?plan=${dealId}` }), ...s.notifications],
      }));
      return true;
    };

    const rejectPlan = (dealId: string, reason: string) => {
      const { deal, plan } = dealCtx(dealId);
      if (!plan || !reason.trim() || !check('approvePlan', { deal, plan }).allowed) return false;
      const ts = nowStamp();
      commit((s) => ({
        ...s,
        plans: s.plans.map((p) => (p.id === plan.id ? { ...p, status: 'rejected', decidedBy: personRef.current.id, decidedAt: ts, rejectionReason: reason.trim() } : p)),
        audit: [
          ...s.audit,
          entry('reject', 'plan', deal.name, [
            { field: 'status', kind: 'status', before: 'submitted', after: 'rejected' },
            { field: 'rejectionReason', kind: 'text', after: reason.trim() },
          ]),
        ],
        notifications: [notify({ kind: 'planRejected', person: personRef.current.name, deal: deal.name, href: `/recovery?plan=${dealId}` }), ...s.notifications],
      }));
      return true;
    };

    const saveDigest = () => {
      if (!check('saveDigest').allowed) return false;
      const s0 = wsRef.current;
      const lines = buildViews(s0)
        .filter((v) => !v.deal.nextStep.trim())
        .sort((a, b) => b.deal.amount - a.deal.amount)
        .map((v) => ({ dealId: v.deal.id, deal: v.deal.name, account: v.account.name, ownerId: v.deal.ownerId, amount: v.deal.amount, daysInactive: v.daysInactive }));
      if (!lines.length) return false;
      const total = lines.reduce((a, l) => a + l.amount, 0);
      const d = { id: uid('dig'), createdAt: nowStamp(), asOf: s0.asOf, week: isoWeek(TODAY), authorId: personRef.current.id, lines, total };
      commit((s) => ({
        ...s,
        digests: [d, ...s.digests],
        audit: [
          ...s.audit,
          entry('digestSaved', 'digest', `W${d.week} ${TODAY}`, [
            { field: 'digestDeals', kind: 'text', after: String(lines.length) },
            { field: 'digestTotal', kind: 'money', after: String(total) },
          ]),
        ],
      }));
      return true;
    };

    const recordExport: StoreApi['recordExport'] = (action, label, rows) => {
      commit((s) => ({ ...s, audit: [...s.audit, entry(action, action === 'auditExported' ? 'auditTrail' : 'digest', label, [{ field: 'rows', kind: 'text', after: String(rows) }])] }));
    };

    const refreshIntegration = (id: IntegrationId) => {
      if (!check('refreshIntegration').allowed) return false;
      const integ = wsRef.current.integrations.find((i) => i.id === id)!;
      const ts = nowStamp();
      const status = integ.status === 'syncing' ? 'connected' : integ.status;
      const changes: FieldChange[] = [{ field: 'lastSync', kind: 'datetime', before: integ.lastSync, after: ts }];
      if (status !== integ.status) changes.unshift({ field: 'integrationStatus', kind: 'integrationStatus', before: integ.status, after: status });
      commit((s) => ({
        ...s,
        integrations: s.integrations.map((i) => (i.id === id ? { ...i, status, lastSync: ts } : i)),
        audit: [...s.audit, entry('integrationRefresh', 'integration', id, changes, { integration: id })],
      }));
      return true;
    };

    const markAllRead = () => commit((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
    const markRead = (id: string) => commit((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));

    const reset = () => {
      const seed = createSeed();
      commit(() => ({ ...seed, audit: [...seed.audit, entry('reset', 'workspace', 'workspace')] }));
    };

    return {
      ws,
      views: buildViews(ws),
      person,
      can: check,
      setPerson,
      setAsOf,
      logActivity,
      updateNextStep,
      assignNextOwner,
      scheduleTask,
      savePlan,
      recordAiDraft,
      submitPlan,
      approvePlan,
      rejectPlan,
      saveDigest,
      recordExport,
      refreshIntegration,
      markAllRead,
      markRead,
      reset,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws, person, commit, entry, check]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
