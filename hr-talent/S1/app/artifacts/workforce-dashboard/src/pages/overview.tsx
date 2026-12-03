import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, RotateCcw, Save, TrendingUp, Users } from "lucide-react";
import { GatedButton, PageHeader, Panel } from "@/components/common/ui-bits";
import { ForecastFilters, Kpis, LocationChart, TrendChart } from "@/components/common/forecast-views";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inputs, locations, crewRoles } from "@/data/seed";
import { useAppState, useCurrentPerson, actions } from "@/store/store";
import { useT } from "@/i18n/i18n";
import { computeCells, selectCells, totals, values } from "@/lib/workforce";
import { fmtSigned } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useToast } from "@/hooks/use-toast";
export default function Overview() {
  const { t, lang } = useT(); const { data, prefs } = useAppState(); const person = useCurrentPerson(); const { toast } = useToast();
  const [saveOpen, setSaveOpen] = useState(false), [name, setName] = useState("");
  const cells = computeCells(inputs, data.sliders), selected = selectCells(cells, prefs.quarter, prefs.scope);
  const visible = locations.filter(l => prefs.scope === "all" || l.id === prefs.scope);
  const activeScenario = data.scenarios.find(s => s.id === data.activeScenarioId);
  return <div className="space-y-4">
    <PageHeader title={t.forecast.title} subtitle={t.forecast.subtitle} actions={<ForecastFilters />} />
    <Kpis cells={selected} metric={prefs.metric} />
    <p className="text-[11px] text-muted-foreground">{t.forecast.noOffset}</p>
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <Panel title={t.forecast.byLocation} subtitle={`${t.quarters[prefs.quarter]} · ${t.common[prefs.metric]}`}><LocationChart cells={cells} quarter={prefs.quarter} scope={prefs.scope} metric={prefs.metric} /></Panel>
        <Panel title={t.forecast.byQuarter} subtitle={t.common.snapshot}><TrendChart cells={cells} scope={prefs.scope} metric={prefs.metric} /></Panel>
      </div>
      <Panel title={t.forecast.scenarioTitle} subtitle={t.forecast.scenarioSub}>
        <div className="space-y-5 p-4">{locations.map(l => { const gate = can(person, "save_scenario", { scope: l.id }); return <div key={l.id}><label htmlFor={`slider-${l.id}`} className="mb-2 flex justify-between gap-2 text-xs"><span>{t.locations[l.id]}</span><strong className="text-primary tabular">{fmtSigned(data.sliders[l.id], lang)}%</strong></label><input id={`slider-${l.id}`} data-testid={`slider-${l.id}`} type="range" min={-30} max={30} step={5} value={data.sliders[l.id]} disabled={!gate.allowed} onChange={e => actions.setSlider(l.id, Number(e.target.value))} className="w-full accent-primary disabled:opacity-40" /><div className="flex justify-between text-[9px] text-muted-foreground"><span>−30%</span><span>0%</span><span>+30%</span></div></div>; })}
          <p className="text-xs font-medium text-primary">{activeScenario ? activeScenario.nameKey ? t.scenarios[activeScenario.nameKey] : activeScenario.name : t.forecast.unsaved}</p>
          <div className="flex gap-2"><GatedButton gate={can(person, "save_scenario")} size="sm" variant="outline" onClick={() => actions.resetSliders()} data-testid="button-reset-sliders"><RotateCcw />{t.common.reset}</GatedButton><GatedButton gate={can(person, "save_scenario")} size="sm" onClick={() => setSaveOpen(true)} data-testid="button-save-scenario"><Save />{t.forecast.save}</GatedButton></div>
          {person.role === "operations" && <p className="text-[11px] text-muted-foreground">{t.forecast.resetScoped}</p>}
        </div>
      </Panel>
    </div>
    <Panel title={t.forecast.gapTable} subtitle={t.forecast.gapHint}><div className="overflow-auto"><table className="w-full min-w-[800px] text-xs"><thead className="border-b bg-muted/40 text-left text-muted-foreground"><tr><th className="p-3">{t.common.location}</th>{crewRoles.map(r => <th key={r.id} className="px-3 text-right" title={t.jobs[r.id]}>{t.shortJobs[r.id]}</th>)}<th className="px-3 text-right">{t.common.total}</th><th /></tr></thead><tbody>{visible.map(l => { const rows = selected.filter(c => c.location === l.id); return <tr key={l.id} className="border-b last:border-0"><td className="p-3 font-semibold"><Link href={`/sites?location=${l.id}`}>{t.locations[l.id]}</Link></td>{crewRoles.map(r => { const n = values(rows.find(c => c.role === r.id)!, prefs.metric).gap; return <td key={r.id} className={`px-3 py-4 text-right font-semibold tabular ${n < 0 ? "bg-red-50 text-red-800" : n > 0 ? "bg-green-50 text-green-800" : ""}`}>{fmtSigned(n, lang)}</td>; })}<td className="px-3 text-right font-semibold">{fmtSigned(totals(rows, prefs.metric).gap, lang)}</td><td className="px-3"><Link href={`/sites?location=${l.id}`} aria-label={`${t.common.open} ${t.locations[l.id]}`}><ArrowRight className="size-4 text-primary" /></Link></td></tr>; })}</tbody></table></div></Panel>
    <div className="grid gap-4 md:grid-cols-2"><div className="border-l-4 border-destructive bg-red-50 p-4"><TrendingUp className="mb-2 size-4 text-destructive" /><h2 className="text-sm font-semibold">{t.forecast.rampTitle}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.forecast.rampBody}</p></div><div className="border-l-4 border-success bg-green-50 p-4"><Users className="mb-2 size-4 text-success" /><h2 className="text-sm font-semibold">{t.forecast.norwayTitle}</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.forecast.norwayBody}</p></div></div>
    <Dialog open={saveOpen} onOpenChange={setSaveOpen}><DialogContent><DialogHeader><DialogTitle>{t.forecast.save}</DialogTitle><DialogDescription>{t.forecast.scenarioSub}</DialogDescription></DialogHeader><label className="space-y-2 text-xs">{t.forecast.name}<Input data-testid="input-scenario-name" value={name} onChange={e => setName(e.target.value)} placeholder={t.forecast.nameHint} /></label><DialogFooter><Button variant="outline" onClick={() => setSaveOpen(false)}>{t.common.cancel}</Button><Button disabled={!name.trim()} data-testid="button-confirm-save-scenario" onClick={() => { const r = actions.saveScenario(name); toast({ title: r.ok ? t.toasts.scenarioSaved : t.toasts.denied, description: r.reasonKey ? t.reasons[r.reasonKey] : undefined }); if (r.ok) { setSaveOpen(false); setName(""); } }}>{t.common.save}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
