import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, History, Lock, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canChangeJobRate, canCreateJob, canEditJob, canEditSite, type Check } from '@/lib/permissions';
import { current, diffEur, diffPct, findPack, isException, labourOf, rateFor, totalOf } from '@/lib/costing';
import { JOB_ROLES, type JobRole, type JobValues } from '@/lib/types';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DiffPct, EmptyState, Field, GuardedButton, Hint, Mono, StatusBadge } from '@/components/common';
import { PackReconciliation } from '@/components/pack-reconciliation';
import { cn } from '@/lib/utils';

type Form = { hours: string; rate: string; parts: string; travel: string; workbook: string };
const toNum = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));

export function JobDrawer({ target, onClose, onOpenPack, onCreated }: { target: string | null; onClose: () => void; onOpenPack: (id: string) => void; onCreated: (id: string) => void }) {
  const { t } = useT();
  return (
    <Sheet open={!!target} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[700px]" data-testid="drawer-job">
        {target === 'new' ? <NewJob onCreated={onCreated} /> : target ? <ExistingJob id={target} onOpenPack={onOpenPack} /> : null}
        <SheetDescription className="sr-only">{t('job.drawerDescription')}</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}

function Formula({ v }: { v: JobValues }) {
  const { eur, num } = useT();
  const valid = [v.hours, v.rate, v.parts, v.travel].every(Number.isFinite);
  return (
    <div className="rounded-md bg-primary px-4 py-3 text-primary-foreground" data-testid="text-formula">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">total = hours × rate + parts + travel</div>
      <div className="num mt-1 font-mono text-[15px]">
        {valid ? (
          <>
            {num(v.hours, 0)} × {eur(v.rate)} + {eur(v.parts)} + {eur(v.travel)} = <span className="font-semibold text-accent">{eur(totalOf(v))}</span>
          </>
        ) : (
          '—'
        )}
      </div>
    </div>
  );
}

function NumField({ label, value, onChange, check, testId, suffix }: { label: string; value: string; onChange: (s: string) => void; check: Check; testId: string; suffix?: string }) {
  const { t } = useT();
  return (
    <Field label={label}>
      <Hint text={check.ok ? null : check.reason ? t(check.reason) : null}>
        <div className="relative">
          <Input type="number" inputMode="decimal" step="0.5" min="0" value={value} disabled={!check.ok} onChange={(e) => onChange(e.target.value)} className="num h-9 bg-card pr-10" data-testid={testId} />
          {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
        </div>
      </Hint>
    </Field>
  );
}

function NewJob({ onCreated }: { onCreated: (id: string) => void }) {
  const store = useStore();
  const { state, me } = store;
  const { t, jobRole, period: fmtP, eur } = useT();
  const periods = useMemo(() => {
    const ps = new Set(state.jobs.map((j) => j.period));
    ps.add(state.today.slice(0, 7));
    ps.add('2026-12');
    return Array.from(ps).sort().reverse();
  }, [state.jobs, state.today]);
  const [site, setSite] = useState(state.sites[0]?.name ?? '');
  const [period, setPeriod] = useState(state.today.slice(0, 7));
  const [role, setRole] = useState<JobRole>('technician');
  const [rateTouched, setRateTouched] = useState(false);
  const [f, setF] = useState<Form>({ hours: '', rate: '', parts: '', travel: '', workbook: '' });
  const [explanation, setExplanation] = useState('');
  const suggested = rateFor(state.rates, role, site, period);
  useEffect(() => {
    if (!rateTouched && suggested) setF((x) => ({ ...x, rate: String(suggested.newRate) }));
  }, [suggested?.id, suggested?.newRate, rateTouched]); // eslint-disable-line react-hooks/exhaustive-deps

  const pack = findPack(state.packs, site, period);
  const create = canCreateJob(me);
  const siteCheck = canEditSite(me, site, pack?.status);
  const allowed: Check = !create.ok ? create : siteCheck;
  const v: JobValues = { hours: toNum(f.hours), rate: toNum(f.rate), parts: toNum(f.parts), travel: toNum(f.travel) };
  const wb = toNum(f.workbook);
  const valid = v.hours > 0 && v.rate > 0 && v.parts >= 0 && v.travel >= 0 && wb >= 0;
  const set = (k: keyof Form) => (s: string) => setF((x) => ({ ...x, [k]: s }));

  return (
    <>
      <SheetHeader className="border-b border-border bg-card px-6 py-4 text-left">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(35_60%_38%)]">{t('job.newEyebrow')}</div>
        <SheetTitle className="text-lg text-primary">{t('job.newTitle')}</SheetTitle>
      </SheetHeader>
      <div className="flex-1 space-y-4 overflow-y-auto scroll-thin px-6 py-5">
        <div className="grid grid-cols-3 gap-3">
          <Field label={t('col.site')}>
            <Select value={site} onValueChange={setSite}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-new-site"><SelectValue /></SelectTrigger>
              <SelectContent>{state.sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t('col.period')}>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-new-period"><SelectValue /></SelectTrigger>
              <SelectContent>{periods.map((p) => <SelectItem key={p} value={p}>{fmtP(p)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t('col.role')}>
            <Select value={role} onValueChange={(r) => setRole(r as JobRole)}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-new-role"><SelectValue /></SelectTrigger>
              <SelectContent>{JOB_ROLES.map((r) => <SelectItem key={r} value={r}>{jobRole(r)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </div>
        {pack && !siteCheck.ok && siteCheck.reason && (
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground"><Lock className="h-3.5 w-3.5" />{t(siteCheck.reason)}</div>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <NumField label={t('col.hours')} value={f.hours} onChange={set('hours')} check={allowed} testId="input-hours" suffix="h" />
          <NumField label={t('col.rate')} value={f.rate} onChange={(s) => { setRateTouched(true); set('rate')(s); }} check={allowed} testId="input-rate" suffix="€/h" />
          <NumField label={t('col.parts')} value={f.parts} onChange={set('parts')} check={allowed} testId="input-parts" suffix="€" />
          <NumField label={t('col.travel')} value={f.travel} onChange={set('travel')} check={allowed} testId="input-travel" suffix="€" />
        </div>
        {suggested && (
          <div className="text-[11px] text-muted-foreground">{t('job.rateSuggested', { rate: eur(suggested.newRate), id: suggested.id })}</div>
        )}
        <Formula v={v} />
        <div className="grid grid-cols-2 gap-3">
          <NumField label={t('col.workbook')} value={f.workbook} onChange={set('workbook')} check={allowed} testId="input-workbook" suffix="€" />
          <div className="flex items-end pb-1 text-xs text-muted-foreground">{valid && wb > 0 ? <span className="flex items-center gap-2">{t('col.diffPct')}: <DiffPct pct={diffPct(totalOf(v), wb)} exception={isException(totalOf(v), wb, state.tolerance)} /></span> : null}</div>
        </div>
        <Field label={t('job.explanation')}>
          <Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={2} className="bg-card text-[13px]" disabled={!allowed.ok} data-testid="textarea-new-explanation" />
        </Field>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-border bg-card px-6 py-3">
        <GuardedButton
          check={allowed}
          disabled={!valid}
          onClick={() => {
            const id = store.createJob({ site, period, role, ...v, workbookTotal: wb, explanation: explanation.trim() });
            toast.success(t('toast.jobCreated', { id }), { description: `${site} · ${fmtP(period)} · ${eur(totalOf(v))}` });
            onCreated(id);
          }}
          data-testid="button-create-job"
        >
          <Plus />{t('job.create')}
        </GuardedButton>
      </div>
    </>
  );
}

function ExistingJob({ id, onOpenPack }: { id: string; onOpenPack: (id: string) => void }) {
  const store = useStore();
  const { state, me } = store;
  const { t, eur, num, pct, period, jobRole, dateTime, signedEur } = useT();
  const job = state.jobs.find((j) => j.id === id);
  const [tab, setTab] = useState('inputs');
  const [f, setF] = useState<Form>({ hours: '', rate: '', parts: '', travel: '', workbook: '' });
  const [explanation, setExplanation] = useState('');
  const initFor = useRef<string | null>(null);
  const cur = job ? current(job) : null;
  const resetForm = () => {
    if (!job || !cur) return;
    setF({ hours: String(cur.hours), rate: String(cur.rate), parts: String(cur.parts), travel: String(cur.travel), workbook: String(job.workbookTotal) });
    setExplanation(job.explanation);
  };
  useEffect(() => {
    if (job && initFor.current !== job.id) {
      initFor.current = job.id;
      resetForm();
      setTab('inputs');
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!job || !cur) {
    return <div className="p-8"><EmptyState icon={<History />} title={t('job.notFound')} body={t('job.notFoundBody', { id })} /></div>;
  }
  const pack = findPack(state.packs, job.site, job.period);
  const editCheck = canEditJob(me, job, pack);
  const rateCheck = canChangeJobRate(me, job, pack);
  const v: JobValues = { hours: toNum(f.hours), rate: toNum(f.rate), parts: toNum(f.parts), travel: toNum(f.travel) };
  const wb = toNum(f.workbook);
  const changed = v.hours !== cur.hours || v.rate !== cur.rate || v.parts !== cur.parts || v.travel !== cur.travel || wb !== job.workbookTotal;
  const valid = v.hours > 0 && v.rate > 0 && v.parts >= 0 && v.travel >= 0 && wb >= 0;
  const wbCheck: Check = editCheck.ok && me.role !== 'controller' ? { ok: false, reason: 'reason.workbookControllerOnly' } : editCheck;
  const saveCheck: Check = !editCheck.ok ? editCheck : v.rate !== cur.rate && !rateCheck.ok ? rateCheck : !changed ? { ok: false, reason: 'reason.noChanges' } : editCheck;
  const savedTotal = totalOf(cur);
  const previewTotal = valid ? totalOf(v) : savedTotal;
  const set = (k: keyof Form) => (s: string) => setF((x) => ({ ...x, [k]: s }));
  const total = savedTotal;
  const d = diffEur(total, job.workbookTotal);
  const dp = diffPct(total, job.workbookTotal);
  const exc = isException(total, job.workbookTotal, state.tolerance);
  const explDirty = explanation !== job.explanation;

  return (
    <>
      <SheetHeader className="border-b border-border bg-card px-6 py-4 text-left">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(35_60%_38%)]">
          {job.site} · {period(job.period)}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SheetTitle className="font-mono text-xl text-primary" data-testid="text-job-id">{job.id}</SheetTitle>
          {pack && <StatusBadge status={pack.status} />}
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">v{cur.version}</span>
          <span className="text-xs text-muted-foreground">{jobRole(job.role)}</span>
        </div>
        <div className="flex flex-wrap gap-x-4 text-[11px] text-muted-foreground">
          <span>{t('job.createdBy', { name: job.createdBy, at: dateTime(job.createdAt) })}</span>
          <span>{t('job.lastEditedBy', { name: job.lastEditedBy, at: dateTime(job.lastEditedAt) })}</span>
        </div>
      </SheetHeader>

      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-6 mt-3 w-fit">
          <TabsTrigger value="inputs" data-testid="tab-inputs">{t('tab.inputs')}</TabsTrigger>
          <TabsTrigger value="versions" data-testid="tab-versions">{t('tab.versions')} <span className="ml-1 text-muted-foreground">{job.versions.length}</span></TabsTrigger>
          <TabsTrigger value="recon" data-testid="tab-reconciliation">{t('tab.reconciliation')}</TabsTrigger>
        </TabsList>

        <TabsContent value="inputs" className="mt-0 flex-1 overflow-y-auto scroll-thin px-6 py-4 data-[state=active]:flex data-[state=active]:flex-col">
          {!editCheck.ok && editCheck.reason && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-border bg-muted/70 px-3 py-2 text-xs text-muted-foreground" data-testid="notice-locked">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t(editCheck.reason)}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <NumField label={t('col.hours')} value={f.hours} onChange={set('hours')} check={editCheck} testId="input-hours" suffix="h" />
            <NumField label={t('col.rate')} value={f.rate} onChange={set('rate')} check={rateCheck} testId="input-rate" suffix="€/h" />
            <NumField label={t('col.parts')} value={f.parts} onChange={set('parts')} check={editCheck} testId="input-parts" suffix="€" />
            <NumField label={t('col.travel')} value={f.travel} onChange={set('travel')} check={editCheck} testId="input-travel" suffix="€" />
          </div>
          <div className="mt-4"><Formula v={v} /></div>
          <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border">
            <div className="bg-card px-3 py-2"><div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t('job.savedTotal', { v: cur.version })}</div><div className="num text-[15px] font-semibold">{eur(savedTotal)}</div></div>
            <div className={cn('bg-card px-3 py-2', changed && 'bg-[hsl(var(--accent-soft))]')}><div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t('job.previewTotal')}</div><div className="num text-[15px] font-semibold text-primary" data-testid="text-preview-total">{eur(previewTotal)}</div></div>
            <div className="bg-card px-3 py-2"><div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t('job.change')}</div><div className="num text-[15px] font-semibold">{signedEur(previewTotal - savedTotal)}</div></div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <NumField label={t('col.workbook')} value={f.workbook} onChange={set('workbook')} check={wbCheck} testId="input-workbook" suffix="€" />
            <Field label={t('col.labour')}><div className="num flex h-9 items-center rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground">{valid ? eur(labourOf(v)) : '—'}</div></Field>
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-4">
            <button className="text-xs text-muted-foreground hover:text-primary disabled:opacity-40" disabled={!changed} onClick={resetForm} data-testid="button-discard">{t('common.discard')}</button>
            <GuardedButton
              check={saveCheck}
              disabled={!valid}
              onClick={() => {
                store.saveJobVersion(job.id, v, wb);
                toast.success(t('toast.versionSaved', { id: job.id, v: cur.version + 1 }), { description: `${eur(savedTotal)} → ${eur(totalOf(v))}` });
              }}
              data-testid="button-save-version"
            >
              <Save />{t('job.saveVersion')}
            </GuardedButton>
          </div>
        </TabsContent>

        <TabsContent value="versions" className="mt-0 flex-1 overflow-y-auto scroll-thin px-6 py-4">
          <ol className="relative space-y-3 border-l border-border pl-5">
            {[...job.versions].reverse().map((ver, i, arr) => {
              const prev = arr[i + 1];
              const diffs = prev ? (['hours', 'rate', 'parts', 'travel'] as const).filter((k) => prev[k] !== ver[k]) : [];
              return (
                <li key={ver.version} className="relative" data-testid={`version-${ver.version}`}>
                  <span className={cn('absolute -left-[26px] top-3 h-3 w-3 rounded-full border-2 border-card', i === 0 ? 'bg-accent' : 'bg-muted-foreground/40')} />
                  <div className="rounded-md border border-border bg-card p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] text-primary-foreground">v{ver.version}</span>
                        {i === 0 && <span className="text-[11px] font-medium text-[hsl(35_60%_36%)]">{t('job.currentVersion')}</span>}
                      </div>
                      <span className="text-[11px] text-muted-foreground">{t('job.savedByAt', { name: ver.savedBy, at: dateTime(ver.savedAt) })}</span>
                    </div>
                    <div className="num mt-2 grid grid-cols-5 gap-2 text-xs">
                      {([['col.hours', num(ver.hours)], ['col.rate', eur(ver.rate)], ['col.parts', eur(ver.parts)], ['col.travel', eur(ver.travel)], ['col.total', eur(totalOf(ver))]] as const).map(([k, val]) => (
                        <div key={k}><div className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">{t(k)}</div><div className={cn('font-medium', k === 'col.total' && 'text-primary')}>{val}</div></div>
                      ))}
                    </div>
                    {diffs.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {diffs.map((k) => (
                          <span key={k} className="num inline-flex items-center gap-1 rounded bg-[hsl(var(--accent-soft))] px-1.5 py-0.5 text-[11px] text-[hsl(35_70%_28%)]">
                            {t(`col.${k}`)} {k === 'hours' ? num(prev![k]) : eur(prev![k])} <ArrowRight className="h-3 w-3" /> {k === 'hours' ? num(ver[k]) : eur(ver[k])}
                          </span>
                        ))}
                        <span className="num inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[11px]">{t('col.total')} {eur(totalOf(prev!))} <ArrowRight className="h-3 w-3" /> {eur(totalOf(ver))}</span>
                      </div>
                    )}
                    {!prev && <div className="mt-2 text-[11px] text-muted-foreground">{t('job.originalVersion')}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        </TabsContent>

        <TabsContent value="recon" className="mt-0 flex-1 space-y-4 overflow-y-auto scroll-thin px-6 py-4">
          <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-border bg-border">
            {([
              [t('recon.appTotal'), eur(total)],
              [t('recon.workbookTotal'), eur(job.workbookTotal)],
              [t('recon.difference'), signedEur(d)],
              [t('col.diffPct'), pct(dp)],
            ] as const).map(([k, val], i) => (
              <div key={k} className={cn('bg-card px-3 py-2', i === 3 && exc && 'bg-[hsl(9_70%_96%)]')}>
                <div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{k}</div>
                <div className={cn('num text-[15px] font-semibold', i === 3 && exc ? 'text-[hsl(9_60%_40%)]' : 'text-primary')} data-testid={`recon-value-${i}`}>{val}</div>
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground">{exc ? t('recon.isException', { tol: pct(state.tolerance).replace('+', '') }) : t('recon.withinTol', { tol: pct(state.tolerance).replace('+', '') })}</div>
          <div className="rounded-md border border-border bg-card p-3">
            <Field label={t('job.explanation')}>
              <Hint text={editCheck.ok ? null : editCheck.reason ? t(editCheck.reason) : null}>
                <Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} disabled={!editCheck.ok} className="bg-card text-[13px]" data-testid="textarea-explanation" />
              </Hint>
            </Field>
            <div className="mt-2 flex justify-end">
              <GuardedButton
                check={editCheck}
                size="sm"
                variant="outline"
                disabled={!explDirty}
                onClick={() => {
                  store.saveExplanation(job.id, explanation.trim());
                  toast.success(t('toast.explanationSaved', { id: job.id }));
                }}
                data-testid="button-save-explanation"
              >
                {t('job.saveExplanation')}
              </GuardedButton>
            </div>
          </div>
          {pack ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-[13px] font-semibold text-primary">{t('job.packFor', { site: job.site, period: period(job.period) })}</div>
                <button className="text-xs text-primary hover:underline" onClick={() => onOpenPack(pack.id)} data-testid="link-open-pack"><Mono>{pack.id}</Mono> →</button>
              </div>
              <PackReconciliation pack={pack} compact />
            </div>
          ) : null}
        </TabsContent>
      </Tabs>
    </>
  );
}
