import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { storageKey } from '@/config/brand';
import {
  APPROVER_ID,
  DEFAULT_MONTH,
  DEFAULT_USER_ID,
  PEOPLE,
  SEED_AUDIT,
  SEED_COMMENTARIES,
  SEED_INTEGRATIONS,
  SEED_NOTIFICATIONS,
  SEED_SCENARIOS,
  type AppNotification,
  type AuditEntry,
  type Commentary,
  type Integration,
  type MonthId,
  type Person,
  type Scenario,
} from '@/data/seed';
import { commentaryLabel, costCentreById, dueDateFor, isMonth, personById } from '@/lib/finance';
import { nowStamp } from '@/lib/today';

export interface WorkspaceState {
  version: 1;
  currentUserId: string;
  month: MonthId;
  commentaries: Commentary[];
  scenarios: Scenario[];
  integrations: Integration[];
  notifications: AppNotification[];
  audit: AuditEntry[];
}

const KEY = storageKey('workspace.v1');

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function seedState(currentUserId = DEFAULT_USER_ID, month: MonthId = DEFAULT_MONTH): WorkspaceState {
  return {
    version: 1,
    currentUserId,
    month,
    commentaries: clone(SEED_COMMENTARIES),
    scenarios: clone(SEED_SCENARIOS),
    integrations: clone(SEED_INTEGRATIONS),
    notifications: clone(SEED_NOTIFICATIONS),
    audit: clone(SEED_AUDIT),
  };
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceState;
      if (parsed.version === 1 && Array.isArray(parsed.audit) && personById(parsed.currentUserId)?.roleId) {
        if (!isMonth(parsed.month)) parsed.month = DEFAULT_MONTH;
        return parsed;
      }
    }
  } catch {
    /* fall through to seed */
  }
  return seedState();
}

let counter = 0;
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const userOf = (s: WorkspaceState) => personById(s.currentUserId)!;

function entry(user: Person, e: Omit<AuditEntry, 'id' | 'timestamp' | 'personId' | 'personName' | 'role'>): AuditEntry {
  return {
    id: uid('au'),
    timestamp: nowStamp(),
    personId: user.id,
    personName: user.name,
    role: user.title,
    ...e,
  };
}

/** Append-only: entries are only ever pushed to the end. */
const append = (s: WorkspaceState, ...entries: AuditEntry[]): AuditEntry[] => [...s.audit, ...entries];

function applySave(s: WorkspaceState, ccId: string, month: MonthId, text: string, ai: boolean): WorkspaceState {
  const user = userOf(s);
  const ts = nowStamp();
  const label = commentaryLabel(ccId, month);
  const existing = s.commentaries.find((c) => c.costCentreId === ccId && c.month === month);
  if (!existing) {
    const c: Commentary = {
      id: uid('cm'),
      costCentreId: ccId,
      month,
      text,
      status: 'draft',
      createdBy: user.id,
      lastEditedBy: user.id,
      submittedBy: null,
      approverId: APPROVER_ID,
      dueDate: dueDateFor(month),
      aiAssisted: ai,
      createdAt: ts,
      updatedAt: ts,
      submittedAt: null,
      decidedAt: null,
      decidedBy: null,
      rejectionReason: null,
      history: [{ at: ts, by: user.id, action: 'create', text }],
    };
    return {
      ...s,
      commentaries: [...s.commentaries, c],
      audit: append(s, entry(user, { action: 'create', recordType: 'Commentary', recordLabel: label, after: 'Draft', detail: text })),
    };
  }
  const updated: Commentary = {
    ...existing,
    text,
    status: 'draft',
    lastEditedBy: user.id,
    aiAssisted: ai,
    updatedAt: ts,
    history: [...existing.history, { at: ts, by: user.id, action: 'edit', text }],
  };
  const statusChanged = existing.status !== 'draft';
  return {
    ...s,
    commentaries: s.commentaries.map((c) => (c.id === existing.id ? updated : c)),
    audit: append(
      s,
      entry(user, {
        action: 'edit',
        recordType: 'Commentary',
        recordLabel: label,
        before: existing.text,
        after: text,
        detail: statusChanged ? `Status ${statusLabel(existing.status)} → Draft` : undefined,
      }),
    ),
  };
}

