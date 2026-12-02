/**
 * Workspace store: all records, the current person, and every action.
 * - State starts from src/data/seed.ts and is saved to localStorage on change.
 * - Every action checks permissions first and appends to the audit trail.
 * - The audit trail is append-only: no action edits or removes an entry.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Language } from '@/config/brand';
import { DEFAULT_PERIOD, DEFAULT_PERSON, SEED_VERSION, buildSeedWorkspace, matchingPolicy, people, periods } from '@/data/seed';
import { auditToCsv, downloadText } from '@/domain/auditFormat';
import { nowIso } from '@/domain/clock';
import { computeMatching } from '@/domain/matching';
import {
  checkActionAllowed,
  checkAddEvidence,
  checkAiDraft,
  checkCreateResolution,
  checkDecision,
  checkEditFields,
  checkEditResolution,
  checkLinkPo,
  checkPermission,
  checkSubmit,
} from '@/domain/permissions';
import {
  buildRows,
  computeKpis,
  supplierBreakdown,
  type InvoiceRow,
  type OverviewKpis,
  type SupplierBreakdown,
} from '@/domain/selectors';
import type { TranslationKey } from '@/i18n/translations';
import type {
  ActionResult,
  AuditAction,
  AuditEntry,
  AuditRecordRef,
  AuditValue,
  Check,
  Evidence,
  EvidenceKind,
  ExtractedField,
  ExtractedValues,
  IntegrationId,
  NotificationItem,
  Person,
  PersonId,
  Resolution,
  ResolutionAction,
  WorkspaceData,
} from '@/domain/types';

const WORKSPACE_KEY = 'ap-inbox:workspace';
const PERSON_KEY = 'ap-inbox:person';
const REFRESH_MS = 2000;

export const peopleById = Object.fromEntries(people.map((p) => [p.id, p])) as Record<PersonId, Person>;

const FIELD_KEYS: Record<ExtractedField, TranslationKey> = {
  supplier: 'field.supplier',
  poNumber: 'field.poNumber',
  amount: 'field.amount',
  invoiceDate: 'field.invoiceDate',
  description: 'field.description',
};

export interface ResolutionInput {
  action: ResolutionAction;
  explanation: string;
  releaseJustification: string;
  /** True when the text came from (or started from) an AI draft. */
  aiAssisted: boolean;
}

export interface WorkspaceContextValue {
  data: WorkspaceData;
  person: Person;
  people: Person[];
  peopleById: Record<PersonId, Person>;
  periodId: string;
  setPeriodId: (id: string) => void;
  periods: typeof periods;
  tolerancePct: number;

  /** Rows for the selected period. */
  rows: InvoiceRow[];
  /** Rows for every period (used by search and deep links). */
  allRows: InvoiceRow[];
  kpis: OverviewKpis;
  suppliers: SupplierBreakdown[];
  /** Flagged invoices of the selected period (exception review queue). */
  queue: InvoiceRow[];
  unreadCount: number;
  getRow: (invoiceKey: string) => InvoiceRow | undefined;

  // Checks for the current person (use for disabled state + tooltip reason)
  can: {
    editFields: () => Check;
    linkPo: (invoiceKey: string) => Check;
    addEvidence: () => Check;
    runMatching: () => Check;
    createResolution: (invoiceKey: string) => Check;
    aiDraft: (invoiceKey: string) => Check;
    editResolution: (resolutionId: string) => Check;
    chooseAction: (action: ResolutionAction) => Check;
    submit: (resolutionId: string) => Check;
    approve: (resolutionId: string) => Check;
    reject: (resolutionId: string) => Check;
    exportAudit: () => Check;
    refreshIntegration: (id: IntegrationId) => Check;
    resetWorkspace: () => Check;
  };

