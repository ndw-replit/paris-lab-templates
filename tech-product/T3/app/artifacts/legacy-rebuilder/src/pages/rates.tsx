import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { AlertTriangle, ArrowRight, Building2, CheckCircle2, Download, Lock, MapPin, Pencil, Plus, Save, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canAddSite, canEditMapping, canEditRate, canEditRates, canExportAccounting, canRecordRenewal } from '@/lib/permissions';
import { accountingRows, rateFor, rateImpact, rateStatus, readiness, validateAccounting } from '@/lib/costing';
import { EXPORT_FIELDS, JOB_ROLES, type ExportMapping, type JobRole, type Rate, type RenewalDecision } from '@/lib/types';
import { packTotal, useExportPack } from '@/hooks/use-export-pack';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { EmptyState, Field, GuardedButton, Mono, PageHeader, Panel, RateStatusBadge, Th } from '@/components/common';
import { cn } from '@/lib/utils';

export default function Rates() {
  const { state, me } = useStore();
  const { t, eur, date, jobRole, siteLabel } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const highlight = new URLSearchParams(search).get('rate');
  const [dialog, setDialog] = useState<{ mode: 'new' } | { mode: 'edit'; rate: Rate } | null>(null);
  const sorted = useMemo(() => [...state.rates].sort((a, b) => (a.effectiveDate === b.effectiveDate ? a.id.localeCompare(b.id) : a.effectiveDate < b.effectiveDate ? 1 : -1)), [state.rates]);

  useEffect(() => {
    if (highlight) document.getElementById(`rate-${highlight}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('rates.title')}
        subtitle={t('rates.subtitle')}
        actions={<GuardedButton check={canEditRates(me)} onClick={() => setDialog({ mode: 'new' })} data-testid="button-new-rate"><Plus />{t('rates.create')}</GuardedButton>}
      />

      <Panel title={t('rates.tableTitle')} description={t('rates.tableSub')} bodyClassName="p-0">
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-[13px]">
            <thead>
              <tr><Th>ID</Th><Th>{t('col.role')}</Th><Th>{t('col.site')}</Th><Th align="right">{t('rates.old')}</Th><Th align="right">{t('rates.new')}</Th><Th>{t('rates.effective')}</Th><Th>{t('rates.reason')}</Th><Th>{t('rates.author')}</Th><Th>{t('col.status')}</Th><Th /></tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const st = rateStatus(r, state.rates, state.today);
                const check = canEditRate(me, r, state.today);
                return (
                  <tr key={r.id} id={`rate-${r.id}`} className={cn('row-hover border-t border-border/70', st === 'superseded' && 'text-muted-foreground', highlight === r.id && 'bg-[hsl(var(--accent-soft)/0.7)]')} data-testid={`row-rate-${r.id}`}>
                    <td className="px-3 py-2"><Mono className="text-primary">{r.id}</Mono></td>
                    <td className="px-3 py-2">{jobRole(r.role)}</td>
                    <td className="px-3 py-2">{siteLabel(r.site)}</td>
                    <td className="num px-3 py-2 text-right">{r.oldRate != null ? eur(r.oldRate) : '—'}</td>
                    <td className="num px-3 py-2 text-right font-semibold">{eur(r.newRate)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{date(r.effectiveDate)}</td>
                    <td className="max-w-[260px] px-3 py-2"><span className="line-clamp-1">{r.reason}</span></td>
                    <td className="px-3 py-2 whitespace-nowrap">{r.author}</td>
                    <td className="px-3 py-2"><RateStatusBadge status={st} /></td>
                    <td className="px-3 py-1.5 text-right">
                      {st === 'scheduled' ? (
                        <GuardedButton check={check} size="sm" variant="ghost" onClick={() => setDialog({ mode: 'edit', rate: r })} data-testid={`button-edit-rate-${r.id}`}><Pencil />{t('common.edit')}</GuardedButton>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Lock className="h-3 w-3" />{t('rates.locked')}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <ExportPlanner />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.4fr]">
        <SitesCard />
        <RenewalCard />
      </div>

      {dialog && <RateDialog key={dialog.mode === 'edit' ? dialog.rate.id : 'new'} init={dialog.mode === 'edit' ? dialog.rate : null} onClose={() => { setDialog(null); if (highlight) navigate('/rates'); }} />}
    </div>
  );
}

function RateDialog({ init, onClose }: { init: Rate | null; onClose: () => void }) {
  const store = useStore();
  const { state } = store;
  const { t, eur, jobRole, siteLabel, period, status: statusLabel, signedEur } = useT();
  const [role, setRole] = useState<JobRole>(init?.role ?? 'technician');
  const [site, setSite] = useState(init?.site ?? '*');
  const [newRate, setNewRate] = useState(init ? String(init.newRate) : '');
  const [eff, setEff] = useState(init?.effectiveDate ?? '2026-12-01');
  const [reason, setReason] = useState(init?.reason ?? '');
  const value = Number(newRate.replace(',', '.'));
  const valid = value > 0 && /^\d{4}-\d{2}-\d{2}$/.test(eff) && reason.trim().length > 0;
  const prior = init ? init.oldRate : rateFor(state.rates, role, site === '*' ? state.sites[0]?.name ?? '' : site, eff.slice(0, 7))?.newRate ?? null;
  const impact = valid ? rateImpact(state, role, site, value) : { affected: [], protectedJobs: [] };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl" data-testid="dialog-rate">
        <DialogHeader>
          <DialogTitle>{init ? t('rates.editTitle', { id: init.id }) : t('rates.createTitle')}</DialogTitle>
          <DialogDescription>{t('rates.dialogBody')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('col.role')}>
            <Select value={role} onValueChange={(v) => setRole(v as JobRole)}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-rate-role"><SelectValue /></SelectTrigger>
              <SelectContent>{JOB_ROLES.map((r) => <SelectItem key={r} value={r}>{jobRole(r)}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label={t('col.site')}>
            <Select value={site} onValueChange={setSite}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-rate-site"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="*">{siteLabel('*')}</SelectItem>
                {state.sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t('rates.new')} hint={prior != null ? t('rates.previous', { rate: eur(prior) }) : undefined}>
            <Input type="number" step="0.5" min="0" value={newRate} onChange={(e) => setNewRate(e.target.value)} className="num h-9 bg-card" data-testid="input-rate-new" />
          </Field>
          <Field label={t('rates.effective')}>
            <Input type="date" value={eff} min={init ? state.today : undefined} onChange={(e) => setEff(e.target.value)} className="h-9 bg-card" data-testid="input-rate-effective" />
          </Field>
          <div className="col-span-2">
            <Field label={t('rates.reason')}>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} className="h-9 bg-card" data-testid="input-rate-reason" />
            </Field>
          </div>
        </div>

        <div className="rounded-md border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <span className="text-[12px] font-semibold text-primary">{t('rates.impactTitle')}</span>
            <span className="text-[11px] text-muted-foreground">{t('rates.impactSub')}</span>
          </div>
          {impact.affected.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">{valid ? t('rates.noImpact') : t('rates.impactNeedsInput')}</div>
          ) : (
            <table className="w-full text-xs">
              <thead><tr><Th>{t('col.job')}</Th><Th>{t('col.site')}</Th><Th>{t('col.period')}</Th><Th align="right">{t('rates.currentTotal')}</Th><Th align="right">{t('rates.atNewRate')}</Th><Th align="right">{t('job.change')}</Th></tr></thead>
              <tbody>
                {impact.affected.map((r) => (
                  <tr key={r.id} className="border-t border-border/70 bg-card" data-testid={`impact-${r.id}`}>
                    <td className="px-3 py-1.5"><Mono className="text-primary">{r.id}</Mono></td>
                    <td className="px-3 py-1.5">{r.site}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{period(r.period)}</td>
                    <td className="num px-3 py-1.5 text-right">{eur(r.current)}</td>
                    <td className="num px-3 py-1.5 text-right font-semibold text-primary"><span className="inline-flex items-center gap-1"><ArrowRight className="h-3 w-3 text-muted-foreground" />{eur(r.next)}</span></td>
                    <td className="num px-3 py-1.5 text-right">{signedEur(r.delta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {impact.protectedJobs.length > 0 && (
            <div className="flex items-start gap-2 border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              <div>
                {t('rates.protected', { n: impact.protectedJobs.length })}{' '}
                <span className="font-mono">{impact.protectedJobs.slice(0, 8).map((p) => `${p.id} (${statusLabel(p.status)})`).join(', ')}{impact.protectedJobs.length > 8 ? ' …' : ''}</span>
              </div>
            </div>
          )}
          <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">{t('rates.noRewrite')}</div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            disabled={!valid}
            onClick={() => {
              const id = store.saveRate({ role, site, oldRate: prior, newRate: value, effectiveDate: eff, reason: reason.trim() }, init?.id);
              toast.success(init ? t('toast.rateUpdated', { id }) : t('toast.rateCreated', { id }), { description: t('toast.rateNoRewrite') });
              onClose();
            }}
            data-testid="button-save-rate"
          >
            <Save />{t('rates.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExportPlanner() {
  const store = useStore();
  const { state, me } = store;
  const { t, eur, period } = useT();
  const exportPack = useExportPack();
  const approved = state.packs.filter((p) => p.status === 'approved').sort((a, b) => (a.period === b.period ? a.site.localeCompare(b.site) : a.period < b.period ? 1 : -1));
  const [packId, setPackId] = useState(approved[0]?.id ?? '');
  const pack = state.packs.find((p) => p.id === packId) ?? approved[0];
  const [mapping, setMapping] = useState<ExportMapping>(state.mapping);
  useEffect(() => setMapping(state.mapping), [state.mapping]);
  const dirty = EXPORT_FIELDS.some((f) => mapping[f] !== state.mapping[f]);
  const mapCheck = canEditMapping(me);
  const rows = pack ? accountingRows(pack, state.jobs) : [];
  const total = pack ? packTotal(pack, state.jobs) : 0;
  const v = validateAccounting(rows, total);
  const headerValid = EXPORT_FIELDS.every((f) => mapping[f].trim()) && new Set(EXPORT_FIELDS.map((f) => mapping[f].trim())).size === EXPORT_FIELDS.length;
  const exportCheck = canExportAccounting(me, pack);

  return (
    <Panel
      title={t('export.title')}
      description={t('export.subtitle')}
      actions={
        <Select value={pack?.id ?? ''} onValueChange={setPackId}>
          <SelectTrigger className="h-8 w-[260px] bg-card text-xs" data-testid="select-export-pack"><SelectValue placeholder={t('export.choosePack')} /></SelectTrigger>
          <SelectContent>{approved.map((p) => <SelectItem key={p.id} value={p.id}><span className="font-mono text-xs">{p.id}</span> · {period(p.period)}</SelectItem>)}</SelectContent>
        </Select>
      }
    >
      {!pack ? (
        <EmptyState icon={<Download />} title={t('export.noApproved')} body={t('export.noApprovedBody')} />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[280px_1fr]">
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('export.mapping')}</div>
            <div className="space-y-1.5">
              {EXPORT_FIELDS.map((f) => (
                <div key={f} className="grid grid-cols-[110px_1fr] items-center gap-2">
                  <Mono className="text-muted-foreground">{f}</Mono>
                  <Input value={mapping[f]} disabled={!mapCheck.ok} onChange={(e) => setMapping((m) => ({ ...m, [f]: e.target.value }))} className="h-7 bg-card font-mono text-xs" data-testid={`input-map-${f}`} />
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <GuardedButton check={mapCheck} size="sm" disabled={!dirty || !headerValid} onClick={() => { store.saveMapping(mapping); toast.success(t('toast.mappingSaved')); }} data-testid="button-save-mapping"><Save />{t('export.saveMapping')}</GuardedButton>
              <Button size="sm" variant="ghost" disabled={!mapCheck.ok} onClick={() => setMapping(Object.fromEntries(EXPORT_FIELDS.map((f) => [f, f])) as ExportMapping)} data-testid="button-reset-mapping">{t('export.defaults')}</Button>
            </div>
            {!headerValid && <div className="mt-2 text-[11px] text-[hsl(var(--bad))]">{t('export.headerInvalid')}</div>}
          </div>
          <div className="min-w-0">
            <div className="overflow-x-auto rounded-md border border-border scroll-thin">
              <table className="w-full text-xs">
                <thead><tr>{EXPORT_FIELDS.map((f) => <Th key={f} align={f.endsWith('_eur') ? 'right' : 'left'} className="font-mono normal-case tracking-normal">{mapping[f] || f}</Th>)}<Th align="right">{t('export.rowCheck')}</Th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.job_id} className="border-t border-border/70 bg-card font-mono">
                      <td className="px-3 py-1.5">{r.job_id}</td><td className="px-3 py-1.5">{r.site}</td><td className="px-3 py-1.5">{r.period}</td>
                      <td className="px-3 py-1.5 text-right">{r.labour_eur.toFixed(2)}</td><td className="px-3 py-1.5 text-right">{r.parts_eur.toFixed(2)}</td>
                      <td className="px-3 py-1.5 text-right">{r.travel_eur.toFixed(2)}</td><td className="px-3 py-1.5 text-right font-semibold">{r.total_eur.toFixed(2)}</td>
                      <td className="px-3 py-1.5 text-right">{v.checks[i].ok ? <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-[hsl(var(--ok))]" /> : <XCircle className="ml-auto h-3.5 w-3.5 text-[hsl(var(--bad))]" />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-3">
              <Check ok={v.rowsOk} label={t('export.checkRows')} detail={t('export.checkRowsDetail', { n: rows.length })} />
              <Check ok={v.totalOk} label={t('export.checkTotal')} detail={`${eur(v.csvTotal)} = ${eur(v.packTotal)}`} />
              <div className="flex items-center justify-end">
                <GuardedButton check={exportCheck} disabled={!v.rowsOk || !v.totalOk} onClick={() => exportPack(pack)} data-testid="button-download-csv"><Download />{t('export.download')}</GuardedButton>
              </div>
            </div>
            {dirty && <div className="mt-2 text-[11px] text-muted-foreground">{t('export.unsavedMapping')}</div>}
          </div>
        </div>
      )}
    </Panel>
  );
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  const { t } = useT();
  return (
    <div className={cn('flex items-center gap-2 rounded-md border px-3 py-2 text-xs', ok ? 'border-[hsl(160_30%_75%)] bg-[hsl(160_40%_95%)]' : 'border-[hsl(9_50%_78%)] bg-[hsl(9_70%_96%)]')} data-testid={`check-${ok ? 'pass' : 'fail'}`}>
      {ok ? <CheckCircle2 className="h-4 w-4 text-[hsl(var(--ok))]" /> : <XCircle className="h-4 w-4 text-[hsl(var(--bad))]" />}
      <div>
        <div className="font-semibold">{label} · {ok ? t('common.pass') : t('common.fail')}</div>
        <div className="num text-muted-foreground">{detail}</div>
      </div>
    </div>
  );
}

function SitesCard() {
  const store = useStore();
  const { state, me } = store;
  const { t } = useT();
  const [name, setName] = useState('');
  const check = canAddSite(me);
  const submit = () => {
    const r = store.addSite(name);
    if (r.ok) {
      toast.success(t('toast.siteAdded', { site: name.trim() }), { description: t('toast.siteAddedBody') });
      setName('');
    } else toast.error(t('toast.siteExists'));
  };
  return (
    <Panel title={t('sites.title')} description={t('sites.subtitle')}>
      <ul className="mb-3 divide-y divide-border/70 rounded-md border border-border">
        {state.sites.map((s) => {
          const packs = state.packs.filter((p) => p.site === s.name);
          return (
            <li key={s.name} className="flex items-center gap-3 bg-card px-3 py-2 text-[13px]" data-testid={`site-${s.code}`}>
              {s.hq ? <Building2 className="h-4 w-4 text-primary" /> : <MapPin className="h-4 w-4 text-muted-foreground" />}
              <span className="font-medium">{s.name}</span>
              {s.hq && <span className="rounded bg-primary px-1.5 text-[10px] font-semibold uppercase text-primary-foreground">{t('sites.hq')}</span>}
              <Mono className="text-muted-foreground">{s.code}</Mono>
              <span className="ml-auto text-[11px] text-muted-foreground">{t('sites.packs', { n: packs.length })}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check.ok && name.trim() && submit()} placeholder={t('sites.namePrompt')} disabled={!check.ok} className="h-9 bg-card" data-testid="input-site-name" />
        <GuardedButton check={check} disabled={!name.trim()} onClick={submit} data-testid="button-add-site"><Plus />{t('sites.add')}</GuardedButton>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{t('sites.formulaNote')}</p>
    </Panel>
  );
}

function RenewalCard() {
  const store = useStore();
  const { state, me } = store;
  const { t, eur, longDate, dateTime, pct, period } = useT();
  const r = state.renewal;
  const ready = readiness(state);
  const [decision, setDecision] = useState<Exclude<RenewalDecision, 'pending'>>('cancel');
  const [note, setNote] = useState('');
  const check = canRecordRenewal(me);
  return (
    <section id="renewal" className="overflow-hidden rounded-lg border border-[hsl(43_55%_72%)] bg-card shadow-sm" data-testid="card-renewal">
      <div className="flex flex-wrap items-start justify-between gap-4 bg-primary px-5 py-4 text-primary-foreground">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">{t('renewal.eyebrow')}</div>
          <div className="num mt-1 text-[28px] font-semibold leading-none">{eur(r.annualCost)}<span className="ml-1 text-sm font-normal text-primary-foreground/70">{t('renewal.perYear')}</span></div>
          <div className="mt-1.5 text-xs text-primary-foreground/75">{t('renewal.renews', { date: longDate(r.renewalDate) })} · {t('renewal.usage', { a: r.activeUsers90d, s: r.seats })}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-[0.1em] text-primary-foreground/60">{t('renewal.decision')}</div>
          <div className={cn('mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', r.status === 'pending' ? 'bg-accent text-accent-foreground' : 'bg-primary-foreground text-primary')} data-testid="text-renewal-status">{t(`renewal.${r.status}`)}</div>
          {r.decision && <div className="mt-1 text-[11px] text-primary-foreground/70">{r.decision.by} · {dateTime(r.decision.at)}</div>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('renewal.recommendation')}</div>
          <blockquote className="mt-1.5 border-l-2 border-accent pl-3 text-[13px] leading-relaxed text-foreground">{r.recommendation.text}</blockquote>
          <div className="mt-1 text-[11px] text-muted-foreground">{r.recommendation.by} · {dateTime(r.recommendation.at)}</div>
          {r.decision && (
            <div className="mt-3 rounded-md bg-muted/60 p-2.5 text-xs">
              <div className="font-semibold">{t('renewal.recorded', { d: t(`renewal.${r.decision.decision}`) })}</div>
              <div className="mt-0.5 text-muted-foreground">{r.decision.note}</div>
            </div>
          )}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('renewal.readiness', { period: period(ready.period) })}</div>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', ready.ready ? 'bg-[hsl(160_40%_92%)] text-[hsl(160_50%_24%)]' : 'bg-[hsl(9_70%_94%)] text-[hsl(9_60%_36%)]')} data-testid="text-readiness">{ready.ready ? t('renewal.ready') : t('renewal.notReady')}</span>
          </div>
          <div className="mt-2 flex gap-1">{ready.checks.map((c) => <span key={c.key} className={cn('h-1.5 flex-1 rounded-full', c.ok ? 'bg-[hsl(var(--ok))]' : 'bg-[hsl(var(--bad)/0.35)]')} />)}</div>
          <ul className="mt-2 space-y-1 text-xs">
            {ready.checks.map((c) => (
              <li key={c.key} className="flex items-center gap-2">
                {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--ok))]" /> : <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--bad))]" />}
                {t(`ready.${c.key}`, { n: ready.unexplained.length, a: ready.approved, b: ready.packCount, pct: pct(ready.monthPct) })}
              </li>
            ))}
          </ul>
          {ready.unexplained.length > 0 && <div className="mt-1.5 text-[11px] text-muted-foreground">{t('renewal.unexplainedList')} <span className="font-mono">{ready.unexplained.map((x) => x.id).join(', ')}</span></div>}
        </div>
      </div>
      <div className="border-t border-border bg-[hsl(38_35%_96%)] px-5 py-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('renewal.record')}</div>
        <div className="flex flex-wrap gap-1.5">
          {(['cancel', 'renew', 'defer'] as const).map((d) => (
            <button key={d} disabled={!check.ok} onClick={() => setDecision(d)} className={cn('h-8 rounded-md px-3 text-xs font-medium ring-1 ring-inset transition-colors disabled:opacity-50', decision === d ? 'bg-primary text-primary-foreground ring-primary' : 'bg-card ring-border hover:bg-muted')} data-testid={`button-decision-${d}`}>{t(`renewal.${d}`)}</button>
          ))}
        </div>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} disabled={!check.ok} rows={2} className="mt-2 bg-card text-[13px]" placeholder={t('renewal.notePrompt')} data-testid="textarea-renewal-note" />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">{!ready.ready && decision === 'cancel' ? t('renewal.cancelWarning') : ''}</span>
          <GuardedButton check={check} disabled={!note.trim()} onClick={() => { store.recordRenewal(decision, note.trim()); setNote(''); toast.success(t('toast.renewalRecorded', { d: t(`renewal.${decision}`) })); }} data-testid="button-record-decision">
            {t('renewal.recordButton')}
          </GuardedButton>
        </div>
      </div>
    </section>
  );
}
