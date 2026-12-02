import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, CalendarRange, ClipboardCheck, FilePlus2, Files, Percent, SearchX, Wallet } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AuthorityBadge, EmptyState, GuardedButton, PageHeader, Panel, PersonChip, StatusBadge } from '@/components/kit';
import { brand } from '@/config/brand';
import { customers } from '@/data/seed';
import { useI18n } from '@/i18n';
import { inRange, periodRange, toRows, type Period } from '@/lib/derive';
import { canCreate } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

export default function OverviewPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const [period, setPeriod] = useState<Period>('all');
  const [customer, setCustomer] = useState('all');

  const range = periodRange(period, brand.appToday);
  const rows = useMemo(
    () => toRows(ws.state.quotes).filter((r) => inRange(r.quote.createdAt, range) && (customer === 'all' || r.quote.customerId === customer)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ws.state.quotes, period, customer],
  );

  const qs = () => {
    const p = new URLSearchParams();
    if (customer !== 'all') p.set('customer', customer);
    if (range) {
      p.set('from', range.from);
      p.set('to', range.to);
    }
    return p;
  };
  const toRegister = (extra: Record<string, string> = {}) => {
    const p = qs();
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    navigate(`/quotes${s ? `?${s}` : ''}`);
  };

  const list = rows.reduce((s, r) => s + r.totals.annualList, 0);
  const disc = rows.reduce((s, r) => s + r.totals.annualSaving, 0);
  const pending = rows.filter((r) => r.v.status === 'submitted').length;
  const drafts = rows.filter((r) => r.v.status === 'draft').length;

  const kpis = [
    { key: 'q', label: t('overview.kpiQuotes'), value: fmt.number(rows.length), hint: t('overview.kpiQuotesHint', { n: drafts }), icon: Files, go: () => toRegister() },
    { key: 'l', label: t('overview.kpiList'), value: fmt.money(list), hint: t('overview.kpiListHint'), icon: Wallet, go: () => toRegister({ sort: 'list' }) },
    {
      key: 'd',
      label: t('overview.kpiDiscount'),
      value: fmt.money(disc),
      hint: t('overview.kpiDiscountHint', { p: fmt.percent(list ? (disc / list) * 100 : 0) }),
      icon: Percent,
      go: () => toRegister({ sort: 'discount' }),
    },
    { key: 'p', label: t('overview.kpiPending'), value: fmt.number(pending), hint: t('overview.kpiPendingHint'), icon: ClipboardCheck, go: () => toRegister({ status: 'submitted' }), accent: true },
  ];

  const chartData = [...rows]
    .sort((a, b) => b.totals.annualList - a.totals.annualList)
    .map((r) => ({
      id: r.quote.id,
      name: r.customer?.name ?? r.quote.id,
      short: (r.customer?.name ?? '').split(' ').slice(0, 2).join(' '),
      net: Math.round(r.totals.annualNet),
      discount: Math.round(r.totals.annualSaving),
      pct: r.v.discountPercent,
    }));

  const waiting = rows
    .filter((r) => r.v.status === 'submitted' || (r.v.status === 'draft' && r.authority === 'director' && !r.v.directorAuth))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  const mix = (['rep', 'director', 'cfo'] as const).map((a) => {
    const rs = rows.filter((r) => r.authority === a);
    return { a, n: rs.length, value: rs.reduce((s, r) => s + r.totals.annualList, 0) };
  });
  const mixMax = Math.max(1, ...mix.map((m) => m.n));

  return (
    <div>
      <PageHeader
        eyebrow={brand.companyName}
        title={t('overview.title')}
        subtitle={t('overview.subtitle')}
        actions={
          <>
            <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
              <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="select-period">
                <CalendarRange className="mr-1 h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['all', 'last30', 'nov', 'oct'] as const).map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`overview.period.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={customer} onValueChange={setCustomer}>
              <SelectTrigger className="h-9 w-[210px] bg-card" data-testid="select-customer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('overview.allCustomers')}</SelectItem>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <GuardedButton check={canCreate(ws.me)} onClick={() => navigate('/builder')} data-testid="button-new-quote">
              <FilePlus2 className="mr-1.5 h-4 w-4" />
              {t('overview.newQuote')}
            </GuardedButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.button
            key={k.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={k.go}
            className={cn(
              'group relative overflow-hidden rounded-lg border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_6px_20px_-12px_hsl(var(--primary)/0.4)]',
              k.accent && pending > 0 && 'border-accent',
            )}
            data-testid={`card-kpi-${k.key}`}
          >
            {k.accent && pending > 0 && <span className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{k.label}</span>
              <k.icon className="h-4 w-4 text-primary/50" />
            </div>
            <div className="tnum mt-2 text-[26px] font-semibold leading-none tracking-tight text-primary" data-testid={`text-kpi-${k.key}`}>
              {k.value}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-muted-foreground">
              <span>{k.hint}</span>
              <span className="flex items-center gap-0.5 font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                {t('overview.kpiOpen')} <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
          </motion.button>
        ))}
      </div>

      {rows.length === 0 ? (
        <Panel className="mt-4">
          <EmptyState icon={<SearchX className="h-5 w-5" />} title={t('overview.emptyTitle')} body={t('overview.emptyBody')} />
        </Panel>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
          <Panel
            title={t('overview.chartTitle')}
            subtitle={t('overview.chartSub')}
            actions={
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />{t('overview.chartNet')}</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent" />{t('overview.chartDiscount')}</span>
              </div>
            }
          >
            <div className="h-[320px]" data-testid="chart-list-by-quote">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: 4, bottom: 36 }} barCategoryGap="22%">
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="short" tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} interval={0} angle={-28} textAnchor="end" tickLine={false} axisLine={{ stroke: 'hsl(var(--border))' }} />
                  <YAxis tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} tickLine={false} axisLine={false} width={40} />
                  <RTooltip
                    cursor={{ fill: 'hsl(var(--primary) / 0.05)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof chartData)[number];
                      return (
                        <div className="rounded-md border bg-popover px-3 py-2 text-[12px] shadow-md">
                          <div className="font-semibold text-primary">{d.name}</div>
                          <div className="tnum text-[11px] text-muted-foreground">{d.id}</div>
                          <div className="tnum mt-1.5 grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
                            <span className="text-muted-foreground">{t('totals.annualList')}</span>
                            <span className="text-right font-medium">{fmt.money(d.net + d.discount)}</span>
                            <span className="text-muted-foreground">{t('overview.chartDiscount')}</span>
                            <span className="text-right font-medium">{fmt.money(d.discount)} ({fmt.percent(d.pct)})</span>
                            <span className="text-muted-foreground">{t('overview.chartNet')}</span>
                            <span className="text-right font-semibold text-primary">{fmt.money(d.net)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="net" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 2, 2]} cursor="pointer" onClick={(d: { id?: string }) => d.id && navigate(`/quotes?open=${d.id}`)} />
                  <Bar dataKey="discount" stackId="a" fill="hsl(var(--accent))" radius={[2, 2, 0, 0]} cursor="pointer" onClick={(d: { id?: string }) => d.id && navigate(`/quotes?open=${d.id}`)} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel title={t('overview.attention')} subtitle={t('overview.attentionSub')} bodyClassName="p-0">
              {waiting.length === 0 ? (
                <p className="px-4 py-6 text-center text-[12px] text-muted-foreground">{t('overview.attentionEmpty')}</p>
              ) : (
                <ul>
                  {waiting.map((r, i) => (
                    <motion.li key={r.quote.id} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04 }}>
                      <Link href={`/quotes?open=${r.quote.id}&tab=versions`} className="flex items-center gap-3 border-b border-border/60 px-4 py-2.5 transition-colors last:border-0 hover:bg-muted/50" data-testid={`link-attention-${r.quote.id}`}>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-medium text-foreground">{r.customer?.name}</div>
                          <div className="tnum truncate text-[11px] text-muted-foreground">
                            {r.quote.id} v{r.v.version} · {fmt.percent(r.v.discountPercent)} · {r.v.status === 'submitted' ? t('overview.waitingCfo') : t('overview.waitingDirector')}
                          </div>
                        </div>
                        <StatusBadge status={r.v.status} />
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title={t('overview.mix')} subtitle={t('overview.mixSub')}>
              <div className="space-y-3">
                {mix.map((m) => (
                  <button key={m.a} onClick={() => toRegister({ band: m.a === 'rep' ? 'low' : m.a === 'director' ? 'mid' : 'high' })} className="group block w-full text-left" data-testid={`button-mix-${m.a}`}>
                    <div className="mb-1 flex items-center justify-between text-[12px]">
                      <AuthorityBadge authority={m.a} />
                      <span className="tnum text-muted-foreground">
                        <span className="font-semibold text-primary">{m.n}</span> · {fmt.money(m.value)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: m.n / mixMax }} style={{ originX: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} className={cn('h-full rounded-full', m.a === 'cfo' ? 'bg-primary' : m.a === 'director' ? 'bg-primary/60' : 'bg-accent')} />
                    </div>
                  </button>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <Panel className="mt-4" title={t('quotes.title')} actions={<Link href="/quotes" className="text-[12px] font-medium text-primary hover:underline">{t('overview.kpiOpen')}</Link>} bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <tbody>
                {[...rows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5).map((r) => (
                  <tr key={r.quote.id} className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-muted/40" onClick={() => navigate(`/quotes?open=${r.quote.id}`)}>
                    <td className="tnum px-4 py-2 font-medium text-primary">{r.quote.id}</td>
                    <td className="px-2 py-2">{r.customer?.name}</td>
                    <td className="tnum px-2 py-2 text-right">{fmt.money(r.totals.annualNet)}</td>
                    <td className="px-2 py-2"><PersonChip id={r.quote.ownerId} /></td>
                    <td className="tnum px-2 py-2 text-muted-foreground">{fmt.dateTime(r.updatedAt)}</td>
                    <td className="px-4 py-2 text-right"><StatusBadge status={r.v.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
