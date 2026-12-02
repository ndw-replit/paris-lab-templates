import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BRAND } from '@/config/brand';
import { createSeed, DEFAULT_PERSON_ID, ERRORS_WINDOW_START, PEOPLE, STAFF } from '@/data/seed';
import type {
  AppSpec,
  AppState,
  AuditAction,
  AuditChange,
  Criticality,
  IntegrationId,
  Lang,
  NotificationCode,
  Person,
  RebuildRequest,
  RequestStatus,
  Spreadsheet,
  ValueKind,
} from '@/data/types';
import { translations, type Translations } from '@/i18n/translations';
import { can, type PermAction } from '@/lib/permissions';
import { riskScore } from '@/lib/risk';
import { nowIso } from '@/lib/format';
import { toast } from '@/hooks/use-toast';

const K_STATE = `${BRAND.storageKeyPrefix}:state:v1`;
const K_PERSON = `${BRAND.storageKeyPrefix}:person`;
const K_LANG = `${BRAND.storageKeyPrefix}:lang`;

export interface Gate {
  ok: boolean;
  reason?: string;
}
interface AuditDraft {
  action: AuditAction;
  recordId: string;
  recordLabel: string;
  changes?: AuditChange[];
}
const ch = (field: AuditChange['field'], kind: ValueKind, before: unknown, after: unknown): AuditChange => ({
  field,
  kind,
  before: before === null || before === undefined || before === '' ? null : String(before),
  after: after === null || after === undefined || after === '' ? null : String(after),
});

