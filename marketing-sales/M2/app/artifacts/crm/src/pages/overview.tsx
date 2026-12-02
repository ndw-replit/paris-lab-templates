import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, CircleDashed, Layers, TrendingDown, Wallet, AlertTriangle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLang } from '@/i18n';
import { useStore } from '@/lib/store';
import { chartColors } from '@/lib/theme';
import { fmtDate, fmtMoney, fmtMoneyCompact, fmtPct } from '@/lib/format';
import { AS_OF_MAX, PEOPLE, STAGES, STALE_THRESHOLD_DAYS, TODAY } from '@/data/seed';
import { EmptyState, InactivityBadge, PageHeader, Panel, PanelHeader, PersonAvatar, PlanBadge } from '@/components/kit';
import { cn } from '@/lib/utils';

const OWNERS = PEOPLE.filter((p) => p.role === 'salesDirector' || p.role === 'serviceDirector');

export default function Overview() {
  const store = useStore();
  const { lang, t } = useLang();
  const [, setLocation] = useLocation();
  const [owner, setOwner] = useState('all');

  const views = useMemo(() => store.views.filter((v) => owner === 'all' || v.deal.ownerId === owner), [store.views, owner]);
  const total = views.reduce((a, v) => a + v.deal.amount, 0);
  const stale = views.filter((v) => v.stale);
  const staleValue = stale.reduce((a, v) => a + v.deal.amount, 0);
  const noNext = views.filter((v) => !v.deal.nextStep.trim());
  const noNextValue = noNext.reduce((a, v) => a + v.deal.amount, 0);
  const accounts = new Set(views.map((v) => v.account.id)).size;

  const stageData = STAGES.map((s) => ({
    stage: t.stages[s],
    amount: views.filter((v) => v.deal.stage === s).reduce((a, v) => a + v.deal.amount, 0),
    count: views.filter((v) => v.deal.stage === s).length,
  }));
  const daysData = [...views]
    .sort((a, b) => b.daysInactive - a.daysInactive)
    .map((v) => ({ account: v.account.name, days: v.daysInactive, stale: v.stale }));
  // Round the axis up to a multiple of 20 so ticks read 0 / 20 / 40 / 60 / 80.
  const maxDays = Math.max(60, Math.ceil((Math.max(...daysData.map((d) => d.days)) + 8) / 20) * 20);
  const dayTicks = Array.from({ length: maxDays / 20 + 1 }, (_, i) => i * 20);

  const staleHref = `/recovery${owner !== 'all' ? `?owner=${owner}` : ''}`;

  const kpis = [
    { key: 'pipeline', label: t.overview.kpiPipeline, value: fmtMoneyCompact(total, lang), sub: t.overview.kpiPipelineSub(t.common.deals(views.length)), icon: Wallet, tone: 'primary' as const },
    { key: 'deals', label: t.overview.kpiDeals, value: String(views.length), sub: t.overview.kpiDealsSub(accounts), icon: Layers, tone: 'primary' as const },
    {
      key: 'stale',
      label: t.overview.kpiStale,
      value: fmtMoneyCompact(staleValue, lang),
      sub: t.overview.kpiStaleSub(t.common.deals(stale.length), total ? fmtPct(staleValue / total, lang) : fmtPct(0, lang)),
      icon: TrendingDown,
      tone: 'stale' as const,
      href: staleHref,
    },
    { key: 'nonext', label: t.overview.kpiNoNext, value: String(noNext.length), sub: t.overview.kpiNoNextSub(fmtMoneyCompact(noNextValue, lang)), icon: CircleDashed, tone: 'accent' as const },
  ];

  return (
    <div>
      <PageHeader
        title={t.overview.title}
        subtitle={t.overview.subtitle}
        actions={
          <>
            <div className="flex h-9 items-center gap-2 rounded-md border border-border bg-card pl-3 pr-1">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">{t.overview.asOfLabel}</span>
              <Input
                type="date"
                min={TODAY}
                max={AS_OF_MAX}
                value={store.ws.asOf}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v && v >= TODAY && v <= AS_OF_MAX) store.setAsOf(v);
                }}
                className="tabular h-7 w-[150px] border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
                data-testid="input-as-of"
              />
              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={store.ws.asOf === TODAY} onClick={() => store.setAsOf(TODAY)} data-testid="button-as-of-today">
                {t.overview.resetToday}
              </Button>
            </div>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger className="h-9 w-[200px] bg-card" data-testid="select-owner-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.allOwners}</SelectItem>
                {OWNERS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      {staleValue > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-primary/15 bg-primary px-5 py-3.5 text-primary-foreground"
          data-testid="banner-problem"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t.overview.problem(fmtMoneyCompact(staleValue, lang), fmtMoneyCompact(total, lang))}</p>
            <p className="text-xs text-primary-foreground/70">{t.overview.problemSub}</p>
          </div>
          <Link href={staleHref} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-transform hover:translate-x-0.5" data-testid="link-problem-recovery">
            {t.overview.kpiStaleCta} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k, i) => {
          const Icon = k.icon;
          const body = (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-[0.07em] text-muted-foreground">{k.label}</p>
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md',
                    k.tone === 'primary' && 'bg-primary-soft text-primary',
                    k.tone === 'stale' && 'bg-stale-soft text-stale',
                    k.tone === 'accent' && 'bg-accent-soft text-accent-strong',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={cn('tabular mt-3 text-[30px] font-semibold leading-none tracking-[-0.02em]', k.tone === 'stale' ? 'text-stale' : 'text-foreground')} data-testid={`kpi-${k.key}`}>
                {k.value}
              </p>
              <p className="mt-2 text-xs leading-snug text-muted-foreground">{k.sub}</p>
              {k.href && (
                <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  {t.overview.kpiStaleCta} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </p>
              )}
              <span
                className={cn(
                  'absolute inset-x-0 bottom-0 h-[3px] rounded-b-xl',
                  k.tone === 'primary' && 'bg-primary/80',
                  k.tone === 'stale' && 'bg-stale',
                  k.tone === 'accent' && 'bg-accent',
                )}
              />
            </>
          );
          return (
            <motion.div key={k.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}>
              {k.href ? (
                <button
                  onClick={() => setLocation(k.href!)}
                  className="group relative block h-full w-full rounded-xl border border-card-border bg-card p-5 text-left shadow-[0_8px_24px_-18px_hsl(var(--primary)/0.35)] transition-all hover:-translate-y-0.5 hover:border-stale/40 hover:shadow-[0_14px_30px_-18px_hsl(var(--stale)/0.45)]"
                  data-testid="card-kpi-stale"
                >
                  {body}
                </button>
              ) : (
                <div className="relative h-full rounded-xl border border-card-border bg-card p-5 shadow-[0_8px_24px_-18px_hsl(var(--primary)/0.35)]">{body}</div>
              )}
            </motion.div>
          );
        })}
      </div>

      {views.length === 0 ? (
        <Panel className="mt-5">
          <EmptyState icon={<Layers className="h-5 w-5" />} title={t.overview.emptyOwner} />
        </Panel>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-5">
            <Panel className="xl:col-span-2">
              <PanelHeader title={t.overview.chartStage} subtitle={t.overview.chartStageSub} />
              <div className="h-[260px] px-3 py-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageData} layout="vertical" margin={{ left: 8, right: 64, top: 4, bottom: 4 }}>
                    <CartesianGrid horizontal={false} stroke="#e7e2d8" strokeDasharray="3 3" />
                    <XAxis type="number" hide domain={[0, 'dataMax']} />
                    <YAxis type="category" dataKey="stage" width={118} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5b6472' }} />
                    <RTooltip
                      cursor={{ fill: 'rgba(29,53,87,0.04)' }}
                      contentStyle={{ borderRadius: 8, border: '1px solid #e5e0d6', fontSize: 12 }}
                      formatter={(v: number) => [fmtMoney(v, lang), t.table.amount]}
                    />
                    <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={22} isAnimationActive animationDuration={700}>
                      {stageData.map((d, i) => (
                        <Cell key={d.stage} fill={i === STAGES.length - 1 ? chartColors.primary : i === 2 ? chartColors.accent : i === 1 ? '#5a7397' : '#9fb0c6'} />
                      ))}
                      <LabelList dataKey="amount" position="right" formatter={(v: number) => (v ? fmtMoneyCompact(v, lang) : '')} style={{ fontSize: 12, fill: '#1f2a3a', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel className="xl:col-span-3">
              <PanelHeader
                title={t.overview.chartDays}
                subtitle={t.overview.chartDaysSub}
                right={
                  <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-sm" style={{ background: chartColors.stale }} /> {t.common.stale}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-sm" style={{ background: chartColors.primary }} /> {t.common.active}
                    </span>
                  </span>
                }
              />
              <div className="h-[260px] px-3 py-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={daysData} margin={{ left: 0, right: 16, top: 18, bottom: 4 }}>
                    <CartesianGrid vertical={false} stroke="#e7e2d8" strokeDasharray="3 3" />
                    <XAxis dataKey="account" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#5b6472' }} interval={0} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#8a919c' }} width={32} domain={[0, maxDays]} ticks={dayTicks} interval={0} />
                    <RTooltip cursor={{ fill: 'rgba(29,53,87,0.04)' }} contentStyle={{ borderRadius: 8, border: '1px solid #e5e0d6', fontSize: 12 }} formatter={(v: number) => [t.common.days(v), t.table.daysInactive]} />
                    <ReferenceLine
                      y={STALE_THRESHOLD_DAYS}
                      stroke={chartColors.stale}
                      strokeDasharray="5 4"
                      label={{ value: t.overview.threshold, position: 'insideTopRight', fill: chartColors.stale, fontSize: 11, fontWeight: 600 }}
                    />
                    <Bar dataKey="days" radius={[4, 4, 0, 0]} barSize={42} animationDuration={700}>
                      {daysData.map((d) => (
                        <Cell key={d.account} fill={d.stale ? chartColors.stale : chartColors.primary} fillOpacity={d.stale ? 1 : 0.85} />
                      ))}
                      <LabelList dataKey="days" position="top" style={{ fontSize: 12, fontWeight: 600, fill: '#1f2a3a' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <Panel className="mt-5">
            <PanelHeader
              title={t.overview.quietTitle}
              subtitle={t.overview.quietSub}
              right={
                <Link href={staleHref} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline" data-testid="link-quiet-recovery">
                  {t.nav.recovery} <ArrowRight className="h-3 w-3" />
                </Link>
              }
            />
            {stale.length === 0 ? (
              <EmptyState compact icon={<CircleDashed className="h-5 w-5" />} title={t.overview.quietEmpty} />
            ) : (
              <ul className="divide-y divide-border">
                {[...stale]
                  .sort((a, b) => b.deal.amount - a.deal.amount)
                  .map((v, i) => (
                    <motion.li key={v.deal.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.05 }}>
                      <Link href={`/recovery?plan=${v.deal.id}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_auto_auto] items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/40" data-testid={`row-quiet-${v.deal.id}`}>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{v.deal.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {v.account.name} · {fmtDate(v.lastActivity, lang)}
                          </span>
                        </span>
                        <span className="flex items-center gap-2 text-sm">
                          <PersonAvatar name={v.owner.name} size="xs" />
                          <span className="truncate">{v.owner.name}</span>
                        </span>
                        <span className="tabular text-right text-sm font-semibold">{fmtMoneyCompact(v.deal.amount, lang)}</span>
                        <InactivityBadge days={v.daysInactive} stale />
                        <PlanBadge status={v.plan?.status ?? 'none'} />
                      </Link>
                    </motion.li>
                  ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
