import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, FolderOpen, LineChart as LineIcon, RotateCcw, Save } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, GatedButton, PageHeader, Panel } from "@/components/common/ui-bits";
import { sites } from "@/data/seed";
import { SummaryQueue } from "@/components/summary/summary-queue";
import type { SiteName } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { fmtDate, fmtMonth, fmtNum, fmtSigned } from "@/lib/format";
import { getSnap, project } from "@/lib/workforce";
import { can } from "@/lib/permissions";
import { actions, getPerson, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const defaults = (site: SiteName) => ({ site, opening: getSnap(site, "2026-10").actual, hires: 4, leavers: getSnap(site, "2026-10").leavers, horizon: 6, threshold: Math.floor(getSnap(site, "2026-10").actual / 50) * 50 });

export default function Planner() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const search = useSearch();
  const [f, setF] = useState(() => ({ ...defaults("Grenoble"), threshold: 250 }));
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");

  const load = (id: string, silent = false) => {
    const s = data.scenarios.find((x) => x.id === id);
    if (!s) return;
    setF({ site: s.site, opening: s.openingActual, hires: s.monthlyHires, leavers: s.monthlyLeavers, horizon: s.horizonMonths, threshold: s.threshold });
    setLoadedId(id);
    if (!silent) toast({ title: t.toasts.scenarioLoaded, description: `${s.id} · ${s.name}` });
  };
  useEffect(() => {
    const id = new URLSearchParams(search).get("scenario");
    if (id) load(id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const proj = useMemo(() => project({ openingActual: f.opening, monthlyHires: f.hires, monthlyLeavers: f.leavers, horizonMonths: f.horizon, threshold: f.threshold }), [f]);
  const chartData = [{ month: fmtMonth("2026-10", t), closing: f.opening }, ...proj.points.map((p) => ({ month: fmtMonth(p.month, t), closing: p.closing }))];
  const saveGate = can(person, "save_scenario", { scope: f.site });
  const num = (v: string, min = 0, max = 100000) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
  const upd = (patch: Partial<typeof f>) => { setF((x) => ({ ...x, ...patch })); setLoadedId(null); };

  const field = (label: string, key: "opening" | "hires" | "leavers" | "horizon" | "threshold", hint?: string, min = 0, max = 100000) => (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input type="number" value={f[key]} min={min} max={max} onChange={(e) => upd({ [key]: num(e.target.value, min, max) })} className="h-9 bg-card tabular" data-testid={`input-${key}`} />
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <div>
      <PageHeader title={t.planner.title} subtitle={t.planner.subtitle} actions={
        <>
          <Button variant="outline" size="sm" onClick={() => { setF({ ...defaults(f.site) }); setLoadedId(null); }} data-testid="button-reset-inputs"><RotateCcw />{t.planner.reset}</Button>
          <GatedButton gate={saveGate} size="sm" onClick={() => { setName(`${f.site} - `); setSaveOpen(true); }} data-testid="button-save-scenario"><Save />{t.planner.saveScenario}</GatedButton>
        </>
      } />
      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <Panel title={t.planner.inputs} subtitle={loadedId ? `${t.planner.loaded}: ${loadedId}` : undefined}>
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-1">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">{t.common.site}</Label>
              <Select value={f.site} onValueChange={(v) => { const d = defaults(v as SiteName); upd({ site: d.site, opening: d.opening, leavers: d.leavers, threshold: d.threshold }); }}>
                <SelectTrigger className="h-9 bg-card" data-testid="select-planner-site"><SelectValue /></SelectTrigger>
                <SelectContent>{sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {field(t.planner.opening, "opening", tpl(t.planner.openingHint, { n: fmtNum(getSnap(f.site, "2026-10").actual, lang) }))}
            {field(t.planner.monthlyHires, "hires", undefined, 0, 500)}
            {field(t.planner.monthlyLeavers, "leavers", undefined, 0, 500)}
            {field(t.planner.horizon, "horizon", undefined, 1, 24)}
            {field(t.planner.threshold, "threshold")}
          </div>
        </Panel>
        <div className="space-y-4">
          <motion.div key={proj.firstMonthBelowThreshold ?? "none"} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }}
            className={cn("flex items-center gap-3 rounded-lg border px-4 py-3", proj.firstMonthBelowThreshold ? "border-accent bg-accent-soft" : "border-[hsl(var(--success)/0.3)] bg-[hsl(var(--success)/0.07)]")}>
            {proj.firstMonthBelowThreshold ? <AlertTriangle className="size-5 text-warning" /> : <CheckCircle2 className="size-5 text-success" />}
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{t.planner.firstBelow} · {t.common.forecast}</p>
              <p className="text-[17px] font-semibold" data-testid="text-first-below">{proj.firstMonthBelowThreshold ? fmtMonth(proj.firstMonthBelowThreshold, t, true) : t.planner.neverBelow}</p>
            </div>
            <span className="ml-auto rounded-full border border-dashed border-primary/40 px-2 py-0.5 text-[11px] font-medium text-primary">{t.planner.forecastBadge}</span>
          </motion.div>
          <Panel title={t.planner.projection} subtitle={`${f.site} · ${t.common.forecast}`}>
            <div className="grid gap-0 lg:grid-cols-[1fr_260px]">
              <div className="h-[280px] px-2 py-3">
                <ResponsiveContainer>
                  <LineChart data={chartData} margin={{ left: -6, right: 16 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} domain={[(min: number) => Math.min(min, f.threshold) - 5, (max: number) => Math.max(max, f.threshold) + 5]} />
                    <RTooltip contentStyle={{ borderRadius: 8, fontSize: 12, border: "1px solid hsl(var(--border))" }} formatter={(v: number) => fmtNum(v, lang)} />
                    <ReferenceLine y={f.threshold} stroke="hsl(var(--destructive))" strokeDasharray="5 4" label={{ value: `${t.planner.threshold} ${f.threshold}`, position: "insideTopRight", fontSize: 11, fill: "hsl(var(--destructive))" }} />
                    <Line dataKey="closing" name={t.planner.closing} stroke="hsl(var(--chart-1))" strokeWidth={2.4} strokeDasharray="0" dot={{ r: 3.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="border-t lg:border-l lg:border-t-0">
                <table className="w-full text-[12.5px]">
                  <thead><tr className="border-b text-[10.5px] uppercase tracking-wide text-muted-foreground"><th className="px-3 py-2 text-left font-medium">{t.common.month}</th><th className="px-3 py-2 text-right font-medium">{t.planner.closing}</th><th className="px-3 py-2 text-right font-medium">{t.planner.net}</th></tr></thead>
                  <tbody>
                    {proj.points.map((p) => (
                      <tr key={p.month} className={cn("border-b border-border/50 last:border-0", p.below && "bg-destructive/5")} data-testid={`row-proj-${p.month}`}>
                        <td className="px-3 py-1.5">{fmtMonth(p.month, t)}{p.month === proj.firstMonthBelowThreshold && <span className="ml-1.5 text-[10px] font-semibold text-destructive">{t.planner.belowFlag}</span>}</td>
                        <td className={cn("px-3 text-right font-medium tabular", p.below && "text-destructive")}>{fmtNum(p.closing, lang)}</td>
                        <td className="px-3 text-right tabular text-muted-foreground">{fmtSigned(p.net, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>
          <Panel title={t.planner.saved} subtitle={t.planner.savedSub}>
            {data.scenarios.length === 0 ? <EmptyState icon={<LineIcon className="size-5" />} title={t.planner.noSaved} /> : (
              <ul className="divide-y divide-border/70">
                {data.scenarios.map((s) => {
                  const p = project(s);
                  return (
                    <li key={s.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-2.5 transition-colors", loadedId === s.id && "bg-primary-soft/70")} data-testid={`scenario-${s.id}`}>
                      <span className="rounded-full border border-dashed border-primary/40 px-1.5 py-0.5 text-[10px] font-medium text-primary">{t.planner.forecastBadge}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium">{s.name} <span className="font-mono text-[11px] text-muted-foreground">{s.id}</span></p>
                        <p className="text-[11.5px] text-muted-foreground tabular">
                          {s.openingActual} · +{s.monthlyHires}/-{s.monthlyLeavers} · {s.horizonMonths} · {t.planner.threshold} {s.threshold} · {t.planner.firstBelow}: {p.firstMonthBelowThreshold ? fmtMonth(p.firstMonthBelowThreshold, t) : "-"}
                        </p>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{tpl(t.planner.createdBy, { name: getPerson(s.createdBy).name, date: fmtDate(s.createdAt, t) })}</span>
                      <Button size="sm" variant="outline" onClick={() => load(s.id)} data-testid={`button-load-${s.id}`}><FolderOpen />{t.common.load}</Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
      <SummaryQueue />

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t.planner.saveTitle}</DialogTitle><DialogDescription>{t.planner.saveBody}</DialogDescription></DialogHeader>
          <Label className="text-xs">{t.planner.scenarioName}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} data-testid="input-scenario-name" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>{t.common.cancel}</Button>
            <Button disabled={!name.trim()} data-testid="button-confirm-save-scenario" onClick={() => {
              const r = actions.saveScenario({ name: name.trim(), site: f.site, openingActual: f.opening, monthlyHires: f.hires, monthlyLeavers: f.leavers, horizonMonths: f.horizon, threshold: f.threshold });
              if (r.ok) { toast({ title: t.toasts.scenarioSaved, description: `${r.id} · ${name.trim()}` }); setLoadedId(r.id ?? null); setSaveOpen(false); }
              else toast({ title: t.toasts.denied, description: r.reasonKey ? t.reasons[r.reasonKey] : undefined, variant: "destructive" });
            }}>{t.common.save}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
