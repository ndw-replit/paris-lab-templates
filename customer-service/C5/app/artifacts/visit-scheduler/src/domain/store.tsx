import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand, storagePrefix } from '@/config/brand';
import { createSeedWorkspace, DEFAULT_PERSON_ID, TODAY } from '@/data/seed';
import type { TKey } from '@/i18n/translations';
import { capacityMap, matchingSummary, rerunMatching, type CapacityInfo } from './matching';
import type { ActionKey, AuditEntry, Lang, Person, Proposal, Workspace } from './types';

const WS_KEY = `${storagePrefix}.workspace.v1`;
const PREFS_KEY = `${storagePrefix}.prefs.v1`;

const pad = (n: number) => String(n).padStart(2, '0');
/** Today's fixed date combined with the real local clock time. */
export function nowStamp(): string {
  const d = new Date();
  return `${TODAY}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(WS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed && Array.isArray(parsed.proposals) && Array.isArray(parsed.audit)) return parsed;
    }
  } catch {
    /* fall through to seed */
  }
  return createSeedWorkspace();
}

function loadPrefs(): { personId: string; lang: Lang } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { personId?: string; lang?: Lang };
      return { personId: p.personId ?? DEFAULT_PERSON_ID, lang: p.lang === 'fr' || p.lang === 'en' ? p.lang : brand.defaultLanguage };
    }
  } catch {
    /* ignore */
  }
  return { personId: DEFAULT_PERSON_ID, lang: brand.defaultLanguage };
}

type ProposalPatch = Partial<
  Pick<
    Proposal,
    | 'technicianId'
    | 'manualChoice'
    | 'proposedDate'
    | 'proposedTime'
    | 'sequence'
    | 'coverType'
    | 'coverOption'
    | 'crossAreaTechId'
    | 'coverRequestText'
    | 'coverNotes'
    | 'customerUpdateText'
    | 'reminderDraft'
  >
>;

const AUDITED_FIELDS: (keyof ProposalPatch)[] = [
  'technicianId',
  'proposedDate',
  'proposedTime',
  'sequence',
  'coverType',
  'coverOption',
  'crossAreaTechId',
  'coverRequestText',
  'coverNotes',
  'customerUpdateText',
  'reminderDraft',
];

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));

interface StoreValue {
  ws: Workspace;
  lang: Lang;
  person: Person;
  capacity: Map<string, CapacityInfo>;
  personById: (id: string | null | undefined) => Person | undefined;
  setLang: (l: Lang) => void;
  switchPerson: (id: string) => void;
  runMatching: () => { matched: number; gaps: number; updated: number };
  updateProposal: (id: string, patch: ProposalPatch) => number;
  submit: (id: string) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  managerReview: (id: string, note: string) => void;
  toggleLink: (id: string, rqId: string) => boolean;
  prepareReminder: (id: string) => void;
  recordAiDraft: (id: string, model: string) => void;
  refreshIntegration: (id: string) => Promise<string>;
  recordExport: (count: number) => void;
  reset: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace>(loadWorkspace);
  const [prefs, setPrefs] = useState(loadPrefs);
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    localStorage.setItem(WS_KEY, JSON.stringify(ws));
  }, [ws]);
  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    document.documentElement.lang = prefs.lang;
  }, [prefs]);

  const person = ws.people.find((p) => p.id === prefs.personId) ?? ws.people[0];
  const personRef = useRef(person);
  personRef.current = person;

  const commit = useCallback((fn: (w: Workspace) => Workspace) => {
    const next = fn(wsRef.current);
    wsRef.current = next;
    setWs(next);
  }, []);

  const entries = useCallback(
    (w: Workspace, list: Omit<AuditEntry, 'id' | 'timestamp' | 'personId' | 'roleKey'>[], actor?: Person): AuditEntry[] => {
      const who = actor ?? personRef.current;
      const ts = nowStamp();
      return list.map((e, i) => ({
        id: `AUD-${String(w.audit.length + i + 1).padStart(4, '0')}`,
        timestamp: ts,
        personId: who.id,
        roleKey: who.role,
        ...e,
      }));
    },
    [],
  );

  const appendAudit = useCallback(
    (list: Omit<AuditEntry, 'id' | 'timestamp' | 'personId' | 'roleKey'>[]) =>
      commit((w) => ({ ...w, audit: [...w.audit, ...entries(w, list)] })),
    [commit, entries],
  );

  const patchProposal = useCallback(
    (id: string, fn: (p: Proposal) => Proposal, audit: Omit<AuditEntry, 'id' | 'timestamp' | 'personId' | 'roleKey'>[]) =>
      commit((w) => ({
        ...w,
        proposals: w.proposals.map((p) => (p.id === id ? fn(p) : p)),
        audit: [...w.audit, ...entries(w, audit)],
      })),
    [commit, entries],
  );

  const value = useMemo<StoreValue>(() => {
    const personById = (id: string | null | undefined) => ws.people.find((p) => p.id === id);
    return {
      ws,
      lang: prefs.lang,
      person,
      capacity: capacityMap(ws.proposals, ws.requests),
      personById,
      setLang: (l) => setPrefs((p) => ({ ...p, lang: l })),
      switchPerson: (id) => {
        const prev = personRef.current;
        if (prev.id === id) return;
        const next = wsRef.current.people.find((p) => p.id === id);
        if (!next) return;
        setPrefs((p) => ({ ...p, personId: id }));
        commit((w) => ({
          ...w,
          audit: [
            ...w.audit,
            ...entries(w, [{ actionKey: 'role_switch', recordId: `${next.firstName} ${next.lastName}`, field: 'person', before: prev.id, after: next.id }], next),
          ],
        }));
      },
      runMatching: () => {
        const w = wsRef.current;
        const sum = matchingSummary(w.requests, w.technicians);
        const updatedList = rerunMatching(w.proposals, w.requests, w.technicians);
        const updated = w.proposals.filter((p) => p.status === 'Draft' && !p.manualChoice).length;
        const changes = updatedList
          .map((p, i) => ({ p, old: w.proposals[i] }))
          .filter(({ p, old }) => p.technicianId !== old.technicianId)
          .map(({ p, old }) => ({ actionKey: 'edit' as ActionKey, recordId: p.id, field: 'technicianId', before: str(old.technicianId), after: str(p.technicianId) }));
        commit((ws2) => ({
          ...ws2,
          proposals: updatedList,
          audit: [
            ...ws2.audit,
            ...entries(ws2, [
              { actionKey: 'run_matching', recordId: 'VR-01 – VR-20', noteKey: 'note_matching', noteParams: { m: sum.matched, g: sum.gaps } },
              ...changes,
            ]),
          ],
        }));
        return { matched: sum.matched, gaps: sum.gaps, updated };
      },
      updateProposal: (id, patch) => {
        const old = wsRef.current.proposals.find((p) => p.id === id);
        if (!old) return 0;
        const who = personRef.current.id;
        const audit: Omit<AuditEntry, 'id' | 'timestamp' | 'personId' | 'roleKey'>[] = [];
        for (const f of AUDITED_FIELDS) {
          if (f in patch && str(patch[f]) !== str(old[f])) {
            audit.push({ actionKey: 'edit', recordId: id, field: f, before: str(old[f]), after: str(patch[f]) });
          }
        }
        if (audit.length === 0) return 0;
        const reopen = old.status === 'Rejected';
        if (reopen) audit.push({ actionKey: 'edit', recordId: id, field: 'status', before: 'Rejected', after: 'Draft' });
        patchProposal(
          id,
          (p) => ({
            ...p,
            ...patch,
            status: reopen ? 'Draft' : p.status,
            rejectionReason: reopen ? null : p.rejectionReason,
            decidedBy: reopen ? null : p.decidedBy,
            decidedAt: reopen ? null : p.decidedAt,
            lastEditedBy: who,
            lastEditedAt: nowStamp(),
          }),
          audit,
        );
        return audit.length;
      },
      submit: (id) => {
        const who = personRef.current.id;
        patchProposal(
          id,
          (p) => ({ ...p, status: 'Submitted', submittedBy: who, submittedAt: nowStamp() }),
          [{ actionKey: 'submit', recordId: id, field: 'status', before: 'Draft', after: 'Submitted' }],
        );
      },
      approve: (id) => {
        const who = personRef.current.id;
        patchProposal(
          id,
          (p) => ({ ...p, status: 'Approved', decidedBy: who, decidedAt: nowStamp() }),
          [{ actionKey: 'approve', recordId: id, field: 'status', before: 'Submitted', after: 'Approved', noteKey: 'note_no_confirm' }],
        );
      },
      reject: (id, reason) => {
        const who = personRef.current.id;
        patchProposal(
          id,
          (p) => ({ ...p, status: 'Rejected', decidedBy: who, decidedAt: nowStamp(), rejectionReason: reason }),
          [{ actionKey: 'reject', recordId: id, field: 'status', before: 'Submitted', after: 'Rejected', note: reason }],
        );
      },
      managerReview: (id, note) => {
        const who = personRef.current.id;
        const old = wsRef.current.proposals.find((p) => p.id === id);
        patchProposal(id, (p) => ({ ...p, managerReview: { by: who, at: nowStamp(), note } }), [
          { actionKey: 'manager_review', recordId: id, field: 'managerReview', before: old?.managerReview?.note ?? '', after: note },
        ]);
      },
      toggleLink: (id, rqId) => {
        const old = wsRef.current.proposals.find((p) => p.id === id);
        if (!old) return false;
        const linked = old.linkedOpsRequestIds.includes(rqId);
        const next = linked ? old.linkedOpsRequestIds.filter((x) => x !== rqId) : [...old.linkedOpsRequestIds, rqId];
        patchProposal(id, (p) => ({ ...p, linkedOpsRequestIds: next }), [
          {
            actionKey: 'link_record',
            recordId: id,
            field: 'linkedOps',
            before: old.linkedOpsRequestIds.join(', '),
            after: next.join(', '),
            noteKey: linked ? 'note_unlinked' : 'note_reference',
          },
        ]);
        return !linked;
      },
      prepareReminder: (id) => {
        const who = personRef.current.id;
        commit((w) => ({
          ...w,
          proposals: w.proposals.map((p) => (p.id === id ? { ...p, reminderPreparedAt: nowStamp(), reminderPreparedBy: who } : p)),
          integrations: w.integrations.map((i) => (i.id === 'gmail' ? { ...i, records: i.records + 1 } : i)),
          audit: [...w.audit, ...entries(w, [{ actionKey: 'prepare_reminder', recordId: id, noteKey: 'note_reminder' }])],
        }));
      },
      recordAiDraft: (id, model) => {
        commit((w) => ({
          ...w,
          proposals: w.proposals.map((p) => (p.id === id ? { ...p, aiModel: model } : p)),
          integrations: w.integrations.map((i) => (i.id === 'replit_ai' ? { ...i, records: i.records + 1, lastSync: nowStamp() } : i)),
          audit: [...w.audit, ...entries(w, [{ actionKey: 'ai_draft', recordId: id, note: model }])],
        }));
      },
      refreshIntegration: (id) =>
        new Promise<string>((resolve) => {
          const actor = personRef.current;
          setTimeout(() => {
            const ts = nowStamp();
            commit((w) => {
              const integ = w.integrations.find((i) => i.id === id);
              if (!integ) return w;
              return {
                ...w,
                integrations: w.integrations.map((i) =>
                  i.id === id ? { ...i, lastSync: ts, status: i.status === 'syncing' ? 'connected' : i.status } : i,
                ),
                audit: [
                  ...w.audit,
                  ...entries(
                    w,
                    [{ actionKey: 'integration_refresh', recordId: integ.name, field: 'lastSync', before: integ.lastSync, after: ts, noteKey: integ.noteKey ?? undefined }],
                    actor,
                  ),
                ],
              };
            });
            resolve(ts);
          }, 2000);
        }),
      recordExport: (count) => appendAudit([{ actionKey: 'export', recordId: 'audit-trail.csv', noteKey: 'note_export', noteParams: { n: count } }]),
      reset: () => {
        const actor = personRef.current;
        const fresh = createSeedWorkspace(wsRef.current.version + 1);
        commit(() => ({ ...fresh, audit: [...fresh.audit, ...entries(fresh, [{ actionKey: 'reset', recordId: 'Workspace', noteKey: 'note_reset' as TKey }], actor)] }));
      },
    };
  }, [ws, prefs.lang, person, commit, entries, appendAudit, patchProposal]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider missing');
  return v;
}
