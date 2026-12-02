import { useEffect } from 'react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { ArrowLeft, Building2, Flag, Inbox, Landmark, Mail, MapPin, Receipt, Scale, Unplug } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { MONTHS, TICKETS, type MonthId } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { commentaryFor, costCentreById, emailFor, isMonth, personById, rowFor } from '@/lib/finance';
import { PageHeader } from '@/components/page-header';
import { MonthSelect } from '@/components/month-select';
import { KpiCard } from '@/components/kpi-card';
import { StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { CommentaryPanel } from '@/components/commentary-panel';
import { Initials } from '@/components/person-chip';
import { ChartTooltip } from '@/pages/overview';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const TABS = ['trend', 'email', 'drivers', 'commentary'] as const;
type Tab = (typeof TABS)[number];

export default function CostCentreDetail() {
  const { t, f } = useI18n();
  const params = useParams<{ id: string }>();
  const search = useSearch();
  const [, navigate] = useLocation();
  const { state, setMonth } = useStore();
  const sp = new URLSearchParams(search);
  const qMonth = sp.get('month');
  const month: MonthId = isMonth(qMonth) ? qMonth : state.month;
  const qTab = sp.get('tab');
  const tab: Tab = (TABS as readonly string[]).includes(qTab ?? '') ? (qTab as Tab) : 'trend';

  useEffect(() => {
    if (month !== state.month) setMonth(month);
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const cc = costCentreById(params.id ?? '');
  if (!cc) {
    return (
      <EmptyState
        className="mt-10"
        icon={Building2}
        title={t('detail.notFoundTitle')}
        description={t('detail.notFoundDesc')}
        action={<Button size="sm" onClick={() => navigate('/cost-centres')} data-testid="button-back-list">{t('detail.backToList')}</Button>}
      />
    );
  }

  const row = rowFor(cc.id, month)!;
  const owner = personById(cc.ownerId)!;
  const c = commentaryFor(state.commentaries, cc.id, month);
  const go = (m: MonthId, tb: Tab) => navigate(`/cost-centres/${cc.id}?month=${m}&tab=${tb}`, { replace: true });

  return (
    <div>
      <Link href={`/cost-centres?month=${month}`} className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground" data-testid="link-back">
        <ArrowLeft className="h-3.5 w-3.5" /> {t('nav.costCentres')}
      </Link>
      <PageHeader
        eyebrow={<span className="font-mono normal-case tracking-normal">{cc.code}</span>}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {cc.name}
            {row.flagged && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--destructive)/0.1)] px-2 py-0.5 text-[11.5px] font-semibold text-[hsl(var(--destructive))]" data-testid="badge-flagged">
                <Flag className="h-3 w-3" /> {t('detail.flagged')}
              </span>
            )}
          </span>
        }
        description={
          <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5"><Initials person={owner} size="xs" /> {owner.name} · {t('detail.owner')}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {cc.site}</span>
          </span>
        }
        actions={<MonthSelect value={month} onChange={(m) => go(m, tab)} id="detail" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard index={0} label={t('common.budget')} value={f.k(row.budget)} icon={Landmark} />
        <KpiCard index={1} label={t('common.actual')} value={f.k(row.actual)} icon={Receipt} />
        <KpiCard index={2} label={t('kpi.varianceK')} value={f.signedK(row.varianceK)} icon={Scale} tone={row.flagged ? 'alert' : 'default'} />
        <KpiCard index={3} label={t('kpi.variancePct')} value={f.pct(row.variancePct)} sub={t('detail.threshold')} icon={Flag} tone={row.flagged ? 'alert' : 'default'} />
        <KpiCard index={4} label={t('kpi.commentaryStatus')} value={<span className="text-[15px]">{row.flagged ? <StatusBadge status={c?.status ?? 'not_started'} className="text-[12px]" /> : <span className="text-muted-foreground">{t('status.not_required')}</span>}</span>} sub={row.flagged ? t('detail.approverIs', { name: personById('thomas')!.name }) : t('detail.belowThreshold')} />
      </div>

      <Tabs value={tab} onValueChange={(v) => go(month, v as Tab)} className="mt-5">
        <TabsList className="h-9 bg-muted/70">
          {TABS.map((k) => (
            <TabsTrigger key={k} value={k} className="text-[12.5px]" data-testid={`tab-${k}`}>
              {t(`detail.tab.${k}`)}
              {k === 'commentary' && row.flagged && c?.status !== 'approved' && <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-[hsl(var(--destructive))]" />}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="trend" className="mt-3">
          <TrendTab ccId={cc.id} month={month} />
        </TabsContent>
        <TabsContent value="email" className="mt-3">
          <EmailTab ccId={cc.id} />
        </TabsContent>
        <TabsContent value="drivers" className="mt-3">
          {cc.driver === 'tickets' ? <DriversTab /> : <EmptyState icon={Unplug} title={t('detail.noDriversTitle')} description={t('detail.noDriversDesc')} />}
        </TabsContent>
        <TabsContent value="commentary" className="mt-3">
          <div className="rounded-lg border bg-card p-4">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
              <h2 className="text-[14px] font-semibold">{t('detail.commentaryTitle', { cc: cc.name, month: f.monthLong(month) })}</h2>
              <span className="text-[12px] text-muted-foreground">{t('detail.commentaryRule')}</span>
            </div>
            <CommentaryPanel ccId={cc.id} month={month} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TrendTab({ ccId, month }: { ccId: string; month: MonthId }) {
  const { t, f } = useI18n();
  const data = MONTHS.map((m) => {
    const r = rowFor(ccId, m)!;
    return { m, name: f.month(m), budget: r.budget, actual: r.actual, varianceK: r.varianceK, pct: r.variancePct, flagged: r.flagged };
  });
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-[14px] font-semibold">{t('detail.trendTitle')}</h2>
        <p className="text-[12px] text-muted-foreground">{t('detail.trendSub')}</p>
        <div className="mt-3 h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={3} margin={{ top: 8, right: 4, left: -6, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={46} tickFormatter={(v: number) => f.num(v)} />
              <RTooltip cursor={{ fill: 'hsl(var(--muted)/0.6)' }} content={<ChartTooltip format={f.k} />} />
              <Legend iconType="square" iconSize={9} wrapperStyle={{ fontSize: 11.5 }} />
              <Bar dataKey="budget" name={t('common.budget')} fill="hsl(var(--chart-3) / 0.45)" radius={[3, 3, 0, 0]} maxBarSize={38} />
              <Bar dataKey="actual" name={t('common.actual')} fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-[13px]">
          <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium">{t('common.month')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('common.budget')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('common.actual')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('cc.colVarK')}</th>
              <th className="px-3 py-2.5 text-right font-medium">%</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.m} className={cn('border-b last:border-0', d.m === month && 'bg-secondary/60')}>
                <td className="px-3 py-2.5 font-medium">{d.name}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{f.num(d.budget)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{f.num(d.actual)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{f.signedK(d.varianceK)}</td>
                <td className={cn('px-3 py-2.5 text-right tabular-nums font-medium', d.flagged && 'text-[hsl(var(--destructive))]')}>{f.pct(d.pct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t bg-muted/30 px-3 py-2.5 text-[11.5px] text-muted-foreground">{t('detail.trendNote')}</div>
      </section>
    </div>
  );
}

function EmailTab({ ccId }: { ccId: string }) {
  const { t, f } = useI18n();
  const email = emailFor(ccId);
  if (!email) return <EmptyState icon={Inbox} title={t('detail.noEmailTitle')} description={t('detail.noEmailDesc')} />;
  const from = personById(email.fromId)!;
  return (
    <article className="max-w-3xl overflow-hidden rounded-lg border bg-card" data-testid="card-email">
      <header className="flex items-start gap-3 border-b bg-muted/30 px-5 py-4">
        <Initials person={from} size="md" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold leading-snug">{email.subject}</h2>
          <div className="mt-1 text-[12.5px] text-muted-foreground">
            <span className="font-medium text-foreground">{from.name}</span> &lt;{from.email}&gt;
          </div>
          <div className="text-[12px] text-muted-foreground">{t('detail.emailTo')} {email.to}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted-foreground tabular-nums">
          <Mail className="h-3.5 w-3.5" /> {f.date(email.date)}
        </div>
      </header>
      <div className="px-5 py-5 text-[14px] leading-relaxed text-foreground/90">{email.body}</div>
      <footer className="border-t px-5 py-2.5 text-[11.5px] text-muted-foreground">{t('detail.emailSource')}</footer>
    </article>
  );
}

function DriversTab() {
  const { t, f } = useI18n();
  const data = TICKETS.map((x) => ({ ...x, name: f.month(x.month) }));
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-[14px] font-semibold">{t('detail.driversTitle')}</h2>
        <p className="text-[12px] text-muted-foreground">{t('detail.driversSub')}</p>
        <div className="mt-3 h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis yAxisId="l" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={40} />
              <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--destructive))' }} width={30} domain={[0, 50]} />
              <RTooltip content={<ChartTooltip format={(n) => f.num(n)} />} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 11.5 }} />
              <Line yAxisId="l" dataKey="plannedMaintenance" name={t('tickets.planned')} stroke="hsl(var(--chart-3))" strokeWidth={2} dot={{ r: 3 }} />
              <Line yAxisId="l" dataKey="repairRequests" name={t('tickets.repair')} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
              <Line yAxisId="r" dataKey="emergencyCallOuts" name={t('tickets.emergency')} stroke="hsl(var(--destructive))" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-[13px]">
          <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium">{t('common.month')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('tickets.emergencyShort')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('tickets.plannedShort')}</th>
              <th className="px-3 py-2.5 text-right font-medium">{t('tickets.repairShort')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-b last:border-0">
                <td className="px-3 py-2.5 font-medium">{d.name}</td>
                <td className={cn('px-3 py-2.5 text-right tabular-nums', d.emergencyCallOuts > 20 && 'font-semibold text-[hsl(var(--destructive))]')}>{f.num(d.emergencyCallOuts)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{f.num(d.plannedMaintenance)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{f.num(d.repairRequests)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t bg-[hsl(var(--accent)/0.12)] px-3 py-2.5 text-[12px] leading-snug text-foreground/80">{t('detail.driversInsight')}</div>
      </section>
    </div>
  );
}
