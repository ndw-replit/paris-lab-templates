import { useState } from 'react';
import { Check as CheckIcon, Download, FileText, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canApprovePack, canExportAccounting, eligibleApprovers, fullName, isSodBlocked } from '@/lib/permissions';
import { jobRow, packJobs, rateSnapshot, sumTotals, totalOf } from '@/lib/costing';
import { useExportPack } from '@/hooks/use-export-pack';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { DiffPct, EmptyState, GuardedButton, Mono, StatusBadge, Th } from '@/components/common';
import { PackReconciliation } from '@/components/pack-reconciliation';
import { cn } from '@/lib/utils';

export function PackDrawer({ packId, onClose, onOpenJob }: { packId: string | null; onClose: () => void; onOpenJob: (id: string) => void }) {
  const { t } = useT();
  return (
    <Sheet open={!!packId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]" data-testid="drawer-pack">
        {packId && <PackBody id={packId} onOpenJob={onOpenJob} />}
        <SheetDescription className="sr-only">{t('pack.drawerDescription')}</SheetDescription>
      </SheetContent>
    </Sheet>
  );
}

function PackBody({ id, onOpenJob }: { id: string; onOpenJob: (id: string) => void }) {
  const store = useStore();
  const { state, me } = store;
  const { t, eur, period, dateTime, jobRole, siteLabel, status: statusLabel, action: actionLabel } = useT();
  const exportPack = useExportPack();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const pack = state.packs.find((p) => p.id === id);
  if (!pack) return <div className="p-8"><EmptyState icon={<FileText />} title={t('pack.notFound')} /></div>;

  const jobs = packJobs(state.jobs, pack);
  const rows = jobs.map((j) => jobRow(j, state.packs, state.tolerance));
  const totals = sumTotals(rows);
  const snap = pack.snapshots[pack.snapshots.length - 1];
  const rates = (pack.status === 'submitted' || pack.status === 'approved') && snap ? snap.rates : rateSnapshot(state.rates, pack.site, pack.period);
  const approve = canApprovePack(me, pack);
  const sodBlocked = isSodBlocked(me, pack);
  const approvers = eligibleApprovers(state.people, pack);
  const exportCheck = canExportAccounting(me, pack);

  return (
    <>
      <SheetHeader className="border-b border-border bg-card px-6 py-4 text-left">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(35_60%_38%)]">{t('pack.eyebrow', { site: pack.site, period: period(pack.period) })}</div>
        <div className="flex flex-wrap items-center gap-3">
          <SheetTitle className="font-mono text-xl text-primary" data-testid="text-pack-id">{pack.id}</SheetTitle>
          <StatusBadge status={pack.status} />
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">{snap ? `v${snap.version}` : t('pack.noVersion')}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <GuardedButton check={approve} size="sm" onClick={() => { store.approvePack(pack.id); toast.success(t('toast.approved', { pack: pack.id })); }} data-testid="button-approve-pack">
            <CheckIcon />{t('action.approve')}
          </GuardedButton>
          <GuardedButton check={approve} size="sm" variant="outline" className="bg-card" onClick={() => { setReason(''); setRejectOpen(true); }} data-testid="button-reject-pack">
            <X />{t('action.reject')}
          </GuardedButton>
          <GuardedButton check={exportCheck} size="sm" variant="outline" className="ml-auto bg-card" onClick={() => exportPack(pack)} data-testid="button-export-pack">
            <Download />{t('action.exportCsv')}
          </GuardedButton>
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto scroll-thin">
        {/* SoD panel */}
        <div className="grid grid-cols-3 gap-px border-b border-border bg-border text-xs">
          {[
            [t('sod.maker'), pack.createdBy, dateTime(pack.createdAt)],
            [t('sod.lastEditor'), pack.lastEditedBy, dateTime(pack.lastEditedAt)],
            [t('sod.approver'), pack.approvedBy ?? (approvers.length ? approvers.map(fullName).join(', ') : t('sod.noneEligible')), pack.approvedAt ? dateTime(pack.approvedAt) : t('sod.eligible')],
          ].map(([k, name, sub]) => (
            <div key={k} className="bg-card px-4 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{k}</div>
              <div className="font-medium text-foreground">{name}</div>
              <div className="text-[11px] text-muted-foreground">{sub}</div>
            </div>
          ))}
        </div>
        <div className="px-6 pt-4">
          {sodBlocked ? (
            <div className="flex items-start gap-2 rounded-md border border-[hsl(43_55%_70%)] bg-[hsl(var(--accent-soft))] px-3 py-2 text-xs text-[hsl(35_70%_26%)]" data-testid="notice-sod">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div><span className="font-semibold">{t('sod.title')}. </span>{t('reason.sod')}</div>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--ok))]" />
              <div>{t('sod.rule')}</div>
            </div>
          )}
          {pack.status === 'rejected' && pack.rejectionReason && (
            <div className="mt-3 rounded-md border border-[hsl(9_50%_78%)] bg-[hsl(9_70%_96%)] px-3 py-2 text-xs text-[hsl(9_60%_32%)]" data-testid="text-rejection-reason">
              <div className="font-semibold">{t('pack.rejectedBy', { name: pack.rejectedBy ?? '', at: pack.rejectedAt ? dateTime(pack.rejectedAt) : '' })}</div>
              <div className="mt-0.5">{pack.rejectionReason}</div>
              <div className="mt-1 text-[11px] opacity-80">{t('pack.rejectedHint')}</div>
            </div>
          )}
        </div>

        <Tabs defaultValue="jobs" className="px-6 py-4">
          <TabsList>
            <TabsTrigger value="jobs" data-testid="tab-pack-jobs">{t('tab.jobs')} <span className="ml-1 text-muted-foreground">{jobs.length}</span></TabsTrigger>
            <TabsTrigger value="rates" data-testid="tab-pack-rates">{t('tab.rateSnapshot')}</TabsTrigger>
            <TabsTrigger value="recon" data-testid="tab-pack-recon">{t('tab.reconciliation')}</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-pack-history">{t('tab.history')}</TabsTrigger>
          </TabsList>

          <TabsContent value="jobs" className="mt-3">
            {rows.length === 0 ? (
              <EmptyState compact icon={<FileText />} title={t('pack.noJobs')} />
            ) : (
              <div className="overflow-hidden rounded-md border border-border">
                <table className="w-full text-xs">
                  <thead><tr><Th>{t('col.job')}</Th><Th>{t('col.role')}</Th><Th align="right">{t('col.total')}</Th><Th align="right">{t('col.workbook')}</Th><Th align="right">{t('col.diffPct')}</Th><Th>{t('job.explanation')}</Th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="row-hover cursor-pointer border-t border-border/70 bg-card" onClick={() => onOpenJob(r.id)} data-testid={`row-pack-job-${r.id}`}>
                        <td className="px-3 py-2"><Mono className="text-primary">{r.id}</Mono></td>
                        <td className="px-3 py-2 text-muted-foreground">{jobRole(r.role)}</td>
                        <td className="num px-3 py-2 text-right font-medium">{eur(r.total)}</td>
                        <td className="num px-3 py-2 text-right text-muted-foreground">{eur(r.workbook)}</td>
                        <td className="px-3 py-2 text-right"><DiffPct pct={r.diffPct} exception={r.exception} /></td>
                        <td className="max-w-[220px] px-3 py-2 text-muted-foreground"><span className="line-clamp-2">{r.job.explanation || '—'}</span></td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-primary/20 bg-[hsl(38_35%_95%)] font-semibold">
                      <td className="px-3 py-2" colSpan={2}>{t('common.total')}</td>
                      <td className="num px-3 py-2 text-right text-primary" data-testid="text-pack-total">{eur(totals.total)}</td>
                      <td className="num px-3 py-2 text-right">{eur(totals.workbook)}</td>
                      <td className="px-3 py-2 text-right"><DiffPct pct={totals.workbook ? ((totals.total - totals.workbook) / totals.workbook) * 100 : 0} exception={false} /></td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="rates" className="mt-3">
            <p className="mb-2 text-xs text-muted-foreground">{snap && pack.status !== 'draft' && pack.status !== 'rejected' ? t('pack.snapshotFrozen', { v: snap.version }) : t('pack.snapshotLive')}</p>
            <div className="overflow-hidden rounded-md border border-border">
              <table className="w-full text-xs">
                <thead><tr><Th>ID</Th><Th>{t('col.role')}</Th><Th>{t('col.site')}</Th><Th align="right">{t('rates.old')}</Th><Th align="right">{t('rates.new')}</Th><Th>{t('rates.effective')}</Th><Th>{t('rates.reason')}</Th></tr></thead>
                <tbody>
                  {rates.map((r) => (
                    <tr key={r.id} className="border-t border-border/70 bg-card">
                      <td className="px-3 py-2"><Mono>{r.id}</Mono></td>
                      <td className="px-3 py-2">{jobRole(r.role)}</td>
                      <td className="px-3 py-2">{siteLabel(r.site)}</td>
                      <td className="num px-3 py-2 text-right text-muted-foreground">{r.oldRate != null ? eur(r.oldRate) : '—'}</td>
                      <td className="num px-3 py-2 text-right font-medium">{eur(r.newRate)}</td>
                      <td className="px-3 py-2">{r.effectiveDate}</td>
                      <td className="px-3 py-2 text-muted-foreground">{r.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pack.snapshots.length > 0 && (
              <div className="mt-4">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('pack.frozenVersions')}</div>
                <div className="space-y-1.5">
                  {[...pack.snapshots].reverse().map((s) => (
                    <div key={s.version} className="flex items-center gap-3 rounded border border-border bg-card px-3 py-2 text-xs">
                      <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] text-primary-foreground">v{s.version}</span>
                      <span>{t('pack.submittedByAt', { name: s.submittedBy, at: dateTime(s.submittedAt) })}</span>
                      <span className="num ml-auto font-medium">{eur(s.total)}</span>
                      <span className="text-muted-foreground">{t('pack.jobsCount', { n: s.jobs.length })}</span>
                      <span className="text-muted-foreground">{eur(s.jobs.reduce((a, j) => a + totalOf(j), 0))}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="recon" className="mt-3">
            <PackReconciliation pack={pack} />
          </TabsContent>

          <TabsContent value="history" className="mt-3">
            <ol className="relative space-y-2 border-l border-border pl-5">
              {[...pack.history].reverse().map((h, i) => (
                <li key={i} className="relative text-xs">
                  <span className={cn('absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card', h.to === 'approved' ? 'bg-[hsl(var(--ok))]' : h.to === 'rejected' ? 'bg-[hsl(var(--bad))]' : 'bg-primary/50')} />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{actionLabel(h.action)}</span>
                    {h.from && h.to && <span className="text-muted-foreground">{statusLabel(h.from)} → {statusLabel(h.to)}</span>}
                    {!h.from && h.to && <span className="text-muted-foreground">→ {statusLabel(h.to)}</span>}
                    <span className="text-muted-foreground">· {h.by} · {dateTime(h.at)}</span>
                  </div>
                  {h.detail && <div className="mt-0.5 text-muted-foreground">{h.detail}</div>}
                </li>
              ))}
            </ol>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('reject.title', { pack: pack.id })}</DialogTitle>
            <DialogDescription>{t('reject.body')}</DialogDescription>
          </DialogHeader>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} className="bg-card" data-testid="textarea-reject-reason" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              disabled={!reason.trim()}
              onClick={() => {
                store.rejectPack(pack.id, reason.trim());
                setRejectOpen(false);
                toast.success(t('toast.rejected', { pack: pack.id }));
              }}
              data-testid="button-confirm-reject"
            >
              {t('action.reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
