import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand, type Language } from '@/config/brand';
import { createSeedWorkspace, DEFAULT_PERSON_ID, people } from '@/data/seed';
import { makeEntry } from '@/lib/audit';
import { nowStamp } from '@/lib/clock';
import { scoreOf } from '@/lib/metrics';
import { personById } from '@/lib/people';
import { latestVersion } from '@/lib/workflow';
import type {
  AuditEntry, Change, CriterionKey, IntegrationId, PageContent, PageFormat, Person, PersonId, RefreshItem, WorkspaceData,
} from '@/lib/types';

const KEY = 'kestrel-studio.workspace.v1';
const PERSON_KEY = 'kestrel-studio.person';
const LANG_KEY = 'kestrel-studio.lang';

function load(): WorkspaceData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as WorkspaceData;
  } catch { /* ignore corrupt storage */ }
  return createSeedWorkspace();
}

type NoteFields = Partial<{ hypothesis: string; proposedFix: string; investigationNote: string }>;

interface WorkspaceCtx {
  data: WorkspaceData;
  lang: Language;
  person: Person;
  setLang: (l: Language) => void;
  switchPerson: (id: PersonId) => void;
  toggleChecklist: (pageId: string, key: CriterionKey) => { before: number; after: number; value: boolean };
  updateNotes: (pageId: string, fields: NoteFields) => void;
  assignOwner: (pageId: string, ownerId: PersonId) => void;
  reschedule: (pageId: string, date: string) => void;
  openRefresh: (pageId: string) => { created: boolean };
  saveVersion: (pageId: string, content: PageContent, format: PageFormat, aiAssisted: boolean) => number;
  recordAiDraft: (pageId: string, model: string) => void;
  submit: (pageId: string) => number;
  approve: (pageId: string) => number;
  reject: (pageId: string, reason: string) => number;
  refreshIntegration: (id: IntegrationId) => void;
  markNotification: (id: string) => void;
  markAllNotifications: () => void;
  logExport: (type: 'pack' | 'audit', label: string, detail: string) => void;
  reset: () => void;
}

