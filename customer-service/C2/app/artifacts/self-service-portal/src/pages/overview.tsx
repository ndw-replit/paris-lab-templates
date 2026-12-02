import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { BookmarkPlus, Info, Layers, Quote, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CALL_REASONS, DEFAULT_MONTH, MONTHS, PHASE1_SCOPE } from '@/data/seed';
import { demand, freed } from '@/lib/workflow';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { MonthKey } from '@/store/types';
import { EmptyState, GatedButton, Note, PageHeader, Panel, SortHead, compare, useDeny, useSort, type SortDir } from '@/components/common';

type SortKey = 'label' | 'calls' | 'share' | 'aht' | 'hours' | 'scope';

function Kpi({ label, value, sub, tip, accent, i }: { label: string; value: string; sub: string; tip?: string; accent?: boolean; i: number }) {
  const card = (
    <div
      className={cn(
        `rise rise-${i} relative overflow-hidden rounded-xl border px-4 py-3.5 transition-transform duration-200 hover:-translate-y-0.5`,
        accent ? 'border-primary bg-primary text-primary-foreground' : 'border-card-border bg-card',
      )}
      data-testid={`kpi-${i}`}
    >
      <div className={cn('text-[11px] font-semibold uppercase tracking-[0.1em]', accent ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{label}</div>
      <div className="mt-1.5 text-[30px] font-semibold leading-none tracking-[-0.03em] tabular">{value}</div>
      <div className={cn('mt-2 flex items-center gap-1 text-xs', accent ? 'text-accent' : 'text-muted-foreground')}>
        {sub}
        {tip && <Info className="h-3 w-3 opacity-70" />}
      </div>
      {accent && <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-accent/20" />}
    </div>
  );
  if (!tip) return card;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent>{tip}</TooltipContent>
    </Tooltip>
  );
}

export default function Overview() {
  const { t, n, pct, month: monthLabel, lang, date } = useI18n();
  const { state, saveScenario } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const [month, setMonth] = useState<MonthKey>(DEFAULT_MONTH);
  const [filter, setFilter] = useState<string | null>(null);
  const [adoption, setAdoption] = useState(40);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'calls', dir: 'desc' });
  const onSort = useSort(sort, setSort);
  const [dialog, setDialog] = useState(false);
  const [name, setName] = useState('');

  const reasons = CALL_REASONS[month];
  const d = useMemo(() => demand(reasons), [reasons]);
  const f = freed(d.inScopeCalls, d.inScopeMinutes, adoption);
  const faults = reasons.find((r) => r.label === 'New fault report')?.calls ?? 0;
  const invoiceCalls = reasons.find((r) => r.label.startsWith('Invoice'))?.calls ?? 0;

  const rows = useMemo(() => {
    const r = reasons.map((x) => ({
      ...x,
      share: x.calls / d.calls,
      hours: (x.calls * x.aht) / 60,
      scope: x.inScope ? 0 : 1,
    }));
    return r
      .filter((x) => !filter || x.label === filter)
      .sort((a, b) => compare(a[sort.key] as string | number, b[sort.key] as string | number, sort.dir));
  }, [reasons, d.calls, filter, sort]);

  const chartData = useMemo(() => [...reasons].sort((a, b) => b.calls - a.calls), [reasons]);
  const scenarioDeny = deny('save_scenario');

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t.overview.scopeTitle}
        title={t.overview.title}
        subtitle={t.overview.subtitle}
        actions={
          <>
            <Select value={month} onValueChange={(v) => { setMonth(v as MonthKey); setFilter(null); }}>
              <SelectTrigger className="h-9 w-[180px] bg-card" data-testid="select-month">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m} value={m}>
                    <span className="capitalize">{monthLabel(m)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <GatedButton reason={scenarioDeny} onClick={() => setDialog(true)} data-testid="button-save-scenario">
              <BookmarkPlus className="mr-1.5 h-4 w-4" />
              {t.overview.saveScenario}
            </GatedButton>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi i={1} label={t.overview.kpiCalls} value={n(d.calls)} sub={fmt(t.overview.kpiCallsSub, { month: monthLabel(month) })} />
        <Kpi i={2} label={t.overview.kpiInScope} value={n(d.inScopeCalls)} sub={t.overview.kpiInScopeSub} />
        <Kpi i={3} accent label={t.overview.kpiShare} value={pct(d.share)} sub={fmt(t.overview.kpiShareSub, { pct: pct(d.share, 2) })} tip={fmt(t.overview.kpiShareSub, { pct: pct(d.share, 2) })} />
        <Kpi i={4} label={t.overview.kpiHours} value={n(d.inScopeHours)} sub={fmt(t.overview.kpiHoursSub, { min: n(d.inScopeMinutes) })} tip={fmt(t.overview.kpiHoursSub, { min: n(d.inScopeMinutes) })} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title={t.overview.byReason} hint={t.overview.byReasonHint} className="rise rise-2">
          <div className="h-[260px]" data-testid="chart-reasons">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={8}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="2 4" />
                <XAxis type="number" tickFormatter={(v: number) => n(v)} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={170} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                <RTooltip
                  cursor={{ fill: 'hsl(var(--secondary))' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }}
                  formatter={(v: number) => [n(v), t.overview.colCalls]}
                />
                <Bar dataKey="calls" radius={[0, 4, 4, 0]} className="cursor-pointer" onClick={(e: { label?: string; payload?: { label?: string } }) => { const l = e.payload?.label ?? e.label; if (l) setFilter(l === filter ? null : l); }}>
                  {chartData.map((r) => (
                    <Cell
                      key={r.label}
                      fill={r.label === filter ? 'hsl(var(--accent))' : r.inScope ? 'hsl(var(--primary))' : 'hsl(var(--chart-5))'}
                      opacity={filter && r.label !== filter ? 0.45 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-primary" />{t.overview.scopeSelf}</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-chart-5" />{t.overview.scopeAgent}</span>
          </div>
        </Panel>

        <Panel title={t.overview.adoption} hint={t.overview.adoptionHint} className="rise rise-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-muted-foreground">{t.overview.adoptionRate}</span>
            <span className="text-2xl font-semibold tabular text-primary" data-testid="text-adoption">{pct(adoption / 100)}</span>
          </div>
          <Slider className="mt-3" value={[adoption]} min={0} max={100} step={1} onValueChange={(v) => setAdoption(v[0])} data-testid="slider-adoption" />
          <div className="mt-1 flex justify-between text-[10px] tabular text-muted-foreground"><span>0</span><span>50</span><span>100</span></div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-secondary px-3 py-2.5">
              <div className="text-[11px] text-muted-foreground">{t.overview.callsFreed}</div>
              <div className="mt-0.5 text-xl font-semibold tabular text-primary" data-testid="text-calls-freed">{n(f.calls)}</div>
              <div className="text-[10px] text-muted-foreground">{t.overview.perMonth}</div>
            </div>
            <div className="rounded-lg bg-accent/25 px-3 py-2.5">
              <div className="text-[11px] text-accent-foreground/80">{t.overview.hoursFreed}</div>
              <div className="mt-0.5 text-xl font-semibold tabular text-accent-foreground" data-testid="text-hours-freed">{n(f.hours)}</div>
              <div className="text-[10px] text-accent-foreground/70">{t.overview.perMonth}</div>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            <Note icon={Info}>{fmt(t.overview.excludedNote, { faults: n(faults) })}</Note>
            <Note icon={Info} tone="warn">{fmt(t.overview.invoiceNote, { calls: n(invoiceCalls), pct: pct(d.share) })}</Note>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel
          title={t.overview.reasonsTable}
          className="rise rise-3"
          bodyClassName="p-0"
          actions={
            filter && (
              <button
                type="button"
                onClick={() => setFilter(null)}
                data-testid="button-clear-reason-filter"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent/35 px-2.5 py-1 text-[11px] font-medium text-accent-foreground transition-colors hover:bg-accent/55"
              >
                {fmt(t.overview.filteredBy, { label: filter })}
                <X className="h-3 w-3" />
              </button>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left">
                  <th className="px-4 py-2.5"><SortHead label={t.overview.colReason} k="label" sort={sort} onSort={onSort} /></th>
                  <th className="px-3 py-2.5 text-right"><SortHead align="right" label={t.overview.colCalls} k="calls" sort={sort} onSort={onSort} /></th>
                  <th className="px-3 py-2.5 text-right"><SortHead align="right" label={t.overview.colShare} k="share" sort={sort} onSort={onSort} /></th>
                  <th className="px-3 py-2.5 text-right"><SortHead align="right" label={t.overview.colAht} k="aht" sort={sort} onSort={onSort} /></th>
                  <th className="px-3 py-2.5 text-right"><SortHead align="right" label={t.overview.colHours} k="hours" sort={sort} onSort={onSort} /></th>
                  <th className="px-4 py-2.5"><SortHead label={t.overview.colScope} k="scope" sort={sort} onSort={onSort} /></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-b border-border/60 transition-colors last:border-0 hover:bg-secondary/40" data-testid={`row-reason-${r.label}`}>
                    <td className="px-4 py-2.5 font-medium">{r.label}</td>
                    <td className="px-3 py-2.5 text-right tabular">{n(r.calls)}</td>
                    <td className="px-3 py-2.5 text-right tabular">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.min(100, (r.share * 100) / 0.45)}%` }} />
                        </div>
                        {pct(r.share, 1)}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular">{n(r.aht, 1)}</td>
                    <td className="px-3 py-2.5 text-right tabular">{n(r.hours)}</td>
                    <td className="px-4 py-2.5">
                      <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium', r.inScope ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                        {r.inScope ? t.overview.scopeSelf : t.overview.scopeAgent}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              {!filter && (
                <tfoot>
                  <tr className="bg-muted/40 text-sm font-semibold">
                    <td className="px-4 py-2.5">{t.overview.total}</td>
                    <td className="px-3 py-2.5 text-right tabular">{n(d.calls)}</td>
                    <td className="px-3 py-2.5 text-right tabular">{pct(1)}</td>
                    <td className="px-3 py-2.5" />
                    <td className="px-3 py-2.5 text-right tabular">{n(d.totalMinutes / 60)}</td>
                    <td className="px-4 py-2.5 text-xs font-normal text-muted-foreground">
                      {t.overview.scopeSelf}: {n(d.inScopeCalls)} · {n(d.inScopeHours)} h
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title={t.overview.scopeTitle} className="rise rise-4">
            <div className="relative pl-7">
              <Quote className="absolute left-0 top-0 h-4 w-4 text-accent" />
              <p className="text-[13px] leading-relaxed text-foreground">{lang === 'fr' ? PHASE1_SCOPE.fr : PHASE1_SCOPE.en}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">
                {t.common.source}: {PHASE1_SCOPE.source} · “{PHASE1_SCOPE.title}”
              </p>
            </div>
          </Panel>
          <Panel title={t.overview.scenarios} className="rise rise-4" bodyClassName="p-0">
            {state.scenarios.length === 0 ? (
              <EmptyState compact icon={Layers} title={t.overview.scenariosEmptyTitle} body={t.overview.scenariosEmptyBody} />
            ) : (
              <ul className="divide-y divide-border">
                {state.scenarios.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5" data-testid={`scenario-${s.id}`}>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{s.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        <span className="capitalize">{fmt(t.overview.assumptions, { month: monthLabel(s.month), adoption: pct(s.adoption / 100) })}</span> · {s.createdBy} · {date(s.createdAt)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-xs tabular">
                      <div className="font-semibold text-primary">{n(s.callsFreed)}</div>
                      <div className="text-muted-foreground">{n(s.hoursFreed)} h</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.overview.scenarioDialogTitle}</DialogTitle>
            <DialogDescription>{t.overview.scenarioDialogBody}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="scenario-name">{t.overview.scenarioName}</Label>
            <Input id="scenario-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.overview.scenarioNameHint} data-testid="input-scenario-name" autoFocus />
          </div>
          <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3 text-xs">
            <dt className="text-muted-foreground">{t.overview.month}</dt><dd className="text-right capitalize">{monthLabel(month)}</dd>
            <dt className="text-muted-foreground">{t.overview.adoptionRate}</dt><dd className="text-right tabular">{pct(adoption / 100)}</dd>
            <dt className="text-muted-foreground">{t.overview.callsFreed}</dt><dd className="text-right tabular">{n(f.calls)}</dd>
            <dt className="text-muted-foreground">{t.overview.hoursFreed}</dt><dd className="text-right tabular">{n(f.hours)}</dd>
          </dl>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(false)}>{t.common.cancel}</Button>
            <Button
              disabled={!name.trim()}
              data-testid="button-confirm-scenario"
              onClick={() => {
                const id = saveScenario({ name: name.trim(), month, adoption, callsFreed: f.calls, hoursFreed: f.hours });
                if (id) {
                  toast({ title: fmt(t.overview.scenarioSaved, { name: name.trim() }) });
                  setDialog(false);
                  setName('');
                }
              }}
            >
              {t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
