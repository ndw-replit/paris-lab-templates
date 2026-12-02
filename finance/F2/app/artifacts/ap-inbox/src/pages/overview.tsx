import { Link, useLocation } from 'wouter';
import { ArrowRight, CalendarX2, Play, ShieldCheck, FileStack, AlertTriangle, TrendingUp, FileQuestion } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Panel } from '@/components/page-header';
import { PeriodSelect } from '@/components/period-select';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { ReasonBadge, ReviewStatusBadge } from '@/components/status-badge';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { matchingPolicy } from '@/data/seed';
import type { SupplierBreakdown } from '@/domain/selectors';
import type { LucideIcon } from 'lucide-react';

function Kpi({ icon: Icon, label, value, sub, hint, tone, i }: { icon: LucideIcon; label: string; value: string; sub: string; hint?: string; tone?: 'warn' | 'plain'; i: number }) {
  return (
    <div className={`rise rise-${i} relative overflow-hidden rounded-lg border border-card-border bg-card p-4`} data-testid={`kpi-${i}`}>
      {tone === 'warn' && <span className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
      <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
        <Icon className="h-3.5 w-3.5" strokeWidth={1.8} /> {label}
      </div>
      <p className="tnum mt-2 text-[28px] font-semibold leading-none tracking-tight text-foreground">{value}</p>
      <p className="tnum mt-2 text-[11.5px] text-foreground/75">{sub}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function Overview() {
  const { t, fmt, lang } = useI18n();
  const { kpis, suppliers, queue, rows, periodId, periods, can, runMatching, data, peopleById, tolerancePct } = useWorkspace();
  const feedback = useActionFeedback();
  const [, navigate] = useLocation();
  const period = periods.find((p) => p.id === periodId);
  const periodLabel = period ? t(period.labelKey) : periodId;

  const go = (s: SupplierBreakdown | undefined, match: 'matched' | 'exception') => {
    if (s) navigate(`/inbox?supplier=${encodeURIComponent(s.supplier)}&match=${match}`);
  };
  const onBar = (match: 'matched' | 'exception') => (d: unknown) => go((d as { payload?: SupplierBreakdown }).payload, match);

  return (
    <div>
      <PageHeader
        title={t('nav.overview')}
        subtitle={t('overview.subtitle')}
        actions={<PeriodSelect />}
      />
      {rows.length === 0 ? (
        <Panel><EmptyState icon={CalendarX2} title={periodLabel} body={t('period.empty', { period: periodLabel })} /></Panel>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi i={1} icon={FileStack} label={t('kpi.invoices')} value={fmt.number(kpis.invoiceCount)} sub={t('kpi.invoicesSub', { matched: kpis.matchedCount, value: fmt.money(kpis.invoiceValueEur) })} />
            <Kpi i={2} icon={AlertTriangle} tone="warn" label={t('kpi.exceptions')} value={fmt.number(kpis.exceptionCount)} sub={t('kpi.exceptionsSub', { open: kpis.openCount - kpis.awaitingApprovalCount, awaiting: kpis.awaitingApprovalCount, approved: kpis.approvedCount })} />
            <Kpi i={3} icon={TrendingUp} label={t('kpi.overpayment')} value={fmt.money(kpis.overpaymentExposureEur)} sub={t('kpi.openVsClosed', { open: fmt.money(kpis.overpaymentOpenEur), closed: fmt.money(kpis.overpaymentExposureEur - kpis.overpaymentOpenEur) })} hint={t('kpi.overpaymentHint')} />
            <Kpi i={4} icon={FileQuestion} label={t('kpi.missingPo')} value={fmt.money(kpis.missingPoValueEur)} sub={t('kpi.openVsClosed', { open: fmt.money(kpis.missingPoOpenEur), closed: fmt.money(kpis.missingPoValueEur - kpis.missingPoOpenEur) })} hint={t('kpi.missingPoHint')} />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
            <Panel
              className="rise rise-2"
              title={t('chart.title')}
              action={
                <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[hsl(var(--chart-1))]" />{t('match.matched')}</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[hsl(var(--chart-2))]" />{t('match.exception')}</span>
                </span>
              }
            >
              <div className="h-[300px] px-2 pt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={suppliers} layout="vertical" margin={{ left: 8, right: 16, top: 0, bottom: 0 }} barCategoryGap={7}>
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="supplier" width={118} tick={{ fontSize: 11.5, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                    <RTooltip
                      cursor={{ fill: 'hsl(var(--muted))' }}
                      contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))' }}
                      formatter={(v: number, name: string) => [v, name === 'matchedCount' ? t('match.matched') : t('match.exception')]}
                    />
                    <Bar dataKey="matchedCount" stackId="a" fill="hsl(var(--chart-1))" className="cursor-pointer" onClick={onBar('matched')} />
                    <Bar dataKey="exceptionCount" stackId="a" fill="hsl(var(--chart-2))" radius={[0, 3, 3, 0]} className="cursor-pointer" onClick={onBar('exception')} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="px-4 pb-3 text-[11px] text-muted-foreground">{t('chart.hint')}</p>
            </Panel>

            <div className="space-y-4">
              <Panel className="rise rise-3" title={t('matching.title')}>
                <div className="space-y-3 p-4">
                  <p className="tnum text-[12px] text-muted-foreground" data-testid="text-last-run">
                    {t('matching.lastRun', { date: fmt.dateTime(data.matching.runAt), name: peopleById[data.matching.runBy].name })}
                  </p>
                  <GuardedButton check={can.runMatching()} size="sm" className="h-8 w-full gap-1.5" onClick={() => feedback(runMatching())} data-testid="button-run-matching">
                    <Play className="h-3.5 w-3.5" /> {t('matching.run')}
                  </GuardedButton>
                </div>
              </Panel>
              <Panel className="rise rise-4" title={t('policy.title')} action={<span className="whitespace-nowrap rounded bg-accent/30 px-1.5 py-0.5 text-[11px] font-semibold text-accent-foreground">{t('policy.tolerance')} {fmt.pct(tolerancePct, false)}</span>}>
                <p className="p-4 text-[12.5px] leading-relaxed text-foreground/80">
                  <ShieldCheck className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                  {lang === 'fr' ? matchingPolicy.textFr : matchingPolicy.text}
                </p>
              </Panel>
            </div>
          </div>

          <Panel
            className="rise rise-4"
            title={t('overview.exceptionsTitle')}
            action={<Link href="/reviews" className="flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-review-queue">{t('overview.openQueue')} <ArrowRight className="h-3.5 w-3.5" /></Link>}
          >
            {queue.length === 0 ? (
              <EmptyState icon={ShieldCheck} title={t('overview.noExceptions')} />
            ) : (
              <ul className="divide-y divide-border/70">
                {queue.map((r) => (
                  <li key={r.invoice.key}>
                    <Link href={`/reviews?invoice=${encodeURIComponent(r.invoice.key)}`} className="grid grid-cols-[minmax(0,1fr)_auto_6.5rem_7rem] items-center gap-4 px-4 py-2.5 text-[12.5px] transition-colors hover:bg-muted/50" data-testid={`link-exception-${r.invoice.invoiceNumber}`}>
                      <span><span className="font-semibold">{r.invoice.invoiceNumber}</span> <span className="tnum text-muted-foreground">· {fmt.dateShort(r.invoice.receivedDate)}</span><span className="block text-[11.5px] text-muted-foreground">{r.invoice.current.supplier}</span></span>
                      <ReasonBadge reason={r.match.reason} />
                      <span className="tnum text-right font-semibold">{fmt.money(r.match.exposureEur)}</span>
                      <span className="justify-self-end"><ReviewStatusBadge status={r.reviewStatus} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