function load(): AppState {
  try {
    const raw = localStorage.getItem(K_STATE);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {
    /* fall through to seed */
  }
  return createSeed();
}

export const personById = (id: string | null | undefined): Person | undefined => PEOPLE.find((p) => p.id === id);
export const personName = (id: string | null | undefined): string => {
  const p = personById(id);
  return p ? `${p.firstName} ${p.lastName}` : '—';
};

export type SheetPatch = Partial<Pick<Spreadsheet, 'backupOwner' | 'users' | 'errors90d' | 'hours' | 'criticality'>>;
export type RequestPatch = Partial<Pick<RebuildRequest, 'appName' | 'dataOwner' | 'backupOwner' | 'hoursTarget' | 'errorsTarget' | 'plannedLive'>> & {
  spec?: Omit<AppSpec, 'editedBy' | 'editedAt'>;
};

function useAppValue() {
  const [state, setState] = useState<AppState>(load);
  const [personId, setPersonId] = useState<string>(() => localStorage.getItem(K_PERSON) ?? DEFAULT_PERSON_ID);
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(K_LANG) as Lang) || BRAND.defaultLanguage);
  const person = personById(personId) ?? PEOPLE[1];
  const t: Translations = translations[lang];

  const personRef = useRef(person);
  personRef.current = person;
  const tRef = useRef(t);
  tRef.current = t;
  const stateRef = useRef(state);
  stateRef.current = state;

  const storageFailed = useRef(false);
  useEffect(() => {
    try {
      localStorage.setItem(K_STATE, JSON.stringify(state));
      storageFailed.current = false;
    } catch {
      if (!storageFailed.current) {
        storageFailed.current = true;
        const tt = tRef.current;
        toast({ title: tt.toast.storageFullTitle, description: tt.toast.storageFullBody, variant: 'destructive' });
      }
    }
  }, [state]);

  const apply = useCallback((mut: (d: AppState) => AuditDraft[] | void) => {
    setState((prev) => {
      const d = structuredClone(prev);
      const entries = mut(d) || [];
      const p = personRef.current;
      for (const e of entries) {
        d.audit.push({
          id: `AUD-${String(d.audit.length + 1).padStart(4, '0')}`,
          at: nowIso(),
          personId: p.id,
          role: p.role,
          action: e.action,
          recordId: e.recordId,
          recordLabel: e.recordLabel,
          changes: e.changes ?? [],
        });
      }
      return d;
    });
  }, []);

  const notify = (d: AppState, code: NotificationCode, params: Record<string, string | number>) => {
    d.notifications.unshift({ id: `N-${d.notifications.length + 1}-${Date.now()}`, at: nowIso(), code, params, read: false });
  };

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(K_LANG, l);
  }, []);

  const switchPerson = useCallback(
    (id: string) => {
      const prevP = personRef.current;
      const next = personById(id);
      if (!next || next.id === prevP.id) return;
      apply(() => [
        { action: 'role_switch', recordId: next.id, recordLabel: `${next.firstName} ${next.lastName}`, changes: [ch('currentPerson', 'person', prevP.id, next.id)] },
      ]);
      setPersonId(id);
      localStorage.setItem(K_PERSON, id);
      const tt = tRef.current;
      toast({ title: tt.toast.roleSwitched(`${next.firstName} ${next.lastName}`, tt.roles[next.role]) });
    },
    [apply],
  );

  const gate = useCallback(
    (action: PermAction): Gate => {
      if (can(person.role, action)) return { ok: true };
      return { ok: false, reason: t.perm.denied(t.roles[person.role], t.perm.actions[action]) };
    },
    [person.role, t],
  );

  // ---------- Inventory ----------
  const updateSheet = useCallback(
    (sheetId: string, patch: SheetPatch) => {
      apply((d) => {
        const s = d.sheets.find((x) => x.id === sheetId);
        if (!s) return;
        const before = riskScore(s);
        const changes: AuditChange[] = [];
        if (patch.backupOwner !== undefined && patch.backupOwner !== s.backupOwner) {
          changes.push(ch('backupOwner', 'text', s.backupOwner, patch.backupOwner));
          s.backupOwner = patch.backupOwner;
        }
        if (patch.users !== undefined && patch.users !== s.users) {
          changes.push(ch('users', 'number', s.users, patch.users));
          s.users = patch.users;
        }
        if (patch.errors90d !== undefined && patch.errors90d !== s.errors90d) {
          changes.push(ch('errors90d', 'number', s.errors90d, patch.errors90d));
          s.errors90d = patch.errors90d;
        }
        if (patch.hours !== undefined && patch.hours !== s.hours) {
          changes.push(ch('hours', 'number', s.hours, patch.hours));
          s.hours = patch.hours;
        }
        if (patch.criticality !== undefined && patch.criticality !== s.criticality) {
          changes.push(ch('criticality', 'criticality', s.criticality, patch.criticality));
          s.criticality = patch.criticality as Criticality | null;
        }
        if (!changes.length) return;
        const after = riskScore(s);
        if (after !== before) changes.push(ch('riskScore', 'number', before, after));
        return [{ action: 'edit', recordId: s.id, recordLabel: s.name, changes }];
      });
    },
    [apply],
  );

  const addIssue = useCallback(
    (sheetId: string, input: { date: string; description: string; impact: string }) => {
      apply((d) => {
        const s = d.sheets.find((x) => x.id === sheetId);
        if (!s) return;
        const max = d.sheets.flatMap((x) => x.issues).reduce((m, i) => Math.max(m, Number(i.id.slice(4))), 0);
        s.issues.push({
          id: `ISS-${String(max + 1).padStart(3, '0')}`,
          date: input.date,
          description: { en: input.description, fr: input.description },
          impact: { en: input.impact, fr: input.impact },
        });
        const changes = [ch('issue', 'text', null, `${input.date} · ${input.description}`)];
        if (input.date >= ERRORS_WINDOW_START) {
          const before = riskScore(s);
          changes.push(ch('errors90d', 'number', s.errors90d, s.errors90d + 1));
          s.errors90d += 1;
          const after = riskScore(s);
          if (after !== before) changes.push(ch('riskScore', 'number', before, after));
        }
        return [{ action: 'edit', recordId: s.id, recordLabel: s.name, changes }];
      });
    },
    [apply],
  );

  const setThreshold = useCallback(
    (value: number) => {
      apply((d) => {
        if (d.threshold === value) return;
        const before = d.threshold;
        d.threshold = value;
        return [{ action: 'edit', recordId: 'THRESHOLD', recordLabel: tRef.current.fields.threshold, changes: [ch('threshold', 'number', before, value)] }];
      });
    },
    [apply],
  );

  // ---------- Rebuild requests ----------
  const createRequest = useCallback(
    (sheetId: string): string => {
      const s0 = stateRef.current;
      const existing = s0.requests.find((r) => r.sheetId === sheetId);
      if (existing) return existing.id;
      const max = s0.requests.reduce((m, r) => Math.max(m, Number(r.id.slice(3))), 0);
      const id = `RB-${String(max + 1).padStart(2, '0')}`;
      apply((d) => {
        const s = d.sheets.find((x) => x.id === sheetId);
        if (!s || d.requests.some((r) => r.sheetId === sheetId)) return;
        const by = personRef.current.id;
        const at = nowIso();
        const appName = s.name.replace(/\.(xlsx|xlsm|xls)$/i, '').replace(/\s+\d{4}$/, '');
        d.requests.push({
          id,
          sheetId,
          appName,
          status: 'draft',
          spec: null,
          dataOwner: s.owner,
          backupOwner: s.backupOwner,
          hoursBefore: s.hours,
          hoursTarget: Math.max(1, Math.round(s.hours / 4)),
          errorsBefore: s.errors90d,
          errorsTarget: 0,
          plannedLive: null,
          createdBy: by,
          createdAt: at,
          lastEditedBy: by,
          lastEditedAt: at,
          submittedBy: null,
          submittedAt: null,
          decidedBy: null,
          decidedAt: null,
          rejectionReason: null,
          liveDate: null,
          history: [{ at, by, action: 'create', to: 'draft' }],
        });
        const beforeStatus = s.status;
        s.status = 'request_drafted';
        notify(d, 'requestCreated', { req: id, app: appName, by: personName(by) });
        return [
          { action: 'create', recordId: id, recordLabel: appName, changes: [ch('status', 'requestStatus', null, 'draft')] },
          { action: 'edit', recordId: s.id, recordLabel: s.name, changes: [ch('status', 'sheetStatus', beforeStatus, 'request_drafted')] },
        ];
      });
      return id;
    },
    [apply],
  );

  const touch = (d: AppState, r: RebuildRequest, by: string, at: string): AuditChange | null => {
    r.lastEditedBy = by;
    r.lastEditedAt = at;
    if (r.status === 'rejected') {
      r.status = 'draft';
      r.history.push({ at, by, action: 'edit', from: 'rejected', to: 'draft' });
      const s = d.sheets.find((x) => x.id === r.sheetId);
      if (s) s.status = 'request_drafted';
      return ch('status', 'requestStatus', 'rejected', 'draft');
    }
    r.history.push({ at, by, action: 'edit' });
    return null;
  };

  const saveRequest = useCallback(
    (reqId: string, patch: RequestPatch) => {
      apply((d) => {
        const r = d.requests.find((x) => x.id === reqId);
        if (!r) return;
        const by = personRef.current.id;
        const at = nowIso();
        const changes: AuditChange[] = [];
        if (patch.appName !== undefined && patch.appName !== r.appName) {
          changes.push(ch('appName', 'text', r.appName, patch.appName));
          r.appName = patch.appName;
        }
        if (patch.dataOwner !== undefined && patch.dataOwner !== r.dataOwner) {
          changes.push(ch('dataOwner', 'text', r.dataOwner, patch.dataOwner));
          r.dataOwner = patch.dataOwner;
        }
        if (patch.backupOwner !== undefined && patch.backupOwner !== r.backupOwner) {
          changes.push(ch('backupOwner', 'text', r.backupOwner, patch.backupOwner));
          r.backupOwner = patch.backupOwner;
        }
        if (patch.hoursTarget !== undefined && patch.hoursTarget !== r.hoursTarget) {
          changes.push(ch('hoursTarget', 'number', r.hoursTarget, patch.hoursTarget));
          r.hoursTarget = patch.hoursTarget;
        }
        if (patch.errorsTarget !== undefined && patch.errorsTarget !== r.errorsTarget) {
          changes.push(ch('errorsTarget', 'number', r.errorsTarget, patch.errorsTarget));
          r.errorsTarget = patch.errorsTarget;
        }
        if (patch.plannedLive !== undefined && patch.plannedLive !== r.plannedLive) {
          changes.push(ch('plannedLive', 'date', r.plannedLive, patch.plannedLive));
          r.plannedLive = patch.plannedLive;
        }
        if (patch.spec) {
          const before = r.spec ? r.spec.purpose.slice(0, 80) : null;
          r.spec = { ...patch.spec, editedBy: by, editedAt: at };
          changes.push(ch('appSpec', 'text', before, patch.spec.purpose.slice(0, 80)));
        }
        if (!changes.length) return;
        const sc = touch(d, r, by, at);
        if (sc) changes.unshift(sc);
        return [{ action: 'edit', recordId: r.id, recordLabel: r.appName, changes }];
      });
    },
    [apply],
  );

  const recordAiDraft = useCallback(
    (reqId: string, model: string) => {
      apply((d) => {
        const r = d.requests.find((x) => x.id === reqId);
        if (!r) return;
        d.aiDrafts += 1;
        const ai = d.integrations.find((i) => i.id === 'replit_ai');
        if (ai) {
          ai.lastSync = nowIso();
          ai.records = d.aiDrafts;
        }
        r.history.push({ at: nowIso(), by: personRef.current.id, action: 'ai_draft' });
        return [{ action: 'ai_draft', recordId: r.id, recordLabel: r.appName, changes: [ch('appSpec', 'text', null, model)] }];
      });
    },
    [apply],
  );

  const setSheetStatus = (d: AppState, r: RebuildRequest, to: Spreadsheet['status']): AuditDraft | null => {
    const s = d.sheets.find((x) => x.id === r.sheetId);
    if (!s || s.status === to) return null;
    const before = s.status;
    s.status = to;
    return { action: 'edit', recordId: s.id, recordLabel: s.name, changes: [ch('status', 'sheetStatus', before, to)] };
  };

  const submitRequest = useCallback(
    (reqId: string) => {
      apply((d) => {
        const r = d.requests.find((x) => x.id === reqId);
        if (!r) return;
        const by = personRef.current.id;
        const at = nowIso();
        const before = r.status;
        r.status = 'submitted';
        r.submittedBy = by;
        r.submittedAt = at;
        r.rejectionReason = null;
        r.history.push({ at, by, action: 'submit', from: before, to: 'submitted' });
        notify(d, 'requestSubmitted', { req: r.id, app: r.appName, by: personName(by) });
        const out: AuditDraft[] = [{ action: 'submit', recordId: r.id, recordLabel: r.appName, changes: [ch('status', 'requestStatus', before, 'submitted')] }];
        const se = setSheetStatus(d, r, 'submitted');
        if (se) out.push(se);
        return out;
      });
    },
    [apply],
  );

  const decideRequest = useCallback(
    (reqId: string, decision: 'approved' | 'rejected', reason?: string) => {
      apply((d) => {
        const r = d.requests.find((x) => x.id === reqId);
        if (!r) return;
        const by = personRef.current.id;
        const at = nowIso();
        const before: RequestStatus = r.status;
        r.status = decision;
        r.decidedBy = by;
        r.decidedAt = at;
        r.rejectionReason = decision === 'rejected' ? (reason ?? '') : null;
        r.history.push({ at, by, action: decision === 'approved' ? 'approve' : 'reject', from: before, to: decision, note: reason });
        notify(d, decision === 'approved' ? 'requestApproved' : 'requestRejected', { req: r.id, app: r.appName, by: personName(by) });
        const changes = [ch('status', 'requestStatus', before, decision)];
        if (reason) changes.push(ch('rejectionReason', 'text', null, reason));
        const out: AuditDraft[] = [{ action: decision === 'approved' ? 'approve' : 'reject', recordId: r.id, recordLabel: r.appName, changes }];
        const se = setSheetStatus(d, r, decision === 'approved' ? 'approved_for_build' : 'request_drafted');
        if (se) out.push(se);
        return out;
      });
    },
    [apply],
  );

  const markLive = useCallback(
    (reqId: string, input: { liveDate: string; hoursAfter: number }) => {
      apply((d) => {
        const r = d.requests.find((x) => x.id === reqId);
        const s = r && d.sheets.find((x) => x.id === r.sheetId);
        if (!r || !s) return;
        const by = personRef.current.id;
        r.liveDate = input.liveDate;
        r.history.push({ at: nowIso(), by, action: 'go_live', note: input.liveDate });
        const beforeStatus = s.status;
        s.status = 'live';
        if (r.backupOwner && !s.backupOwner) s.backupOwner = r.backupOwner;
        s.liveApp = {
          appName: r.appName,
          owner: r.dataOwner,
          liveDate: input.liveDate,
          users: s.users,
          hoursBefore: s.hours,
          hoursAfter: input.hoursAfter,
          errorsBefore: s.errors90d,
          errorsSince: 0,
          measurements: [{ month: input.liveDate.slice(0, 7), hours: input.hoursAfter }],
        };
        notify(d, 'appLive', { app: r.appName, hours: s.hours - input.hoursAfter });
        return [
          {
            action: 'go_live',
            recordId: s.id,
            recordLabel: r.appName,
            changes: [ch('status', 'sheetStatus', beforeStatus, 'live'), ch('liveDate', 'date', null, input.liveDate), ch('hoursAfter', 'number', s.hours, input.hoursAfter)],
          },
        ];
      });
    },
    [apply],
  );

  const recordHours = useCallback(
    (sheetId: string, input: { month: string; hours: number; errorsSince: number }) => {
      apply((d) => {
        const s = d.sheets.find((x) => x.id === sheetId);
        const app = s?.liveApp;
        if (!s || !app) return;
        const before = app.hoursAfter;
        const beforeErr = app.errorsSince;
        const existing = app.measurements.find((m) => m.month === input.month);
        if (existing) existing.hours = input.hours;
        else app.measurements.push({ month: input.month, hours: input.hours });
        app.measurements.sort((a, b) => a.month.localeCompare(b.month));
        app.hoursAfter = app.measurements[app.measurements.length - 1].hours;
        app.errorsSince = input.errorsSince;
        const changes = [ch('hoursAfter', 'number', before, app.hoursAfter)];
        if (beforeErr !== input.errorsSince) changes.push(ch('errors90d', 'number', beforeErr, input.errorsSince));
        return [{ action: 'record_hours', recordId: s.id, recordLabel: app.appName, changes }];
      });
    },
    [apply],
  );

  // ---------- Integrations ----------
  const refreshIntegration = useCallback(
    (id: IntegrationId) => {
      setState((prev) => ({ ...prev, integrations: prev.integrations.map((i) => (i.id === id ? { ...i, status: 'syncing' } : i)) }));
      window.setTimeout(() => {
        const d0 = stateRef.current;
        const count =
          id === 'm365' ? d0.sheets.length : id === 'entra' ? STAFF.length : id === 'jira' ? d0.requests.length : d0.aiDrafts;
        const noBackup = d0.sheets.filter((s) => s.status !== 'live' && !s.backupOwner).length;
        apply((d) => {
          const i = d.integrations.find((x) => x.id === id);
          if (!i) return;
          const before = i.records;
          i.records = count;
          i.lastSync = nowIso();
          i.status = id === 'entra' && noBackup > 0 ? 'warning' : 'connected';
          return [{ action: 'integration_refresh', recordId: id.toUpperCase(), recordLabel: tRef.current.admin.systems[id].name, changes: [ch('records', 'number', before, count)] }];
        });
        toast({ title: tRef.current.toast.integration(tRef.current.admin.systems[id].name, count) });
      }, 2000);
    },
    [apply],
  );

  // ---------- Workspace ----------
  const resetWorkspace = useCallback(() => {
    setState((prev) => {
      const fresh = createSeed();
      const p = personRef.current;
      fresh.audit = [
        ...prev.audit,
        { id: `AUD-${String(prev.audit.length + 1).padStart(4, '0')}`, at: nowIso(), personId: p.id, role: p.role, action: 'reset', recordId: 'WORKSPACE', recordLabel: BRAND.appName, changes: [] },
      ];
      return fresh;
    });
  }, []);

  const markNotificationsRead = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  return {
    state,
    person,
    people: PEOPLE,
    lang,
    t,
    setLang,
    switchPerson,
    gate,
    updateSheet,
    addIssue,
    setThreshold,
    createRequest,
    saveRequest,
    recordAiDraft,
    submitRequest,
    decideRequest,
    markLive,
    recordHours,
    refreshIntegration,
    resetWorkspace,
    markNotificationsRead,
  };
}

export type AppCtx = ReturnType<typeof useAppValue>;
const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const value = useAppValue();
  const memo = useMemo(() => value, [value]);
  return <Ctx.Provider value={memo}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
}
