import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { brand, storageKey, type Lang } from '@/config/brand';
import { createSeedState } from '@/data/seed';
import type {
  AuditAction, AuditValue, ExportMapping, IntegrationId, Job, JobRole, JobValues, Pack, Person, RenewalDecision, State,
} from '@/lib/types';
import { current, findPack, jobRow, packIdFor, packJobs, rateSnapshot, snapshotJobs, sumTotals, totalOf } from '@/lib/costing';
import { fullName } from '@/lib/permissions';
import { nowStamp } from '@/lib/format';

function load(): State {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s && s.schema === 1 && Array.isArray(s.jobs)) {
        // never persist a transient syncing state
        return { ...s, integrations: s.integrations.map((i) => (i.status === 'syncing' ? { ...i, status: i.id === 'jira' ? 'warning' : 'connected' } : i)) };
      }
    }
  } catch {
    /* fall through to seed */
  }
  return createSeedState();
}

const who = (s: State): Person => s.people.find((p) => p.id === s.currentPersonId) ?? s.people[0];

function withAudit(s: State, action: AuditAction, record: string, before?: Record<string, AuditValue>, after?: Record<string, AuditValue>): State {
  const p = who(s);
  const seq = s.auditSeq + 1;
  return {
    ...s,
    auditSeq: seq,
    audit: [{ id: `AUD-${String(seq).padStart(4, '0')}`, at: nowStamp(s.today, brand.timeZone), person: fullName(p), role: p.role, action, record, before, after }, ...s.audit],
  };
}

function ensurePack(s: State, site: string, period: string): State {
  if (findPack(s.packs, site, period)) return s;
  const code = s.sites.find((x) => x.name === site)?.code ?? site.slice(0, 3).toUpperCase();
  const at = nowStamp(s.today, brand.timeZone);
  const by = fullName(who(s));
  const pack: Pack = {
    id: packIdFor(code, period), site, period, status: 'draft', createdBy: by, createdAt: at, lastEditedBy: by, lastEditedAt: at,
    note: '', snapshots: [], history: [{ at, by, action: 'create', to: 'draft' }],
  };
  return { ...s, packs: [...s.packs, pack] };
}

/** Marks the site-month pack as edited by the current person. A rejected pack goes back to Draft. */
function touchPack(s: State, site: string, period: string, action: AuditAction): State {
  const pack = findPack(s.packs, site, period);
  if (!pack) return s;
  const at = nowStamp(s.today, brand.timeZone);
  const by = fullName(who(s));
  const reopened = pack.status === 'rejected';
  const next: Pack = {
    ...pack, lastEditedBy: by, lastEditedAt: at, status: reopened ? 'draft' : pack.status,
    history: [...pack.history, reopened ? { at, by, action, from: 'rejected', to: 'draft' } : { at, by, action }],
  };
  let out: State = { ...s, packs: s.packs.map((p) => (p.id === pack.id ? next : p)) };
  if (reopened) out = withAudit(out, 'edit', pack.id, { status: 'rejected' }, { status: 'draft' });
  return out;
}

export interface JobInput extends JobValues { site: string; period: string; role: JobRole; workbookTotal: number; explanation: string }

