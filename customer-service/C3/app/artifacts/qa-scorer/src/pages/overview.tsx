import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { CalendarRange, CheckCheck, Flag, MessagesSquare, ShieldCheck, X, BarChart3, ListFilter } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { CRITERIA, WEEKS, type CriterionKey } from '@/data/seed';
import { fullyScored, weakOn } from '@/lib/review-utils';
import { EmptyState, PageHeader, Panel } from '@/components/common';
import { ReviewTable } from '@/components/review-table';
import { ReviewDrawer } from '@/components/review-drawer';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function Kpi({ label, value, sub, icon: Icon, tone, testId, onClick }: { label: string; value: string | number; sub: string; icon: typeof Flag; tone?: 'accent'; testId: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className={cn(
        'group relative overflow-hidden rounded-lg border bg-card p-4 text-left transition-all hover:-translate-y-px hover:shadow-[0_6px_20px_-10px_hsl(215_50%_23%/0.35)]',
        tone === 'accent' ? 'border-accent' : 'border-card-border',
      )}
    >
      {tone === 'accent' && <div className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className={cn('h-4 w-4', tone === 'accent' ? 'text-[hsl(38_70%_45%)]' : 'text-primary/50')} />
      </div>
      <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-primary tnum">{value}</div>
      <div className="mt-2 text-[11.5px] text-muted-foreground">{sub}</div>
    </button>
  );
}

const PIE_COLORS = { draft: 'hsl(36 20% 80%)', rejected: 'hsl(4 60% 52%)', submitted: 'hsl(43 74% 60%)', approved: 'hsl(var(--primary))' } as const;

export default function Overview() {
  const { t, state, fmtDate } = useWorkspace();
  const [, navigate] = useLocation();
  const [week, setWeek] = useState(WEEKS[0].end);
  const [crit, setCrit] = useState<CriterionKey | null>(null);
  const [mode, setMode] = useState<'all' | 'priority'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const wk = WEEKS.find((w) => w.end === week)!;

  const approved = state.reviews.filter((r) => r.status === 'approved');
  const means = useMemo(
    () =>
      CRITERIA.map((c) => {
        const vals = approved.map((r) => r.scores[c].score).filter((v): v is number => v != null);
        return { key: c, name: t(`crit_${c}`), mean: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0 };
      }),
    [approved, t],
  );
  const filtered = state.reviews.filter((r) => (mode === 'priority' ? r.priority : true) && (crit ? weakOn(r, crit) : true));
  const pie = (['draft', 'rejected', 'submitted', 'approved'] as const).map((s) => ({ s, name: t(`status_${s}`), value: state.reviews.filter((r) => r.status === s).length }));

  const weekSelect = (
    <div className="flex items-center gap-2">
      <CalendarRange className="h-4 w-4 text-muted-foreground" />
      <Select value={week} onValueChange={setWeek}>
        <SelectTrigger className="h-9 w-[260px] bg-card text-[13px]" data-testid="select-week"><SelectValue /></SelectTrigger>
        <SelectContent>
          {WEEKS.map((w) => (
            <SelectItem key={w.end} value={w.end}>
              {t('week_ending', { date: fmtDate(w.end, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div>
      <PageHeader title={t('ov_title')} sub={`${t('ov_sub')} · ${t('week_range', { from: fmtDate(wk.start, { day: 'numeric', month: 'short' }), to: fmtDate(wk.end, { day: 'numeric', month: 'short', year: 'numeric' }) })}`} actions={weekSelect} />

      {!wk.current ? (
        <Panel>
          <EmptyState
            icon={<CalendarRange className="h-5 w-5" />}
            title={t('empty_week_title')}
            body={t('empty_week_body')}
            action={<Button size="sm" onClick={() => setWeek(WEEKS[0].end)} data-testid="button-current-week">{t('back_current_week')}</Button>}
          />
        </Panel>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi testId="kpi-conversations" label={t('kpi_conversations')} value={state.reviews.length} sub={t('kpi_conversations_sub')} icon={MessagesSquare} onClick={() => navigate('/reviews')} />
            <Kpi testId="kpi-scored" label={t('kpi_scored')} value={state.reviews.filter((r) => fullyScored(r.scores)).length} sub={t('kpi_scored_sub')} icon={CheckCheck} onClick={() => navigate('/reviews')} />
            <Kpi testId="kpi-approved" label={t('kpi_approved')} value={approved.length} sub={t('kpi_approved_sub')} icon={ShieldCheck} onClick={() => navigate('/approvals')} />
            <Kpi testId="kpi-priority" label={t('kpi_priority')} value={state.reviews.filter((r) => r.priority).length} sub={t('kpi_priority_sub')} icon={Flag} tone="accent" onClick={() => setMode('priority')} />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
            <Panel title={t('ov_criteria_title')} sub={t('ov_criteria_sub')} actions={approved.length > 0 ? <span className="text-[11px] text-muted-foreground">{t('ov_n_approved', { n: approved.length })}</span> : undefined}>
              {approved.length === 0 ? (
                <div className="grid grid-cols-[1fr_200px] items-center gap-6">
                  <ul className="space-y-2.5">
                    {CRITERIA.map((c) => (
                      <li key={c}>
                        <button onClick={() => setCrit(c)} data-testid={`button-criterion-${c}`} className={cn('group flex w-full items-center gap-3 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-secondary/60', crit === c && 'bg-accent/15')}>
                          <span className="w-[200px] shrink-0 truncate text-[12.5px] text-foreground">{t(`crit_${c}`)}</span>
                          <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--muted))_0_6px,hsl(var(--background))_6px_12px)] ring-1 ring-inset ring-border" />
                          <span className="w-16 text-right text-[11px] text-muted-foreground">{t('ov_unscored')}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-lg border border-dashed border-border p-4 text-center">
                    <BarChart3 className="mx-auto h-5 w-5 text-primary/40" />
                    <div className="mt-2 text-[12.5px] font-semibold" data-testid="text-no-approved">{t('ov_no_approved')}</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{t('ov_no_approved_body')}</p>
                  </div>
                </div>
              ) : (
                <div className="h-[210px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={means} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                      <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={210} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                      <RTooltip cursor={{ fill: 'hsl(var(--accent) / 0.12)' }} contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid hsl(var(--border))' }} formatter={(v: number) => [v.toFixed(1), t('score')]} />
                      <Bar dataKey="mean" radius={[0, 4, 4, 0]} barSize={16} className="cursor-pointer" onClick={(d: { key?: CriterionKey }) => d.key && setCrit(d.key)} label={{ position: 'right', fontSize: 11, fill: 'hsl(var(--foreground))', formatter: (v: number) => v.toFixed(1) }}>
                        {means.map((m) => <Cell key={m.key} fill={crit === m.key ? 'hsl(var(--accent))' : m.mean <= 3 ? 'hsl(38 70% 55%)' : 'hsl(var(--primary))'} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>

            <Panel title={t('ov_pipeline')} sub={t('ov_pipeline_sub')}>
              <div className="relative h-[130px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={60} paddingAngle={2} stroke="none">
                      {pie.map((p) => <Cell key={p.s} fill={PIE_COLORS[p.s]} />)}
                    </Pie>
                    <RTooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-semibold text-primary tnum">{approved.length}/5</span>
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('status_approved')}</span>
                </div>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1">
                {pie.map((p) => (
                  <li key={p.s} className="flex items-center gap-1.5 text-[11.5px]">
                    <span className="h-2 w-2 rounded-sm" style={{ background: PIE_COLORS[p.s] }} />
                    <span className="text-muted-foreground">{p.name}</span>
                    <span className="ml-auto font-medium tnum">{p.value}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <Panel
            bodyClass="p-0"
            title={t('ov_table_title')}
            sub={t('ov_why')}
            actions={
              <div className="flex items-center gap-2">
                {crit && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-accent/20 py-0.5 pl-2.5 pr-1 text-[11.5px] font-medium text-accent-foreground" data-testid="chip-criterion-filter">
                    <ListFilter className="h-3 w-3" />
                    {t('filter_chip', { criterion: t(`crit_${crit}`) })}
                    <button onClick={() => setCrit(null)} className="ml-0.5 rounded-full p-0.5 hover:bg-accent/40" aria-label={t('remove_filter')} data-testid="button-remove-filter"><X className="h-3 w-3" /></button>
                  </span>
                )}
                <div className="flex rounded-md border border-border bg-background p-0.5">
                  {(['all', 'priority'] as const).map((m) => (
                    <button key={m} onClick={() => setMode(m)} data-testid={`toggle-${m}`} className={cn('rounded px-2.5 py-1 text-[12px] font-medium transition-colors', mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                      {t(m === 'all' ? 'toggle_all' : 'toggle_priority')}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            {filtered.length === 0 ? (
              <EmptyState icon={<ListFilter className="h-5 w-5" />} title={t('ov_no_match')} action={<Button size="sm" variant="outline" onClick={() => { setCrit(null); setMode('all'); }}>{t('clear_filters')}</Button>} />
            ) : (
              <ReviewTable reviews={filtered} onOpen={setOpen} showScores={false} />
            )}
            <div className="border-t border-border/70 px-4 py-2.5 text-[11.5px] italic text-muted-foreground">{t('ov_principle')}</div>
          </Panel>
        </div>
      )}
      <ReviewDrawer reviewId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
