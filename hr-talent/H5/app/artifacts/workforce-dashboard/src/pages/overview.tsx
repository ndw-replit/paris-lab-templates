import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ChevronRight, ShieldCheck, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, EmptyState, TrendBadge } from "@/components/common/ui-bits";
import { months, sites } from "@/data/seed";
import type { Month, Scope } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { aggregate, ALL, getSnap, isBelowPlan, leaverTrend, trendValues } from "@/lib/workforce";
import { fmtMonth, fmtNum, fmtPct, fmtSigned } from "@/lib/format";
import { cn } from "@/lib/utils";

const siteColors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];

export default function Overview() {
  const { t, lang } = useT();
  const [, nav] = useLocation();
  const [month, setMonth] = useState<Month>("2026-10");
  const [scope, setScope] = useState<Scope>(ALL);
  const agg = aggregate(month, scope);
  const mi = months.indexOf(month);
  const prev = mi > 0 ? aggregate(months[mi - 1], scope) : null;
  const inScope = sites.filter((s) => scope === ALL || s.name === scope);
  const inspect = (site: string, m: Month = month) => nav(`/sites?site=${encodeURIComponent(site)}&month=${m}`);

  const kpis = [
    { key: "planned", label: t.overview.kpiPlanned, value: fmtNum(agg.planned, lang), delta: prev ? agg.planned - prev.planned : null, invert: false, sub: null as string | null },
    { key: "actual", label: t.overview.kpiActual, value: fmtNum(agg.actual, lang), delta: prev ? agg.actual - prev.actual : null, invert: false, sub: `${fmtPct(agg.actual / agg.planned, lang, false)} ${t.overview.ofPlan}` },
    { key: "gap", label: t.overview.kpiGap, value: fmtSigned(agg.gap, lang), delta: prev ? agg.gap - prev.gap : null, invert: false, sub: fmtPct(agg.gapPct, lang), alert: agg.gap < 0 },
    { key: "hires", label: t.overview.kpiHires, value: fmtNum(agg.hires, lang), delta: prev ? agg.hires - prev.hires : null, invert: false, sub: null },
    { key: "leavers", label: t.overview.kpiLeavers, value: fmtNum(agg.leavers, lang), delta: prev ? agg.leavers - prev.leavers : null, invert: true, sub: null, alert: leaverTrend(scope, month) === "rising" },
  ];

  const barData = inScope.map((s) => { const r = getSnap(s.name, month); return { site: s.name, [t.common.plan]: r.planned, [t.common.actual]: r.actual }; });
  const lineData = months.map((m) => { const row: Record<string, string | number> = { month: fmtMonth(m, t) }; inScope.forEach((s) => (row[s.name] = getSnap(s.name, m).leavers)); return row; });

  const flags: { site: string; kind: "below" | "rising"; text: string }[] = [];
  inScope.forEach((s) => {
    const r = getSnap(s.name, month);
    if (isBelowPlan(r)) flags.push({ site: s.name, kind: "below", text: tpl(t.overview.belowPlanFlag, { site: s.name, gap: fmtNum(r.planned - r.actual, lang), pct: fmtPct((r.actual - r.planned) / r.planned, lang) }) });
  });
  inScope.forEach((s) => {
    if (leaverTrend(s.name, month) === "rising") flags.unshift({ site: s.name, kind: "rising", text: tpl(t.overview.risingFlag, { site: s.name, values: trendValues(s.name, month) }) });
  });

  return (
    <div>
      <PageHeader title={t.overview.title} subtitle={t.overview.subtitle} actions={
        <>
          <Select value={month} onValueChange={(v) => setMonth(v as Month)}>
            <SelectTrigger className="h-9 w-[150px] bg-card" data-testid="select-month"><SelectValue /></SelectTrigger>
            <SelectContent>{months.map((m) => <SelectItem key={m} value={m}>{fmtMonth(m, t, true)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={scope} onValueChange={(v) => setScope(v as Scope)}>
            <SelectTrigger className="h-9 w-[160px] bg-card" data-testid="select-site"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t.common.allSites}</SelectItem>
              {sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </>
      } />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k, i) => {
          const d = k.delta;
          const bad = d !== null && d !== 0 && (k.invert ? d > 0 : d < 0);
          return (
            <motion.div key={k.key + month + scope} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.35 }}
              className={cn("relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5", k.alert && "border-l-[3px] border-l-accent")} data-testid={`card-kpi-${k.key}`}>
              <p className="text-[11.5px] font-medium text-muted-foreground">{k.label}</p>
              <p className={cn("mt-1 text-[26px] font-semibold leading-none tracking-tight tabular", k.key === "gap" && agg.gap < 0 ? "text-destructive" : "text-foreground")} data-testid={`text-kpi-${k.key}`}>{k.value}</p>
              <div className="mt-2 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                {k.sub && <span className="font-medium text-foreground/70 tabular">{k.sub}</span>}
                {d !== null && (
                  <span className={cn("inline-flex items-center gap-0.5 tabular", d === 0 ? "" : bad ? "text-destructive" : "text-success")}>
                    {d > 0 ? <ArrowUpRight className="size-3" /> : d < 0 ? <ArrowDownRight className="size-3" /> : null}
                    {d === 0 ? t.overview.noChange : fmtSigned(d, lang)} <span className="text-muted-foreground">{tpl(t.overview.vsPrev, { month: fmtMonth(months[mi - 1], t) })}</span>
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel title={t.overview.chartPlanTitle} subtitle={tpl(t.overview.chartPlanSub, { month: fmtMonth(month, t, true) })} delay={0.1} actions={<span className="text-[11px] text-muted-foreground">{t.overview.clickHint}</span>}>
          <div className="h-[270px] px-2 pb-2 pt-3">
            <ResponsiveContainer>
              <BarChart data={barData} barGap={3} margin={{ left: -8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="site" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v: number) => fmtNum(v, lang)} />
                <RTooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid hsl(var(--border))" }} formatter={(v: number) => fmtNum(v, lang)} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey={t.common.plan} fill="hsl(var(--chart-5))" radius={[3, 3, 0, 0]} className="cursor-pointer" onClick={(d: { site?: string }) => d.site && inspect(d.site)} />
                <Bar dataKey={t.common.actual} fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} className="cursor-pointer" onClick={(d: { site?: string }) => d.site && inspect(d.site)} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.overview.chartLeaversTitle} subtitle={t.overview.chartLeaversSub} delay={0.15}>
          <div className="h-[270px] px-2 pb-2 pt-3">
            <ResponsiveContainer>
              <LineChart data={lineData} margin={{ left: -16, right: 12 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <RTooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid hsl(var(--border))" }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                {inScope.map((s) => (
                  <Line key={s.name} dataKey={s.name} stroke={siteColors[sites.indexOf(s)]} strokeWidth={2.2} dot={{ r: 3.5 }} activeDot={{ r: 5, onClick: () => inspect(s.name), className: "cursor-pointer" }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.35fr]">
        <Panel title={t.overview.flagsTitle} subtitle={tpl(t.overview.flagsSub, { month: fmtMonth(month, t, true) })} delay={0.2}>
          {flags.length === 0 ? (
            <EmptyState icon={<ShieldCheck className="size-5" />} title={t.overview.noFlags} />
          ) : (
            <ul className="divide-y divide-border/70">
              {flags.map((f, i) => (
                <li key={f.kind + f.site + i}>
                  <button onClick={() => inspect(f.site)} data-testid={`flag-${f.kind}-${f.site}`}
                    className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-primary-soft/60">
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-md", f.kind === "rising" ? "bg-destructive/10 text-destructive" : "bg-accent-soft text-warning")}>
                      {f.kind === "rising" ? <TrendingUp className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
                    </span>
                    <span className="flex-1 text-[13px] text-foreground tabular">{f.text}</span>
                    <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t.overview.tableTitle} subtitle={fmtMonth(month, t, true)} delay={0.25}>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2 font-medium">{t.common.site}</th>
                  <th className="px-2 py-2 text-right font-medium">{t.common.plan}</th>
                  <th className="px-2 py-2 text-right font-medium">{t.common.actual}</th>
                  <th className="px-2 py-2 text-right font-medium">{t.common.gap}</th>
                  <th className="px-2 py-2 text-right font-medium">{t.common.gapPct}</th>
                  <th className="px-4 py-2 font-medium">{t.common.trend}</th>
                </tr>
              </thead>
              <tbody>
                {inScope.map((s) => {
                  const r = getSnap(s.name, month);
                  const gap = r.actual - r.planned;
                  return (
                    <tr key={s.name} onClick={() => inspect(s.name)} className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-primary-soft/60" data-testid={`row-overview-${s.name}`}>
                      <td className="px-4 py-2.5 font-medium">{s.name}{s.isHq && <span className="ml-1.5 rounded bg-primary-soft px-1 text-[10px] font-semibold uppercase text-primary">{t.common.hq}</span>}</td>
                      <td className="px-2 text-right tabular">{fmtNum(r.planned, lang)}</td>
                      <td className="px-2 text-right tabular">{fmtNum(r.actual, lang)}</td>
                      <td className={cn("px-2 text-right font-medium tabular", gap < 0 && "text-destructive")}>{fmtSigned(gap, lang)}</td>
                      <td className="px-2 text-right tabular text-muted-foreground">{fmtPct(gap / r.planned, lang)}</td>
                      <td className="px-4"><TrendBadge trend={leaverTrend(s.name, month)} month={fmtMonth(month, t)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
