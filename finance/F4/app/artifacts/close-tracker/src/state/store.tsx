import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import {
  DEFAULT_PERSON_ID,
  PEOPLE,
  SEED_AUDIT,
  SEED_COMMS,
  SEED_EVIDENCE,
  SEED_INTEGRATIONS,
  SEED_NOTIFICATIONS,
  SEED_TASKS,
  type AuditEntry,
  type CommHistory,
  type Communication,
  type CommType,
  type Evidence,
  type Integration,
  type NotificationItem,
  type Person,
  type Task,
  type TaskStatus,
} from '@/data/seed';
import { translate, type Lang, type TKey } from '@/i18n/translations';
import { nowStamp } from '@/lib/close';

const KEY = 'close-tracker:workspace:v3';
const LANG_KEY = 'close-tracker:lang';

export interface WorkspaceState {
  tasks: Task[];
  evidence: Evidence[];
  comms: Communication[];
  audit: AuditEntry[];
  integrations: Integration[];
  notifications: NotificationItem[];
  readNotifications: string[];
  currentPersonId: string;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

function seedState(personId = DEFAULT_PERSON_ID): WorkspaceState {
  return {
    tasks: clone(SEED_TASKS),
    evidence: clone(SEED_EVIDENCE),
    comms: clone(SEED_COMMS),
    audit: clone(SEED_AUDIT),
    integrations: clone(SEED_INTEGRATIONS),
    notifications: clone(SEED_NOTIFICATIONS),
    readNotifications: [],
    currentPersonId: personId,
  };
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as WorkspaceState;
  } catch {
    /* ignore */
  }
  return seedState();
}

export interface CommFields {
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
}

type AuditInput = Omit<AuditEntry, 'id' | 'at' | 'personId' | 'role'>;

