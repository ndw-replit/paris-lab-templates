import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/i18n';
import { APPLICATIONS, DEFAULT_PERSON_ID, PEOPLE, buildSeedWorkspace } from '@/data/seed';
import { nowStamp } from '@/lib/format';
import { can, decisionGates, personById } from '@/lib/permissions';
import type {
  ActionKey,
  Application,
  AppNotification,
  Assessment,
  AuditEntry,
  Decision,
  Integration,
  Person,
  PersonId,
  Recommendation,
  Workspace,
} from '@/lib/types';

const WS_KEY = 'kestrel-shortlister.workspace.v1';
const PERSON_KEY = 'kestrel-shortlister.person';

export type DrawerTab = 'evidence' | 'assessment' | 'decision';

function load(): Workspace {
  try {
    const raw = localStorage.getItem(WS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed.version === 1 && parsed.decisions) return parsed;
    }
  } catch {
    /* fall through to seed */
  }
  return buildSeedWorkspace();
}

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

interface StoreValue {
  ws: Workspace;
  person: Person;
  applications: Application[];
  appById: (id: string) => Application | undefined;
  syncing: Record<string, boolean>;
  drawer: { appId: string | null; tab: DrawerTab };
  openApp: (id: string, tab?: DrawerTab) => void;
  setDrawerTab: (tab: DrawerTab) => void;
  closeDrawer: () => void;
  switchPerson: (id: PersonId) => void;
  saveDraft: (appId: string, patch: { recommendation: Recommendation; rationale: string }) => void;
  moveRecommendation: (appId: string, rec: Recommendation) => void;
  saveAssessment: (appId: string, assessment: Assessment) => void;
  applyAiDraft: (appId: string, assessment: Assessment) => void;
  submit: (appId: string) => void;
  approve: (appId: string) => void;
  reject: (appId: string, reason: string) => void;
  revise: (appId: string) => void;
  addNote: (appId: string, text: string) => void;
  refreshIntegration: (id: Integration['id']) => void;
  logExport: (record: '@shortlist' | '@audit', count: number) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  reset: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [ws, setWs] = useState<Workspace>(load);
  const [personId, setPersonId] = useState<PersonId>(() => {
    const saved = localStorage.getItem(PERSON_KEY) as PersonId | null;
    return saved && personById(saved) ? saved : DEFAULT_PERSON_ID;
  });
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});
  const [drawer, setDrawer] = useState<{ appId: string | null; tab: DrawerTab }>({ appId: null, tab: 'evidence' });
  const wsRef = useRef(ws);
  wsRef.current = ws;

  useEffect(() => {
    localStorage.setItem(WS_KEY, JSON.stringify(ws));
  }, [ws]);

  const person = personById(personId) ?? PEOPLE[1];

  const entry = (action: ActionKey, record: string, extra: Partial<AuditEntry> = {}, by: Person = person): AuditEntry => ({
    id: uid(),
    at: nowStamp(),
    personId: by.id,
    role: by.role,
    action,
    record,
    ...extra,
  });

  const ok = (title: string, description?: string) => toast({ title, description });
  const deny = (key: string) => toast({ title: t('toast.notAllowed'), description: t(key), variant: 'destructive' });

  const patchDecision = (
    appId: string,
    fn: (d: Decision) => Decision,
    entries: AuditEntry[],
    extra?: (w: Workspace) => Partial<Workspace>,
  ) =>
    setWs((prev) => ({
      ...prev,
      decisions: { ...prev.decisions, [appId]: fn(prev.decisions[appId]) },
      audit: [...prev.audit, ...entries],
      ...(extra ? extra(prev) : {}),
    }));

  const current = (appId: string) => wsRef.current.decisions[appId];

  const value: StoreValue = {
    ws,
    person,
    applications: APPLICATIONS,
    appById: (id) => APPLICATIONS.find((a) => a.id === id),
    syncing,
    drawer,
    openApp: (id, tab) => setDrawer({ appId: id, tab: tab ?? 'evidence' }),
    setDrawerTab: (tab) => setDrawer((d) => ({ ...d, tab })),
    closeDrawer: () => setDrawer((d) => ({ ...d, appId: null })),

    switchPerson: (id) => {
      if (id === person.id) return;
      const next = personById(id)!;
      const e = entry('role_switch', '@session', { field: 'person', before: person.id, after: id }, next);
      setWs((prev) => ({ ...prev, audit: [...prev.audit, e] }));
      localStorage.setItem(PERSON_KEY, id);
      setPersonId(id);
      ok(t('toast.roleSwitched', { name: next.name }), t(`role.${next.role}`));
    },

    saveDraft: (appId, { recommendation, rationale }) => {
      const d = current(appId);
      const g = decisionGates(person, d).editRecommendation;
      if (!g.allowed) { deny(g.reason!); return; }
      const entries: AuditEntry[] = [];
      if (recommendation !== d.recommendation)
        entries.push(entry('recommendation_change', appId, { field: 'recommendation', before: d.recommendation, after: recommendation }));
      if (rationale.trim() !== d.rationale) entries.push(entry('edit', appId, { detail: rationale.trim() }));
      if (!entries.length) { ok(t('toast.noChanges')); return; }
      const at = entries[0].at;
      patchDecision(
        appId,
        (x) => ({
          ...x,
          recommendation,
          rationale: rationale.trim(),
          lastEditedBy: person.id,
          lastEditedAt: at,
          history: [...x.history, { at, by: person.id, action: 'edit', from: x.recommendation, to: recommendation }],
        }),
        entries,
      );
      ok(t('toast.draftSaved', { id: appId }));
    },

    moveRecommendation: (appId, rec) => {
      const d = current(appId);
      const g = decisionGates(person, d).editRecommendation;
      if (!g.allowed) { deny(g.reason!); return; }
      if (d.recommendation === rec) return;
      const e = entry('recommendation_change', appId, { field: 'recommendation', before: d.recommendation, after: rec });
      patchDecision(
        appId,
        (x) => ({
          ...x,
          recommendation: rec,
          lastEditedBy: person.id,
          lastEditedAt: e.at,
          history: [...x.history, { at: e.at, by: person.id, action: 'recommendation_change', from: x.recommendation, to: rec }],
        }),
        [e],
      );
      ok(
        t('toast.recMoved', { id: appId }),
        `${t(`rec.${d.recommendation}`)} → ${t(`rec.${rec}`)}`,
      );
    },

    saveAssessment: (appId, assessment) => {
      const d = current(appId);
      const g = decisionGates(person, d).editAssessment;
      if (!g.allowed) { deny(g.reason!); return; }
      const e = entry('edit', appId, { detail: assessment.summary });
      patchDecision(
        appId,
        (x) => ({
          ...x,
          assessment: { ...x.assessment, ...assessment },
          lastEditedBy: person.id,
          lastEditedAt: e.at,
          history: [...x.history, { at: e.at, by: person.id, action: 'edit' }],
        }),
        [e],
      );
      ok(t('toast.assessmentSaved', { id: appId }));
    },

    applyAiDraft: (appId, assessment) => {
      const d = current(appId);
      const g = decisionGates(person, d).runAi;
      if (!g.allowed) { deny(g.reason!); return; }
      const e1 = entry('ai_draft', appId, { detail: assessment.aiModel });
      const e2 = entry('edit', appId, { detail: assessment.summary });
      patchDecision(
        appId,
        (x) => ({
          ...x,
          assessment,
          lastEditedBy: person.id,
          lastEditedAt: e2.at,
          history: [
            ...x.history,
            { at: e1.at, by: person.id, action: 'ai_draft', note: assessment.aiModel },
            { at: e2.at, by: person.id, action: 'edit' },
          ],
        }),
        [e1, e2],
        (prev) => ({
          aiDraftCount: prev.aiDraftCount + 1,
          integrations: prev.integrations.map((i) =>
            i.id === 'replit_ai' ? { ...i, records: prev.aiDraftCount + 1, lastSync: e1.at } : i,
          ),
        }),
      );
      ok(t('toast.aiApplied', { id: appId }));
    },

    submit: (appId) => {
      const d = current(appId);
      const g = decisionGates(person, d).submit;
      if (!g.allowed) { deny(g.reason!); return; }
      const e = entry('submit', appId, { field: 'status', before: 'draft', after: 'submitted' });
      const n: AppNotification = { id: uid(), at: e.at, kind: 'submitted', appId, personId: person.id, read: false };
      patchDecision(
        appId,
        (x) => ({
          ...x,
          status: 'submitted',
          submittedBy: person.id,
          submittedAt: e.at,
          decidedBy: undefined,
          decidedAt: undefined,
          history: [...x.history, { at: e.at, by: person.id, action: 'submit', from: 'draft', to: 'submitted' }],
        }),
        [e],
        (prev) => ({ notifications: [n, ...prev.notifications] }),
      );
      ok(t('toast.submitted', { id: appId }), t('toast.submittedDesc'));
    },

    approve: (appId) => {
      const d = current(appId);
      const g = decisionGates(person, d).approve;
      if (!g.allowed) { deny(g.reason!); return; }
      const e = entry('approve', appId, { field: 'status', before: 'submitted', after: 'approved' });
      const n: AppNotification = { id: uid(), at: e.at, kind: 'approved', appId, personId: person.id, read: false };
      patchDecision(
        appId,
        (x) => ({
          ...x,
          status: 'approved',
          decidedBy: person.id,
          decidedAt: e.at,
          history: [...x.history, { at: e.at, by: person.id, action: 'approve', from: 'submitted', to: 'approved' }],
        }),
        [e],
        (prev) => ({ notifications: [n, ...prev.notifications] }),
      );
      ok(t('toast.approved', { id: appId }), t('toast.approvedDesc'));
    },

    reject: (appId, reason) => {
      const d = current(appId);
      const g = decisionGates(person, d).reject;
      if (!g.allowed) { deny(g.reason!); return; }
      if (!reason.trim()) { deny('decision.rejectReasonRequired'); return; }
      const e = entry('reject', appId, { field: 'status', before: 'submitted', after: 'rejected', detail: reason.trim() });
      const n: AppNotification = { id: uid(), at: e.at, kind: 'rejected', appId, personId: person.id, read: false };
      patchDecision(
        appId,
        (x) => ({
          ...x,
          status: 'rejected',
          decidedBy: person.id,
          decidedAt: e.at,
          rejectionReason: reason.trim(),
          history: [...x.history, { at: e.at, by: person.id, action: 'reject', from: 'submitted', to: 'rejected', note: reason.trim() }],
        }),
        [e],
        (prev) => ({ notifications: [n, ...prev.notifications] }),
      );
      ok(t('toast.rejected', { id: appId }));
    },

    revise: (appId) => {
      const d = current(appId);
      const g = decisionGates(person, d).revise;
      if (!g.allowed) { deny(g.reason!); return; }
      const e = entry('revise', appId, { field: 'status', before: 'rejected', after: 'draft' });
      patchDecision(
        appId,
        (x) => ({
          ...x,
          status: 'draft',
          lastEditedBy: person.id,
          lastEditedAt: e.at,
          history: [...x.history, { at: e.at, by: person.id, action: 'revise', from: 'rejected', to: 'draft' }],
        }),
        [e],
      );
      ok(t('toast.revised', { id: appId }));
    },

    addNote: (appId, text) => {
      if (!can(person, 'add_evidence_note')) { deny('deny.add_evidence_note'); return; }
      const e = entry('evidence_note', appId, { detail: text.trim() });
      const n: AppNotification = { id: uid(), at: e.at, kind: 'note', appId, personId: person.id, read: false };
      setWs((prev) => ({
        ...prev,
        notes: [...prev.notes, { id: uid(), appId, personId: person.id, at: e.at, text: text.trim() }],
        audit: [...prev.audit, e],
        notifications: [n, ...prev.notifications],
      }));
      ok(t('toast.noteAdded', { id: appId }));
    },

    refreshIntegration: (id) => {
      if (!can(person, 'refresh_integration')) { deny(person.role === 'internal_audit' ? 'deny.readOnly' : 'deny.refresh_integration'); return; }
      if (syncing[id]) return;
      const by = person;
      setSyncing((s) => ({ ...s, [id]: true }));
      setTimeout(() => {
        const integ = wsRef.current.integrations.find((i) => i.id === id)!;
        const at = nowStamp();
        const records = id === 'replit_ai' ? wsRef.current.aiDraftCount : integ.records;
        const e: AuditEntry = {
          id: uid(),
          at,
          personId: by.id,
          role: by.role,
          action: 'integration_refresh',
          record: integ.name,
          field: 'integration_status',
          before: 'syncing',
          after: integ.status,
          detail: String(records),
        };
        setWs((prev) => ({
          ...prev,
          integrations: prev.integrations.map((i) => (i.id === id ? { ...i, lastSync: at, records } : i)),
          audit: [...prev.audit, e],
        }));
        setSyncing((s) => ({ ...s, [id]: false }));
        if (integ.status === 'warning') {
          toast({ title: t('toast.syncDone', { name: integ.name }), description: t(`integration.warning.${id}`) });
        } else {
          ok(t('toast.syncDone', { name: integ.name }), t('toast.syncDesc', { count: records }));
        }
      }, 2000);
    },

    logExport: (record, count) => {
      const e = entry('export', record, { field: 'records', after: String(count) });
      setWs((prev) => ({ ...prev, audit: [...prev.audit, e] }));
      ok(t(record === '@shortlist' ? 'toast.shortlistExported' : 'toast.auditExported', { count }));
    },

    markAllRead: () => setWs((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) })),
    markRead: (id) =>
      setWs((prev) => ({ ...prev, notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),

    reset: () => {
      const seed = buildSeedWorkspace();
      const e = entry('reset', '@workspace');
      setWs({ ...seed, audit: [...seed.audit, e] });
      setDrawer({ appId: null, tab: 'evidence' });
      ok(t('toast.reset'), t('toast.resetDesc'));
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
