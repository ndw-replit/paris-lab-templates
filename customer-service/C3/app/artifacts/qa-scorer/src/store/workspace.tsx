import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  makeSeed,
  personById,
  CRITERIA,
  type AuditChange,
  type AuditEntry,
  type CoachingAction,
  type IntegrationId,
  type PersonId,
  type Review,
  type Scores,
  type Stage,
  type WorkspaceState,
  type Notification,
} from '@/data/seed';
import { brand } from '@/config/brand';
import { translate, type Lang, type TKey } from '@/i18n/translations';
import { nowIso } from '@/lib/review-utils';


const KEY_STATE = 'kf-qa-workspace-v1';
const KEY_LANG = 'kf-qa-lang';
const KEY_PERSON = 'kf-qa-person';
const KEY_SIDEBAR = 'kf-qa-sidebar';

function load<T>(k: string, fb: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}

export interface CoachingInput {
  reviewId: string;
  focus: CoachingAction['focus'];
  owner: PersonId;
  due: string;
  sessionDate: string | null;
  plan: string;
}

interface Ctx {
  state: WorkspaceState;
  lang: Lang;
  person: PersonId;
  sidebarCollapsed: boolean;
  t: (k: TKey, v?: Record<string, string | number>) => string;
  fmtDate: (iso: string, opts?: Intl.DateTimeFormatOptions) => string;
  fmtTime: (iso: string) => string;
  fmtDateTime: (iso: string) => string;
  setLang: (l: Lang) => void;
  switchPerson: (p: PersonId) => void;
  setSidebarCollapsed: (v: boolean) => void;
  saveReview: (id: string, scores: Scores, note: string, submit: boolean) => void;
  recordAiDraft: (id: string, model: string, total: number) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  returnToDraft: (id: string, reason: string) => void;
  assignOwner: (id: string, owner: PersonId) => void;
  createCoaching: (c: CoachingInput) => void;
  editCoaching: (id: string, c: CoachingInput) => void;
  setStage: (id: string, stage: Stage, sessionDate?: string | null) => void;
  startRefresh: (id: IntegrationId) => void;
  finishRefresh: (id: IntegrationId) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  reset: () => void;
}

const WorkspaceContext = createContext<Ctx | null>(null);

