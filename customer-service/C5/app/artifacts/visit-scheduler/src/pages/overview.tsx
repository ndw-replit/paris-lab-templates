import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, CalendarX2, ChevronLeft, ChevronRight, RefreshCw, TriangleAlert } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { AREAS, WEEKS } from '@/data/seed';
import { useStore } from '@/domain/store';
import { roleGate } from '@/domain/permissions';
import { fmtShortDate } from '@/i18n';
import { CapacityBadge, EmptyState, GatedButton, Mono, PageHeader, Panel, StatusBadge } from '@/components/app/common';
import { useLabels, useVisits } from '@/components/app/model';
import type { ProposalStatus } from '@/domain/types';

export function WeekSelector({ weekIdx, onChange }: { weekIdx: number; onChange: (i: number) => void }) {
  const { t, lang } = useLabels();
  const w = WEEKS[weekIdx];
  const label = t('week_label', { from: fmtShortDate(lang, w.dates.Mon), to: `${fmtShortDate(lang, w.dates.Fri)} ${w.dates.Fri.slice(0, 4)}` });
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-card shadow-xs" data-testid="week-selector">
      <button type="button" aria-label={t('prev_week')} disabled={weekIdx === 0} onClick={() => onChange(weekIdx - 1)} className="flex h-full w-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30" data-testid="button-prev-week">
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-[150px] border-x border-border px-3 text-center text-[12px] font-medium" data-testid="text-week">
        <span className="mr-1.5 text-muted-foreground">{t('week')}</span>
        {label}
      </span>
      <button type="button" aria-label={t('next_week')} disabled={weekIdx === WEEKS.length - 1} onClick={() => onChange(weekIdx + 1)} className="flex h-full w-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-30" data-testid="button-next-week">
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}

function Kpi({ label, value, sub, tone, testId, delay }: { label: string; value: number; sub: string; tone: 'primary' | 'accent' | 'danger' | 'success'; testId: string; delay: number }) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5 shadow-xs rise" style={{ animationDelay: `${delay}ms` }}>
      <span
        className={cn(
          'absolute inset-y-0 left-0 w-[3px]',
          tone === 'primary' && 'bg-primary',
          tone === 'accent' && 'bg-accent',
          tone === 'danger' && 'bg-destructive',
          tone === 'success' && 'bg-success',
        )}
      />
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{label}</p>
      <p className="num mt-1.5 text-[30px] font-semibold leading-none tracking-tight" data-testid={testId}>
        {value}
      </p>
      <p className="mt-2 truncate text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

