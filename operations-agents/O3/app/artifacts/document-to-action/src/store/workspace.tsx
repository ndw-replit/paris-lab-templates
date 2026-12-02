import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { brand, type Lang } from '@/config/brand';
import {
  createSeedWorkspace,
  personById,
  personName,
  ROLE_PERSON,
  type AuditEntry,
  type Clause,
  type Contract,
  type ExecStatus,
  type Obligation,
  type Person,
  type RoleKey,
  type Site,
  type Workspace,
} from '@/data/seed';
import { nowStamp } from '@/lib/format';

const WS_KEY = `dta.${brand.shortName.toLowerCase()}.workspace.v2`;
const PREF_KEY = `dta.${brand.shortName.toLowerCase()}.prefs.v1`;

interface Prefs {
  role: RoleKey;
  lang: Lang;
  sidebarCollapsed: boolean;
}

export type DrawerTab = 'source' | 'obligation' | 'review';

export type ObligationPatch = Partial<
  Pick<
    Obligation,
    | 'title'
    | 'task'
    | 'ownerId'
    | 'scheduleType'
    | 'dueDate'
    | 'recurrence'
    | 'nextOccurrence'
    | 'reminderDate'
    | 'penalty'
    | 'risk'
    | 'requiresConfirmation'
  >
>;

export interface NewDocument {
  title: string;
  counterparty: string;
  site: Site;
  termStart: string;
  termEnd: string;
  ownerId: string;
  file: string;
  clauses: Clause[];
}

export interface AiProposal {
  clauseRef: string;
  title: string;
  task: string;
  ownerId: string;
  scheduleType: Obligation['scheduleType'];
  dueDate: string | null;
  nextOccurrence: string | null;
  recurrence: string | null;
  reminderDate: string | null;
  penalty: string | null;
  risk: Obligation['risk'];
  riskReason: string;
}

interface Ctx extends Workspace {
  role: RoleKey;
  lang: Lang;
  person: Person;
  sidebarCollapsed: boolean;
  drawer: { id: string | null; tab: DrawerTab };
  setRole: (r: RoleKey) => void;
  setLang: (l: Lang) => void;
  toggleSidebar: () => void;
  openObligation: (id: string, tab?: DrawerTab) => void;
  setDrawerTab: (tab: DrawerTab) => void;
  closeDrawer: () => void;
  resetWorkspace: () => void;
  saveObligation: (id: string, patch: ObligationPatch) => void;
  submit: (id: string) => void;
  approve: (id: string) => void;
  reject: (id: string, reason: string) => void;
  setExecution: (id: string, status: ExecStatus, evidence?: { note: string; file?: string }) => void;
  updateRenewalNotice: (contractId: string, text: string) => void;
  uploadDocument: (doc: NewDocument) => string;
  addAiDrafts: (contractId: string, proposals: AiProposal[], model: string) => void;
  refreshIntegration: (id: string) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
}

const WorkspaceContext = createContext<Ctx | null>(null);

function loadWs(): Workspace {
  try {
    const raw = localStorage.getItem(WS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Workspace;
      if (parsed.contracts && parsed.obligations && parsed.audit) return parsed;
    }
  } catch {
    /* fall through to seed */
  }
  return createSeedWorkspace();
}

function loadPrefs(): Prefs {
  const fallback: Prefs = { role: 'legal', lang: brand.defaultLanguage, sidebarCollapsed: false };
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (raw) return { ...fallback, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    /* ignore */
  }
  return fallback;
}

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

