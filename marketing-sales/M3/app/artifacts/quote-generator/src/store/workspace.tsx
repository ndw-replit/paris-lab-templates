import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import {
  DEFAULT_PERSON,
  customerById,
  personById,
  seedAudit,
  seedIntegrations,
  seedNotifications,
  seedQuotes,
} from '@/data/seed';
import type {
  AuditAction,
  AuditChange,
  AuditEntry,
  Integration,
  IntegrationId,
  Person,
  PersonId,
  Quote,
  QuoteLine,
  Version,
} from '@/data/types';
import { computeTotals, priceItem } from '@/lib/pricing';
import { latestVersion } from '@/lib/workflow';

const LS_KEY = 'kestrel.qpg.workspace.v1';

export interface WorkspaceState {
  quotes: Quote[];
  audit: AuditEntry[];
  integrations: Integration[];
  currentPersonId: PersonId;
  readNotifications: string[];
}

function seedState(): WorkspaceState {
  return {
    quotes: structuredClone(seedQuotes),
    audit: structuredClone(seedAudit),
    integrations: structuredClone(seedIntegrations),
    currentPersonId: DEFAULT_PERSON,
    readNotifications: [],
  };
}

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw) as WorkspaceState;
      if (Array.isArray(s.quotes) && Array.isArray(s.audit)) return s;
    }
  } catch {
    /* ignore */
  }
  return seedState();
}

