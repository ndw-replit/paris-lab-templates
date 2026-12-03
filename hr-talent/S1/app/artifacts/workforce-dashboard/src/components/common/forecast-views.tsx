import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inputs, locations } from "@/data/seed";
import type { ForecastCell, Metric, Quarter, Scope } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { fmtNum, fmtSigned } from "@/lib/format";
import { locationTotals, quarterlyTotals, quarters, totals } from "@/lib/workforce";
import { actions, useAppState } from "@/store/store";
export function ForecastFilters({ metric = true }: { metric?: boolean }) {
  const { t } = useT(); const { prefs } = useAppState();
  return <div className="flex flex-wrap items-center gap-2">
    <Select value={prefs.quarter} onValueChange={v => actions.setView({ quarter: v as Quarter })}><SelectTrigger className="w-[125px]" data-testid="select-quarter" aria-label={t.common.quarter}><SelectValue /></SelectTrigger><SelectContent>{quarters.map(q => <SelectItem key={q} value={q}>{t.quarters[q]}</SelectItem>)}</SelectContent></Select>
    <Select value={prefs.scope} onValueChange={v => actions.setView({ scope: v as Scope })}><SelectTrigger className="w-[230px]" data-testid="select-location" aria-label={t.common.location}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t.scope.all}</SelectItem>{locations.map(l => <SelectItem key={l.id} value={l.id}>{t.locations[l.id]}</SelectItem>)}</SelectContent></Select>
    {metric && <div className="flex border bg-card p-0.5">{(["headcount", "senior"] as const).map(m => <button key={m} data-testid={`button-metric-${m}`} onClick={() => actions.setView({ metric: m })} className={`px-3 py-2 text-xs font-medium ${prefs.metric === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{t.common[m]}</button>)}</div>}
  </div>;
}
export function Kpis({ cells, metric }: { cells: ForecastCell[]; metric: Metric }) {
  const { t, lang } = useT(); const n = totals(cells, metric);
  const cards = [{ key: "required", title: t.common.required, value: n.required }, { key: "current", title: t.forecast.snapshot, value: n.current }, { key: "shortfall", title: t.common.shortfall, value: n.shortfall }, { key: "surplus", title: t.common.surplus, value: n.surplus }, { key: "net", title: t.common.net, value: n.gap }];
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{cards.map(c => <div key={c.key} className="border bg-card p-4"><p className="text-xs text-muted-foreground">{c.title}</p><p data-testid={`kpi-${c.key}`} className={`mt-3 text-[31px] font-semibold leading-none tracking-tight tabular ${c.value < 0 ? "text-destructive" : c.key === "surplus" ? "text-success" : ""}`}>{c.key === "required" || c.key === "current" ? fmtNum(c.value, lang) : fmtSigned(c.value, lang)}</p><p className="mt-2 text-[10px] text-muted-foreground">{t.common[metric]}</p></div>)}</div>;
}
export function TrendChart({ cells, scope = "all", metric = "headcount" }: { cells: ForecastCell[]; scope?: Scope; metric?: Metric }) {
  const { t } = useT(); const rows = quarterlyTotals(cells, scope, metric).map(r => ({ ...r, label: t.quarters[r.quarter] }));
  return <div className="h-[230px] w-full pr-4 pt-4" role="img" aria-label={t.forecast.byQuarter}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows}><CartesianGrid vertical={false} stroke="hsl(var(--border))" /><XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis width={48} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, "auto"]} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 0 }} /><Legend wrapperStyle={{ fontSize: 11 }} /><Line dataKey="required" name={t.forecast.requiredLine} stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} /><Line dataKey="current" name={t.forecast.currentLine} stroke="hsl(var(--accent))" strokeWidth={2} strokeDasharray="5 4" dot={false} /></LineChart></ResponsiveContainer></div>;
}
export function LocationChart({ cells, quarter, scope, metric }: { cells: ForecastCell[]; quarter: Quarter; scope: Scope; metric: Metric }) {
  const { t } = useT(); const rows = locationTotals(cells, inputs, quarter, scope, metric).map(r => ({ ...r, label: t.locations[r.location] }));
  return <div className="h-[270px] w-full pr-4 pt-4" role="img" aria-label={t.forecast.byLocation}><ResponsiveContainer width="100%" height="100%"><BarChart data={rows} margin={{ bottom: 30 }}><CartesianGrid vertical={false} stroke="hsl(var(--border))" /><XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" tickLine={false} axisLine={false} height={55} /><YAxis width={44} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ fontSize: 12, borderRadius: 0 }} /><Legend wrapperStyle={{ fontSize: 11 }} /><Bar dataKey="required" name={t.common.required} fill="hsl(var(--primary))" maxBarSize={24} /><Bar dataKey="current" name={t.common.current} fill="hsl(var(--accent))" maxBarSize={24} /></BarChart></ResponsiveContainer></div>;
}
