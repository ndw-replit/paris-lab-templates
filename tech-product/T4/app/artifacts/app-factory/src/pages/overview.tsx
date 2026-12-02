import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowUpRight, Clock3, FileSpreadsheet, Gauge, Sparkles, TriangleAlert, UserX } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { useApp, personName } from '@/store/store';
import { BRAND } from '@/config/brand';
import { DEPARTMENTS, REQUEST_STATUSES, RISK_BANDS, type Department, type RiskBand } from '@/data/types';
import { BAND_COLOR, Banner, GuardTip, GuardedButton, PageHeader, Panel, RiskScore, StatusBadge, bandTone, requestTone } from '@/components/common';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { fmtDateTime } from '@/lib/format';
import { entrySummary } from '@/lib/audit-format';
import { hoursFreed, inUseRows, liveApps, nextAction } from '@/lib/metrics';
import { MEDIUM_FLOOR } from '@/lib/risk';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function Overview() {
  const { state, t, lang } = useApp();
  const [, setLocation] = useLocation();
  const [dept, setDept] = useState<'all' | Department>('all');

  const all = useMemo(() => inUseRows(state), [state]);
  const rows = all.filter((r) => dept === 'all' || r.department === dept);
  const apps = liveApps(state).filter((a) => dept === 'all' || a.sheet.department === dept);
  const freed = apps.reduce((n, a) => n + a.app.hoursBefore - a.app.hoursAfter, 0);
  const pilot = hoursFreed(state);
  const high = rows.filter((r) => r.band === 'high').length;

  const kpis = [
    { label: t.overview.kpiInUse, value: rows.length, sub: t.overview.kpiInUseSub(apps.length), icon: FileSpreadsheet, tone: 'text-primary', href: '/inventory' },
    { label: t.overview.kpiHigh, value: high, sub: t.overview.kpiHighSub(state.threshold), icon: TriangleAlert, tone: 'text-[hsl(4_55%_42%)]', href: '/inventory?band=high' },
    { label: t.overview.kpiSingle, value: rows.filter((r) => !r.backupOwner).length, sub: t.overview.kpiSingleSub, icon: UserX, tone: 'text-[hsl(35_70%_34%)]', href: '/inventory?single=1' },
    { label: t.overview.kpiHours, value: rows.reduce((n, r) => n + r.hours, 0), sub: t.overview.kpiHoursSub, icon: Clock3, tone: 'text-primary', href: '/inventory' },
    { label: t.overview.kpiFreed, value: freed, sub: t.overview.kpiFreedSub(apps.length), icon: Sparkles, tone: 'text-[hsl(155_45%_30%)]', href: '/hours' },
  ];

  const chartData = (dept === 'all' ? DEPARTMENTS : [dept])
    .map((d) => {
      const rs = all.filter((r) => r.department === d);
      const sum = (b: RiskBand) => rs.filter((r) => r.band === b).reduce((n, r) => n + r.hours, 0);
      return { code: d, label: t.dept[d], high: sum('high'), medium: sum('medium'), low: sum('low'), total: rs.reduce((n, r) => n + r.hours, 0) };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);

  const top = [...rows].sort((a, b) => b.score - a.score || b.hours - a.hours).slice(0, 5);
  const recent = [...state.audit].reverse().slice(0, 6);
  const pipelineReqs = state.requests.filter((r) => dept === 'all' || state.sheets.find((s) => s.id === r.sheetId)?.department === dept);

  return (
    <div>
      <PageHeader
        eyebrow={t.overview.eyebrow}
        title={BRAND.appName}
        subtitle={t.overview.subtitle}
        actions={
          <Select value={dept} onValueChange={(v) => setDept(v as 'all' | Department)}>
            <SelectTrigger className={cn('h-8 w-[220px] bg-card text-[12px]', dept !== 'all' && 'border-primary/40 text-primary')} data-testid="filter-department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.overview.allDepts}</SelectItem>
              {DEPARTMENTS.map((d) => (
                <SelectItem key={d} value={d}>
                  {t.dept[d]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-5 gap-3">
        {kpis.map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Link href={k.href} className="group block h-full rounded-lg border bg-card p-4 transition-colors hover:border-primary/30" data-testid={`card-kpi-${i}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11.5px] font-medium text-muted-foreground">{k.label}</span>
                <k.icon className={cn('h-4 w-4 shrink-0', k.tone)} strokeWidth={1.75} />
              </div>
              <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-primary num" data-testid={`text-kpi-${i}`}>
                {k.value}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                <span className="truncate">{k.sub}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="mt-3">
        <Banner tone="success" icon={Sparkles} testId="banner-pilot">
          {t.overview.pilotBanner(pilot.freed, pilot.before, Math.round((pilot.freed / Math.max(pilot.before, 1)) * 100))}
        </Banner>
      </div>

      <div className="mt-4 grid grid-cols-[1.45fr_1fr] gap-4">
        <Panel title={t.overview.chartTitle} hint={t.overview.chartHint}>
          <div className="mb-2 flex gap-4 text-[11.5px] text-muted-foreground">
            {RISK_BANDS.map((b) => (
              <span key={b} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: BAND_COLOR[b] }} />
                {t.band[b]}
              </span>
            ))}
          </div>
          <div style={{ height: Math.max(120, chartData.length * 30 + 30) }} data-testid="chart-upkeep">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" barSize={18} margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis type="category" dataKey="label" width={150} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} />
                <RTooltip
                  cursor={{ fill: 'hsl(var(--muted) / .6)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }}
                  formatter={(v: number, name: string) => [`${v} ${t.common.hPerMonth}`, t.band[name as RiskBand]]}
                />
                {RISK_BANDS.map((b, i) => (
                  <Bar
                    key={b}
                    dataKey={b}
                    stackId="a"
                    fill={BAND_COLOR[b]}
                    radius={i === 2 ? [0, 4, 4, 0] : [0, 0, 0, 0]}
                    className="cursor-pointer"
                    onClick={(d: { code?: string; payload?: { code?: string } }) => {
                      const code = d.payload?.code ?? d.code;
                      if (code) setLocation(`/inventory?dept=${code}&band=${b}`);
                    }}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title={t.overview.topRisks} hint={t.overview.topRisksHint} bodyClassName="p-0">
          {top.length === 0 ? (
            <p className="p-4 text-[12px] text-muted-foreground">{t.overview.noTopRisks}</p>
          ) : (
            <ol className="divide-y">
              {top.map((r, i) => (
                <li key={r.id}>
                  <Link href={`/inventory?sheet=${r.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/60" data-testid={`row-top-${r.id}`}>
                    <span className="w-4 text-[11px] font-semibold text-muted-foreground num">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">{r.id}</span>
                        <span className="truncate text-[12.5px] font-medium">{r.name}</span>
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                        {t.dept[r.department]} · <span className="text-primary">{nextAction(r, t, lang)}</span>
                      </div>
                    </div>
                    <RiskScore score={r.score} band={r.band} />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_1fr_1.3fr] gap-4">
        <ThresholdPanel rows={rows} />
        <Panel
          title={t.overview.pipeline}
          hint={t.overview.pipelineHint}
          actions={
            <Link href="/queue" className="text-[12px] font-medium text-primary hover:underline" data-testid="link-queue">
              {t.overview.viewQueue}
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            {REQUEST_STATUSES.map((s) => (
              <div key={s} className="rounded-md border bg-background/60 px-3 py-2">
                <div className="text-[20px] font-semibold text-primary num" data-testid={`text-pipeline-${s}`}>
                  {pipelineReqs.filter((r) => r.status === s).length}
                </div>
                <StatusBadge tone={requestTone[s]}>{t.requestStatus[s]}</StatusBadge>
              </div>
            ))}
          </div>
        </Panel>
        <Panel
          title={t.overview.recent}
          actions={
            <Link href="/audit" className="text-[12px] font-medium text-primary hover:underline" data-testid="link-audit">
              {t.overview.viewAudit}
            </Link>
          }
          bodyClassName="p-0"
        >
          <ul className="divide-y">
            {recent.map((e) => (
              <li key={e.id} className="px-4 py-2 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">
                    <span className="font-medium">{personName(e.personId)}</span>
                    <span className="tone tone-info ml-2">{t.auditAction[e.action]}</span>
                    <span className="ml-2 font-mono text-[11px] text-muted-foreground">{e.recordId}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground num">{fmtDateTime(e.at, lang)}</span>
                </div>
                {e.changes.length > 0 && <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{entrySummary(t, lang, e)}</div>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function ThresholdPanel({ rows }: { rows: ReturnType<typeof inUseRows> }) {
  const { state, t, gate, setThreshold } = useApp();
  const { toast } = useToast();
  const g = gate('changeThreshold');
  const [value, setValue] = useState(String(state.threshold));
  const [err, setErr] = useState(false);
  useEffect(() => setValue(String(state.threshold)), [state.threshold]);
  const counts = RISK_BANDS.map((b) => ({ b, n: rows.filter((r) => r.band === b).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));

  const apply = () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < MEDIUM_FLOOR + 1 || n > 100) {
      setErr(true);
      return;
    }
    setErr(false);
    setThreshold(n);
    const highAll = inUseRows({ ...state, threshold: n }).filter((r) => r.band === 'high').length;
    toast({ title: t.toast.thresholdSet(n, highAll) });
  };

  return (
    <Panel title={t.overview.bandCounts} hint={t.overview.thresholdHint(MEDIUM_FLOOR)}>
      <ul className="space-y-2">
        {counts.map(({ b, n }) => (
          <li key={b} className="grid grid-cols-[70px_1fr_24px] items-center gap-2 text-[12px]">
            <StatusBadge tone={bandTone[b]}>{t.band[b]}</StatusBadge>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: n / max }} style={{ originX: 0, background: BAND_COLOR[b] }} className="h-full rounded-full" />
            </div>
            <span className="text-right font-semibold text-primary num" data-testid={`text-band-${b}`}>
              {n}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t pt-3">
        <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground" htmlFor="threshold">
          <Gauge className="mr-1 inline h-3.5 w-3.5" />
          {t.overview.threshold}
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <GuardTip gate={g}>
            <Input
              id="threshold"
              type="number"
              min={MEDIUM_FLOOR + 1}
              max={100}
              value={value}
              disabled={!g.ok}
              onChange={(e) => {
                setValue(e.target.value);
                setErr(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && apply()}
              className={cn('h-8 w-20 bg-card text-[13px] num', err && 'border-destructive')}
              data-testid="input-threshold"
            />
          </GuardTip>
          <GuardedButton gate={g} size="sm" variant="outline" onClick={apply} disabled={value === String(state.threshold)} data-testid="button-apply-threshold">
            {t.overview.thresholdApply}
          </GuardedButton>
        </div>
        {err && <p className="mt-1 text-[11.5px] text-destructive">{t.overview.thresholdInvalid(MEDIUM_FLOOR + 1)}</p>}
      </div>
    </Panel>
  );
}