const pad = (n: number) => String(n).padStart(2, '0');
/** appToday + the real current time of day. */
export function nowStamp(): string {
  const d = new Date();
  return `${brand.appToday}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function recordLabel(q: Quote, v: number): string {
  return `${q.id} v${v} · ${customerById(q.customerId)?.name ?? ''}`;
}

const qtyString = (lines: QuoteLine[]) =>
  lines.map((l) => `${priceItem(l.priceItemId).id} × ${l.quantity}`).join('; ');

export interface SaveInput {
  quoteId?: string;
  customerId: string;
  requestId: string | null;
  lines: QuoteLine[];
  termYears: number;
  discountPercent: number;
  makerNotes: string;
  scopeSummary: string;
  discountRationale: string;
  ai: { model: string; generatedAt: string } | null;
}

interface WorkspaceApi {
  state: WorkspaceState;
  me: Person;
  switchPerson: (id: PersonId) => void;
  saveVersion: (input: SaveInput) => { quoteId: string; version: number; record: string; net: number };
  submit: (quoteId: string) => string;
  authoriseDirector: (quoteId: string) => string;
  approve: (quoteId: string, cfoAuthorised: boolean) => string;
  reject: (quoteId: string, reason: string) => string;
  duplicate: (quoteId: string) => { quoteId: string; record: string };
  newVersion: (quoteId: string) => string;
  refreshIntegration: (id: IntegrationId) => Integration;
  setIntegrationSyncing: (id: IntegrationId) => void;
  logExport: (n: number) => void;
  logLanguage: (from: string, to: string) => void;
  markNotificationsRead: (ids: string[]) => void;
  reset: () => void;
}

const Ctx = createContext<WorkspaceApi | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(load);
  const ref = useRef(state);

  const commit = useCallback((next: WorkspaceState) => {
    ref.current = next;
    setState(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const entry = (s: WorkspaceState, action: AuditAction, record: string, changes: AuditChange[] = [], personId?: PersonId): AuditEntry => {
    const pid = personId ?? s.currentPersonId;
    return {
      id: `a-${String(s.audit.length + 1).padStart(4, '0')}-${Date.now().toString(36)}`,
      at: nowStamp(),
      personId: pid,
      role: personById(pid).role,
      action,
      record,
      changes,
    };
  };

  const updateQuote = (s: WorkspaceState, quoteId: string, fn: (q: Quote) => Quote): WorkspaceState => ({
    ...s,
    quotes: s.quotes.map((q) => (q.id === quoteId ? fn(q) : q)),
  });

  const findQuote = (quoteId: string): Quote => {
    const q = ref.current.quotes.find((x) => x.id === quoteId);
    if (!q) throw new Error(`Quote ${quoteId} not found`);
    return q;
  };

  const nextNumber = (s: WorkspaceState) => {
    const max = s.quotes.reduce((m, q) => Math.max(m, Number(q.id.split('-')[2]) || 0), 0);
    return `Q-2026-${String(max + 1).padStart(4, '0')}`;
  };

  const api = useMemo<WorkspaceApi>(() => {
    const me = personById(state.currentPersonId);
    return {
      state,
      me,
      switchPerson: (id) => {
        const s = ref.current;
        if (s.currentPersonId === id) return;
        const before = personById(s.currentPersonId);
        const after = personById(id);
        const e = entry(s, 'roleSwitch', `${before.name} → ${after.name}`, [
          { field: 'person', before: before.name, after: after.name },
          { field: 'role', before: before.role, after: after.role },
        ], id);
        commit({ ...s, currentPersonId: id, audit: [...s.audit, e] });
      },
      saveVersion: (input) => {
        const s = ref.current;
        const now = nowStamp();
        const pid = s.currentPersonId;
        const totals = computeTotals(input.lines, input.discountPercent, input.termYears);
        const fields = {
          lines: input.lines,
          termYears: input.termYears,
          discountPercent: input.discountPercent,
          makerNotes: input.makerNotes,
          scopeSummary: input.scopeSummary,
          discountRationale: input.discountRationale,
        };
        if (!input.quoteId) {
          const id = nextNumber(s);
          const v: Version = {
            version: 1,
            status: 'draft',
            ...fields,
            createdBy: pid,
            createdAt: now,
            lastEditedBy: pid,
            lastEditedAt: now,
            ai: input.ai ?? undefined,
          };
          const q: Quote = { id, customerId: input.customerId, requestId: input.requestId, ownerId: pid, createdAt: now, versions: [v] };
          const record = recordLabel(q, 1);
          const audit = [
            ...s.audit,
            entry(s, 'create', record, [
              { field: 'status', before: null, after: 'draft' },
              { field: 'discount', before: null, after: input.discountPercent },
              { field: 'term', before: null, after: input.termYears },
              { field: 'quantities', before: null, after: qtyString(input.lines) },
              { field: 'annualNet', before: null, after: Math.round(totals.annualNet) },
            ]),
          ];
          if (input.ai) audit.push(entry({ ...s, audit }, 'aiDraft', record, [{ field: 'model', after: input.ai.model }]));
          commit({ ...s, quotes: [...s.quotes, q], audit });
          return { quoteId: id, version: 1, record, net: totals.annualNet };
        }
        const q = findQuote(input.quoteId);
        const v = latestVersion(q);
        const beforeTotals = computeTotals(v.lines, v.discountPercent, v.termYears);
        const changes: AuditChange[] = [];
        if (v.status !== 'draft') changes.push({ field: 'status', before: v.status, after: 'draft' });
        if (q.customerId !== input.customerId)
          changes.push({ field: 'customer', before: customerById(q.customerId)?.name ?? '', after: customerById(input.customerId)?.name ?? '' });
        if (v.discountPercent !== input.discountPercent) changes.push({ field: 'discount', before: v.discountPercent, after: input.discountPercent });
        if (v.termYears !== input.termYears) changes.push({ field: 'term', before: v.termYears, after: input.termYears });
        const qb = qtyString(v.lines);
        const qa = qtyString(input.lines);
        if (qb !== qa) changes.push({ field: 'quantities', before: qb, after: qa });
        if (Math.round(beforeTotals.annualNet) !== Math.round(totals.annualNet))
          changes.push({ field: 'annualNet', before: Math.round(beforeTotals.annualNet), after: Math.round(totals.annualNet) });
        const textChanged =
          v.makerNotes !== input.makerNotes || v.scopeSummary !== input.scopeSummary || v.discountRationale !== input.discountRationale;
        const anyChange = changes.length > 0 || textChanged || q.requestId !== input.requestId;
        const clearsAuth = !!v.directorAuth && anyChange;
        if (clearsAuth) changes.push({ field: 'directorAuth', before: 'recorded', after: 'none' });
        const nv: Version = {
          ...v,
          ...fields,
          status: 'draft',
          lastEditedBy: pid,
          lastEditedAt: now,
          directorAuth: clearsAuth ? undefined : v.directorAuth,
          decision: v.status === 'rejected' ? undefined : v.decision,
          previousRejection:
            v.status === 'rejected' && v.decision
              ? { by: v.decision.by, at: v.decision.at, reason: v.decision.reason ?? '' }
              : v.previousRejection,
          ai: input.ai ?? v.ai,
        };
        const nq: Quote = { ...q, customerId: input.customerId, requestId: input.requestId, versions: [...q.versions.slice(0, -1), nv] };
        const record = recordLabel(nq, v.version);
        const audit = [...s.audit, entry(s, 'edit', record, changes)];
        if (input.ai && input.ai.generatedAt !== v.ai?.generatedAt)
          audit.push(entry({ ...s, audit }, 'aiDraft', record, [{ field: 'model', after: input.ai.model }]));
        commit({ ...s, quotes: s.quotes.map((x) => (x.id === q.id ? nq : x)), audit });
        return { quoteId: q.id, version: v.version, record, net: totals.annualNet };
      },
      submit: (quoteId) => {
        const s = ref.current;
        const q = findQuote(quoteId);
        const v = latestVersion(q);
        const record = recordLabel(q, v.version);
        const at = nowStamp();
        const next = updateQuote(s, quoteId, (x) => ({
          ...x,
          versions: x.versions.map((vv) => (vv.version === v.version ? { ...vv, status: 'submitted', submitted: { by: s.currentPersonId, at } } : vv)),
        }));
        commit({ ...next, audit: [...s.audit, entry(s, 'submit', record, [{ field: 'status', before: 'draft', after: 'submitted' }])] });
        return record;
      },
      authoriseDirector: (quoteId) => {
        const s = ref.current;
        const q = findQuote(quoteId);
        const v = latestVersion(q);
        const record = recordLabel(q, v.version);
        const at = nowStamp();
        const next = updateQuote(s, quoteId, (x) => ({
          ...x,
          versions: x.versions.map((vv) => (vv.version === v.version ? { ...vv, directorAuth: { by: s.currentPersonId, at } } : vv)),
        }));
        commit({
          ...next,
          audit: [
            ...s.audit,
            entry(s, 'directorAuth', record, [
              { field: 'directorAuth', before: 'none', after: 'recorded' },
              { field: 'discount', after: v.discountPercent },
            ]),
          ],
        });
        return record;
      },
      approve: (quoteId, cfoAuthorised) => {
        const s = ref.current;
        const q = findQuote(quoteId);
        const v = latestVersion(q);
        const record = recordLabel(q, v.version);
        const at = nowStamp();
        const pid = s.currentPersonId;
        const next = updateQuote(s, quoteId, (x) => ({
          ...x,
          versions: x.versions.map((vv) =>
            vv.version === v.version
              ? {
                  ...vv,
                  status: 'approved',
                  cfoDiscountAuth: cfoAuthorised ? { by: pid, at, percent: v.discountPercent } : vv.cfoDiscountAuth,
                  decision: { by: pid, at, outcome: 'approved' },
                }
              : vv,
          ),
        }));
        const audit = [...s.audit];
        if (cfoAuthorised)
          audit.push(
            entry({ ...s, audit }, 'cfoDiscountAuth', record, [
              { field: 'cfoDiscountAuth', before: 'none', after: 'recorded' },
              { field: 'discount', after: v.discountPercent },
            ]),
          );
        audit.push(entry({ ...s, audit }, 'approve', record, [{ field: 'status', before: 'submitted', after: 'approved' }]));
        commit({ ...next, audit });
        return record;
      },
      reject: (quoteId, reason) => {
        const s = ref.current;
        const q = findQuote(quoteId);
        const v = latestVersion(q);
        const record = recordLabel(q, v.version);
        const at = nowStamp();
        const next = updateQuote(s, quoteId, (x) => ({
          ...x,
          versions: x.versions.map((vv) =>
            vv.version === v.version ? { ...vv, status: 'rejected', decision: { by: s.currentPersonId, at, outcome: 'rejected', reason } } : vv,
          ),
        }));
        commit({
          ...next,
          audit: [
            ...s.audit,
            entry(s, 'reject', record, [
              { field: 'status', before: 'submitted', after: 'rejected' },
              { field: 'reason', after: reason },
            ]),
          ],
        });
        return record;
      },
      duplicate: (quoteId) => {
        const s = ref.current;
        const src = findQuote(quoteId);
        const sv = latestVersion(src);
        const id = nextNumber(s);
        const now = nowStamp();
        const pid = s.currentPersonId;
        const v: Version = {
          version: 1,
          status: 'draft',
          lines: structuredClone(sv.lines),
          termYears: sv.termYears,
          discountPercent: sv.discountPercent,
          makerNotes: sv.makerNotes,
          scopeSummary: sv.scopeSummary,
          discountRationale: sv.discountRationale,
          createdBy: pid,
          createdAt: now,
          lastEditedBy: pid,
          lastEditedAt: now,
        };
        const q: Quote = { id, customerId: src.customerId, requestId: src.requestId, ownerId: pid, createdAt: now, versions: [v] };
        const record = recordLabel(q, 1);
        const net = computeTotals(v.lines, v.discountPercent, v.termYears).annualNet;
        commit({
          ...s,
          quotes: [...s.quotes, q],
          audit: [
            ...s.audit,
            entry(s, 'duplicate', record, [
              { field: 'source', before: recordLabel(src, sv.version), after: id },
              { field: 'status', before: null, after: 'draft' },
              { field: 'discount', after: v.discountPercent },
              { field: 'annualNet', after: Math.round(net) },
            ]),
          ],
        });
        return { quoteId: id, record };
      },
      newVersion: (quoteId) => {
        const s = ref.current;
        const q = findQuote(quoteId);
        const sv = latestVersion(q);
        const now = nowStamp();
        const pid = s.currentPersonId;
        const v: Version = {
          version: sv.version + 1,
          status: 'draft',
          lines: structuredClone(sv.lines),
          termYears: sv.termYears,
          discountPercent: sv.discountPercent,
          makerNotes: sv.makerNotes,
          scopeSummary: sv.scopeSummary,
          discountRationale: sv.discountRationale,
          createdBy: pid,
          createdAt: now,
          lastEditedBy: pid,
          lastEditedAt: now,
        };
        const next = updateQuote(s, quoteId, (x) => ({ ...x, versions: [...x.versions, v] }));
        const record = recordLabel(q, v.version);
        commit({
          ...next,
          audit: [
            ...s.audit,
            entry(s, 'newVersion', record, [
              { field: 'status', before: sv.status, after: 'draft' },
              { field: 'discount', before: sv.discountPercent, after: v.discountPercent },
            ]),
          ],
        });
        return record;
      },
      setIntegrationSyncing: (id) => {
        const s = ref.current;
        commit({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i } : i)) });
      },
      refreshIntegration: (id) => {
        const s = ref.current;
        const before = s.integrations.find((i) => i.id === id)!;
        const after: Integration = { ...before, status: 'connected', lastSync: nowStamp() };
        commit({
          ...s,
          integrations: s.integrations.map((i) => (i.id === id ? after : i)),
          audit: [
            ...s.audit,
            entry(s, 'integrationRefresh', before.name, [
              { field: 'integrationStatus', before: before.status, after: 'connected' },
              { field: 'entries', after: after.records },
            ]),
          ],
        });
        return after;
      },
      logExport: (n) => {
        const s = ref.current;
        commit({ ...s, audit: [...s.audit, entry(s, 'exportAudit', 'Audit trail', [{ field: 'entries', after: n }])] });
      },
      logLanguage: (from, to) => {
        const s = ref.current;
        commit({ ...s, audit: [...s.audit, entry(s, 'languageChange', 'UI', [{ field: 'language', before: from, after: to }])] });
      },
      markNotificationsRead: (ids) => {
        const s = ref.current;
        commit({ ...s, readNotifications: Array.from(new Set([...s.readNotifications, ...ids])) });
      },
      reset: () => {
        const pid = ref.current.currentPersonId;
        const fresh = { ...seedState(), currentPersonId: pid };
        commit({ ...fresh, audit: [...fresh.audit, entry(fresh, 'reset', 'Workspace', [])] });
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, commit]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useWorkspace(): WorkspaceApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('useWorkspace outside provider');
  return c;
}

export const notifications = seedNotifications;