export interface StoreValue {
  state: WorkspaceState;
  user: Person;
  users: Person[];
  setMonth: (m: MonthId) => void;
  switchRole: (personId: string) => void;
  saveDraft: (ccId: string, month: MonthId, text: string, ai: boolean) => void;
  submit: (ccId: string, month: MonthId, text: string, ai: boolean) => void;
  approve: (commentaryId: string) => void;
  reject: (commentaryId: string, reason: string) => void;
  logAiDraft: (ccId: string, month: MonthId, model: string, text: string) => void;
  saveScenario: (name: string, carry: Record<string, number>, summary: string) => Scenario;
  refreshIntegration: (id: Integration['id']) => void;
  reset: () => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export const USERS = PEOPLE.filter((p) => p.roleId);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
  }, [state]);

  const setMonth = useCallback((month: MonthId) => setState((s) => ({ ...s, month })), []);

  const switchRole = useCallback((personId: string) => {
    setState((s) => {
      if (s.currentUserId === personId) return s;
      const from = userOf(s);
      const to = personById(personId)!;
      return {
        ...s,
        currentUserId: personId,
        audit: append(
          s,
          entry(from, {
            action: 'role_switch',
            recordType: 'Session',
            recordLabel: `Session · ${to.name}`,
            before: `${from.name} (${from.title})`,
            after: `${to.name} (${to.title})`,
          }),
        ),
      };
    });
  }, []);

  const saveDraft = useCallback((ccId: string, month: MonthId, text: string, ai: boolean) => {
    setState((s) => applySave(s, ccId, month, text, ai));
  }, []);

  const submit = useCallback((ccId: string, month: MonthId, text: string, ai: boolean) => {
    setState((s0) => {
      const prev = s0.commentaries.find((c) => c.costCentreId === ccId && c.month === month);
      const needsSave = !prev || prev.text !== text || prev.status === 'rejected';
      const s = needsSave ? applySave(s0, ccId, month, text, ai) : s0;
      const user = userOf(s);
      const ts = nowStamp();
      const c = s.commentaries.find((x) => x.costCentreId === ccId && x.month === month)!;
      const updated: Commentary = {
        ...c,
        status: 'submitted',
        submittedBy: user.id,
        submittedAt: ts,
        updatedAt: ts,
        rejectionReason: null,
        decidedAt: null,
        decidedBy: null,
        history: [...c.history, { at: ts, by: user.id, action: 'submit', text: c.text }],
      };
      return {
        ...s,
        commentaries: s.commentaries.map((x) => (x.id === c.id ? updated : x)),
        audit: append(
          s,
          entry(user, { action: 'submit', recordType: 'Commentary', recordLabel: commentaryLabel(ccId, month), before: 'Draft', after: 'Submitted' }),
        ),
      };
    });
  }, []);

  const decide = useCallback((commentaryId: string, outcome: 'approved' | 'rejected', reason?: string) => {
    setState((s) => {
      const user = userOf(s);
      const c = s.commentaries.find((x) => x.id === commentaryId);
      if (!c || c.status !== 'submitted') return s;
      const ts = nowStamp();
      const updated: Commentary = {
        ...c,
        status: outcome,
        decidedAt: ts,
        decidedBy: user.id,
        updatedAt: ts,
        rejectionReason: outcome === 'rejected' ? reason ?? '' : null,
        history: [
          ...c.history,
          { at: ts, by: user.id, action: outcome === 'approved' ? 'approve' : 'reject', text: c.text, note: reason },
        ],
      };
      return {
        ...s,
        commentaries: s.commentaries.map((x) => (x.id === c.id ? updated : x)),
        audit: append(
          s,
          entry(user, {
            action: outcome === 'approved' ? 'approve' : 'reject',
            recordType: 'Commentary',
            recordLabel: commentaryLabel(c.costCentreId, c.month),
            before: 'Submitted',
            after: outcome === 'approved' ? 'Approved' : 'Rejected',
            detail: reason ? `Reason: ${reason}` : undefined,
          }),
        ),
      };
    });
  }, []);

  const approve = useCallback((id: string) => decide(id, 'approved'), [decide]);
  const reject = useCallback((id: string, reason: string) => decide(id, 'rejected', reason), [decide]);

  const logAiDraft = useCallback((ccId: string, month: MonthId, model: string, text: string) => {
    setState((s) => ({
      ...s,
      audit: append(
        s,
        entry(userOf(s), {
          action: 'ai_draft',
          recordType: 'Commentary',
          recordLabel: commentaryLabel(ccId, month),
          after: text,
          detail: `Model: ${model}`,
        }),
      ),
    }));
  }, []);

  const saveScenario = useCallback((name: string, carry: Record<string, number>, summary: string) => {
    const scenario: Scenario = { id: uid('sc'), name, carry: { ...carry }, createdBy: '', createdAt: nowStamp() };
    setState((s) => {
      const user = userOf(s);
      scenario.createdBy = user.id;
      return {
        ...s,
        scenarios: [...s.scenarios, scenario],
        audit: append(s, entry(user, { action: 'create', recordType: 'Scenario', recordLabel: `Scenario · ${name}`, after: summary })),
      };
    });
    return scenario;
  }, []);

  const refreshIntegration = useCallback((id: Integration['id']) => {
    setState((s) => {
      const integ = s.integrations.find((i) => i.id === id);
      if (!integ) return s;
      const ts = nowStamp();
      const bump = id === 'xero' ? 42 : id === 'zendesk' ? 17 : id === 'gmail' ? 6 : id === 'salesforce' ? 2 : 1;
      const updated: Integration = {
        ...integ,
        lastSync: ts,
        records: integ.records + bump,
        status: integ.status === 'syncing' ? 'connected' : integ.status,
      };
      return {
        ...s,
        integrations: s.integrations.map((i) => (i.id === id ? updated : i)),
        audit: append(
          s,
          entry(userOf(s), {
            action: 'integration_refresh',
            recordType: 'Integration',
            recordLabel: `Integration · ${integ.name}`,
            before: integ.lastSync.replace('T', ' ').slice(0, 16),
            after: ts.replace('T', ' ').slice(0, 16),
            detail: `${updated.records.toLocaleString('en-GB')} records`,
          }),
        ),
      };
    });
  }, []);

  const reset = useCallback(() => {
    setState((s) => {
      const fresh = seedState(s.currentUserId, s.month);
      return {
        ...fresh,
        audit: append(
          fresh,
          entry(userOf(s), {
            action: 'reset',
            recordType: 'Workspace',
            recordLabel: 'Workspace',
            before: `${s.audit.length} audit entries, ${s.commentaries.length} commentaries`,
            after: 'Restored to the October close baseline',
          }),
        ),
      };
    });
  }, []);

  const markRead = useCallback((id: string) => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  }, []);
  const markAllRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  const user = personById(state.currentUserId)!;

  const value = useMemo<StoreValue>(
    () => ({
      state,
      user,
      users: USERS,
      setMonth,
      switchRole,
      saveDraft,
      submit,
      approve,
      reject,
      logAiDraft,
      saveScenario,
      refreshIntegration,
      reset,
      markRead,
      markAllRead,
    }),
    [state, user, setMonth, switchRole, saveDraft, submit, approve, reject, logAiDraft, saveScenario, refreshIntegration, reset, markRead, markAllRead],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export { costCentreById };