const Ctx = createContext<WorkspaceCtx | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(load);
  const ref = useRef(data);
  const [lang, setLangState] = useState<Language>(() => (localStorage.getItem(LANG_KEY) as Language) || brand.defaultLanguage);
  const [personId, setPersonId] = useState<PersonId>(() => {
    const id = localStorage.getItem(PERSON_KEY) as PersonId | null;
    return id && people.some((p) => p.id === id) ? id : DEFAULT_PERSON_ID;
  });
  const person = personById(personId);
  const personRef = useRef(person);
  personRef.current = person;

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const commit = useCallback((fn: (d: WorkspaceData) => WorkspaceData) => {
    const next = fn(ref.current);
    ref.current = next;
    setData(next);
  }, []);
  const append = (d: WorkspaceData, e: AuditEntry): WorkspaceData => ({ ...d, audit: [...d.audit, e] });
  const pageOf = (id: string) => ref.current.pages.find((p) => p.id === id)!;
  const refreshOf = (pageId: string) => ref.current.refreshes.find((r) => r.pageId === pageId);
  const patchRefresh = (d: WorkspaceData, pageId: string, fn: (r: RefreshItem) => RefreshItem): WorkspaceData => ({
    ...d, refreshes: d.refreshes.map((r) => (r.pageId === pageId ? fn(r) : r)),
  });
  const me = () => personRef.current.id;

  const api = useMemo<Omit<WorkspaceCtx, 'data' | 'lang' | 'person'>>(() => ({
    setLang: (l) => { localStorage.setItem(LANG_KEY, l); setLangState(l); },
    switchPerson: (id) => {
      const before = personRef.current;
      if (before.id === id) return;
      localStorage.setItem(PERSON_KEY, id);
      const after = personById(id);
      commit((d) => append(d, makeEntry(id, 'role_switch', { type: 'person', label: `${after.firstName} ${after.lastName}` }, [
        { field: 'person', kind: 'person', before: before.id, after: id },
        { field: 'role', kind: 'role', before: before.role, after: after.role },
      ])));
      setPersonId(id);
    },
    toggleChecklist: (pageId, key) => {
      const p = pageOf(pageId);
      const before = scoreOf(p.checklist);
      const checklist = { ...p.checklist, [key]: !p.checklist[key] };
      const after = scoreOf(checklist);
      commit((d) => append({ ...d, pages: d.pages.map((x) => (x.id === pageId ? { ...x, checklist } : x)) },
        makeEntry(me(), 'edit', { type: 'page', label: p.url, ref: p.id }, [
          { field: `checklist.${key}`, kind: 'bool', before: String(p.checklist[key]), after: String(checklist[key]) },
          { field: 'score', kind: 'score', before: String(before), after: String(after) },
        ])));
      return { before, after, value: checklist[key] };
    },
    updateNotes: (pageId, fields) => {
      const p = pageOf(pageId);
      const changes: Change[] = (Object.keys(fields) as (keyof NoteFields)[])
        .filter((k) => fields[k] !== undefined && fields[k] !== p[k])
        .map((k) => ({ field: k, kind: 'text', before: p[k], after: fields[k] as string }));
      if (!changes.length) return;
      commit((d) => append({ ...d, pages: d.pages.map((x) => (x.id === pageId ? { ...x, ...fields } : x)) },
        makeEntry(me(), 'edit', { type: 'page', label: p.url, ref: p.id }, changes)));
    },
    assignOwner: (pageId, ownerId) => {
      const p = pageOf(pageId);
      if (p.ownerId === ownerId) return;
      commit((d) => append(patchRefresh({ ...d, pages: d.pages.map((x) => (x.id === pageId ? { ...x, ownerId } : x)) }, pageId, (r) => ({ ...r, ownerId })),
        makeEntry(me(), 'edit', { type: 'page', label: p.url, ref: p.id }, [{ field: 'owner', kind: 'person', before: p.ownerId, after: ownerId }])));
    },
    reschedule: (pageId, date) => {
      const r = refreshOf(pageId);
      if (!r || r.dueDate === date) return;
      commit((d) => append(patchRefresh(d, pageId, (x) => ({ ...x, dueDate: date })),
        makeEntry(me(), 'edit', { type: 'refresh', label: pageOf(pageId).url, ref: pageId }, [{ field: 'dueDate', kind: 'date', before: r.dueDate, after: date }])));
    },
    openRefresh: (pageId) => {
      if (refreshOf(pageId)) return { created: false };
      const p = pageOf(pageId);
      const at = nowStamp();
      const due = '2026-12-11';
      const item: RefreshItem = {
        id: `rf-${pageId}`, pageId, format: p.type, ownerId: p.ownerId, dueDate: due, status: 'backlog', versions: [],
        createdBy: me(), createdAt: at, lastEditedBy: me(), submittedVersion: null, decisions: [],
      };
      commit((d) => append({ ...d, refreshes: [...d.refreshes, item] }, makeEntry(me(), 'create', { type: 'refresh', label: p.url, ref: pageId }, [
        { field: 'status', kind: 'status', before: '', after: 'backlog' },
        { field: 'owner', kind: 'person', before: '', after: p.ownerId },
        { field: 'dueDate', kind: 'date', before: '', after: due },
      ])));
      return { created: true };
    },
    saveVersion: (pageId, content, format, aiAssisted) => {
      if (!refreshOf(pageId)) api.openRefresh(pageId);
      const r = refreshOf(pageId)!;
      const n = r.versions.length + 1;
      const changes: Change[] = [{ field: 'version', kind: 'number', before: String(n - 1), after: String(n) }];
      if (r.status !== 'draft') changes.push({ field: 'status', kind: 'status', before: r.status, after: 'draft' });
      if (r.format !== format) changes.push({ field: 'format', kind: 'format', before: r.format, after: format });
      commit((d) => append(patchRefresh(d, pageId, (x) => ({
        ...x, format, status: 'draft', lastEditedBy: me(),
        versions: [...x.versions, { number: n, format, content, savedBy: me(), savedAt: nowStamp(), aiAssisted }],
      })), makeEntry(me(), 'save_version', { type: 'refresh', label: pageOf(pageId).url, ref: pageId }, changes)));
      return n;
    },
    recordAiDraft: (pageId, model) => {
      const count = ref.current.aiDrafts;
      commit((d) => append({
        ...d, aiDrafts: count + 1,
        integrations: d.integrations.map((i) => (i.id === 'replit_ai' ? { ...i, records: i.records + 1, lastSync: nowStamp() } : i)),
      }, makeEntry(me(), 'ai_draft', { type: 'refresh', label: pageOf(pageId).url, ref: pageId },
        [{ field: 'drafts', kind: 'number', before: String(count), after: String(count + 1) }], model)));
    },
    submit: (pageId) => {
      const r = refreshOf(pageId)!;
      const n = latestVersion(r)!.number;
      commit((d) => append(patchRefresh(d, pageId, (x) => ({
        ...x, status: 'submitted', submittedVersion: n, decisions: [...x.decisions, { kind: 'submit', by: me(), at: nowStamp(), version: n }],
      })), makeEntry(me(), 'submit', { type: 'refresh', label: pageOf(pageId).url, ref: pageId }, [
        { field: 'status', kind: 'status', before: r.status, after: 'submitted' },
        { field: 'version', kind: 'number', before: '', after: String(n) },
      ])));
      return n;
    },
    approve: (pageId) => {
      const r = refreshOf(pageId)!;
      const n = r.submittedVersion ?? 0;
      commit((d) => append(patchRefresh(d, pageId, (x) => ({
        ...x, status: 'approved', decisions: [...x.decisions, { kind: 'approve', by: me(), at: nowStamp(), version: n }],
      })), makeEntry(me(), 'approve', { type: 'refresh', label: pageOf(pageId).url, ref: pageId }, [
        { field: 'status', kind: 'status', before: 'submitted', after: 'approved' },
      ])));
      return n;
    },
    reject: (pageId, reason) => {
      const r = refreshOf(pageId)!;
      const n = r.submittedVersion ?? 0;
      commit((d) => append(patchRefresh(d, pageId, (x) => ({
        ...x, status: 'rejected', decisions: [...x.decisions, { kind: 'reject', by: me(), at: nowStamp(), version: n, reason }],
      })), makeEntry(me(), 'reject', { type: 'refresh', label: pageOf(pageId).url, ref: pageId }, [
        { field: 'status', kind: 'status', before: 'submitted', after: 'rejected' },
      ], reason)));
      return n;
    },
    refreshIntegration: (id) => {
      const i = ref.current.integrations.find((x) => x.id === id)!;
      const at = nowStamp();
      commit((d) => append({ ...d, integrations: d.integrations.map((x) => (x.id === id ? { ...x, lastSync: at } : x)) },
        makeEntry(me(), 'integration_refresh', { type: 'integration', label: i.name, ref: id }, [
          { field: 'lastSync', kind: 'datetime', before: i.lastSync, after: at },
          { field: 'records', kind: 'number', before: String(i.records), after: String(i.records) },
        ])));
    },
    markNotification: (id) => commit((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    markAllNotifications: () => commit((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
    logExport: (type, label, detail) => commit((d) => append(d, makeEntry(me(), 'export', { type, label }, [], detail))),
    reset: () => {
      const seed = createSeedWorkspace();
      commit(() => append(seed, makeEntry(me(), 'reset', { type: 'workspace', label: brand.appName })));
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [commit]);

  const value = useMemo<WorkspaceCtx>(() => ({ data, lang, person, ...api }), [data, lang, person, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorkspace(): WorkspaceCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return c;
}
