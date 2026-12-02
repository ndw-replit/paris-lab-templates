import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { AlertOctagon, ArrowUpRight, Clock3, Inbox, Layers, TimerReset, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { EmptyState, KpiCard, PageHeader, Panel, RiskBadge, Remaining, Segmented, StatusBadge } from '@/components/bits';
import { OwnerSelect } from '@/components/owner-select';
import { useLanguage } from '@/i18n/language';
import { hours, pct, shortDateTime } from '@/lib/format';
import { currentKpis, octoberKpis, resolutionBreached, resolutionOverrun, resolutionOverrunPct, urgencySort } from '@/lib/sla';
import { chartColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { useClocks, useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { QueueName } from '@/types';

type Mode = 'october' | 'current';
type Metric = 'response' | 'resolution';

export default function Overview() {
  const { t, lang } = useLanguage();
  const { queues, state } = useStore();
  const clocks = useClocks();
  const { openQueue, openPlan } = useUi();
  const [mode, setMode] = useState<Mode>('october');
  const [metric, setMetric] = useState<Metric>('resolution');
  const ok = octoberKpis(queues);
  const ck = currentKpis(clocks);
  const effMetric: Metric = mode === 'current' ? 'resolution' : metric;

  const octData = useMemo(() => queues.map((q) => ({
    queue: q.queue,
    actual: metric === 'response' ? q.avgResponse : q.avgResolution,
    target: metric === 'response' ? q.responseSla : q.resolutionSla,
    breach: metric === 'response' ? q.avgResponse > q.responseSla : q.avgResolution > q.resolutionSla,
  })), [queues, metric]);
  const curData = useMemo(() => [...clocks].sort((a, b) => a.queue.localeCompare(b.queue) || a.id.localeCompare(b.id)).map((c) => ({
    label: `${c.id} · ${c.queue}`, queue: c.queue, actual: c.ageHours, target: c.target, risk: c.risk,
  })), [clocks]);
  const urgent = [...clocks].sort(urgencySort);
  const pending = state.plans.filter((p) => p.status === 'submitted');
  const breachedQueues = queues.filter(resolutionBreached).map((q) => q.queue).join(', ');

  const tooltipBox = 'rounded-md border bg-popover px-3 py-2 text-xs shadow-lg';

  return (
    <div>
      <PageHeader
        eyebrow={t('app.snapshot')}
        title={t('ov.title')}
        subtitle={t('ov.subtitle')}
        actions={
          <Segmented testId="toggle-mode" value={mode} onChange={(v) => setMode(v as Mode)} options={[{ value: 'october', label: t('ov.mode.october') }, { value: 'current', label: t('ov.mode.current') }]} />
        }
      />

      <div className="mb-2 flex items-center gap-2">
        <span className={cn('size-2 rounded-full', mode === 'october' ? 'bg-primary' : 'bg-[hsl(var(--accent))]')} />
        <span className="text-[12px] font-semibold" data-testid="text-mode-label">{mode === 'october' ? t('ov.octLabel') : t('ov.curLabel')}</span>
        {mode === 'october' && <span className="text-[11px] text-muted-foreground">· {t('ov.source')}</span>}
      </div>

      <div key={mode} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {mode === 'october' ? (
          <>
            <KpiCard testId="kpi-queues" label={t('kpi.queues')} value={ok.queues} sub={t('kpi.queuesSub')} icon={Layers} />
            <KpiCard testId="kpi-response-breaches" label={t('kpi.respBreaches')} value={ok.responseBreaches} sub={t('kpi.respSub')} tone="on_track" icon={Clock3} delay={50} />
            <KpiCard testId="kpi-resolution-breaches" label={t('kpi.resBreaches')} value={ok.resolutionBreaches} sub={t('kpi.resSub', { queues: breachedQueues })} tone="breached" icon={AlertOctagon} delay={100} />
            <KpiCard testId="kpi-largest-overrun" label={t('kpi.largest')} value={hours(ok.largestOverrun, lang)} sub={t('kpi.largestSub', { queue: ok.largestOverrunQueue ?? '' })} sub2={t('kpi.largestPct', { queue: ok.largestPctQueue ?? '', pct: pct(ok.largestPct, lang) })} tone="at_risk" icon={TrendingUp} delay={150} />
          </>
        ) : (
          <>
            <KpiCard testId="kpi-open" label={t('kpi.open')} value={ck.open} sub={t('kpi.openSub')} icon={Inbox} />
            <KpiCard testId="kpi-breached" label={t('kpi.breached')} value={ck.breached} sub={t('kpi.ofOpen', { n: ck.open })} tone="breached" icon={AlertOctagon} delay={50} />
            <KpiCard testId="kpi-at-risk" label={t('kpi.atRisk')} value={ck.atRisk} sub={t('kpi.ofOpen', { n: ck.open })} tone="at_risk" icon={TimerReset} delay={100} />
            <KpiCard testId="kpi-on-track" label={t('kpi.onTrack')} value={ck.onTrack} sub={t('kpi.ofOpen', { n: ck.open })} tone="on_track" icon={Clock3} delay={150} />
          </>
        )}
      </div>

      <div className="mt-4 grid gap-4 min-[1400px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel
          delay={120}
          title={mode === 'october' ? t('chart.octTitle') : t('chart.curTitle')}
          sub={t('chart.clickHint')}
          right={
            <Segmented testId="toggle-metric" value={effMetric} onChange={(v) => setMetric(v as Metric)} options={[
              { value: 'response', label: t('chart.response'), disabled: mode === 'current' ? 'chart.responseDisabled' : null },
              { value: 'resolution', label: t('chart.resolution') },
            ]} />
          }
        >
          <div className="px-2 pb-2 pt-3">
            <div className="mb-1 flex items-center gap-4 px-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: chartColors.primary }} />{mode === 'october' ? t('chart.actual') : t('chart.age')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: chartColors.target }} />{t('chart.target')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: chartColors.breached }} />{t('chart.breach')}</span>
            </div>
            <div className="h-[300px]" data-testid="chart-overview">
              <ResponsiveContainer width="100%" height="100%">
                {mode === 'october' ? (
                  <BarChart data={octData} layout="vertical" margin={{ left: 8, right: 44, top: 8, bottom: 4 }} barGap={2} barCategoryGap="22%">
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${v} h`} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="queue" width={84} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))', fontWeight: 500 }} axisLine={false} tickLine={false} />
                    <RTooltip cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof octData)[number];
                      return (
                        <div className={tooltipBox}>
                          <div className="mb-1 font-semibold">{d.queue}</div>
                          <div className="tabular">{t('chart.actual')}: {hours(d.actual, lang)}</div>
                          <div className="tabular">{t('chart.target')}: {hours(d.target, lang)}</div>
                          {d.breach && <div className="mt-1 font-semibold text-[hsl(var(--risk-breached))]">{t('chart.breach')} {hours(d.actual - d.target, lang, true)}</div>}
                        </div>
                      );
                    }} />
                    <Bar dataKey="actual" radius={[0, 3, 3, 0]} cursor="pointer" onClick={(d) => openQueue((d as unknown as { queue: QueueName }).queue)} animationDuration={600}>
                      {octData.map((d) => <Cell key={d.queue} fill={d.breach ? chartColors.breached : chartColors.primary} />)}
                      <LabelList dataKey="actual" position="right" formatter={(v: number) => hours(v, lang)} style={{ fontSize: 10.5, fontWeight: 600, fill: 'hsl(var(--foreground))' }} />
                    </Bar>
                    <Bar dataKey="target" radius={[0, 3, 3, 0]} fill={chartColors.target} cursor="pointer" onClick={(d) => openQueue((d as unknown as { queue: QueueName }).queue)} animationDuration={600}>
                      <LabelList dataKey="target" position="right" formatter={(v: number) => hours(v, lang)} style={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} />
                    </Bar>
                  </BarChart>
                ) : (
                  <BarChart data={curData} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 4 }} barGap={2} barCategoryGap="20%">
                    <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${v} h`} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="label" width={128} tick={{ fontSize: 11.5, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                    <ReferenceLine x={0} stroke="hsl(var(--border))" />
                    <RTooltip cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof curData)[number];
                      return (
                        <div className={tooltipBox}>
                          <div className="mb-1 font-semibold">{d.label}</div>
                          <div className="tabular">{t('chart.age')}: {hours(d.actual, lang)}</div>
                          <div className="tabular">{t('chart.target')}: {hours(d.target, lang)}</div>
                          <div className="mt-1"><RiskBadge risk={d.risk} /></div>
                        </div>
                      );
                    }} />
                    <Bar dataKey="actual" radius={[0, 3, 3, 0]} cursor="pointer" onClick={(d) => openQueue((d as unknown as { queue: QueueName }).queue, 'tickets')} animationDuration={600}>
                      {curData.map((d) => <Cell key={d.label} fill={d.risk === 'breached' ? chartColors.breached : d.risk === 'at_risk' ? chartColors.atRisk : chartColors.primary} />)}
                    </Bar>
                    <Bar dataKey="target" radius={[0, 3, 3, 0]} fill={chartColors.target} cursor="pointer" onClick={(d) => openQueue((d as unknown as { queue: QueueName }).queue, 'tickets')} animationDuration={600} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
          {mode === 'october' && (
            <div className="grid grid-cols-5 border-t text-center">
              {queues.map((q) => {
                const b = resolutionBreached(q);
                return (
                  <button key={q.queue} type="button" onClick={() => openQueue(q.queue)} data-testid={`button-queue-${q.queue}`} className={cn('border-r px-2 py-2.5 transition-colors last:border-0 hover:bg-muted/50', b && 'hatch')}>
                    <div className="text-[11.5px] font-semibold">{q.queue}</div>
                    <div className={cn('tabular text-[11px]', b ? 'font-semibold text-[hsl(var(--risk-breached))]' : 'text-muted-foreground')}>
                      {hours(resolutionOverrun(q), lang, true)} · {pct(resolutionOverrunPct(q), lang, true)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel delay={180} title={t('ov.riskList')} sub={t('ov.riskListSub')}>
            <ul className="divide-y" data-testid="list-current-risk">
              {urgent.map((c, i) => (
                <li key={c.id} className={cn('fade-up flex items-center gap-3 px-4 py-2.5', c.risk === 'breached' && 'bg-[hsl(var(--risk-breached)/0.04)]')} style={{ animationDelay: `${200 + i * 45}ms` }} data-testid={`row-risk-${c.id}`}>
                  <button type="button" onClick={() => openQueue(c.queue, 'tickets', c.id)} className="min-w-0 flex-1 text-left">
                    <div className="flex min-w-0 items-center gap-2 text-[12.5px]">
                      <span className="shrink-0 whitespace-nowrap font-semibold tabular">{c.id}</span>
                      <span className="truncate font-medium">{c.queue}</span>
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground" title={`${c.agent} · ${c.subject}`}>{c.agent} · {c.subject}</div>
                  </button>
                  <div className="shrink-0 whitespace-nowrap text-right text-[12.5px]"><Remaining h={c.remaining} /></div>
                  <div className="w-[112px] shrink-0"><RiskBadge risk={c.risk} /></div>
                  <div className="shrink-0"><OwnerSelect ticketId={c.id} value={c.proposedOwner} className="w-[136px]" /></div>
                </li>
              ))}
            </ul>
            <p className="border-t px-4 py-2 text-[11px] text-muted-foreground">{t('ov.proposalNote')}</p>
          </Panel>

          <Panel delay={240} title={t('ov.pendingTitle')} right={<Link href="/approvals" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline" data-testid="link-approvals">{t('nav.approvals')}<ArrowUpRight className="size-3" /></Link>}>
            {pending.length === 0 ? (
              <EmptyState icon={Inbox} title={t('ov.pendingEmpty')} />
            ) : (
              <ul className="divide-y">
                {pending.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => openPlan(p.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/40" data-testid={`button-pending-${p.id}`}>
                      <span className="text-[12px] font-semibold tabular text-muted-foreground">{p.id}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{p.title}</span>
                        <span className="block text-[11px] text-muted-foreground">{p.queue} · {p.owner} · {shortDateTime(p.due, lang)}</span>
                      </span>
                      <StatusBadge status={p.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
