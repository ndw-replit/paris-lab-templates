import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Database, FlaskConical, Target, TrendingDown } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { PageHeader, Panel } from '@/components/app/page-header';
import { StatusBadge } from '@/components/app/status-badge';
import { useI18n } from '@/i18n/use-i18n';
import { brand } from '@/config/brand';
import { DEFAULT_DROP_THRESHOLD } from '@/data/seed';
import { deltaOf, deltaPctOf, isFlagged, totals } from '@/lib/metrics';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

export default function Overview() {
  const { data } = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const [, setLocation] = useLocation();
  const [threshold, setThreshold] = useState(DEFAULT_DROP_THRESHOLD);
  const tot = totals(data.pages);
  const flagged = data.pages.filter((p) => isFlagged(p, threshold));
  const open = (id: string) => setLocation(`/pages?page=${id}`);

  const grouped = data.pages.map((p) => ({ id: p.id, name: p.url.split('/').pop() ?? p.url, url: p.url, sep: p.visitsSep, oct: p.visitsOct, flagged: isFlagged(p, threshold) }));
  const ranked = useMemo(() => [...data.pages].sort((a, b) => deltaOf(a) - deltaOf(b))
    .map((p) => ({ id: p.id, name: p.url, delta: deltaOf(p), pct: deltaPctOf(p), flagged: isFlagged(p, threshold) })), [data.pages, threshold]);

  const kpis = [
    { label: t('kpi.totalVisits'), value: `${i.num(tot.sep)} → ${i.num(tot.oct)}`, sub: t('kpi.sepOct'), id: 'total' },
    { label: t('kpi.netLost'), value: i.num(-tot.delta), sub: t('kpi.sepOct'), id: 'lost', tone: 'neg' },
    { label: t('kpi.pctChange'), value: i.pct(tot.deltaPct), sub: t('kpi.ofPages', { n: data.pages.length }), id: 'pct', tone: 'neg' },
    { label: t('kpi.flagged'), value: String(flagged.length), sub: t('kpi.flaggedSub', { pct: threshold }), id: 'flagged', accent: true },
  ];
  const tooltipStyle = { fontSize: 12, borderRadius: 6, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))' };

  return (
    <>
      <PageHeader eyebrow={brand.companyName} title={t('ov.title')} subtitle={t('ov.subtitle')}
        actions={
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">{t('ov.comparison')}</p>
            <Select value="sep-oct">
              <SelectTrigger className="h-8 w-[180px] bg-card text-xs font-medium" data-testid="select-comparison"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sep-oct" className="text-xs">{t('ov.compOption')}</SelectItem>
                <div className="px-2 py-1.5 text-[11px] text-muted-foreground">{t('ov.compOnly')}</div>
              </SelectContent>
            </Select>
          </div>
        } />

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="mb-5 flex gap-4 overflow-hidden rounded-lg border border-primary/15 bg-primary p-5 text-primary-foreground">
        <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground sm:flex"><Target className="h-5 w-5" /></div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">{t('ov.problemLabel')}</p>
          <p className="mt-1 max-w-4xl text-[15px] leading-relaxed" data-testid="text-business-problem">{t('ov.problem', { n: i.num(-tot.delta) })}</p>
        </div>
      </motion.div>

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k, idx) => (
          <motion.div key={k.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + idx * 0.04 }}
            className={cn('rounded-lg border bg-card p-4 transition hover:-translate-y-px hover:shadow-[0_6px_18px_-10px_hsl(213_50%_20%/0.35)]', k.accent && 'border-accent/70 bg-[hsl(var(--accent-soft))]/50')}>
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className={cn('mt-1.5 text-[26px] font-semibold leading-none tracking-tight tnum', k.tone === 'neg' && 'text-destructive')} data-testid={`kpi-${k.id}`}>{k.value}</p>
            <p className="mt-2 text-[11px] text-muted-foreground">{k.sub}</p>
          </motion.div>
        ))}
      </div>

      <Panel className="mb-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-primary" />
            <span className="text-[13px] font-semibold">{t('ov.threshold')}</span>
            <span className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground tnum" data-testid="text-threshold">{threshold} %</span>
          </div>
          <Slider value={[threshold]} onValueChange={(v) => setThreshold(v[0])} min={0} max={60} step={5} className="w-[220px]" data-testid="slider-threshold" />
          <p className="min-w-[240px] flex-1 text-xs text-muted-foreground">{t('ov.thresholdHint')}</p>
        </div>
      </Panel>

      <div className="mb-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <Panel title={t('ov.chartVisits')} sub={t('ov.clickHint')}>
          <div className="h-[290px] p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={grouped} barGap={3} onClick={(s) => { const id = (s?.activePayload?.[0]?.payload as { id?: string } | undefined)?.id; if (id) open(id); }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} interval={0} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} tickFormatter={(v: number) => i.num(v)} />
                <RTooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={tooltipStyle}
                  labelFormatter={(_, p) => (p?.[0]?.payload as { url?: string } | undefined)?.url ?? ''} formatter={(v: number) => i.num(v)} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="sep" name={t('chart.sep')} fill="hsl(var(--chart-3))" radius={[3, 3, 0, 0]} className="cursor-pointer" />
                <Bar dataKey="oct" name={t('chart.oct')} radius={[3, 3, 0, 0]} className="cursor-pointer">
                  {grouped.map((g) => <Cell key={g.id} fill={g.flagged ? 'hsl(var(--chart-4))' : 'hsl(var(--chart-1))'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t('ov.chartDrop')} sub={t('ov.chartDropSub')}>
          <div className="h-[290px] p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ranked} layout="vertical" margin={{ left: 8, right: 16 }}
                onClick={(s) => { const id = (s?.activePayload?.[0]?.payload as { id?: string } | undefined)?.id; if (id) open(id); }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v: number) => i.num(v)} />
                <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} fontSize={10.5} width={168} />
                <ReferenceLine x={0} stroke="hsl(var(--muted-foreground))" />
                <RTooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={tooltipStyle}
                  formatter={(v: number, _n, p) => [`${i.signed(v)} (${i.pct((p.payload as { pct: number }).pct)})`, t('chart.delta')]} />
                <Bar dataKey="delta" radius={3} className="cursor-pointer" barSize={20}>
                  {ranked.map((r) => <Cell key={r.id} fill={r.flagged ? 'hsl(var(--chart-4))' : r.delta < 0 ? 'hsl(var(--chart-3))' : 'hsl(var(--chart-5))'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <Panel title={t('ov.priorities')} sub={t('ov.prioritiesSub')}
          right={<Button size="sm" variant="outline" onClick={() => setLocation('/planner')} data-testid="button-open-planner">{t('ov.openPlanner')}<ArrowRight className="h-3.5 w-3.5" /></Button>}>
          {flagged.length === 0 ? <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t('ov.noFlagged', { pct: threshold })}</p> : (
            <ul className="divide-y">
              {[...flagged].sort((a, b) => deltaOf(a) - deltaOf(b)).map((p, idx) => {
                const r = data.refreshes.find((x) => x.pageId === p.id);
                return (
                  <li key={p.id}>
                    <button type="button" onClick={() => open(p.id)} data-testid={`priority-${p.id}`} className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-muted/60">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground tnum">{idx + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[12.5px] font-medium text-primary">{p.url}</span>
                        <span className="block text-[11px] text-muted-foreground">{p.keyword}</span>
                      </span>
                      <span className="text-right text-[12.5px] font-semibold text-destructive tnum">{t('ov.lost', { n: i.num(-deltaOf(p)) })}<span className="block text-[11px] font-normal">{i.pct(deltaPctOf(p))}</span></span>
                      <StatusBadge status={r?.status ?? 'monitoring'} />
                      <ArrowRight className="h-4 w-4 text-muted-foreground/40 transition group-hover:translate-x-0.5 group-hover:text-primary" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel>
          <div className="grid h-full divide-y">
            <div className="flex gap-3 p-4">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div><p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{t('ov.measuredTitle')}</p><p className="mt-1 text-[13px] leading-relaxed">{t('ov.measured')}</p></div>
            </div>
            <div className="flex gap-3 bg-[hsl(var(--accent-soft))]/40 p-4">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--warning))]" />
              <div><p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(32_70%_32%)]">{t('ov.hypothesisTitle')}</p><p className="mt-1 text-[13px] leading-relaxed">{t('ov.hypothesis')}</p></div>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