function useStoreImpl() {
  const [state, setState] = useState<State>(load);
  const [syncing, setSyncing] = useState<Partial<Record<IntegrationId, boolean>>>({});
  const ref = useRef(state);
  const commit = (next: State) => {
    ref.current = next;
    setState(next);
  };

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      /* storage full or unavailable */
    }
    document.documentElement.lang = state.lang;
  }, [state]);

  const me = who(state);

  const actions = {
    switchPerson(id: string) {
      const s = ref.current;
      if (id === s.currentPersonId) return;
      const prev = who(s);
      let next: State = { ...s, currentPersonId: id };
      const p = who(next);
      next = withAudit(next, 'role_switch', fullName(p), { person: fullName(prev), role: prev.role }, { person: fullName(p), role: p.role });
      commit(next);
    },
    setLang(lang: Lang) {
      commit({ ...ref.current, lang });
    },
    setTolerance(tolerance: number) {
      if (!Number.isFinite(tolerance) || tolerance < 0) return;
      commit({ ...ref.current, tolerance: Math.round(tolerance * 100) / 100 });
    },
    createJob(input: JobInput): string {
      let s = ref.current;
      const n = Math.max(0, ...s.jobs.map((j) => parseInt(j.id.replace(/\D/g, ''), 10) || 0)) + 1;
      const id = `JOB-${String(n).padStart(3, '0')}`;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      s = ensurePack(s, input.site, input.period);
      const v: JobValues = { hours: input.hours, rate: input.rate, parts: input.parts, travel: input.travel };
      const job: Job = {
        id, site: input.site, period: input.period, role: input.role, workbookTotal: input.workbookTotal, explanation: input.explanation,
        createdBy: by, createdAt: at, lastEditedBy: by, lastEditedAt: at, versions: [{ version: 1, ...v, savedBy: by, savedAt: at }],
      };
      s = { ...s, jobs: [...s.jobs, job] };
      s = touchPack(s, input.site, input.period, 'create');
      s = withAudit(s, 'create', id, undefined, {
        site: input.site, period: input.period, jobRole: input.role, ...v, total: totalOf(v), workbookTotal: input.workbookTotal,
      });
      commit(s);
      return id;
    },
    saveJobVersion(jobId: string, values: JobValues, workbookTotal: number) {
      let s = ref.current;
      const job = s.jobs.find((j) => j.id === jobId);
      if (!job) return;
      const prev = current(job);
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      const version = prev.version + 1;
      const updated: Job = { ...job, workbookTotal, lastEditedBy: by, lastEditedAt: at, versions: [...job.versions, { version, ...values, savedBy: by, savedAt: at }] };
      s = { ...s, jobs: s.jobs.map((j) => (j.id === jobId ? updated : j)) };
      s = touchPack(s, job.site, job.period, 'save_version');
      const before: Record<string, AuditValue> = { version: prev.version };
      const after: Record<string, AuditValue> = { version };
      (['hours', 'rate', 'parts', 'travel'] as const).forEach((k) => {
        if (prev[k] !== values[k]) { before[k] = prev[k]; after[k] = values[k]; }
      });
      if (job.workbookTotal !== workbookTotal) { before.workbookTotal = job.workbookTotal; after.workbookTotal = workbookTotal; }
      before.total = totalOf(prev); after.total = totalOf(values);
      s = withAudit(s, 'save_version', jobId, before, after);
      commit(s);
    },
    saveExplanation(jobId: string, text: string) {
      let s = ref.current;
      const job = s.jobs.find((j) => j.id === jobId);
      if (!job) return;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      s = { ...s, jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, explanation: text, lastEditedBy: by, lastEditedAt: at } : j)) };
      s = touchPack(s, job.site, job.period, 'edit');
      s = withAudit(s, 'edit', jobId, { explanation: job.explanation || null }, { explanation: text });
      commit(s);
    },
    recordAiDraft(packId: string, text: string, model: string) {
      let s = ref.current;
      s = { ...s, integrations: s.integrations.map((i) => (i.id === 'ai' ? { ...i, records: i.records + 1, lastSync: nowStamp(s.today, brand.timeZone) } : i)) };
      s = withAudit(s, 'ai_draft', packId, undefined, { note: text, model });
      commit(s);
    },
    savePackNote(packId: string, note: string) {
      let s = ref.current;
      const pack = s.packs.find((p) => p.id === packId);
      if (!pack) return;
      s = { ...s, packs: s.packs.map((p) => (p.id === packId ? { ...p, note } : p)) };
      s = touchPack(s, pack.site, pack.period, 'edit');
      s = withAudit(s, 'edit', packId, { note: pack.note || null }, { note });
      commit(s);
    },
    submitPack(packId: string) {
      let s = ref.current;
      const pack = s.packs.find((p) => p.id === packId);
      if (!pack) return;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      const jobs = packJobs(s.jobs, pack);
      const t = sumTotals(jobs.map((j) => jobRow(j, s.packs, s.tolerance)));
      const version = pack.snapshots.length + 1;
      const next: Pack = {
        ...pack, status: 'submitted', submittedBy: by, submittedAt: at, approvedBy: undefined, approvedAt: undefined,
        snapshots: [...pack.snapshots, { version, submittedBy: by, submittedAt: at, total: t.total, workbookTotal: t.workbook, jobs: snapshotJobs(jobs), rates: rateSnapshot(s.rates, pack.site, pack.period), note: pack.note }],
        history: [...pack.history, { at, by, action: 'submit', from: pack.status, to: 'submitted', detail: `v${version}` }],
      };
      s = { ...s, packs: s.packs.map((p) => (p.id === packId ? next : p)) };
      s = withAudit(s, 'submit', packId, { status: pack.status }, { status: 'submitted', version, total: t.total });
      commit(s);
    },
    approvePack(packId: string) {
      let s = ref.current;
      const pack = s.packs.find((p) => p.id === packId);
      if (!pack) return;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      s = { ...s, packs: s.packs.map((p) => (p.id === packId ? { ...p, status: 'approved', approvedBy: by, approvedAt: at, history: [...p.history, { at, by, action: 'approve', from: p.status, to: 'approved' }] } : p)) };
      s = { ...s, notifications: s.notifications.map((n) => (n.params.pack === packId ? { ...n, read: true } : n)) };
      s = withAudit(s, 'approve', packId, { status: pack.status }, { status: 'approved' });
      commit(s);
    },
    rejectPack(packId: string, reason: string) {
      let s = ref.current;
      const pack = s.packs.find((p) => p.id === packId);
      if (!pack) return;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      s = { ...s, packs: s.packs.map((p) => (p.id === packId ? { ...p, status: 'rejected', rejectedBy: by, rejectedAt: at, rejectionReason: reason, history: [...p.history, { at, by, action: 'reject', from: p.status, to: 'rejected', detail: reason }] } : p)) };
      s = withAudit(s, 'reject', packId, { status: pack.status }, { status: 'rejected', reason });
      commit(s);
    },
    saveRate(input: { role: JobRole; site: string; oldRate: number | null; newRate: number; effectiveDate: string; reason: string }, id?: string): string {
      let s = ref.current;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      if (id) {
        const r = s.rates.find((x) => x.id === id);
        if (!r) return id;
        s = { ...s, rates: s.rates.map((x) => (x.id === id ? { ...x, ...input } : x)) };
        s = withAudit(s, 'rate_change', id,
          { jobRole: r.role, site: r.site, rate: r.newRate, effectiveDate: r.effectiveDate, reason: r.reason },
          { jobRole: input.role, site: input.site, rate: input.newRate, effectiveDate: input.effectiveDate, reason: input.reason });
        commit(s);
        return id;
      }
      const n = Math.max(0, ...s.rates.map((r) => parseInt(r.id.replace(/\D/g, ''), 10) || 0)) + 1;
      const newId = `R-${String(n).padStart(3, '0')}`;
      s = { ...s, rates: [...s.rates, { id: newId, ...input, author: by, createdAt: at }] };
      s = withAudit(s, 'rate_change', newId, { jobRole: input.role, site: input.site, rate: input.oldRate }, { jobRole: input.role, site: input.site, rate: input.newRate, effectiveDate: input.effectiveDate, reason: input.reason });
      commit(s);
      return newId;
    },
    saveMapping(mapping: ExportMapping) {
      let s = ref.current;
      const before: Record<string, AuditValue> = {};
      const after: Record<string, AuditValue> = {};
      (Object.keys(mapping) as (keyof ExportMapping)[]).forEach((k) => {
        if (s.mapping[k] !== mapping[k]) { before[k] = s.mapping[k]; after[k] = mapping[k]; }
      });
      s = { ...s, mapping };
      s = withAudit(s, 'mapping_saved', 'EXPORT-MAPPING', before, after);
      commit(s);
    },
    addSite(name: string): { ok: boolean; code?: string } {
      let s = ref.current;
      const clean = name.trim();
      if (!clean || s.sites.some((x) => x.name.toLowerCase() === clean.toLowerCase())) return { ok: false };
      const base = clean.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');
      let code = base;
      let i = 1;
      while (s.sites.some((x) => x.code === code)) code = base.slice(0, 2) + String(i++);
      s = { ...s, sites: [...s.sites, { name: clean, code }] };
      s = withAudit(s, 'site_added', clean, undefined, { site: clean, code });
      commit(s);
      return { ok: true, code };
    },
    logExport(record: string, after: Record<string, AuditValue>) {
      commit(withAudit(ref.current, 'export', record, undefined, after));
    },
    recordRenewal(decision: RenewalDecision, note: string) {
      let s = ref.current;
      const at = nowStamp(s.today, brand.timeZone);
      const by = fullName(who(s));
      const before = s.renewal.status;
      s = { ...s, renewal: { ...s.renewal, status: decision, decision: { by, at, note, decision } } };
      s = { ...s, notifications: s.notifications.map((n) => (n.kind === 'renewalPending' ? { ...n, read: true } : n)) };
      s = withAudit(s, 'renewal_decision', 'RENEWAL-2027', { decision: before }, { decision, note });
      commit(s);
    },
    refreshIntegration(id: IntegrationId): Promise<void> {
      setSyncing((x) => ({ ...x, [id]: true }));
      return new Promise((resolve) => {
        setTimeout(() => {
          let s = ref.current;
          const it = s.integrations.find((i) => i.id === id);
          if (it) {
            const bump = id === 'm365' ? 3 + Math.floor(Math.random() * 9) : id === 'xero' ? 1 + Math.floor(Math.random() * 4) : Math.floor(Math.random() * 3);
            const at = nowStamp(s.today, brand.timeZone);
            s = { ...s, integrations: s.integrations.map((i) => (i.id === id ? { ...i, lastSync: at, records: i.records + bump } : i)) };
            s = withAudit(s, 'integration_refresh', it.name, { records: it.records, lastSync: it.lastSync }, { records: it.records + bump, lastSync: at, integrationStatus: it.status });
            commit(s);
          }
          setSyncing((x) => ({ ...x, [id]: false }));
          resolve();
        }, 2000);
      });
    },
    markNotificationRead(id: string) {
      const s = ref.current;
      commit({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
    },
    markAllRead() {
      const s = ref.current;
      commit({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) });
    },
    reset() {
      const s = ref.current;
      const seed = createSeedState();
      let next: State = { ...seed, lang: s.lang, currentPersonId: s.currentPersonId };
      next = withAudit(next, 'reset', 'WORKSPACE', undefined, { jobs: seed.jobs.length, packs: seed.packs.length });
      commit(next);
    },
  };

  return { state, me, syncing, ...actions };
}

export type Store = ReturnType<typeof useStoreImpl>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useStoreImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** Convenience selector for computed job rows */
export function useJobRows() {
  const { state } = useStore();
  return useMemo(() => state.jobs.map((j) => jobRow(j, state.packs, state.tolerance)), [state.jobs, state.packs, state.tolerance]);
}