const schedKey = (s: string) => `sched.${s}`;
const riskKey = (s: string) => `risk.${s}`;

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace>(loadWs);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [drawer, setDrawer] = useState<{ id: string | null; tab: DrawerTab }>({ id: null, tab: 'obligation' });

  useEffect(() => {
    localStorage.setItem(WS_KEY, JSON.stringify(ws));
  }, [ws]);
  useEffect(() => {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    document.documentElement.lang = prefs.lang;
  }, [prefs]);

  const role = prefs.role;
  const actorId = ROLE_PERSON[role];
  const person = personById(actorId)!;

  const entry = (e: Omit<AuditEntry, 'id' | 'ts' | 'actorId' | 'role'>, r: RoleKey = role): AuditEntry => ({
    id: uid('a'),
    ts: nowStamp(),
    actorId: ROLE_PERSON[r],
    role: r,
    ...e,
  });

  const labelFor = (w: Workspace, o: Obligation) => {
    const c = w.contracts.find((x) => x.id === o.contractId);
    return `${c?.counterparty ?? ''} · ${o.clauseRef}`;
  };

  const updateOb = (id: string, fn: (o: Obligation, w: Workspace) => { next: Obligation; log: AuditEntry[] }) => {
    setWs((w) => {
      const o = w.obligations.find((x) => x.id === id);
      if (!o) return w;
      const { next, log } = fn(o, w);
      return { ...w, obligations: w.obligations.map((x) => (x.id === id ? next : x)), audit: [...w.audit, ...log] };
    });
  };

  const ctx: Ctx = {
    ...ws,
    role,
    lang: prefs.lang,
    person,
    sidebarCollapsed: prefs.sidebarCollapsed,
    drawer,
    setRole: (r) => {
      if (r === role) return;
      const from = role;
      setPrefs((p) => ({ ...p, role: r }));
      setWs((w) => ({
        ...w,
        audit: [
          ...w.audit,
          entry(
            {
              action: 'role_switch',
              recordType: 'person',
              recordId: ROLE_PERSON[r],
              recordLabel: personName(ROLE_PERSON[r]),
              field: 'field.role',
              before: `role.${from}`,
              after: `role.${r}`,
            },
            r,
          ),
        ],
      }));
    },
    setLang: (l) => setPrefs((p) => ({ ...p, lang: l })),
    toggleSidebar: () => setPrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed })),
    openObligation: (id, tab = 'obligation') => setDrawer({ id, tab }),
    setDrawerTab: (tab) => setDrawer((d) => ({ ...d, tab })),
    closeDrawer: () => setDrawer((d) => ({ ...d, id: null })),
    resetWorkspace: () => {
      const seed = createSeedWorkspace();
      setDrawer({ id: null, tab: 'obligation' });
      setWs({
        ...seed,
        audit: [
          ...seed.audit,
          entry({ action: 'reset', recordType: 'workspace', recordId: 'workspace', recordLabel: brand.companyName }),
        ],
      });
    },
    saveObligation: (id, patch) =>
      updateOb(id, (o, w) => {
        const label = labelFor(w, o);
        const log: AuditEntry[] = [];
        const fields: { k: keyof ObligationPatch; f: string; fmt?: (v: unknown) => string | null }[] = [
          { k: 'title', f: 'field.title' },
          { k: 'task', f: 'field.task' },
          { k: 'ownerId', f: 'field.owner', fmt: (v) => personName(String(v)) },
          { k: 'scheduleType', f: 'field.scheduleType', fmt: (v) => schedKey(String(v)) },
          { k: 'dueDate', f: 'field.dueDate' },
          { k: 'recurrence', f: 'field.recurrence' },
          { k: 'nextOccurrence', f: 'field.nextOccurrence' },
          { k: 'reminderDate', f: 'field.reminderDate' },
          { k: 'penalty', f: 'field.penalty' },
          { k: 'risk', f: 'field.risk', fmt: (v) => riskKey(String(v)) },
        ];
        for (const { k, f, fmt } of fields) {
          if (!(k in patch)) continue;
          const before = o[k] as unknown;
          const after = patch[k] as unknown;
          if ((before ?? null) === (after ?? null)) continue;
          const conv = (v: unknown) => (v === null || v === undefined || v === '' ? null : fmt ? fmt(v) : String(v));
          log.push(entry({ action: 'edit', recordType: 'obligation', recordId: o.id, recordLabel: label, field: f, before: conv(before), after: conv(after) }));
        }
        let status = o.status;
        if (o.status === 'rejected') {
          status = 'draft';
          log.push(entry({ action: 'edit', recordType: 'obligation', recordId: o.id, recordLabel: label, field: 'field.status', before: 'status.rejected', after: 'status.draft' }));
        }
        if (o.needsReview) {
          log.push(entry({ action: 'edit', recordType: 'obligation', recordId: o.id, recordLabel: label, field: 'field.status', before: 'status.ai_draft', after: 'status.draft' }));
        }
        const changed = log.length > 0;
        const next: Obligation = {
          ...o,
          ...patch,
          status,
          needsReview: false,
          rejectionReason: status === 'draft' ? null : o.rejectionReason,
          lastEditedBy: changed ? actorId : o.lastEditedBy,
          updatedAt: changed ? nowStamp() : o.updatedAt,
        };
        return { next, log };
      }),
    submit: (id) =>
      updateOb(id, (o, w) => ({
        next: { ...o, status: 'submitted' },
        log: [entry({ action: 'submit', recordType: 'obligation', recordId: o.id, recordLabel: labelFor(w, o), field: 'field.status', before: `status.${o.status}`, after: 'status.submitted' })],
      })),
    approve: (id) =>
      updateOb(id, (o, w) => ({
        next: { ...o, status: 'approved', execution: 'open' },
        log: [entry({ action: 'approve', recordType: 'obligation', recordId: o.id, recordLabel: labelFor(w, o), field: 'field.status', before: 'status.submitted', after: 'status.approved' })],
      })),
    reject: (id, reason) =>
      updateOb(id, (o, w) => ({
        next: { ...o, status: 'rejected', rejectionReason: reason },
        log: [entry({ action: 'reject', recordType: 'obligation', recordId: o.id, recordLabel: labelFor(w, o), field: 'field.status', before: 'status.submitted', after: 'status.rejected', note: reason })],
      })),
    setExecution: (id, status, evidence) =>
      updateOb(id, (o, w) => ({
        next: {
          ...o,
          execution: status,
          evidence: status === 'done' && evidence ? { ...evidence, by: actorId, at: nowStamp() } : status === 'done' ? o.evidence : null,
        },
        log: [
          entry({
            action: 'execution',
            recordType: 'obligation',
            recordId: o.id,
            recordLabel: labelFor(w, o),
            field: 'field.execution',
            before: `exec.${o.execution}`,
            after: `exec.${status}`,
            note: evidence ? `${evidence.note}${evidence.file ? ` (${evidence.file})` : ''}` : undefined,
          }),
        ],
      })),
    updateRenewalNotice: (contractId, text) =>
      setWs((w) => {
        const c = w.contracts.find((x) => x.id === contractId);
        if (!c?.renewalNotice || c.renewalNotice.text === text) return w;
        const log = entry({
          action: 'edit',
          recordType: 'notice',
          recordId: contractId,
          recordLabel: `${c.counterparty} · ${c.renewalNotice.clauseRef}`,
          field: 'field.renewalNotice',
          before: c.renewalNotice.text,
          after: text,
        });
        return {
          ...w,
          contracts: w.contracts.map((x) =>
            x.id === contractId && x.renewalNotice
              ? { ...x, renewalNotice: { ...x.renewalNotice, text, updatedBy: actorId, updatedAt: nowStamp() } }
              : x,
          ),
          audit: [...w.audit, log],
        };
      }),
    uploadDocument: (doc) => {
      const id = uid('c');
      const contract: Contract = {
        id,
        title: doc.title,
        file: doc.file,
        counterparty: doc.counterparty,
        site: doc.site,
        ownerId: doc.ownerId,
        extractionStatus: 'not_extracted',
        uploadedAt: nowStamp(),
        uploadedBy: actorId,
        keyTerms: { termStart: doc.termStart, termEnd: doc.termEnd },
        clauses: doc.clauses,
      };
      setWs((w) => ({
        ...w,
        contracts: [...w.contracts, contract],
        audit: [...w.audit, entry({ action: 'upload', recordType: 'contract', recordId: id, recordLabel: doc.counterparty, note: doc.file })],
      }));
      return id;
    },
    addAiDrafts: (contractId, proposals, model) =>
      setWs((w) => {
        const c = w.contracts.find((x) => x.id === contractId);
        const ts = nowStamp();
        const obs: Obligation[] = proposals.map((p) => ({
          id: uid('o'),
          contractId,
          clauseRef: p.clauseRef,
          title: p.title,
          task: p.task,
          ownerId: p.ownerId,
          scheduleType: p.scheduleType,
          dueDate: p.dueDate,
          recurrence: p.recurrence,
          nextOccurrence: p.nextOccurrence,
          reminderDate: p.reminderDate,
          penalty: p.penalty,
          risk: p.risk,
          riskReason: p.riskReason,
          status: 'draft',
          execution: 'open',
          evidence: null,
          rejectionReason: null,
          origin: 'ai',
          needsReview: true,
          createdBy: actorId,
          createdAt: ts,
          lastEditedBy: actorId,
          updatedAt: ts,
        }));
        const log = obs.map((o) =>
          entry({ action: 'ai_draft', recordType: 'obligation', recordId: o.id, recordLabel: `${c?.counterparty ?? ''} · ${o.clauseRef}`, after: 'status.ai_draft', field: 'field.status', note: model }),
        );
        return {
          ...w,
          contracts: w.contracts.map((x) => (x.id === contractId ? { ...x, extractionStatus: 'in_review' } : x)),
          obligations: [...w.obligations, ...obs],
          integrations: w.integrations.map((i) => (i.id === 'replit-ai' ? { ...i, lastSync: ts, records: i.records + obs.length, status: 'connected' } : i)),
          audit: [...w.audit, ...log],
        };
      }),
    refreshIntegration: (id) =>
      setWs((w) => {
        const i = w.integrations.find((x) => x.id === id);
        if (!i) return w;
        const nextStatus = i.status === 'syncing' ? 'connected' : i.status;
        const delta = (i.name.length % 4) + 2;
        return {
          ...w,
          integrations: w.integrations.map((x) => (x.id === id ? { ...x, status: nextStatus, lastSync: nowStamp(), records: x.records + delta } : x)),
          audit: [
            ...w.audit,
            entry({ action: 'integration_refresh', recordType: 'integration', recordId: id, recordLabel: i.name, field: 'field.connection', before: `int.${i.status}`, after: `int.${nextStatus}` }),
          ],
        };
      }),
    markAllRead: () => setWs((w) => ({ ...w, notifications: w.notifications.map((n) => ({ ...n, read: true })) })),
    markRead: (id) => setWs((w) => ({ ...w, notifications: w.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
  };

  return <WorkspaceContext.Provider value={ctx}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): Ctx {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return c;
}
