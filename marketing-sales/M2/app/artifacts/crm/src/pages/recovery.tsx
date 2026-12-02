import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { CheckCircle2, Download, FileText, Info, LifeBuoy, NotebookPen, Save, Sparkles, X, Eye } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { brandSlug } from '@/config/brand';
import { useStore, personName, personById } from '@/lib/store';
import { downloadCsv } from '@/lib/csv';
import { fmtDate, fmtDateTime, fmtMoney, fmtMoneyCompact } from '@/lib/format';
import { AsOfChip, EmptyState, GateButton, InactivityBadge, LockedValue, PageHeader, Panel, PanelHeader, PersonAvatar, PlanBadge } from '@/components/kit';
import { ApproverDrawer, PlanEditor } from '@/components/recovery-drawers';
import type { Digest } from '@/data/seed';
import { cn } from '@/lib/utils';

export default function Recovery() {
  const store = useStore();
  const { lang, t } = useLang();
  const { toast } = useToast();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);
  const tab = params.get('tab') === 'digest' ? 'digest' : 'plans';
  const owner = params.get('owner');
  const reviewId = params.get('plan');
  const [editId, setEditId] = useState<string | null>(null);

  const setParams = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const qs = p.toString();
    setLocation(`/recovery${qs ? `?${qs}` : ''}`);
  };

  const stale = useMemo(
    () => store.views.filter((v) => v.stale && (!owner || v.deal.ownerId === owner)).sort((a, b) => b.deal.amount - a.deal.amount),
    [store.views, owner],
  );
  const staleTotal = stale.reduce((a, v) => a + v.deal.amount, 0);
  const noNext = useMemo(() => store.views.filter((v) => !v.deal.nextStep.trim()).sort((a, b) => b.deal.amount - a.deal.amount), [store.views]);
  const noNextTotal = noNext.reduce((a, v) => a + v.deal.amount, 0);

  const saveDigestCheck = store.can('saveDigest');
  const effectiveSave = saveDigestCheck.allowed && noNext.length === 0 ? { allowed: false, reasonKey: 'nothingToSave' as const } : saveDigestCheck;
  const exportCheck = store.can('exportDigest');

  const submit = (dealId: string) => {
    if (store.submitPlan(dealId)) toast({ title: t.toasts.planSubmitted, description: t.common.noCustomerActivity });
  };

  const saveDigest = () => {
    if (store.saveDigest()) toast({ title: t.toasts.digestSaved, description: t.toasts.digestSavedBody });
  };

  const exportDigest = (d: Digest) => {
    const file = `${brandSlug}-weekly-digest-w${d.week}-${d.createdAt.slice(0, 10)}.csv`;
    downloadCsv(
      file,
      [t.table.account, t.table.deal, t.table.owner, `${t.table.amount} (EUR)`, t.table.daysInactive, t.digest.author, t.audit.timestamp],
      [
        ...d.lines.map((l) => [l.account, l.deal, personName(l.ownerId), l.amount, l.daysInactive, personName(d.authorId), d.createdAt.replace('T', ' ')]),
        [t.common.total, '', '', d.total, '', '', ''],
      ],
    );
    store.recordExport('digestExported', `W${d.week} ${d.createdAt.slice(0, 10)}`, d.lines.length);
    toast({ title: t.toasts.exported, description: t.toasts.exportedBody(file) });
  };

  return (
    <div>
      <PageHeader title={t.recovery.title} subtitle={t.recovery.subtitle} actions={<AsOfChip />} />

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v === 'digest' ? 'digest' : null })}>
        <TabsList className="mb-4 h-10 bg-muted/80 p-1">
          <TabsTrigger value="plans" className="px-4" data-testid="tab-plans">
            <LifeBuoy className="mr-1.5 h-4 w-4" /> {t.recovery.tabPlans}
            <span className="tabular ml-2 rounded bg-background/70 px-1.5 text-[11px]">{stale.length}</span>
          </TabsTrigger>
          <TabsTrigger value="digest" className="px-4" data-testid="tab-digest">
            <NotebookPen className="mr-1.5 h-4 w-4" /> {t.recovery.tabDigest}
            <span className="tabular ml-2 rounded bg-background/70 px-1.5 text-[11px]">{noNext.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plans" className="mt-0">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
            {owner && (
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-3 pr-1 text-xs font-medium">
                {t.recovery.ownerFilterNote(personName(owner))}
                <button onClick={() => setParams({ owner: null })} className="rounded-full p-1 hover:bg-muted" aria-label={t.common.clearFilters} data-testid="button-clear-owner">
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <Panel>
              <PanelHeader
                title={t.recovery.tabPlans}
                subtitle={`${t.common.deals(stale.length)} · ${fmtMoneyCompact(staleTotal, lang)}`}
                right={
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Info className="h-3.5 w-3.5" /> {t.recovery.approvalNote}
                  </span>
                }
              />
              {stale.length === 0 ? (
                <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={t.recovery.emptyTitle} body={t.recovery.emptyBody} />
              ) : (
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[1120px] text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        <th className="px-4 py-2.5 font-medium">{t.table.deal}</th>
                        <th className="px-4 py-2.5 text-right font-medium">{t.table.amount}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.owner}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.daysInactive}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.proposedAction}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.dueDate}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.approval}</th>
                        <th className="px-4 py-2.5 text-right font-medium">{t.table.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stale.map((v, i) => {
                        const ctx = { deal: v.deal, plan: v.plan };
                        const editCheck = store.can('editPlan', ctx);
                        const submitCheck = store.can('submitPlan', ctx);
                        return (
                          <motion.tr
                            key={v.deal.id}
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className={cn('border-b border-border/70 last:border-0 transition-colors hover:bg-muted/30', reviewId === v.deal.id && 'bg-primary-soft/50')}
                            data-testid={`row-recovery-${v.deal.id}`}
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold">{v.deal.name}</p>
                              <p className="text-xs text-muted-foreground">{v.account.name}</p>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <LockedValue className="tabular font-semibold">{fmtMoney(v.deal.amount, lang)}</LockedValue>
                            </td>
                            <td className="px-4 py-3">
                              <span className="flex items-center gap-2 whitespace-nowrap">
                                <PersonAvatar name={v.owner.name} size="xs" /> {v.owner.name}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <InactivityBadge days={v.daysInactive} stale />
                            </td>
                            <td className="max-w-[280px] px-4 py-3">
                              {v.plan ? (
                                <span className="flex items-start gap-1.5">
                                  {v.plan.aiDrafted && <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-strong" aria-label={t.plan.aiBadge} />}
                                  <span className="line-clamp-2 text-foreground/85">{v.plan.action}</span>
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="tabular whitespace-nowrap px-4 py-3 text-foreground/80">{v.plan ? fmtDate(v.plan.due, lang) : '—'}</td>
                            <td className="px-4 py-3">
                              <PlanBadge status={v.plan?.status ?? 'none'} />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <GateButton check={editCheck} size="sm" variant="outline" className="h-8 bg-card" onClick={() => setEditId(v.deal.id)} data-testid={`button-edit-plan-${v.deal.id}`}>
                                  <FileText className="mr-1 h-3.5 w-3.5" /> {v.plan ? t.recovery.editPlan : t.recovery.draftPlan}
                                </GateButton>
                                {v.plan && (v.plan.status === 'draft' || v.plan.status === 'rejected') && (
                                  <GateButton check={submitCheck} size="sm" className="h-8" onClick={() => submit(v.deal.id)} data-testid={`button-submit-${v.deal.id}`}>
                                    {t.recovery.submit}
                                  </GateButton>
                                )}
                                <Button size="sm" variant="ghost" className="h-8" onClick={() => setParams({ plan: v.deal.id })} data-testid={`button-review-${v.deal.id}`}>
                                  <Eye className="mr-1 h-3.5 w-3.5" /> {t.recovery.review}
                                </Button>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </motion.div>
        </TabsContent>

        <TabsContent value="digest" className="mt-0">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <Panel className="xl:col-span-3">
              <PanelHeader
                title={t.digest.title}
                subtitle={t.digest.subtitle}
                right={
                  <GateButton check={effectiveSave} size="sm" onClick={saveDigest} data-testid="button-save-digest">
                    <Save className="mr-1.5 h-3.5 w-3.5" /> {t.digest.save}
                  </GateButton>
                }
              />
              {noNext.length === 0 ? (
                <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={t.digest.emptyTitle} body={t.digest.emptyBody} />
              ) : (
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[620px] text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        <th className="px-4 py-2.5 font-medium">{t.table.deal}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.owner}</th>
                        <th className="px-4 py-2.5 font-medium">{t.table.daysInactive}</th>
                        <th className="px-4 py-2.5 text-right font-medium">{t.table.amount}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {noNext.map((v) => (
                        <tr key={v.deal.id} className="border-b border-border/70 last:border-0" data-testid={`row-digest-${v.deal.id}`}>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{v.deal.name}</p>
                            <p className="text-xs text-muted-foreground">{v.account.name}</p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">{v.owner.name}</td>
                          <td className="px-4 py-3">
                            <InactivityBadge days={v.daysInactive} stale={v.stale} />
                          </td>
                          <td className="tabular px-4 py-3 text-right font-semibold">{fmtMoney(v.deal.amount, lang)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-border bg-muted/30 text-sm font-semibold">
                        <td className="px-4 py-2.5" colSpan={3}>
                          {t.common.total} · {t.common.deals(noNext.length)}
                        </td>
                        <td className="tabular px-4 py-2.5 text-right" data-testid="text-digest-total">
                          {fmtMoney(noNextTotal, lang)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
              <p className="flex items-center gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5" /> {t.digest.saveNote}
              </p>
            </Panel>

            <Panel className="xl:col-span-2">
              <PanelHeader title={t.digest.saved} subtitle={`${store.ws.digests.length}`} />
              {store.ws.digests.length === 0 ? (
                <EmptyState compact icon={<NotebookPen className="h-5 w-5" />} title={t.digest.saved} body={t.digest.savedEmpty} />
              ) : (
                <ul className="divide-y divide-border">
                  {store.ws.digests.map((d, i) => (
                    <motion.li key={d.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="px-5 py-4" data-testid={`digest-${d.id}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">
                            {t.digest.week(d.week)} · {fmtDate(d.createdAt, lang)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {t.digest.author}: {personById(d.authorId)?.name} · {fmtDateTime(d.createdAt, lang)}
                          </p>
                        </div>
                        <GateButton check={exportCheck} size="sm" variant="outline" className="h-8 bg-card" onClick={() => exportDigest(d)} data-testid={`button-export-digest-${d.id}`}>
                          <Download className="mr-1 h-3.5 w-3.5" /> CSV
                        </GateButton>
                      </div>
                      <ul className="mt-3 space-y-1 text-xs">
                        {d.lines.map((l) => (
                          <li key={l.dealId} className="flex justify-between gap-3">
                            <span className="truncate text-foreground/80">
                              {l.deal} · {l.account}
                            </span>
                            <span className="tabular shrink-0 font-medium">{fmtMoneyCompact(l.amount, lang)}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="tabular mt-2 flex justify-between border-t border-dashed border-border pt-2 text-xs font-semibold">
                        <span>
                          {t.common.total} · {t.digest.lines(d.lines.length)}
                        </span>
                        <span>{fmtMoney(d.total, lang)}</span>
                      </p>
                    </motion.li>
                  ))}
                </ul>
              )}
            </Panel>
          </motion.div>
        </TabsContent>
      </Tabs>

      <PlanEditor dealId={editId} onClose={() => setEditId(null)} />
      <ApproverDrawer
        dealId={editId ? null : reviewId}
        onClose={() => setParams({ plan: null })}
        onEdit={(id) => {
          setParams({ plan: null });
          setEditId(id);
        }}
      />
    </div>
  );
}
