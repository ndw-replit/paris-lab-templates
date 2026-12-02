import { useMemo, useState } from 'react';
import { Clock, Inbox, Lock } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState, FilterSelect, RiskBadge, Remaining, StatusBadge, Th } from '@/components/bits';
import { OwnerSelect } from '@/components/owner-select';
import { PlanForm } from '@/components/plan-form';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { hours, pct, shortDateTime } from '@/lib/format';
import {
  queueOf, resolutionBreached, resolutionOverrun, resolutionOverrunPct, responseHeadroom, responseHeadroomPct,
} from '@/lib/sla';
import { cn } from '@/lib/utils';
import { useClocks, useStore } from '@/store/store';
import { useUi, type QueueTab } from '@/store/ui';

export function QueueDrawer() {
  const { queue, closeQueue, setQueueTab, openPlan } = useUi();
  const { t, lang } = useLanguage();
  const { queues, state } = useStore();
  const clocks = useClocks();
  const [agent, setAgent] = useState('all');
  const [risk, setRisk] = useState('all');

  const q = queue ? queueOf(queues, queue.name) : null;
  const tickets = useMemo(
    () => (queue ? clocks.filter((c) => c.queue === queue.name) : []),
    [clocks, queue],
  );
  const filtered = tickets.filter((c) => (agent === 'all' || c.agent === agent) && (risk === 'all' || c.risk === risk));
  const plans = queue ? state.plans.filter((p) => p.queue === queue.name) : [];
  const breach = q ? resolutionBreached(q) : false;

  return (
    <Sheet open={!!queue} onOpenChange={(o) => { if (!o) { closeQueue(); setAgent('all'); setRisk('all'); } }}>
      <SheetContent side="right" className="w-full overflow-y-auto border-l bg-background p-0 sm:max-w-[640px]" data-testid="drawer-queue">
        {q && queue && (
          <>
            <SheetHeader className="space-y-1 border-b bg-card px-6 pb-4 pt-6 text-left">
              <div className="eyebrow">{t('common.queue')}</div>
              <SheetTitle className="flex items-center gap-3 text-xl">
                {q.queue}
                {breach && <span className="rounded-full bg-[hsl(var(--risk-breached)/0.1)] px-2 py-0.5 text-[11px] font-semibold text-[hsl(var(--risk-breached))] ring-1 ring-inset ring-[hsl(var(--risk-breached)/0.3)]">{t('q.breachTag')}</span>}
              </SheetTitle>
              <SheetDescription className="text-xs">{t('app.clocksFrozen')}</SheetDescription>
            </SheetHeader>
            <Tabs value={queue.tab} onValueChange={(v) => setQueueTab(v as QueueTab)} className="px-6 py-4">
              <TabsList className="h-8">
                <TabsTrigger value="facts" className="text-xs" data-testid="tab-facts">{t('drawer.tab.facts')}</TabsTrigger>
                <TabsTrigger value="tickets" className="text-xs" data-testid="tab-tickets">{t('drawer.tab.tickets')} <span className="ml-1 tabular text-muted-foreground">{tickets.length}</span></TabsTrigger>
                <TabsTrigger value="note" className="text-xs" data-testid="tab-note">{t('drawer.tab.note')}</TabsTrigger>
              </TabsList>

              <TabsContent value="facts" className="page-in mt-4 space-y-4">
                <div className="flex items-center justify-between rounded-md border border-dashed bg-muted/40 px-3 py-2 text-[11.5px] text-muted-foreground">
                  <span>{t('drawer.octNote')}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-semibold"><Lock className="size-3" />{t('drawer.targetsLocked')}</span>
                </div>
                {[
                  { label: t('chart.response'), target: q.responseSla, avg: q.avgResponse, diff: responseHeadroom(q), diffPct: responseHeadroomPct(q), over: false },
                  { label: t('chart.resolution'), target: q.resolutionSla, avg: q.avgResolution, diff: resolutionOverrun(q), diffPct: resolutionOverrunPct(q), over: breach },
                ].map((r, i) => (
                  <div key={r.label} className="fade-up rounded-lg border bg-card p-4" style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold">{r.label}</span>
                      <span className={cn('tabular text-xs font-semibold', r.over ? 'text-[hsl(var(--risk-breached))]' : 'text-[hsl(var(--risk-on-track))]')}>
                        {r.over ? `${t('drawer.overrun')} ${hours(r.diff, lang, true)} · ${pct(r.diffPct, lang, true)}` : `${i === 0 ? t('drawer.headroom') : t('drawer.within')} ${hours(Math.abs(r.diff), lang, i === 0)} · ${pct(Math.abs(r.diffPct), lang)}`}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded bg-muted/50 px-3 py-2">
                        <div className="flex items-center gap-1 text-muted-foreground"><Lock className="size-3" />{i === 0 ? t('drawer.respTarget') : t('drawer.resTarget')}</div>
                        <div className="tabular mt-1 text-lg font-semibold">{hours(r.target, lang)}</div>
                      </div>
                      <div className="rounded bg-muted/50 px-3 py-2">
                        <div className="text-muted-foreground">{t('drawer.avg')}</div>
                        <div className={cn('tabular mt-1 text-lg font-semibold', r.over && 'text-[hsl(var(--risk-breached))]')}>{hours(r.avg, lang)}</div>
                      </div>
                    </div>
                    <div className="relative mt-3 h-1.5 rounded-full bg-muted">
                      <div className={cn('absolute inset-y-0 left-0 rounded-full', r.over ? 'bg-[hsl(var(--risk-breached))]' : 'bg-primary/70')} style={{ width: `${Math.min(100, (r.avg / Math.max(r.avg, r.target)) * 100)}%` }} />
                      <div className="absolute -top-1 h-3.5 w-0.5 bg-foreground" style={{ left: `${(r.target / Math.max(r.avg, r.target)) * 100}%` }} />
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground">{t('ov.source')}</p>
              </TabsContent>

              <TabsContent value="tickets" className="page-in mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-dashed bg-[hsl(var(--accent)/0.08)] px-3 py-2 text-[11.5px] text-muted-foreground">
                  <Clock className="size-3.5" />{t('drawer.curNote')}
                </div>
                <div className="flex flex-wrap gap-2">
                  <FilterSelect value={agent} onChange={setAgent} testId="filter-ticket-agent" options={[{ value: 'all', label: `${t('tk.filterAgent')}: ${t('common.all')}` }, ...Array.from(new Set(tickets.map((x) => x.agent))).map((a) => ({ value: a, label: a }))]} />
                  <FilterSelect value={risk} onChange={setRisk} testId="filter-ticket-risk" options={[{ value: 'all', label: `${t('tk.filterRisk')}: ${t('common.all')}` }, ...(['breached', 'at_risk', 'on_track'] as const).map((r) => ({ value: r, label: t(`risk.${r}` as TKey) }))]} />
                </div>
                <div className="overflow-x-auto rounded-lg border bg-card">
                  {tickets.length === 0 ? (
                    <EmptyState icon={Inbox} title={t('tk.emptyQueue')} />
                  ) : filtered.length === 0 ? (
                    <EmptyState icon={Inbox} title={t('tk.empty')} />
                  ) : (
                    <table className="w-full text-[12.5px]">
                      <thead className="border-b bg-muted/40"><tr><Th>{t('tk.col.id')}</Th><Th>{t('common.agent')}</Th><Th align="right">{t('tk.col.age')}</Th><Th align="right">{t('tk.col.remaining')}</Th><Th>{t('tk.col.risk')}</Th><Th>{t('tk.col.proposed')}</Th></tr></thead>
                      <tbody>
                        {filtered.map((c, i) => (
                          <tr key={c.id} className={cn('fade-up border-b last:border-0', queue.highlight === c.id && 'bg-[hsl(var(--accent)/0.14)]')} style={{ animationDelay: `${i * 40}ms` }} data-testid={`row-ticket-${c.id}`}>
                            <td className="px-3 py-2.5 align-top">
                              <div className="font-semibold tabular">{c.id}</div>
                              <div className="max-w-[160px] truncate text-[11px] text-muted-foreground" title={c.subject}>{c.subject}</div>
                            </td>
                            <td className="px-3 py-2.5 align-top">{c.agent}<div className="text-[11px] text-muted-foreground">{c.site}</div></td>
                            <td className="px-3 py-2.5 text-right align-top tabular">{hours(c.ageHours, lang)}</td>
                            <td className="px-3 py-2.5 text-right align-top"><Remaining h={c.remaining} /></td>
                            <td className="px-3 py-2.5 align-top"><RiskBadge risk={c.risk} /></td>
                            <td className="px-3 py-2 align-top"><OwnerSelect ticketId={c.id} value={c.proposedOwner} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">{t('ov.proposalNote')}</p>
              </TabsContent>

              <TabsContent value="note" className="page-in mt-4 space-y-5">
                <PlanForm key={q.queue} queue={q.queue} lockQueue compact />
                <div>
                  <div className="eyebrow mb-2">{t('drawer.plans')}</div>
                  {plans.length === 0 ? (
                    <div className="rounded-lg border bg-card"><EmptyState icon={Inbox} title={t('drawer.noPlans')} /></div>
                  ) : (
                    <ul className="divide-y rounded-lg border bg-card">
                      {plans.map((p) => (
                        <li key={p.id}>
                          <button type="button" onClick={() => openPlan(p.id)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted/40" data-testid={`link-plan-${p.id}`}>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium"><span className="tabular text-muted-foreground">{p.id}</span> · {p.title}</div>
                              <div className="text-[11px] text-muted-foreground">{p.owner} · {shortDateTime(p.due, lang)}</div>
                            </div>
                            <StatusBadge status={p.status} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