function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>(load);
  const [lang, setLangState] = useState<Lang>(() => {
    const l = localStorage.getItem(LANG_KEY);
    return l === 'fr' || l === 'en' ? l : brand.defaultLanguage;
  });
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const me: Person = PEOPLE.find((p) => p.id === state.currentPersonId) ?? PEOPLE[1];

  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);

  const commit = useCallback((fn: (s: WorkspaceState, log: (e: AuditInput) => void, at: string, me: Person) => WorkspaceState) => {
    const at = nowStamp();
    const s = ref.current;
    const person = PEOPLE.find((p) => p.id === s.currentPersonId)!;
    const entries: AuditEntry[] = [];
    const log = (e: AuditInput) => {
      entries.push({ ...e, id: `AU-${String(s.audit.length + entries.length + 1).padStart(4, '0')}`, at, personId: person.id, role: person.role });
    };
    const next = fn(s, log, at, person);
    const final = { ...next, audit: [...next.audit, ...entries] };
    ref.current = final;
    setState(final);
  }, []);

  const patchTask = (s: WorkspaceState, id: string, patch: Partial<Task>) => ({
    ...s,
    tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)),
  });
  const patchComm = (s: WorkspaceState, id: string, patch: Partial<Communication>, h?: CommHistory) => ({
    ...s,
    comms: s.comms.map((c) => (c.id === id ? { ...c, ...patch, history: h ? [...c.history, h] : c.history } : c)),
  });

  const actions = useMemo(
    () => ({
      switchPerson(id: string) {
        commit((s, log, _at, prev) => {
          const nextP = PEOPLE.find((p) => p.id === id)!;
          log({ action: 'role_switch', recordId: nextP.name, valueKind: 'role', before: prev.role, after: nextP.role });
          return { ...s, currentPersonId: id };
        });
      },
      setStatus(taskId: string, status: TaskStatus, note?: string) {
        commit((s, log) => {
          const task = s.tasks.find((x) => x.id === taskId)!;
          const patch: Partial<Task> = { status };
          if (status === 'blocked') {
            patch.blockerNote = note;
            log({ action: 'blocker_set', recordId: taskId, valueKind: 'taskStatus', before: task.status, after: status, note });
          } else if (task.status === 'blocked') {
            log({ action: 'blocker_cleared', recordId: taskId, valueKind: 'taskStatus', before: task.status, after: status, note });
          } else {
            log({ action: 'task_status', recordId: taskId, valueKind: 'taskStatus', before: task.status, after: status, note });
          }
          return patchTask(s, taskId, patch);
        });
      },
      changeDue(taskId: string, day: number, reason: string) {
        commit((s, log) => {
          const task = s.tasks.find((x) => x.id === taskId)!;
          log({ action: 'task_due', recordId: taskId, valueKind: 'day', before: String(task.dueDay), after: String(day), note: reason });
          return patchTask(s, taskId, { dueDay: day });
        });
      },
      changeOwner(taskId: string, ownerId: string, reason: string) {
        commit((s, log) => {
          const task = s.tasks.find((x) => x.id === taskId)!;
          log({ action: 'task_owner', recordId: taskId, valueKind: 'person', before: task.ownerId, after: ownerId, note: reason });
          return patchTask(s, taskId, { ownerId });
        });
      },
      addEvidence(taskId: string, files: { name: string; size: number }[]) {
        commit((s, log, at, p) => {
          const added: Evidence[] = files.map((f, i) => ({
            id: `EV-${String(s.evidence.length + i + 1).padStart(3, '0')}-${Date.now() % 100000}`,
            taskId,
            name: f.name,
            size: f.size,
            addedBy: p.id,
            at,
            source: 'Microsoft 365',
          }));
          added.forEach((e) => log({ action: 'evidence_added', recordId: taskId, valueKind: 'text', after: e.name }));
          return { ...s, evidence: [...s.evidence, ...added] };
        });
      },
      nextCommId() {
        const max = ref.current.comms.reduce((m, c) => Math.max(m, parseInt(c.id.slice(4), 10)), 0);
        return `COM-${String(max + 1).padStart(4, '0')}`;
      },
      createComm(input: { type: CommType; linkedTaskIds: string[]; aiAssisted: boolean; submit?: boolean; id?: string } & CommFields): string {
        const id = input.id ?? actions.nextCommId();
        commit((s, log, at, p) => {
          const history: CommHistory[] = [{ at, by: p.id, action: 'created' }];
          log({ action: 'comm_created', recordId: id, valueKind: 'commStatus', after: 'draft' });
          if (input.submit) {
            history.push({ at, by: p.id, action: 'submitted' });
            log({ action: 'comm_submitted', recordId: id, valueKind: 'commStatus', before: 'draft', after: 'submitted' });
          }
          const c: Communication = {
            id,
            type: input.type,
            closeDay: 3,
            linkedTaskIds: input.linkedTaskIds,
            recipientName: input.recipientName,
            recipientEmail: input.recipientEmail,
            subject: input.subject,
            body: input.body,
            status: input.submit ? 'submitted' : 'draft',
            createdBy: p.id,
            lastEditedBy: p.id,
            createdAt: at,
            updatedAt: at,
            submittedAt: input.submit ? at : undefined,
            aiAssisted: input.aiAssisted,
            history,
          };
          return { ...s, comms: [...s.comms, c] };
        });
        return id;
      },
      updateComm(id: string, fields: CommFields, aiAssisted: boolean, submit?: boolean) {
        commit((s, log, at, p) => {
          const c = s.comms.find((x) => x.id === id)!;
          const changed = (Object.keys(fields) as (keyof CommFields)[]).filter((k) => fields[k] !== c[k]);
          let next = s;
          const status = c.status === 'rejected' ? 'draft' : c.status;
          if (changed.length || c.status === 'rejected') {
            log({ action: 'comm_edited', recordId: id, valueKind: c.status !== status ? 'commStatus' : 'text', before: c.status !== status ? c.status : undefined, after: c.status !== status ? status : undefined, note: changed.join(', ') });
            next = patchComm(next, id, { ...fields, status, lastEditedBy: p.id, updatedAt: at, aiAssisted: c.aiAssisted || aiAssisted }, { at, by: p.id, action: 'edited' });
          }
          if (submit) {
            log({ action: 'comm_submitted', recordId: id, valueKind: 'commStatus', before: 'draft', after: 'submitted' });
            next = patchComm(next, id, { status: 'submitted', submittedAt: at, rejectReason: undefined }, { at, by: p.id, action: 'submitted' });
          }
          return next;
        });
      },
      submitComm(id: string) {
        commit((s, log, at, p) => {
          log({ action: 'comm_submitted', recordId: id, valueKind: 'commStatus', before: 'draft', after: 'submitted' });
          return patchComm(s, id, { status: 'submitted', submittedAt: at }, { at, by: p.id, action: 'submitted' });
        });
      },
      approveComm(id: string) {
        commit((s, log, at, p) => {
          log({ action: 'comm_approved', recordId: id, valueKind: 'commStatus', before: 'submitted', after: 'approved' });
          return patchComm(s, id, { status: 'approved', decidedAt: at, decidedBy: p.id }, { at, by: p.id, action: 'approved' });
        });
      },
      rejectComm(id: string, reason: string) {
        commit((s, log, at, p) => {
          log({ action: 'comm_rejected', recordId: id, valueKind: 'commStatus', before: 'submitted', after: 'rejected', note: reason });
          return patchComm(s, id, { status: 'rejected', decidedAt: at, decidedBy: p.id, rejectReason: reason }, { at, by: p.id, action: 'rejected', note: reason });
        });
      },
      logAiDraft(recordId: string, commId?: string) {
        commit((s, log, at, p) => {
          log({ action: 'ai_draft', recordId });
          return commId ? patchComm(s, commId, { aiAssisted: true }, { at, by: p.id, action: 'ai_draft' }) : s;
        });
      },
      refreshIntegration(id: string) {
        commit((s, log, at) => {
          const i = s.integrations.find((x) => x.id === id)!;
          log({ action: 'integration_refresh', recordId: i.name, valueKind: 'integrationStatus', before: i.status, after: 'connected' });
          return { ...s, integrations: s.integrations.map((x) => (x.id === id ? { ...x, status: 'connected' as const, lastSync: at } : x)) };
        });
      },
      markAllRead() {
        setState((s) => ({ ...s, readNotifications: s.notifications.map((n) => n.id) }));
      },
      reset() {
        const fresh = seedState(ref.current.currentPersonId);
        ref.current = fresh;
        commit((s, log) => {
          log({ action: 'workspace_reset', recordId: brand.appName });
          return s;
        });
      },
    }),
    [commit],
  );

  return { state, me, lang, setLang: setLangState, t, actions };
}

type Ctx = ReturnType<typeof useWorkspace>;
const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useWorkspace();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const v = useContext(StoreContext);
  if (!v) throw new Error('StoreProvider missing');
  return v;
}

// UI-level state: task drawer + chase composer (global so search can open records anywhere)
interface UiCtx {
  taskId: string | null;
  taskTab: string;
  openTask: (id: string, tab?: string) => void;
  closeTask: () => void;
  chaseTaskId: string | null;
  openChase: (id: string) => void;
  closeChase: () => void;
}
const UiContext = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskTab, setTaskTab] = useState('details');
  const [chaseTaskId, setChase] = useState<string | null>(null);
  const value = useMemo<UiCtx>(
    () => ({
      taskId,
      taskTab,
      openTask: (id, tab = 'details') => {
        setTaskTab(tab);
        setTaskId(id);
      },
      closeTask: () => setTaskId(null),
      chaseTaskId,
      openChase: (id) => setChase(id),
      closeChase: () => setChase(null),
    }),
    [taskId, taskTab, chaseTaskId],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const v = useContext(UiContext);
  if (!v) throw new Error('UiProvider missing');
  return v;
}