const txt = (v: string) => ({ k: 'text' as const, v });
const short = (s: string) => (s.length > 90 ? s.slice(0, 87) + '…' : s);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(() => {
    const s = load<WorkspaceState | null>(KEY_STATE, null);
    return s && s.version === 1 ? s : makeSeed();
  });
  const [lang, setLangState] = useState<Lang>(() => load<Lang>(KEY_LANG, brand.defaultLanguage));
  const [person, setPerson] = useState<PersonId>(() => load<PersonId>(KEY_PERSON, 'camille'));
  const [sidebarCollapsed, setCollapsed] = useState<boolean>(() => load<boolean>(KEY_SIDEBAR, false));
  const personRef = useRef(person);
  personRef.current = person;

  useEffect(() => localStorage.setItem(KEY_STATE, JSON.stringify(state)), [state]);
  useEffect(() => {
    localStorage.setItem(KEY_LANG, JSON.stringify(lang));
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => localStorage.setItem(KEY_PERSON, JSON.stringify(person)), [person]);
  useEffect(() => localStorage.setItem(KEY_SIDEBAR, JSON.stringify(sidebarCollapsed)), [sidebarCollapsed]);

  const t = useCallback((k: TKey, v?: Record<string, string | number>) => translate(lang, k, v), [lang]);
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const fmtDate = useCallback(
    (iso: string, opts?: Intl.DateTimeFormatOptions) =>
      new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(locale, opts ?? { day: 'numeric', month: 'short', year: 'numeric' }),
    [locale],
  );
  const fmtTime = useCallback((iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }), [locale]);
  const fmtDateTime = useCallback(
    (iso: string) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    [locale],
  );

  /** Mutate with an audit append. */
  const mutate = useCallback((fn: (s: WorkspaceState, push: (e: Omit<AuditEntry, 'id' | 'ts' | 'actor' | 'role'>) => void, notify: (n: Omit<Notification, 'id' | 'ts' | 'read'>) => void) => WorkspaceState) => {
    // Capture the actor now: the updater can run later, after personRef has moved on (e.g. role switch).
    const actor = personRef.current;
    setState((prev) => {
      let seq = prev.seq;
      const entries: AuditEntry[] = [];
      const notes: Notification[] = [];
      const push = (e: Omit<AuditEntry, 'id' | 'ts' | 'actor' | 'role'>) => {
        seq += 1;
        entries.push({ ...e, id: `a-${seq}`, ts: nowIso(), actor, role: personById(actor).role });
      };
      const notify = (n: Omit<Notification, 'id' | 'ts' | 'read'>) => {
        seq += 1;
        notes.push({ ...n, id: `n-${seq}`, ts: nowIso(), read: false });
      };
      const next = fn(prev, push, notify);
      return {
        ...next,
        audit: [...next.audit, ...entries],
        notifications: [...notes.reverse(), ...next.notifications].slice(0, 12),
        seq,
      };
    });
  }, []);

  const patchReview = (s: WorkspaceState, id: string, fn: (r: Review) => Review): WorkspaceState => ({
    ...s,
    reviews: s.reviews.map((r) => (r.id === id ? fn(r) : r)),
  });

  const api = useMemo(() => {
    const me = () => personRef.current;
    const myName = () => personById(me()).name;
    return {
      setLang: (l: Lang) => setLangState(l),
      setSidebarCollapsed: (v: boolean) => setCollapsed(v),
      switchPerson: (p: PersonId) => {
        const from = personRef.current;
        if (from === p) return;
        mutate((s, push) => {
          push({
            action: 'role_switch',
            record: personById(p).name,
            changes: [
              { field: 'f_person', before: { k: 'person', v: from }, after: { k: 'person', v: p } },
              { field: 'col_role', before: { k: 'role', v: personById(from).role }, after: { k: 'role', v: personById(p).role } },
            ],
          });
          return s;
        });
        personRef.current = p;
        setPerson(p);
      },
      saveReview: (id: string, scores: Scores, note: string, submit: boolean) => {
        const actor = me();
        mutate((s, push, notify) =>
          patchReview(s, id, (r) => {
            const changes: AuditChange[] = [];
            for (const c of CRITERIA) {
              const a = r.scores[c];
              const b = scores[c];
              if (a.score !== b.score)
                changes.push({ field: `crit_${c}` as TKey, before: a.score == null ? { k: 'none' } : txt(String(a.score)), after: b.score == null ? { k: 'none' } : txt(String(b.score)) });
            }
            if (r.coachingNote !== note) changes.push({ field: 'f_note', before: r.coachingNote ? txt(short(r.coachingNote)) : { k: 'none' }, after: note ? txt(short(note)) : { k: 'none' } });
            const evidenceChanged = CRITERIA.some((c) => JSON.stringify({ ...r.scores[c], score: 0 }) !== JSON.stringify({ ...scores[c], score: 0 }));
            if (r.status !== 'draft') changes.push({ field: 'f_status', before: { k: 'status', v: r.status }, after: { k: 'status', v: 'draft' } });
            if (changes.length || evidenceChanged) push({ action: 'edit', record: id, changes });
            let next: Review = { ...r, scores, coachingNote: note, status: 'draft', lastEditedBy: actor, updatedAt: nowIso() };
            if (submit) {
              push({ action: 'submit', record: id, changes: [{ field: 'f_status', before: { k: 'status', v: 'draft' }, after: { k: 'status', v: 'submitted' } }] });
              notify({ key: 'n_submitted', vars: { id, name: personById(actor).name }, href: `/approvals?open=${id}` });
              next = { ...next, status: 'submitted', submittedBy: actor, decision: null };
            }
            return next;
          }),
        );
      },
      recordAiDraft: (id: string, model: string, total: number) =>
        mutate((s, push) => {
          push({ action: 'ai_draft', record: id, detail: { key: 'd_ai', vars: { model, total } } });
          return {
            ...s,
            aiDrafts: s.aiDrafts + 1,
            integrations: s.integrations.map((i) => (i.id === 'ai' ? { ...i, lastSync: nowIso() } : i)),
          };
        }),
      approve: (id: string) =>
        mutate((s, push, notify) => {
          push({ action: 'approve', record: id, changes: [{ field: 'f_status', before: { k: 'status', v: 'submitted' }, after: { k: 'status', v: 'approved' } }] });
          notify({ key: 'n_approved', vars: { id, name: myName() }, href: `/reviews?open=${id}` });
          return patchReview(s, id, (r) => ({ ...r, status: 'approved', decision: { kind: 'approved', by: me(), reason: '', at: nowIso() }, updatedAt: nowIso() }));
        }),
      reject: (id: string, reason: string) =>
        mutate((s, push, notify) => {
          push({
            action: 'reject',
            record: id,
            changes: [
              { field: 'f_status', before: { k: 'status', v: 'submitted' }, after: { k: 'status', v: 'rejected' } },
              { field: 'f_reason', before: { k: 'none' }, after: txt(reason) },
            ],
          });
          notify({ key: 'n_rejected', vars: { id, name: myName() }, href: `/reviews?open=${id}` });
          return patchReview(s, id, (r) => ({ ...r, status: 'rejected', decision: { kind: 'rejected', by: me(), reason, at: nowIso() }, updatedAt: nowIso() }));
        }),
      returnToDraft: (id: string, reason: string) =>
        mutate((s, push, notify) => {
          push({
            action: 'return_to_draft',
            record: id,
            changes: [
              { field: 'f_status', before: { k: 'status', v: 'approved' }, after: { k: 'status', v: 'draft' } },
              { field: 'f_reason', before: { k: 'none' }, after: txt(reason) },
            ],
          });
          notify({ key: 'n_returned', vars: { id, name: myName() }, href: `/reviews?open=${id}` });
          return patchReview(s, id, (r) => ({ ...r, status: 'draft', submittedBy: null, decision: { kind: 'returned', by: me(), reason, at: nowIso() }, updatedAt: nowIso() }));
        }),
      assignOwner: (id: string, owner: PersonId) =>
        mutate((s, push) => {
          const r = s.reviews.find((x) => x.id === id)!;
          if (r.reviewer === owner) return s;
          push({ action: 'assign_owner', record: id, changes: [{ field: 'f_reviewer', before: { k: 'person', v: r.reviewer }, after: { k: 'person', v: owner } }] });
          return patchReview(s, id, (x) => ({ ...x, reviewer: owner }));
        }),
      createCoaching: (c: CoachingInput) =>
        mutate((s, push) => {
          const r = s.reviews.find((x) => x.id === c.reviewId)!;
          const id = `CA-${String(s.coaching.length + 1).padStart(3, '0')}`;
          push({
            action: 'coaching_create',
            record: `${id} · ${c.reviewId}`,
            changes: [
              { field: 'f_focus', before: { k: 'none' }, after: { k: 'criterion', v: c.focus } },
              { field: 'f_owner', before: { k: 'none' }, after: { k: 'person', v: c.owner } },
              { field: 'f_stage', before: { k: 'none' }, after: { k: 'stage', v: 'planned' } },
            ],
          });
          return { ...s, coaching: [...s.coaching, { ...c, id, agent: r.agent, stage: 'planned' }] };
        }),
      editCoaching: (id: string, c: CoachingInput) =>
        mutate((s, push) => {
          const old = s.coaching.find((x) => x.id === id)!;
          const changes: AuditChange[] = [];
          if (old.focus !== c.focus) changes.push({ field: 'f_focus', before: { k: 'criterion', v: old.focus }, after: { k: 'criterion', v: c.focus } });
          if (old.owner !== c.owner) changes.push({ field: 'f_owner', before: { k: 'person', v: old.owner }, after: { k: 'person', v: c.owner } });
          if (old.due !== c.due) changes.push({ field: 'f_due', before: { k: 'date', v: old.due }, after: { k: 'date', v: c.due } });
          if (old.sessionDate !== c.sessionDate)
            changes.push({ field: 'f_session', before: old.sessionDate ? { k: 'date', v: old.sessionDate } : { k: 'none' }, after: c.sessionDate ? { k: 'date', v: c.sessionDate } : { k: 'none' } });
          if (old.plan !== c.plan) changes.push({ field: 'f_plan', before: old.plan ? txt(short(old.plan)) : { k: 'none' }, after: c.plan ? txt(short(c.plan)) : { k: 'none' } });
          push({ action: 'coaching_edit', record: `${id} · ${old.reviewId}`, changes });
          const stage: Stage = old.stage === 'scheduled' && !c.sessionDate ? 'planned' : old.stage;
          return { ...s, coaching: s.coaching.map((x) => (x.id === id ? { ...x, ...c, stage } : x)) };
        }),
      setStage: (id: string, stage: Stage, sessionDate?: string | null) =>
        mutate((s, push) => {
          const old = s.coaching.find((x) => x.id === id)!;
          const changes: AuditChange[] = [];
          const sd = sessionDate === undefined ? old.sessionDate : sessionDate;
          if (sd !== old.sessionDate)
            changes.push({ field: 'f_session', before: old.sessionDate ? { k: 'date', v: old.sessionDate } : { k: 'none' }, after: sd ? { k: 'date', v: sd } : { k: 'none' } });
          if (stage !== old.stage) changes.push({ field: 'f_stage', before: { k: 'stage', v: old.stage }, after: { k: 'stage', v: stage } });
          push({ action: 'coaching_stage', record: `${id} · ${old.reviewId}`, changes });
          return {
            ...s,
            coaching: s.coaching.map((x) => (x.id === id ? { ...x, stage, sessionDate: sd } : x)),
            integrations: sd !== old.sessionDate ? s.integrations.map((i) => (i.id === 'm365' ? { ...i, lastSync: nowIso() } : i)) : s.integrations,
          };
        }),
      startRefresh: (id: IntegrationId) =>
        setState((s) => ({ ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, status: 'syncing' } : i)) })),
      finishRefresh: (id: IntegrationId) =>
        mutate((s, push) => {
          const i = s.integrations.find((x) => x.id === id)!;
          const n = id === 'm365' ? s.coaching.filter((c) => c.sessionDate).length : id === 'ai' ? s.aiDrafts : i.records;
          push({
            action: 'integration_refresh',
            record: translate('en', `int_${id}` as TKey),
            detail: { key: 'd_refresh', vars: { n }, systemVar: id },
            changes: [{ field: 'f_status', before: { k: 'int', v: 'syncing' }, after: { k: 'int', v: i.steady } }],
          });
          return { ...s, integrations: s.integrations.map((x) => (x.id === id ? { ...x, status: x.steady, lastSync: nowIso() } : x)) };
        }),
      markAllRead: () => setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (id: string) => setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
      reset: () => {
        const seed = makeSeed();
        const actor = personRef.current;
        setState({
          ...seed,
          seq: seed.seq + 1,
          audit: [...seed.audit, { id: `a-${seed.seq + 1}`, ts: nowIso(), actor, role: personById(actor).role, action: 'reset', record: 'Workspace', detail: { key: 'd_reset' } }],
        });
      },
    };
  }, [mutate]);

  const value: Ctx = { state, lang, person, sidebarCollapsed, t, fmtDate, fmtTime, fmtDateTime, ...api };
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error('WorkspaceProvider missing');
  return c;
}
