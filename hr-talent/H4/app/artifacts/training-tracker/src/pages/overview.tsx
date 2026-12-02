import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarClock, ChevronRight, Hourglass, RotateCcw } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AS_OF_DEFAULT, FOCUS_MONTH, people, trainingRecords, type PlanStatus } from '@/data/seed';
import { countByCourse, daysRemaining, earliestExpiry, expiringInMonth, expiringWithin, weeklyExpiryHistogram } from '@/lib/domain';
import { brand } from '@/config/brand';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { AuditChanges, EmptyState, PageHeader, Panel } from '@/components/kit';
import { cn } from '@/lib/utils';

const WINDOWS = [30, 60, 90];
const STATUS_ORDER: PlanStatus[] = ['draft', 'submitted', 'approved', 'rejected'];
const STATUS_COLOR: Record<PlanStatus, string> = {
  draft: 'hsl(var(--chart-5))',
  submitted: 'hsl(var(--chart-2))',
  approved: 'hsl(var(--ok))',
  rejected: 'hsl(var(--danger))',
};

function Kpi({ label, value, sub, hint, href, i, accent }: { label: string; value: string; sub?: string; hint: string; href: string; i: number; accent?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, duration: 0.3 }}>
      <Link href={href} data-testid={`kpi-${i}`}
        className={cn('group relative block h-full rounded-xl border border-card-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-18px_hsl(var(--primary)/0.45)]',
          accent && 'bg-primary text-primary-foreground border-primary')}>
        <div className={cn('text-[11.5px] font-medium leading-tight', accent ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{label}</div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-[30px] leading-none font-semibold tracking-tight tnum">{value}</span>
          {sub && <span className={cn('text-xs', accent ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{sub}</span>}
        </div>
        <div className={cn('mt-2 text-[11px] leading-snug', accent ? 'text-[hsl(var(--accent))]' : 'text-muted-foreground')}>{hint}</div>
        <ArrowUpRight className={cn('absolute top-3.5 right-3.5 size-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-60 group-hover:translate-x-0')} />
      </Link>
    </motion.div>
  );
}

export default function OverviewPage() {
  const tr = useT();
  const { t, fmtDate, fmtDay, fmtMonth, fmtNum, fmtDateTime } = tr;
  const { state, setAsOf } = useWorkspace();
  const [, navigate] = useLocation();
  const [windowDays, setWindowDays] = useState(60);
  const asOf = state.asOfDate;

  const focus = useMemo(() => expiringInMonth(trainingRecords, FOCUS_MONTH), []);
  const byCourse = useMemo(() => countByCourse(focus), [focus]);
  const within = expiringWithin(trainingRecords, asOf, windowDays);
  const weeks = useMemo(() => weeklyExpiryHistogram(trainingRecords, asOf, windowDays), [asOf, windowDays]);
  const earliest = earliestExpiry(trainingRecords, asOf);
  const approved = state.renewalPlans.filter((p) => p.status === 'approved').length;
  const fgas = focus.filter((r) => r.course === 'F-gas renewal').length;
  const br = focus.filter((r) => r.course === 'Electrical clearance BR').length;
  const monthName = fmtMonth(FOCUS_MONTH);
  const statusCounts = STATUS_ORDER.map((s) => ({ s, n: state.renewalPlans.filter((p) => p.status === s).length }));
  const recent = [...state.audit].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 6);
  const weekData = weeks.map((w) => ({ ...w, label: fmtDay(w.weekStart) }));
  const enc = encodeURIComponent;

  const kpis = [
    { label: t('kpi.tracked'), value: fmtNum(trainingRecords.length), hint: t('kpi.trackedHint'), href: '/register' },
    { label: t('kpi.month', { month: monthName }), value: fmtNum(focus.length), hint: t('kpi.monthHint', { n: byCourse.length }), href: `/register?month=${FOCUS_MONTH}`, accent: true },
    { label: t('kpi.fgas'), value: fmtNum(fgas), hint: t('kpi.fgasHint', { month: monthName }), href: `/register?course=${enc('F-gas renewal')}&month=${FOCUS_MONTH}` },
    { label: t('kpi.br'), value: fmtNum(br), hint: t('kpi.brHint', { month: monthName }), href: `/register?course=${enc('Electrical clearance BR')}&month=${FOCUS_MONTH}` },
    { label: t('kpi.approved'), value: fmtNum(approved), sub: t('kpi.approvedOf', { n: state.renewalPlans.length }), hint: t('approval.meaning').split('.')[0] + '.', href: '/planner' },
    { label: t('kpi.within', { n: windowDays }), value: fmtNum(within.length), hint: t('kpi.withinHint', { date: fmtDate(asOf) }), href: `/register?window=${windowDays}` },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={t('overview.eyebrow', { company: brand.companyName })}
        title={t('overview.title')}
        description={t('overview.subtitle')}
        actions={
          <>
            <label className="flex items-center gap-2 rounded-lg border bg-card pl-3 pr-1 h-9">
              <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">{t('overview.asOf')}</span>
              <Input type="date" value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} className="h-7 w-[140px] border-0 shadow-none px-1 tnum focus-visible:ring-0" data-testid="input-as-of" />
            </label>
            {asOf !== AS_OF_DEFAULT && (
              <Button variant="ghost" size="sm" onClick={() => setAsOf(AS_OF_DEFAULT)} data-testid="button-reset-as-of"><RotateCcw />{t('overview.resetAsOf', { date: fmtDate(AS_OF_DEFAULT) })}</Button>
            )}
            <div className="flex items-center rounded-lg border bg-card p-0.5 h-9" role="group" aria-label={t('overview.window')}>
              <span className="text-[11px] font-medium text-muted-foreground px-2">{t('overview.window')}</span>
              {WINDOWS.map((w) => (
                <button key={w} onClick={() => setWindowDays(w)} data-testid={`button-window-${w}`}
                  className={cn('relative h-7 px-2.5 rounded-md text-xs font-medium tnum transition-colors', windowDays === w ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                  {windowDays === w && <motion.span layoutId="win-pill" className="absolute inset-0 rounded-md bg-primary" />}
                  <span className="relative">{t('overview.windowDays', { n: w })}</span>
                </button>
              ))}
            </div>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
        {kpis.map((k, i) => <Kpi key={i} i={i} {...k} />)}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 mb-4">
        <Panel className="xl:col-span-5" title={t('chart.byCourse', { month: monthName })} hint={t('chart.byCourseHint')}>
          <div className="h-[230px]" data-testid="chart-by-course">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCourse} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="course" width={150} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                <RTooltip cursor={{ fill: 'hsl(var(--primary) / 0.05)' }} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }}
                  formatter={(v: number) => [t('chart.count', { n: v }), '']} separator="" />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={26} className="cursor-pointer"
                  onClick={(_, index) => navigate(`/register?course=${enc(byCourse[index].course)}&month=${FOCUS_MONTH}`)}>
                  {byCourse.map((c, i) => <Cell key={c.course} fill={i === 0 ? 'hsl(var(--chart-1))' : i === 1 ? 'hsl(var(--chart-2))' : i === 2 ? 'hsl(var(--chart-3))' : 'hsl(var(--chart-4))'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="xl:col-span-4" title={t('chart.weekly', { n: windowDays })} hint={t('chart.weeklyHint')}>
          {within.length === 0 ? (
            <EmptyState icon={<CalendarClock className="size-5" />} title={t('chart.empty')} />
          ) : (
            <div className="h-[230px]" data-testid="chart-weekly">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekData} margin={{ left: -20, right: 4, top: 8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} interval={Math.max(0, Math.ceil(weekData.length / 5) - 1)} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <RTooltip cursor={{ fill: 'hsl(var(--primary) / 0.05)' }} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }}
                    labelFormatter={(_, p) => (p?.[0] ? t('chart.weekOf', { date: fmtDate((p[0].payload as { weekStart: string }).weekStart) }) : '')}
                    formatter={(v: number) => [t('chart.count', { n: v }), '']} separator="" />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={34} className="cursor-pointer"
                    onClick={(_, index) => navigate(`/register?week=${weekData[index].weekStart}`)}>
                    {weekData.map((w) => <Cell key={w.weekStart} fill={w.count >= 3 ? 'hsl(var(--chart-1))' : 'hsl(var(--chart-5))'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel className="xl:col-span-3 relative overflow-hidden" title={t('earliest.title')}>
          {earliest ? (
            <div data-testid="panel-earliest">
              <div className="absolute -right-6 -top-6 size-28 rounded-full bg-[hsl(var(--accent-soft))]" />
              <div className="relative">
                <div className="text-[28px] font-semibold tracking-tight tnum" data-testid="text-earliest-date">{fmtDate(earliest.date)}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1"><Hourglass className="size-3" />{t('earliest.in', { n: daysRemaining(earliest.records[0], asOf) })}</div>
                <ul className="mt-3 space-y-1">
                  {earliest.records.map((r) => (
                    <li key={r.id}>
                      <Link href={`/register?record=${r.id}&tab=renewal`} className="group flex items-center justify-between rounded-md px-2 py-1.5 -mx-2 hover:bg-secondary transition-colors" data-testid={`link-earliest-${r.id}`}>
                        <span>
                          <span className="block text-[13px] font-medium">{r.employee}</span>
                          <span className="block text-[11px] text-muted-foreground">{r.course}</span>
                        </span>
                        <ChevronRight className="size-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <Button size="sm" className="w-full mt-3" onClick={() => navigate(`/register?record=${earliest.records[0].id}&tab=renewal`)} data-testid="button-open-earliest">
                  {t('earliest.open')}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t('earliest.none')}</p>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel className="xl:col-span-4" title={t('workflow.title')} hint={t('workflow.hint')}>
          <div className="flex h-2.5 rounded-full overflow-hidden bg-secondary mb-4">
            {statusCounts.filter((x) => x.n > 0).map((x) => (
              <motion.div key={x.s} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ width: `${(x.n / state.renewalPlans.length) * 100}%`, background: STATUS_COLOR[x.s], transformOrigin: 'left' }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {statusCounts.map((x) => (
              <Link key={x.s} href="/planner" className="rounded-lg border px-3 py-2 hover:bg-secondary/60 transition-colors" data-testid={`workflow-${x.s}`}>
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><span className="size-2 rounded-full" style={{ background: STATUS_COLOR[x.s] }} />{t(`status.${x.s}`)}</div>
                <div className="text-xl font-semibold tnum mt-0.5">{fmtNum(x.n)}</div>
              </Link>
            ))}
          </div>
        </Panel>
        <Panel className="xl:col-span-8" title={t('activity.title')} actions={<Link href="/audit" className="text-xs font-medium text-primary hover:underline" data-testid="link-audit">{t('activity.all')}</Link>}>
          <ul className="divide-y">
            {recent.map((a) => {
              const p = people.find((x) => x.id === a.personId);
              return (
                <li key={a.id} className="py-2.5 grid grid-cols-[120px_1fr_auto] gap-3 items-start">
                  <span className="text-[11.5px] text-muted-foreground tnum">{fmtDateTime(a.timestamp)}</span>
                  <div className="min-w-0">
                    <div className="text-[13px]"><span className="font-medium">{t(`action.${a.action}`)}</span> <span className="text-muted-foreground">· {a.recordLabel}</span></div>
                    <div className="mt-0.5"><AuditChanges changes={a.changes.slice(0, 2)} dense /></div>
                  </div>
                  <span className="text-[11.5px] text-right text-muted-foreground"><span className="block text-foreground font-medium">{p?.name}</span>{t(`role.${a.role}`)}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
