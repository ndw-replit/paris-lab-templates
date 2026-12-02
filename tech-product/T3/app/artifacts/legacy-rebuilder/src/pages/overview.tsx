import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Euro, FileCheck2, Scale } from 'lucide-react';
import { useStore, useJobRows } from '@/store/store';
import { useT } from '@/i18n/translations';
import { periodsOf, sumTotals, readiness } from '@/lib/costing';
import { brand } from '@/config/brand';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { DiffPct, EmptyState, KpiCard, Mono, PageHeader, Panel, StatusBadge } from '@/components/common';
import { cn } from '@/lib/utils';

const COLORS = { labour: 'hsl(var(--chart-1))', parts: 'hsl(var(--chart-2))', travel: 'hsl(var(--chart-3))' };

export default function Overview() {
  const { state, setTolerance } = useStore();
  const { t, eur, pct, period: fmtP, longDate, num } = useT();
  const [, navigate] = useLocation();
  const allRows = useJobRows();
  const months = useMemo(() => periodsOf(state.jobs), [state.jobs]);
  const [month, setMonth] = useState(state.today.slice(0, 7));
  const [site, setSite] = useState('all');
  const [tolInput, setTolInput] = useState(String(state.tolerance));

  const rows = allRows.filter((r) => r.period === month && (site === 'all' || r.site === site));
  const totals = sumTotals(rows);
  const exceptions = rows.filter((r) => r.exception).sort((a, b) => Math.abs(b.diffPct) - Math.abs(a.diffPct));
  const packs = state.packs.filter((p) => p.period === month && (site === 'all' || p.site === site));
  const approved = packs.filter((p) => p.status === 'approved').length;
  const isMtd = month === state.today.slice(0, 7);
  const sites = site === 'all' ? state.sites.map((s) => s.name) : [site];
  const chart = sites.map((s) => {
    const r = sumTotals(rows.filter((x) => x.site === s));
    return { site: s, labour: r.labour, parts: r.parts, travel: r.travel, total: r.total };
  });
  const ready = readiness(state);

  const applyTol = (v: number) => {
    if (!Number.isFinite(v) || v < 0 || v > 100) return;
    setTolerance(v);
    setTolInput(String(v));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={brand.companyName}
        title={t('overview.title')}
        subtitle={t('overview.subtitle')}
        actions={
          <>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="h-9 w-[280px] bg-card" data-testid="select-month"><SelectValue /></SelectTrigger>
              <SelectContent>
                {months.map((m) => <SelectItem key={m} value={m}>{fmtP(m)}{m === state.today.slice(0, 7) ? ` · ${t('common.mtd')}` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={site} onValueChange={setSite}>
              <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="select-site"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('common.allSites')}</SelectItem>
                {state.sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
      />

      {isMtd && (
        <div className="flex items-center gap-2 rounded-md border border-[hsl(43_55%_75%)] bg-[hsl(var(--accent-soft)/0.7)] px-3 py-2 text-xs text-[hsl(35_70%_26%)]" data-testid="notice-mtd">
          <CalendarClock className="h-4 w-4" />{t('overview.mtdNotice', { date: longDate(state.today) })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard delay={0} label={t('kpi.totalCost')} icon={<Euro />} value={eur(totals.total)} testId="kpi-total-cost"
          sub={<>{t('kpi.vsWorkbook', { wb: eur(totals.workbook) })} · {t('kpi.jobs', { n: rows.length })}</>} />
        <KpiCard delay={60} tone={exceptions.length ? 'bad' : 'ok'} label={t('kpi.exceptions')} icon={<AlertTriangle />} value={num(exceptions.length)} testId="kpi-exceptions"
          sub={t('kpi.atTolerance', { tol: pct(state.tolerance).replace('+', '') })} />
        <KpiCard delay={120} tone="ok" label={t('kpi.approvedPacks')} icon={<FileCheck2 />} value={<>{approved}<span className="text-base font-medium text-muted-foreground"> / {packs.length}</span></>} testId="kpi-approved-packs"
          sub={t('kpi.packsFor', { period: fmtP(month) })} />
        <KpiCard delay={180} tone="accent" label={t('kpi.addOn')} icon={<CalendarClock />} value={eur(state.renewal.annualCost)} testId="kpi-addon"
          sub={t('kpi.renews', { date: longDate(state.renewal.renewalDate) })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title={t('overview.chartTitle')}
          description={t('overview.chartSub', { period: fmtP(month) })}
          actions={
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              {(['labour', 'parts', 'travel'] as const).map((k) => (
                <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[k] }} />{t(`col.${k}`)}</span>
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState icon={<Scale />} title={t('overview.noJobs')} body={t('overview.noJobsBody')} />
          ) : (
            <div className="h-[260px]" data-testid="chart-cost-by-site">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="site" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tickLine={false} axisLine={false} width={64} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v: number) => eur(v)} />
                  <RTooltip
                    cursor={{ fill: 'hsl(var(--accent-soft) / 0.5)' }}
                    contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--card))' }}
                    formatter={(v: number, name: string) => [eur(v), t(`col.${name as 'labour' | 'parts' | 'travel'}`)]}
                  />
                  <Bar dataKey="labour" stackId="a" fill={COLORS.labour} />
                  <Bar dataKey="parts" stackId="a" fill={COLORS.parts} />
                  <Bar dataKey="travel" stackId="a" fill={COLORS.travel} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel
          title={t('overview.exceptionsTitle')}
          description={t('overview.exceptionsSub')}
          bodyClassName="p-0"
          actions={
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">{t('overview.tolerance')}</span>
              {[0.5, 1, 2].map((v) => (
                <button key={v} onClick={() => applyTol(v)} className={cn('h-7 rounded px-2 text-[11px] font-medium ring-1 ring-inset ring-border', state.tolerance === v ? 'bg-primary text-primary-foreground ring-primary' : 'bg-card hover:bg-muted')} data-testid={`button-tol-${v}`}>
                  {pct(v).replace('+', '')}
                </button>
              ))}
              <Input
                type="number" step="0.1" min="0" value={tolInput}
                onChange={(e) => setTolInput(e.target.value)}
                onBlur={() => applyTol(Number(tolInput))}
                onKeyDown={(e) => e.key === 'Enter' && applyTol(Number(tolInput))}
                className="num h-7 w-16 bg-card px-2 text-xs" data-testid="input-tolerance" aria-label={t('overview.tolerance')}
              />
            </div>
          }
        >
          {exceptions.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 />}
              title={t('overview.noExceptions')}
              body={rows.length ? t('overview.noExceptionsBody', { n: rows.length, tol: pct(state.tolerance).replace('+', '') }) : t('overview.noJobsBody')}
            />
          ) : (
            <ul className="divide-y divide-border/70">
              {exceptions.map((r) => (
                <li key={r.id}>
                  <button className="row-hover flex w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => navigate(`/jobs?job=${r.id}`)} data-testid={`exception-${r.id}`}>
                    <Mono className="text-primary">{r.id}</Mono>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium">{r.site} · <span className="num">{eur(r.total)}</span> <span className="text-muted-foreground">{t('overview.vs')} {eur(r.workbook)}</span></div>
                      <div className={cn('truncate text-[11px]', r.job.explanation ? 'text-muted-foreground' : 'italic text-[hsl(9_60%_40%)]')}>{r.job.explanation || t('recon.noExplanation')}</div>
                    </div>
                    <DiffPct pct={r.diffPct} exception />
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel title={t('overview.packsTitle')} description={t('overview.packsSub', { period: fmtP(month) })} bodyClassName="p-0">
          <div className="grid grid-cols-2 divide-x divide-y divide-border/70 lg:grid-cols-4 lg:divide-y-0">
            {sites.map((s) => {
              const p = state.packs.find((x) => x.site === s && x.period === month);
              const r = sumTotals(rows.filter((x) => x.site === s));
              return (
                <button key={s} disabled={!p} onClick={() => p && navigate(`/jobs?pack=${p.id}`)} className="row-hover px-4 py-3 text-left disabled:cursor-default" data-testid={`card-site-pack-${s}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold">{s}</span>
                    {p ? <StatusBadge status={p.status} /> : <span className="text-[11px] text-muted-foreground">{t('overview.noPack')}</span>}
                  </div>
                  <div className="num mt-1.5 text-lg font-semibold text-primary">{eur(r.total)}</div>
                  <div className="text-[11px] text-muted-foreground">{p ? <Mono>{p.id}</Mono> : t('overview.noJobsSite')}</div>
                </button>
              );
            })}
          </div>
        </Panel>
        <Panel title={t('overview.readinessTitle')} description={t('overview.readinessSub', { period: fmtP(ready.period) })}>
          <div className="flex items-center gap-3">
            <div className="flex flex-1 gap-1">
              {ready.checks.map((c) => <span key={c.key} className={cn('h-1.5 flex-1 rounded-full', c.ok ? 'bg-[hsl(var(--ok))]' : 'bg-[hsl(var(--bad)/0.35)]')} />)}
            </div>
            <span className="num text-xs font-semibold">{ready.score}/4</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs">
            {ready.checks.map((c) => (
              <li key={c.key} className="flex items-center gap-2">
                {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--ok))]" /> : <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--bad))]" />}
                <span className={c.ok ? '' : 'text-foreground'}>{t(`ready.${c.key}`, { n: ready.unexplained.length, a: ready.approved, b: ready.packCount, pct: pct(ready.monthPct) })}</span>
              </li>
            ))}
          </ul>
          <button className="mt-3 text-xs font-medium text-primary hover:underline" onClick={() => navigate('/rates')} data-testid="link-renewal">{t('overview.goRenewal')} →</button>
        </Panel>
      </div>
    </div>
  );
}
