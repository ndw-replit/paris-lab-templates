import { useMemo } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Flag, Landmark, Receipt, Scale, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis, LabelList } from 'recharts';
import { MONTHS } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { commentaryFor, dueDateFor, personById, rowsFor, totalsFor } from '@/lib/finance';
import { TODAY, isOverdue } from '@/lib/today';
import { PageHeader } from '@/components/page-header';
import { MonthSelect } from '@/components/month-select';
import { KpiCard } from '@/components/kpi-card';
import { OverdueBadge, StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { PersonChip } from '@/components/person-chip';
import { cn } from '@/lib/utils';

export function ChartTooltip({ active, payload, label, format }: { active?: boolean; payload?: { name?: string; value?: number; color?: string; dataKey?: string | number }[]; label?: string; format: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-[12px] shadow-lg">
      <div className="mb-1 font-semibold text-foreground">{label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 tabular-nums">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="ml-auto pl-3 font-medium text-foreground">{format(p.value ?? 0)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const { t, f } = useI18n();
  const { state, user, setMonth } = useStore();
  const month = state.month;
  const totals = totalsFor(month);
  const rows = rowsFor(month);
  const flagged = totals.flagged;
  const approved = flagged.filter((r) => commentaryFor(state.commentaries, r.cc.id, month)?.status === 'approved').length;

  const barData = rows.map((r) => ({ name: r.cc.shortName, budget: r.budget, actual: r.actual, flagged: r.flagged }));
  const lineData = MONTHS.map((m) => {
    const tt = totalsFor(m);
    return { name: f.month(m), variance: tt.variance, pct: tt.pct };
  });

  const attention = useMemo(
    () =>
      MONTHS.flatMap((m) =>
        rowsFor(m)
          .filter((r) => r.flagged)
          .map((r) => ({ r, m, c: commentaryFor(state.commentaries, r.cc.id, m) }))
          .filter((x) => x.c?.status !== 'approved'),
      ).sort((a, b) => b.r.variancePct - a.r.variancePct),
    [state.commentaries],
  );

  const recent = [...state.audit].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow={f.weekday(TODAY)}
        title={t('overview.greeting', { name: user.name.split(' ')[0] })}
        description={t('overview.subtitle', { month: f.monthLong(month), n: flagged.length })}
        actions={<MonthSelect value={month} onChange={setMonth} id="overview" />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard index={0} label={t('kpi.budget')} value={f.k(totals.budget)} sub={t('kpi.costCentres', { n: rows.length })} icon={Landmark} testId="kpi-budget" />
        <KpiCard index={1} label={t('kpi.actual')} value={f.k(totals.actual)} sub={t('kpi.ledger')} icon={Receipt} testId="kpi-actual" />
        <KpiCard index={2} label={t('kpi.variance')} value={f.signedK(totals.variance)} sub={f.pct(totals.pct)} icon={Scale} tone={totals.pct > 5 ? 'alert' : 'default'} testId="kpi-variance" />
        <KpiCard index={3} label={t('kpi.flags')} value={flagged.length} sub={t('kpi.flagRule')} icon={Flag} tone={flagged.length ? 'accent' : 'default'} testId="kpi-flags" />
        <KpiCard index={4} label={t('kpi.commentary')} value={flagged.length ? `${approved} / ${flagged.length}` : '—'} sub={flagged.length ? t('kpi.approvedOf') : t('kpi.nothingRequired')} icon={CheckCircle2} tone={flagged.length && approved === flagged.length ? 'ok' : 'default'} testId="kpi-commentary">
          {flagged.length > 0 && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
              <motion.div className="h-full origin-left rounded-full bg-[hsl(var(--ok))]" initial={{ scaleX: 0 }} animate={{ scaleX: approved / flagged.length }} transition={{ duration: 0.8 }} />
            </div>
          )}
        </KpiCard>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="rounded-lg border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold">{t('overview.barTitle')}</h2>
              <p className="text-[12px] text-muted-foreground">{t('overview.barSub', { month: f.monthLong(month) })}</p>
            </div>
            <div className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
              <Legend swatch="bg-[hsl(var(--chart-3)/0.45)]" label={t('common.budget')} />
              <Legend swatch="bg-primary" label={t('common.actual')} />
              <Legend swatch="bg-[hsl(var(--destructive))]" label={t('overview.actualFlagged')} />
            </div>
          </div>
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={2} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} interval={0} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v: number) => f.num(v)} width={48} />
                <RTooltip cursor={{ fill: 'hsl(var(--muted)/0.6)' }} content={<ChartTooltip format={f.k} />} />
                <Bar dataKey="budget" name={t('common.budget')} fill="hsl(var(--chart-3) / 0.45)" radius={[3, 3, 0, 0]} maxBarSize={26} animationDuration={700} />
                <Bar dataKey="actual" name={t('common.actual')} radius={[3, 3, 0, 0]} maxBarSize={26} animationDuration={900} fill="hsl(var(--primary))">
                  {barData.map((d) => (
                    <Cell key={d.name} fill={d.flagged ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-4">
          <h2 className="text-[14px] font-semibold">{t('overview.lineTitle')}</h2>
          <p className="text-[12px] text-muted-foreground">{t('overview.lineSub')}</p>
          <div className="mt-3 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 22, right: 18, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={40} />
                <ReferenceLine y={0} stroke="hsl(var(--muted-foreground) / 0.5)" strokeDasharray="3 3" />
                <RTooltip content={<ChartTooltip format={(n) => f.signedK(n)} />} />
                <Line type="monotone" dataKey="variance" name={t('kpi.variance')} stroke="hsl(var(--primary))" strokeWidth={2.25} dot={{ r: 4, fill: 'hsl(var(--accent))', stroke: 'hsl(var(--primary))', strokeWidth: 2 }} activeDot={{ r: 6 }} animationDuration={900}>
                  <LabelList dataKey="variance" position="top" offset={10} formatter={(v: number) => f.signedK(v)} style={{ fontSize: 11, fontWeight: 600, fill: 'hsl(var(--foreground))' }} />
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 border-t pt-3">
            {lineData.map((d, i) => (
              <div key={d.name} className={cn('rounded-md px-2 py-1.5', MONTHS[i] === month && 'bg-secondary')}>
                <div className="text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">{d.name}</div>
                <div className={cn('text-[13px] font-semibold tabular-nums', d.pct > 5 && 'text-[hsl(var(--destructive))]')}>{f.pct(d.pct)}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h2 className="text-[14px] font-semibold">{t('overview.attention')}</h2>
              <p className="text-[12px] text-muted-foreground">{t('overview.attentionSub')}</p>
            </div>
            <Link href="/approvals" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-all-approvals">
              {t('overview.openQueue')} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {attention.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={CheckCircle2} title={t('overview.allClearTitle')} description={t('overview.allClearDesc')} />
            </div>
          ) : (
            <ul className="divide-y">
              {attention.map(({ r, m, c }, i) => (
                <motion.li key={`${r.cc.id}-${m}`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i + 0.15 }}>
                  <Link href={`/cost-centres/${r.cc.id}?month=${m}&tab=commentary`} className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50" data-testid={`attention-${r.cc.id}-${m}`}>
                    <div className="w-1 self-stretch rounded-full bg-[hsl(var(--destructive)/0.75)]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-foreground">{r.cc.name}</span>
                        <span className="font-mono text-[10.5px] text-muted-foreground">{r.cc.code}</span>
                        <span className="text-[11.5px] text-muted-foreground">· {f.month(m)}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-muted-foreground">
                        <PersonChip person={personById(r.cc.ownerId)} />
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-[13.5px] font-semibold text-[hsl(var(--destructive))]">{f.pct(r.variancePct)}</div>
                      <div className="text-[11.5px] text-muted-foreground">{f.signedK(r.varianceK)}</div>
                    </div>
                    <div className="hidden w-[170px] flex-col items-end gap-1 md:flex">
                      <StatusBadge status={c?.status ?? 'not_started'} />
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                        {t('common.due')} {f.date(c?.dueDate ?? dueDateFor(m))}
                        {isOverdue(c?.dueDate ?? dueDateFor(m)) && <OverdueBadge />}
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </Link>
                </motion.li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-[14px] font-semibold">{t('overview.activity')}</h2>
            <Link href="/audit" className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-audit">
              {t('overview.fullTrail')} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="divide-y">
            {recent.map((a) => (
              <li key={a.id} className="flex gap-3 px-4 py-2.5">
                <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/70" />
                <div className="min-w-0 text-[12px]">
                  <div className="text-foreground">
                    <span className="font-medium">{a.personName}</span> <span className="text-muted-foreground">{t(`action.${a.action}`).toLowerCase()}</span>
                  </div>
                  <div className="truncate text-muted-foreground">{a.recordLabel}</div>
                  <div className="text-[10.5px] text-muted-foreground/80 tabular-nums">{f.dateTime(a.timestamp)}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('h-2.5 w-2.5 rounded-sm', swatch)} />
      {label}
    </span>
  );
}