  // Actions
  switchPerson: (id: PersonId) => void;
  updateInvoiceFields: (invoiceKey: string, patch: Partial<ExtractedValues>) => ActionResult;
  linkPo: (invoiceKey: string, poNumber: string | null) => ActionResult;
  addEvidence: (invoiceKey: string, input: { kind: EvidenceKind; title: string; note: string }) => ActionResult;
  runMatching: () => ActionResult;
  /** Creates the resolution for an invoice, or updates the existing one. */
  saveResolution: (invoiceKey: string, input: ResolutionInput) => ActionResult & { resolutionId?: string };
  /** Records that an AI draft was generated (audit + integration counter). Call after a successful draft. */
  recordAiDraft: (invoiceKey: string, action: ResolutionAction, model: string) => void;
  submitResolution: (resolutionId: string) => ActionResult;
  approveResolution: (resolutionId: string, comment: string) => ActionResult;
  rejectResolution: (resolutionId: string, reason: string) => ActionResult;
  refreshIntegration: (id: IntegrationId) => ActionResult;
  /** Downloads the given entries as CSV in the given language and records the export. */
  exportAudit: (entries: AuditEntry[], lang: Language) => ActionResult;
  resetWorkspace: () => ActionResult;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function loadWorkspace(): WorkspaceData {
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceData;
      if (parsed.seedVersion === SEED_VERSION && Array.isArray(parsed.invoices)) {
        // A refresh cannot survive a reload: show idle status again.
        parsed.integrations = parsed.integrations.map((i) => ({ ...i, status: i.baseStatus }));
        return parsed;
      }
    }
  } catch {
    /* corrupted or unavailable storage: fall back to seed */
  }
  return buildSeedWorkspace();
}

