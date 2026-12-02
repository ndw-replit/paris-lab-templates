import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand } from '@/config/brand';
import { createSeed, DEFAULT_PERSON_ID, PEOPLE, SEED_VERSION } from '@/data/seed';
import { can, type Permission } from '@/lib/permissions';
import { decisionBlock, isEditable, nowTs, windowCode } from '@/lib/workflow';
import type {
  AuditAction,
  AuditEntry,
  Change,
  HandoffReason,
  MonthKey,
  Person,
  RecordType,
  Topic,
  VisitWindow,
  WorkspaceState,
} from './types';

const STATE_KEY = `${brand.shortName.toLowerCase()}-ssp-workspace-v${SEED_VERSION}`;
const PERSON_KEY = `${brand.shortName.toLowerCase()}-ssp-person`;

function load(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as WorkspaceState;
      if (s.version === SEED_VERSION) return s;
    }
  } catch {
    /* fall through to seed */
  }
  return createSeed();
}

let seq = 0;
const newId = () => `a-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const nextRef = (prefix: string, refs: string[], pad: number) => {
  const max = refs.reduce((m, r) => Math.max(m, parseInt(r.replace(/\D/g, ''), 10) || 0), 0);
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
};

interface AuditInput {
  action: AuditAction;
  recordType: RecordType;
  recordRef: string;
  changes?: Change[];
}

export interface Store {
  state: WorkspaceState;
  person: Person;
  can: (p: Permission) => boolean;
  switchPerson: (id: string) => void;
  resetWorkspace: () => void;
  createArticle: (question: string, topic: Topic) => string | null;
  updateArticle: (ref: string, patch: { question: string; body: string }) => boolean;
  applyAiDraft: (ref: string, body: string, model: string) => boolean;
  submitArticle: (ref: string) => boolean;
  createChangeRequest: (bookingRef: string, w: VisitWindow, note: string) => string | null;
  updateChangeRequest: (ref: string, w: VisitWindow, note: string) => boolean;
  submitChangeRequest: (ref: string) => boolean;
  decide: (kind: 'article' | 'change_request', ref: string, decision: 'approve' | 'reject', reason?: string) => boolean;
  sendHandoff: (reason: HandoffReason, reference: string, message: string) => string | null;
  logDownload: (invoiceRef: string, filename: string) => boolean;
  refreshIntegration: (id: string) => boolean;
  saveScenario: (s: { name: string; month: MonthKey; adoption: number; callsFreed: number; hoursFreed: number }) => string | null;
  logExport: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(load);
  const [personId, setPersonId] = useState<string>(() => {
    const s = localStorage.getItem(PERSON_KEY);
    return PEOPLE.some((p) => p.id === s) ? (s as string) : DEFAULT_PERSON_ID;
  });
  const person = PEOPLE.find((p) => p.id === personId) ?? PEOPLE[0];
  const stateRef = useRef(state);
  stateRef.current = state;
  const personRef = useRef(person);
  personRef.current = person;

  useEffect(() => {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  }, [state]);

  /** The only way to change state: every mutation carries its audit entry. */
  const commit = useCallback(
    (mutate: (s: WorkspaceState) => WorkspaceState, audit: AuditInput, actor: Person = personRef.current) => {
      const entry: AuditEntry = {
        id: newId(),
        ts: nowTs(),
        person: actor.name,
        role: actor.role,
        action: audit.action,
        recordType: audit.recordType,
        recordRef: audit.recordRef,
        changes: audit.changes ?? [],
      };
      const next = mutate(stateRef.current);
      const withAudit = { ...next, audit: [entry, ...next.audit] };
      stateRef.current = withAudit;
      setState(withAudit);
    },
    [],
  );

  const allowed = useCallback((p: Permission) => can(personRef.current.role, p), []);

  const store = useMemo<Store>(() => {
    const me = () => personRef.current;
    return {
      state,
      person,
      can: (p) => can(person.role, p),
      switchPerson: (id) => {
        const prev = me();
        const next = PEOPLE.find((p) => p.id === id);
        if (!next || next.id === prev.id) return;
        localStorage.setItem(PERSON_KEY, id);
        setPersonId(id);
        personRef.current = next;
        commit((s) => s, {
          action: 'role_switch',
          recordType: 'person',
          recordRef: next.name,
          changes: [
            { field: 'person', before: prev.name, after: next.name },
            { field: 'role', before: prev.role, after: next.role },
          ],
        }, next);
      },
      resetWorkspace: () => {
        if (!allowed('reset_workspace')) return;
        commit(() => createSeed(), { action: 'reset', recordType: 'workspace', recordRef: brand.shortName });
      },
      createArticle: (question, topic) => {
        if (!allowed('manage_articles')) return null;
        const s = stateRef.current;
        const ref = nextRef('HC-', s.articles.map((a) => a.ref), 2);
        const ts = nowTs();
        commit(
          (st) => ({
            ...st,
            articles: [
              ...st.articles,
              { ref, question, topic, author: me().name, status: 'draft', reviewDate: ts.slice(0, 10), body: '', createdBy: me().name, lastEditedBy: me().name, createdAt: ts },
            ],
          }),
          { action: 'create', recordType: 'article', recordRef: ref, changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'question', before: null, after: question }, { field: 'topic', before: null, after: topic }] },
        );
        return ref;
      },
      updateArticle: (ref, patch) => {
        const a = stateRef.current.articles.find((x) => x.ref === ref);
        if (!a || !allowed('manage_articles') || !isEditable(a.status)) return false;
        const changes: Change[] = [];
        if (a.question !== patch.question) changes.push({ field: 'question', before: a.question, after: patch.question });
        if (a.body !== patch.body) changes.push({ field: 'body', before: a.body || null, after: patch.body || null });
        if (a.status === 'rejected') changes.push({ field: 'status', before: 'rejected', after: 'draft' });
        commit(
          (st) => ({
            ...st,
            articles: st.articles.map((x) => (x.ref === ref ? { ...x, ...patch, status: 'draft', lastEditedBy: me().name, rejectReason: undefined, decidedAt: undefined, decidedBy: undefined } : x)),
          }),
          { action: 'edit', recordType: 'article', recordRef: ref, changes },
        );
        return true;
      },
      applyAiDraft: (ref, body, model) => {
        const a = stateRef.current.articles.find((x) => x.ref === ref);
        if (!a || !allowed('manage_articles') || !isEditable(a.status)) return false;
        const changes: Change[] = [
          { field: 'body', before: a.body || null, after: body },
          { field: 'model', before: null, after: model },
        ];
        if (a.status === 'rejected') changes.push({ field: 'status', before: 'rejected', after: 'draft' });
        commit(
          (st) => ({
            ...st,
            articles: st.articles.map((x) => (x.ref === ref ? { ...x, body, status: 'draft', lastEditedBy: me().name, rejectReason: undefined, decidedAt: undefined, decidedBy: undefined } : x)),
            integrations: st.integrations.map((i) => (i.id === 'replit_ai' ? { ...i, records: i.records + 1, lastSync: nowTs() } : i)),
          }),
          { action: 'ai_draft', recordType: 'article', recordRef: ref, changes },
        );
        return true;
      },
      submitArticle: (ref) => {
        const a = stateRef.current.articles.find((x) => x.ref === ref);
        if (!a || !allowed('manage_articles') || a.status !== 'draft' || !a.body.trim()) return false;
        commit(
          (st) => ({ ...st, articles: st.articles.map((x) => (x.ref === ref ? { ...x, status: 'submitted', submittedAt: nowTs() } : x)) }),
          { action: 'submit', recordType: 'article', recordRef: ref, changes: [{ field: 'status', before: 'draft', after: 'submitted' }] },
        );
        return true;
      },
      createChangeRequest: (bookingRef, w, note) => {
        const s = stateRef.current;
        const b = s.bookings.find((x) => x.ref === bookingRef);
        if (!b || !allowed('manage_change_requests')) return null;
        const ref = nextRef('VCR-', s.changeRequests.map((c) => c.ref), 4);
        const ts = nowTs();
        commit(
          (st) => ({
            ...st,
            changeRequests: [
              { ref, bookingRef, currentWindow: b.window, requestedWindow: w, note, status: 'draft', createdBy: me().name, lastEditedBy: me().name, createdAt: ts },
              ...st.changeRequests,
            ],
          }),
          { action: 'create', recordType: 'change_request', recordRef: ref, changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'requested_window', before: windowCode(b.window), after: windowCode(w) }, ...(note ? [{ field: 'note', before: null, after: note }] : [])] },
        );
        return ref;
      },
      updateChangeRequest: (ref, w, note) => {
        const c = stateRef.current.changeRequests.find((x) => x.ref === ref);
        if (!c || !allowed('manage_change_requests') || !isEditable(c.status)) return false;
        const changes: Change[] = [];
        if (windowCode(c.requestedWindow) !== windowCode(w)) changes.push({ field: 'requested_window', before: windowCode(c.requestedWindow), after: windowCode(w) });
        if (c.note !== note) changes.push({ field: 'note', before: c.note || null, after: note || null });
        if (c.status === 'rejected') changes.push({ field: 'status', before: 'rejected', after: 'draft' });
        commit(
          (st) => ({
            ...st,
            changeRequests: st.changeRequests.map((x) => (x.ref === ref ? { ...x, requestedWindow: w, note, status: 'draft', lastEditedBy: me().name, rejectReason: undefined, decidedAt: undefined, decidedBy: undefined } : x)),
          }),
          { action: 'edit', recordType: 'change_request', recordRef: ref, changes },
        );
        return true;
      },
      submitChangeRequest: (ref) => {
        const c = stateRef.current.changeRequests.find((x) => x.ref === ref);
        if (!c || !allowed('manage_change_requests') || c.status !== 'draft') return false;
        commit(
          (st) => ({ ...st, changeRequests: st.changeRequests.map((x) => (x.ref === ref ? { ...x, status: 'submitted', submittedAt: nowTs() } : x)) }),
          { action: 'submit', recordType: 'change_request', recordRef: ref, changes: [{ field: 'status', before: 'draft', after: 'submitted' }] },
        );
        return true;
      },
      decide: (kind, ref, decision, reason) => {
        const s = stateRef.current;
        const item = kind === 'article' ? s.articles.find((x) => x.ref === ref) : s.changeRequests.find((x) => x.ref === ref);
        if (!item || decisionBlock(item, me())) return false;
        if (decision === 'reject' && !reason?.trim()) return false;
        const status = decision === 'approve' ? 'approved' : 'rejected';
        const patch = { status, decidedBy: me().name, decidedAt: nowTs(), rejectReason: decision === 'reject' ? reason : undefined } as const;
        const changes: Change[] = [{ field: 'status', before: 'submitted', after: status }];
        if (reason) changes.push({ field: 'reject_reason', before: null, after: reason });
        commit(
          (st) =>
            kind === 'article'
              ? { ...st, articles: st.articles.map((x) => (x.ref === ref ? { ...x, ...patch } : x)) }
              : { ...st, changeRequests: st.changeRequests.map((x) => (x.ref === ref ? { ...x, ...patch } : x)) },
          { action: decision, recordType: kind, recordRef: ref, changes },
        );
        return true;
      },
      sendHandoff: (reason, reference, message) => {
        if (!allowed('send_handoffs')) return null;
        const ref = nextRef('HO-', stateRef.current.handoffs.map((h) => h.ref), 3);
        commit(
          (st) => ({ ...st, handoffs: [{ ref, reason, reference, message, createdBy: me().name, createdAt: nowTs() }, ...st.handoffs] }),
          { action: 'handoff_send', recordType: 'handoff', recordRef: ref, changes: [{ field: 'reason', before: null, after: reason }, { field: 'reference', before: null, after: reference }] },
        );
        return ref;
      },
      logDownload: (invoiceRef, filename) => {
        const inv = stateRef.current.invoices.find((i) => i.ref === invoiceRef);
        if (!inv || !inv.copyAvailable || !allowed('download_invoices')) return false;
        commit((s) => s, { action: 'download', recordType: 'invoice', recordRef: invoiceRef, changes: [{ field: 'file', before: null, after: filename }] });
        return true;
      },
      refreshIntegration: (id) => {
        const i = stateRef.current.integrations.find((x) => x.id === id);
        if (!i || !allowed('refresh_integrations')) return false;
        const ts = nowTs();
        // Record counts stay fixed so they never drift from the figures shown elsewhere (e.g. HubSpot's 10,050 calls).
        const status = i.status === 'syncing' ? 'connected' : i.status;
        const changes: Change[] = [{ field: 'last_sync', before: i.lastSync, after: ts }];
        if (status !== i.status) changes.push({ field: 'integration_status', before: i.status, after: status });
        commit(
          (st) => ({ ...st, integrations: st.integrations.map((x) => (x.id === id ? { ...x, lastSync: ts, status } : x)) }),
          { action: 'integration_refresh', recordType: 'integration', recordRef: i.name, changes },
        );
        return true;
      },
      saveScenario: (sc) => {
        if (!allowed('save_scenario')) return null;
        const id = nextRef('SC-', stateRef.current.scenarios.map((x) => x.id), 2);
        commit(
          (st) => ({ ...st, scenarios: [{ id, ...sc, createdBy: me().name, createdAt: nowTs() }, ...st.scenarios] }),
          {
            action: 'scenario_save',
            recordType: 'scenario',
            recordRef: id,
            changes: [
              { field: 'name', before: null, after: sc.name },
              { field: 'month', before: null, after: sc.month },
              { field: 'adoption', before: null, after: String(sc.adoption) },
              { field: 'calls_freed', before: null, after: String(sc.callsFreed) },
              { field: 'hours_freed', before: null, after: String(sc.hoursFreed) },
            ],
          },
        );
        return id;
      },
      logExport: () => {
        /* CSV export is a read; it is not one of the logged actions. */
      },
    };
  }, [state, person, commit, allowed]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