export default function OverviewPage() {
  const { t, reasonText, slot, skillCap } = useLabels();
  const { ws, person, runMatching } = useStore();
  const rows = useVisits();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [weekIdx, setWeekIdx] = useState(1);
  const week = WEEKS[weekIdx];

  const stats = useMemo(() => {
    const gaps = rows.filter((r) => r.gap);
    const matched = rows.filter((r) => !r.gap);
    const tentative = rows.filter((r) => r.cap?.tentative).length;
    const by = (s: ProposalStatus) => ws.proposals.filter((p) => p.status === s).length;
    const chart = AREAS.map((area) => ({
      area,
      matched: matched.filter((r) => r.req.area === area).length,
      gap: gaps.filter((r) => r.req.area === area).length,
    }));
    return { gaps, matched, tentative, draft: by('Draft'), submitted: by('Submitted'), approved: by('Approved'), rejected: by('Rejected'), chart };
  }, [rows, ws.proposals]);

  const loads = useMemo(
    () =>
      ws.technicians.map((tech) => {
        const mine = rows.filter((r) => r.proposal.technicianId === tech.id);
        const windows = new Set(mine.filter((r) => r.cap?.tentative).map((r) => `${r.proposal.proposedDate}${r.window}`));
        return { tech, count: mine.length, shared: windows.size };
      }),
    [rows, ws.technicians],
  );
  const maxLoad = Math.max(1, ...loads.map((l) => l.count));

  const matchGate = roleGate(person.role, 'run_matching');

  const header = (
    <PageHeader
      title={t('ov_title')}
      sub={t('ov_sub')}
      actions={
        <>
          <WeekSelector weekIdx={weekIdx} onChange={setWeekIdx} />
          <GatedButton
            gate={matchGate}
            size="sm"
            data-testid="button-run-matching"
            onClick={() => {
              const r = runMatching();
              toast({ title: t('toast_matching', { m: r.matched, g: r.gaps }), description: t('toast_matching_d', { n: r.updated }) });
            }}
          >
            <RefreshCw /> {t('run_matching')}
          </GatedButton>
        </>
      }
    />
  );

  if (!week.hasData) {
    return (
      <div>
        {header}
        <div className="rounded-lg border border-dashed border-border bg-card/60">
          <EmptyState
            icon={CalendarX2}
            title={t('empty_week_title')}
            body={t('empty_week_body')}
            action={
              <Button size="sm" variant="outline" onClick={() => setWeekIdx(1)} data-testid="button-back-week">
                {t('back_to_week')}
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const pipeline: { s: ProposalStatus; n: number }[] = [
    { s: 'Draft', n: stats.draft },
    { s: 'Submitted', n: stats.submitted },
    { s: 'Approved', n: stats.approved },
    { s: 'Rejected', n: stats.rejected },
  ];

  return (
    <div>
      {header}
      <div className="mb-4 grid grid-cols-4 gap-3">
        <Kpi label={t('kpi_requests')} value={rows.length} sub={t('kpi_requests_d')} tone="primary" testId="kpi-requests" delay={0} />
        <Kpi label={t('kpi_matches')} value={stats.matched.length} sub={t('kpi_matches_d', { n: stats.tentative })} tone="accent" testId="kpi-matches" delay={40} />
        <Kpi label={t('kpi_gaps')} value={stats.gaps.length} sub={t('kpi_gaps_d')} tone="danger" testId="kpi-gaps" delay={80} />
        <Kpi
          label={t('kpi_approved')}
          value={stats.approved}
          sub={t('kpi_approved_d', { s: stats.submitted, d: stats.draft, r: stats.rejected })}
          tone="success"
          testId="kpi-approved"
          delay={120}
        />
      </div>

      <div className="grid grid-cols-[1.55fr_1fr] gap-4">
        <Panel title={t('chart_title')} sub={t('chart_sub')} className="rise" bodyClassName="pt-2">
          <div className="mb-1 flex items-center gap-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-primary" /> {t('legend_matched')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" /> {t('legend_gap')}
            </span>
          </div>
          <div className="h-[250px]" data-testid="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.chart}
                barCategoryGap="32%"
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                onClick={(s) => {
                  const a = s?.activeLabel;
                  if (a && stats.chart.find((c) => c.area === a && c.matched + c.gap > 0)) navigate(`/requests?area=${encodeURIComponent(a)}`);
                }}
              >
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="area" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <RTooltip
                  cursor={{ fill: 'hsl(var(--primary) / 0.05)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }}
                  formatter={(v: number, name: string) => [v, name === 'matched' ? t('legend_matched') : t('legend_gap')]}
                />
                <Bar dataKey="matched" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 3, 3]} className="cursor-pointer" />
                <Bar dataKey="gap" stackId="a" fill="hsl(var(--accent))" radius={[3, 3, 0, 0]} className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex gap-2">
            {['Lyon', 'Annecy'].map((a) => (
              <Link key={a} href={`/requests?area=${a}`} data-testid={`link-area-${a}`} className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary/40 hover:bg-primary-soft/50">
                {a} <ArrowRight className="size-3" />
              </Link>
            ))}
          </div>
        </Panel>

        <Panel
          title={t('gaps_title')}
          sub={t('gaps_sub')}
          className="rise"
          bodyClassName="p-0"
          actions={
            <Link href="/requests?gap=gap" className="text-xs font-medium text-primary hover:underline" data-testid="link-view-gaps">
              {t('view_all')}
            </Link>
          }
        >
          <ul className="divide-y divide-border/70 stagger">
            {stats.gaps.map((r) => (
              <li key={r.req.id}>
                <Link href={`/requests?id=${r.req.id}&tab=match`} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50" data-testid={`link-gap-${r.req.id}`}>
                  <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-strong" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">
                      <Mono>{r.req.id}</Mono> · {r.req.site}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.req.area} · {skillCap(r.req.skill)} · {slot(r.req)}
                    </p>
                    <p className="mt-0.5 text-xs text-destructive">{reasonText(r)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={r.proposal.status} />
                    <span className="text-[11px] text-muted-foreground">{r.proposal.coverType ? t(`cover_${r.proposal.coverType}`) : t('cover_none')}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_1.55fr] gap-4">
        <Panel title={t('pipeline_title')} sub={t('pipeline_sub')} className="rise">
          <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-muted">
            {pipeline.map(({ s, n }) => (
              <div
                key={s}
                style={{ width: `${(n / rows.length) * 100}%` }}
                className={cn('h-full transition-[width] duration-700', s === 'Draft' && 'bg-muted-foreground/40', s === 'Submitted' && 'bg-primary', s === 'Approved' && 'bg-success', s === 'Rejected' && 'bg-destructive')}
              />
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {pipeline.map(({ s, n }) => (
              <li key={s}>
                <Link href={`/approvals?status=${s}`} className="flex items-center justify-between rounded-md border border-border px-3 py-2 transition-colors hover:bg-muted/50" data-testid={`link-pipeline-${s}`}>
                  <StatusBadge status={s} />
                  <span className="num text-lg font-semibold">{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t('load_title')} sub={t('load_sub')} className="rise" bodyClassName="py-2">
          <ul className="divide-y divide-border/60">
            {loads.map(({ tech, count, shared }) => (
              <li key={tech.id} className="grid grid-cols-[170px_1fr_auto] items-center gap-3 py-1.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{tech.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {tech.area} · {tech.skills.map(skillCap).join(', ')}
                  </p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${(count / maxLoad) * 100}%` }} />
                </div>
                <div className="w-[190px] text-right text-[11px]">
                  {count ? (
                    <>
                      <span className="font-medium">{t('load_visits', { n: count })}</span>
                      {shared > 0 && <span className="ml-1.5 text-warn">· {t('load_shared', { n: shared })}</span>}
                    </>
                  ) : (
                    <span className="text-muted-foreground">{t('load_idle')}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
            {rows
              .filter((r) => r.cap?.tentative)
              .slice(0, 1)
              .map((r) => (
                <CapacityBadge key={r.req.id} row={r} />
              ))}
            <span className="text-[11px] text-muted-foreground">{t('ev_capacity_d')}</span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