function loadPerson(): PersonId {
  try {
    const v = localStorage.getItem(PERSON_KEY);
    if (v && v in peopleById) return v as PersonId;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_PERSON;
}

const ok = (messageKey?: TranslationKey, params?: Record<string, string | number>): ActionResult => ({ ok: true, messageKey, params });

interface AuditExtra {
  field?: TranslationKey;
  before?: AuditValue | null;
  after?: AuditValue | null;
  note?: AuditValue | null;
  ts?: string;
  by?: PersonId;
}
type AuditSpec = [AuditAction, AuditRecordRef, AuditExtra?];
const fail = (check: Check): ActionResult =>
  check.allowed ? { ok: true } : { ok: false, reasonKey: check.reasonKey, params: check.params };
const failKey = (reasonKey: TranslationKey): ActionResult => ({ ok: false, reasonKey });

const fieldValue = (field: ExtractedField, v: ExtractedValues[ExtractedField]): AuditValue | null => {
  if (v === null || v === undefined || v === '') return null;
  if (field === 'amount') return { kind: 'money', value: Number(v) };
  if (field === 'invoiceDate') return { kind: 'date', value: String(v) };
  return { kind: 'text', value: String(v) };
};
const text = (v: string): AuditValue | null => (v ? { kind: 'text', value: v } : null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(loadWorkspace);
  const [personId, setPersonId] = useState<PersonId>(loadPerson);
  const [periodId, setPeriodId] = useState<string>(DEFAULT_PERIOD);
  const dataRef = useRef(data);
  dataRef.current = data;
  const personRef = useRef(personId);
  personRef.current = personId;
  const timers = useRef<number[]>([]);
  const resetGeneration = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_KEY, JSON.stringify(data));
    } catch {
      /* storage full or unavailable */
    }
  }, [data]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const person = peopleById[personId];

  /** Applies a change synchronously (so the next action sees it) and re-renders. */
  const commit = useCallback((next: WorkspaceData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const makeAudit = useCallback(
    (
      d: WorkspaceData,
      action: AuditAction,
      record: AuditRecordRef,
      extra: AuditExtra = {},
    ): AuditEntry => {
      const by = extra.by ?? personRef.current;
      const seq = (d.audit.length ? d.audit[d.audit.length - 1].seq : 0) + 1;
      return {
        id: `AUD-${String(seq).padStart(5, '0')}`,
        seq,
        ts: extra.ts ?? nowIso(),
        personId: by,
        role: peopleById[by].role,
        action,
        record,
        field: extra.field,
        before: extra.before ?? null,
        after: extra.after ?? null,
        note: extra.note ?? null,
      };
    },
    [],
  );

  /** Appends audit entries one by one so each gets the next sequence number. */
  const withAudit = useCallback(
    (d: WorkspaceData, entries: AuditSpec[]) => {
      let next = d;
      for (const [action, record, extra] of entries) {
        const entry = makeAudit(next, action, record, extra);
        next = { ...next, audit: [...next.audit, entry] };
      }
      return next;
    },
    [makeAudit],
  );

  const notify = useCallback((d: WorkspaceData, n: Omit<NotificationItem, 'id' | 'ts' | 'read'>): WorkspaceData => {
    const id = `NOT-${Date.now().toString(36)}-${d.notifications.length}`;
    return { ...d, notifications: [{ ...n, id, ts: nowIso(), read: false }, ...d.notifications].slice(0, 30) };
  }, []);

  const rematch = useCallback((d: WorkspaceData, periodForRun: string, runBy: PersonId, runAt: string): WorkspaceData => {
    const invoices = d.invoices.filter((i) => i.receivedDate.startsWith(periodForRun));
    if (invoices.length === 0) return d;
    const run = computeMatching({
      invoices,
      purchaseOrders: d.purchaseOrders,
      previous: d.matching,
      periodId: periodForRun,
      runAt,
      runBy,
      tolerancePct: matchingPolicy.tolerancePct,
    });
    return {
      ...d,
      matching: { ...run, results: { ...d.matching.results, ...run.results } },
    };
  }, []);

  /** Re-applies matching after an edit without recording a formal run. */
  const refreshMatch = useCallback(
    (d: WorkspaceData, invoiceKey: string): WorkspaceData => {
      const inv = d.invoices.find((i) => i.key === invoiceKey);
      if (!inv) return d;
      const updated = rematch(d, inv.receivedDate.slice(0, 7), d.matching.runBy, d.matching.runAt);
      return { ...updated, matching: { ...updated.matching, periodId: d.matching.periodId } };
    },
    [rematch],
  );

  // ---------------------------------------------------------------------------
  // Derived data
  // ---------------------------------------------------------------------------
  const allRows = useMemo(() => {
    const months = new Set(data.invoices.map((i) => i.receivedDate.slice(0, 7)));
    return [...months].flatMap((m) => buildRows(data, m, peopleById));
  }, [data]);
  const rows = useMemo(() => allRows.filter((r) => r.invoice.receivedDate.startsWith(periodId)), [allRows, periodId]);
  const kpis = useMemo(() => computeKpis(rows), [rows]);
  const suppliersBreakdown = useMemo(() => supplierBreakdown(rows), [rows]);
  const queue = useMemo(
    () =>
      rows
        .filter((r) => r.match.flagged)
        .sort((a, b) => b.match.exposureEur - a.match.exposureEur || a.invoice.receivedDate.localeCompare(b.invoice.receivedDate)),
    [rows],
  );
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const rowByKey = useMemo(() => new Map(allRows.map((r) => [r.invoice.key, r])), [allRows]);
  const getRow = useCallback((key: string) => rowByKey.get(key), [rowByKey]);

  // ---------------------------------------------------------------------------
  // Checks
  // ---------------------------------------------------------------------------
  const can: WorkspaceContextValue['can'] = {
    editFields: () => checkEditFields(person),
    linkPo: (key) => checkLinkPo(person, data.matching.results[key]),
    addEvidence: () => checkAddEvidence(person),
    runMatching: () => checkPermission(person, 'matching.run'),
    createResolution: (key) =>
      checkCreateResolution(person, data.matching.results[key], data.resolutions.find((r) => r.invoiceKey === key)),
    aiDraft: (key) => checkAiDraft(person, data.matching.results[key], data.resolutions.find((r) => r.invoiceKey === key)),
    editResolution: (id) => {
      const r = data.resolutions.find((x) => x.id === id);
      return r ? checkEditResolution(person, r) : checkPermission(person, 'resolution.edit');
    },
    chooseAction: (action) => checkActionAllowed(person, action),
    submit: (id) => {
      const r = data.resolutions.find((x) => x.id === id);
      const inv = r && data.invoices.find((i) => i.key === r.invoiceKey);
      return r && inv ? checkSubmit(person, inv, data.matching.results[inv.key], r) : checkPermission(person, 'resolution.submit');
    },
    approve: (id) => {
      const r = data.resolutions.find((x) => x.id === id);
      const inv = r && data.invoices.find((i) => i.key === r.invoiceKey);
      return r ? checkDecision(person, r, 'approve', inv, inv ? data.matching.results[inv.key] : undefined) : checkPermission(person, 'resolution.approve');
    },
    reject: (id) => {
      const r = data.resolutions.find((x) => x.id === id);
      return r ? checkDecision(person, r, 'reject') : checkPermission(person, 'resolution.reject');
    },
    exportAudit: () => checkPermission(person, 'audit.export'),
    refreshIntegration: (id) => {
      const c = checkPermission(person, 'integration.refresh');
      if (!c.allowed) return c;
      const integ = data.integrations.find((i) => i.id === id);
      return integ?.status === 'syncing' ? { allowed: false, reasonKey: 'deny.alreadySyncing' } : c;
    },
    resetWorkspace: () => checkPermission(person, 'workspace.reset'),
  };

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const switchPerson = useCallback(
    (id: PersonId) => {
      const from = personRef.current;
      if (from === id) return;
      const d = dataRef.current;
      const next = withAudit(d, [
        ['role_switch', { type: 'session', id }, { field: 'field.person', before: { kind: 'person', personId: from }, after: { kind: 'person', personId: id }, by: id }],
      ]);
      commit(next);
      personRef.current = id;
      setPersonId(id);
      try {
        localStorage.setItem(PERSON_KEY, id);
      } catch {
        /* storage unavailable */
      }
    },
    [commit, withAudit],
  );

  const updateInvoiceFields = useCallback(
    (invoiceKey: string, patch: Partial<ExtractedValues>): ActionResult => {
      const me = peopleById[personRef.current];
      const check = checkEditFields(me);
      if (!check.allowed) return fail(check);
      const d = dataRef.current;
      const inv = d.invoices.find((i) => i.key === invoiceKey);
      if (!inv) return failKey('common.empty');
      if (patch.amount !== undefined && (!Number.isFinite(patch.amount) || patch.amount <= 0)) return failKey('deny.invalidAmount');
      const changes: [ExtractedField, unknown, unknown][] = [];
      const current = { ...inv.current };
      (Object.keys(patch) as ExtractedField[]).forEach((field) => {
        let v = patch[field] as ExtractedValues[ExtractedField];
        if (typeof v === 'string') v = v.trim();
        if (field === 'poNumber' && v === '') v = null;
        if (v === undefined || v === current[field]) return;
        changes.push([field, current[field], v]);
        (current as Record<string, unknown>)[field] = v;
      });
      if (changes.length === 0) return failKey('deny.noChanges');
      const ts = nowIso();
      let next: WorkspaceData = {
        ...d,
        invoices: d.invoices.map((i) => (i.key === invoiceKey ? { ...i, current, lastEditedBy: me.id, lastEditedAt: ts } : i)),
      };
      next = withAudit(
        next,
        changes.map(([field, before, after]) => [
          'edit',
          { type: 'invoice', id: invoiceKey, invoiceKey },
          {
            field: FIELD_KEYS[field],
            before: fieldValue(field, before as ExtractedValues[ExtractedField]),
            after: fieldValue(field, after as ExtractedValues[ExtractedField]),
            ts,
          },
        ]),
      );
      commit(refreshMatch(next, invoiceKey));
      return ok('done.fieldsSaved');
    },
    [commit, refreshMatch, withAudit],
  );

  const linkPo = useCallback(
    (invoiceKey: string, poNumber: string | null): ActionResult => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      const check = checkLinkPo(me, d.matching.results[invoiceKey]);
      if (!check.allowed) return fail(check);
      const inv = d.invoices.find((i) => i.key === invoiceKey);
      if (!inv) return failKey('common.empty');
      if (poNumber && !d.purchaseOrders.some((p) => p.poNumber === poNumber)) return failKey('deny.unknownPo');
      if ((inv.linkedPo ?? null) === (poNumber ?? null)) return failKey('deny.noChanges');
      const ts = nowIso();
      let next: WorkspaceData = {
        ...d,
        invoices: d.invoices.map((i) => (i.key === invoiceKey ? { ...i, linkedPo: poNumber, lastEditedBy: me.id, lastEditedAt: ts } : i)),
      };
      next = withAudit(next, [
        [
          'edit',
          { type: 'invoice', id: invoiceKey, invoiceKey },
          { field: 'field.linkedPo', before: inv.linkedPo ? text(inv.linkedPo) : null, after: poNumber ? text(poNumber) : null, ts },
        ],
      ]);
      commit(refreshMatch(next, invoiceKey));
      return poNumber
        ? ok('done.poLinked', { po: poNumber, invoice: inv.invoiceNumber })
        : ok('done.poUnlinked', { invoice: inv.invoiceNumber });
    },
    [commit, refreshMatch, withAudit],
  );

  const addEvidence = useCallback(
    (invoiceKey: string, input: { kind: EvidenceKind; title: string; note: string }): ActionResult => {
      const me = peopleById[personRef.current];
      const check = checkAddEvidence(me);
      if (!check.allowed) return fail(check);
      const title = input.title.trim();
      if (!title) return failKey('deny.noChanges');
      const d = dataRef.current;
      const ts = nowIso();
      const nextNum = d.evidence.reduce((m, e) => Math.max(m, Number(e.id.replace(/\D/g, '')) || 0), 1000) + 1;
      const ev: Evidence = { id: `EVD-${nextNum}`, invoiceKey, kind: input.kind, title, note: input.note.trim(), addedBy: me.id, addedAt: ts };
      let next: WorkspaceData = { ...d, evidence: [...d.evidence, ev] };
      next = withAudit(next, [
        ['create', { type: 'evidence', id: ev.id, invoiceKey }, { field: 'field.evidence', after: text(title), note: { kind: 'key', key: `evidence.kind.${input.kind}` as TranslationKey }, ts }],
      ]);
      commit(next);
      return ok('done.evidenceAdded');
    },
    [commit, withAudit],
  );

  const runMatching = useCallback((): ActionResult => {
    const me = peopleById[personRef.current];
    const check = checkPermission(me, 'matching.run');
    if (!check.allowed) return fail(check);
    const d = dataRef.current;
    const ts = nowIso();
    const before = Object.values(d.matching.results).filter((r) => r.flagged && periodKey(r.invoiceKey).startsWith(periodId)).length;
    let next = rematch(d, periodId, me.id, ts);
    next = { ...next, matching: { ...next.matching, periodId, runAt: ts, runBy: me.id } };
    const after = Object.values(next.matching.results).filter((r) => r.flagged && periodKey(r.invoiceKey).startsWith(periodId)).length;
    next = withAudit(next, [
      [
        'run_matching',
        { type: 'matching', id: periodId, label: periodId },
        { field: 'field.exceptions', before: { kind: 'number', value: before }, after: { kind: 'number', value: after }, ts },
      ],
    ]);
    next = notify(next, { key: 'notif.matching', params: { count: after }, href: '/reviews' });
    commit(next);
    return ok('done.matchingRun', { count: after });
  }, [commit, notify, periodId, rematch, withAudit]);

  const saveResolution = useCallback(
    (invoiceKey: string, input: ResolutionInput): ActionResult & { resolutionId?: string } => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      const match = d.matching.results[invoiceKey];
      const existing = d.resolutions.find((r) => r.invoiceKey === invoiceKey);
      const check = checkCreateResolution(me, match, existing);
      if (!check.allowed) return fail(check);
      const actionCheck = checkActionAllowed(me, input.action);
      if (!actionCheck.allowed) return fail(actionCheck);
      const ts = nowIso();
      const explanation = input.explanation.trim();
      const releaseJustification = input.action === 'release' ? input.releaseJustification.trim() : '';

      if (!existing) {
        const nextNum = d.resolutions.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, '')) || 0), 1000) + 1;
        const res: Resolution = {
          id: `RES-${nextNum}`,
          invoiceKey,
          action: input.action,
          explanation,
          releaseJustification,
          status: 'draft',
          aiAssisted: input.aiAssisted,
          createdBy: me.id,
          createdAt: ts,
          lastEditedBy: me.id,
          lastEditedAt: ts,
          submittedBy: null,
          submittedAt: null,
          decidedBy: null,
          decidedAt: null,
          decisionComment: '',
          rejectionReason: '',
        };
        let next: WorkspaceData = { ...d, resolutions: [...d.resolutions, res] };
        const ref: AuditRecordRef = { type: 'resolution', id: res.id, invoiceKey };
        next = withAudit(next, [
          ['create', ref, { field: 'field.status', before: null, after: { kind: 'key', key: 'status.draft' }, ts }],
          ['create', ref, { field: 'field.action', before: null, after: { kind: 'key', key: `action.${res.action}` as TranslationKey }, ts }],
          ['create', ref, { field: 'field.explanation', before: null, after: text(explanation), ts }],
          ...(releaseJustification
            ? ([['create', ref, { field: 'field.releaseJustification', before: null, after: text(releaseJustification), ts }]] as AuditSpec[])
            : []),
        ]);
        commit(next);
        return { ok: true, messageKey: 'done.resolutionSaved', resolutionId: res.id };
      }

      const entries: AuditSpec[] = [];
      const ref: AuditRecordRef = { type: 'resolution', id: existing.id, invoiceKey };
      if (existing.action !== input.action)
        entries.push(['edit', ref, { field: 'field.action', before: { kind: 'key', key: `action.${existing.action}` as TranslationKey }, after: { kind: 'key', key: `action.${input.action}` as TranslationKey }, ts }]);
      if (existing.explanation !== explanation)
        entries.push(['edit', ref, { field: 'field.explanation', before: text(existing.explanation), after: text(explanation), ts }]);
      if (existing.releaseJustification !== releaseJustification)
        entries.push(['edit', ref, { field: 'field.releaseJustification', before: text(existing.releaseJustification), after: text(releaseJustification), ts }]);
      if (entries.length === 0) return failKey('deny.noChanges');
      const reopened = existing.status === 'rejected';
      if (reopened)
        entries.push(['edit', ref, { field: 'field.status', before: { kind: 'key', key: 'status.rejected' }, after: { kind: 'key', key: 'status.draft' }, ts }]);
      const updated: Resolution = {
        ...existing,
        action: input.action,
        explanation,
        releaseJustification,
        aiAssisted: existing.aiAssisted || input.aiAssisted,
        status: 'draft',
        lastEditedBy: me.id,
        lastEditedAt: ts,
        ...(reopened ? { decidedBy: null, decidedAt: null } : {}),
      };
      let next: WorkspaceData = { ...d, resolutions: d.resolutions.map((r) => (r.id === existing.id ? updated : r)) };
      next = withAudit(next, entries);
      commit(next);
      return { ok: true, messageKey: 'done.resolutionSaved', resolutionId: existing.id };
    },
    [commit, withAudit],
  );

  const recordAiDraft = useCallback(
    (invoiceKey: string, action: ResolutionAction, model: string) => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      if (!checkAiDraft(me, d.matching.results[invoiceKey], d.resolutions.find((r) => r.invoiceKey === invoiceKey)).allowed) return;
      const ts = nowIso();
      let next: WorkspaceData = {
        ...d,
        integrations: d.integrations.map((i) => (i.id === 'replit_ai' ? { ...i, lastSync: ts, recordsSynced: i.recordsSynced + 1 } : i)),
      };
      next = withAudit(next, [
        [
          'ai_draft',
          { type: 'invoice', id: invoiceKey, invoiceKey },
          { field: 'field.action', after: { kind: 'key', key: `action.${action}` as TranslationKey }, note: text(model), ts },
        ],
      ]);
      commit(next);
    },
    [commit, withAudit],
  );

  const submitResolution = useCallback(
    (resolutionId: string): ActionResult => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      const res = d.resolutions.find((r) => r.id === resolutionId);
      if (!res) return failKey('common.empty');
      const inv = d.invoices.find((i) => i.key === res.invoiceKey)!;
      const check = checkSubmit(me, inv, d.matching.results[inv.key], res);
      if (!check.allowed) return fail(check);
      const ts = nowIso();
      let next: WorkspaceData = {
        ...d,
        resolutions: d.resolutions.map((r) => (r.id === resolutionId ? { ...r, status: 'submitted', submittedBy: me.id, submittedAt: ts, rejectionReason: '' } : r)),
      };
      next = withAudit(next, [
        ['submit', { type: 'resolution', id: res.id, invoiceKey: res.invoiceKey }, { field: 'field.status', before: { kind: 'key', key: `status.${res.status}` as TranslationKey }, after: { kind: 'key', key: 'status.submitted' }, ts }],
      ]);
      next = notify(next, { key: 'notif.submitted', params: { person: me.id, invoiceKey: res.invoiceKey }, href: `/reviews?invoice=${encodeURIComponent(res.invoiceKey)}` });
      commit(next);
      return ok('done.resolutionSubmitted');
    },
    [commit, notify, withAudit],
  );

  const approveResolution = useCallback(
    (resolutionId: string, comment: string): ActionResult => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      const res = d.resolutions.find((r) => r.id === resolutionId);
      if (!res) return failKey('common.empty');
      const inv = d.invoices.find((i) => i.key === res.invoiceKey)!;
      const check = checkDecision(me, res, 'approve', inv, d.matching.results[inv.key]);
      if (!check.allowed) return fail(check);
      const ts = nowIso();
      const decisionComment = comment.trim();
      let next: WorkspaceData = {
        ...d,
        resolutions: d.resolutions.map((r) => (r.id === resolutionId ? { ...r, status: 'approved', decidedBy: me.id, decidedAt: ts, decisionComment } : r)),
      };
      const match = d.matching.results[inv.key];
      const paymentBefore: TranslationKey = 'payment.held';
      const paymentAfter: TranslationKey =
        res.action === 'release' || res.action === 'confirm_po'
          ? 'payment.cleared_by_approval'
          : res.action === 'request_correction'
            ? 'payment.awaiting_correction'
            : 'payment.held';
      const ref: AuditRecordRef = { type: 'resolution', id: res.id, invoiceKey: res.invoiceKey };
      next = withAudit(next, [
        ['approve', ref, { field: 'field.status', before: { kind: 'key', key: 'status.submitted' }, after: { kind: 'key', key: 'status.approved' }, note: text(decisionComment), ts }],
        ...(match?.flagged
          ? ([['approve', { type: 'invoice', id: inv.key, invoiceKey: inv.key }, { field: 'field.paymentDecision', before: { kind: 'key', key: paymentBefore }, after: { kind: 'key', key: paymentAfter }, ts }]] as AuditSpec[])
          : []),
      ]);
      next = notify(next, { key: 'notif.approved', params: { person: me.id, invoiceKey: res.invoiceKey }, href: `/reviews?invoice=${encodeURIComponent(res.invoiceKey)}` });
      commit(next);
      return ok('done.resolutionApproved');
    },
    [commit, notify, withAudit],
  );

  const rejectResolution = useCallback(
    (resolutionId: string, reason: string): ActionResult => {
      const me = peopleById[personRef.current];
      const d = dataRef.current;
      const res = d.resolutions.find((r) => r.id === resolutionId);
      if (!res) return failKey('common.empty');
      const check = checkDecision(me, res, 'reject');
      if (!check.allowed) return fail(check);
      const rejectionReason = reason.trim();
      if (!rejectionReason) return failKey('deny.rejectReasonRequired');
      const ts = nowIso();
      let next: WorkspaceData = {
        ...d,
        resolutions: d.resolutions.map((r) => (r.id === resolutionId ? { ...r, status: 'rejected', decidedBy: me.id, decidedAt: ts, rejectionReason } : r)),
      };
      next = withAudit(next, [
        ['reject', { type: 'resolution', id: res.id, invoiceKey: res.invoiceKey }, { field: 'field.status', before: { kind: 'key', key: 'status.submitted' }, after: { kind: 'key', key: 'status.rejected' }, note: text(rejectionReason), ts }],
      ]);
      next = notify(next, { key: 'notif.rejected', params: { person: me.id, invoiceKey: res.invoiceKey }, href: `/inbox?invoice=${encodeURIComponent(res.invoiceKey)}` });
      commit(next);
      return ok('done.resolutionRejected');
    },
    [commit, notify, withAudit],
  );

  const refreshIntegration = useCallback(
    (id: IntegrationId): ActionResult => {
      const me = peopleById[personRef.current];
      const check = checkPermission(me, 'integration.refresh');
      if (!check.allowed) return fail(check);
      const d = dataRef.current;
      const integ = d.integrations.find((i) => i.id === id);
      if (!integ) return failKey('common.empty');
      if (integ.status === 'syncing') return failKey('deny.alreadySyncing');
      commit({ ...d, integrations: d.integrations.map((i) => (i.id === id ? { ...i, status: 'syncing' } : i)) });
      const generation = resetGeneration.current;
      const timer = window.setTimeout(() => {
        if (generation !== resetGeneration.current) return;
        const cur = dataRef.current;
        const target = cur.integrations.find((i) => i.id === id);
        if (!target) return;
        const ts = nowIso();
        const recordsSynced =
          id === 'xero'
            ? cur.invoices.length + cur.purchaseOrders.length
            : id === 'gmail'
              ? cur.emails.length
              : id === 'm365'
                ? cur.invoices.length
                : target.recordsSynced;
        let next: WorkspaceData = {
          ...cur,
          integrations: cur.integrations.map((i) => (i.id === id ? { ...i, status: i.baseStatus, lastSync: ts, recordsSynced } : i)),
        };
        next = withAudit(next, [
          [
            'integration_refresh',
            { type: 'integration', id, label: target.name },
            { field: 'field.lastSync', before: { kind: 'datetime', value: target.lastSync }, after: { kind: 'datetime', value: ts }, ts, by: me.id },
          ],
        ]);
        commit(next);
      }, REFRESH_MS);
      timers.current.push(timer);
      return ok();
    },
    [commit, withAudit],
  );

  const exportAudit = useCallback(
    (entries: AuditEntry[], lang: Language): ActionResult => {
      const me = peopleById[personRef.current];
      const check = checkPermission(me, 'audit.export');
      if (!check.allowed) return fail(check);
      const csv = auditToCsv(entries, lang);
      const stamp = nowIso().replace(/[-:]/g, '').replace('T', '-').slice(0, 13);
      downloadText(`audit-trail-${stamp}.csv`, csv);
      const d = dataRef.current;
      const next = withAudit(d, [['export', { type: 'audit', id: 'audit-trail' }, { field: 'field.entries', after: { kind: 'number', value: entries.length } }]]);
      commit(next);
      return ok('done.auditExported', { count: entries.length });
    },
    [commit, withAudit],
  );

  const resetWorkspace = useCallback((): ActionResult => {
    const me = peopleById[personRef.current];
    const check = checkPermission(me, 'workspace.reset');
    if (!check.allowed) return fail(check);
    resetGeneration.current += 1;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const seed = buildSeedWorkspace();
    const next = withAudit(seed, [['reset', { type: 'workspace', id: 'workspace' }, { note: { kind: 'key', key: 'header.resetDone' } }]]);
    commit(next);
    setPeriodId(DEFAULT_PERIOD);
    return ok('header.resetDone');
  }, [commit, withAudit]);

  const markNotificationRead = useCallback(
    (id: string) => {
      const d = dataRef.current;
      commit({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
    },
    [commit],
  );
  const markAllNotificationsRead = useCallback(() => {
    const d = dataRef.current;
    commit({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) });
  }, [commit]);

  const value: WorkspaceContextValue = {
    data,
    person,
    people,
    peopleById,
    periodId,
    setPeriodId,
    periods,
    tolerancePct: matchingPolicy.tolerancePct,
    rows,
    allRows,
    kpis,
    suppliers: suppliersBreakdown,
    queue,
    unreadCount,
    getRow,
    can,
    switchPerson,
    updateInvoiceFields,
    linkPo,
    addEvidence,
    runMatching,
    saveResolution,
    recordAiDraft,
    submitResolution,
    approveResolution,
    rejectResolution,
    refreshIntegration,
    exportAudit,
    resetWorkspace,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

function periodKey(invoiceKey: string): string {
  return invoiceKey.split('|')[1] ?? '';
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside <WorkspaceProvider>');
  return ctx;
}
