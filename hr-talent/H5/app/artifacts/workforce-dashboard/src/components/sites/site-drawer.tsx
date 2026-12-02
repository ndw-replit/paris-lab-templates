import { Database, FilePlus2, FileSpreadsheet, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, GatedButton, TrendBadge } from "@/components/common/ui-bits";
import { SummaryPanel } from "@/components/summary/summary-panel";
import { dataQualityNotes, months, PLAN_REFERENCE, sites, sourceSnapshots } from "@/data/seed";
import type { Month, SiteName } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { fmtDateTime, fmtMonth, fmtNum, fmtPct, fmtSigned } from "@/lib/format";
import { getSnap, leaverTrend, reconciliation } from "@/lib/workforce";
import { can } from "@/lib/permissions";
import { actions, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export function SiteDrawer({ site, month, tab, onTabChange, onClose }: { site: SiteName | null; month: Month; tab: string; onTabChange: (t: string) => void; onClose: () => void }) {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const info = sites.find((s) => s.name === site);
  const r = site ? getSnap(site, month) : null;
  const trendData = months.map((m) => { const x = site ? getSnap(site, m) : null; return { month: fmtMonth(m, t), plan: x?.planned ?? 0, actual: x?.actual ?? 0, hires: x?.hires ?? 0, leavers: x?.leavers ?? 0 }; });
  const summary = site ? data.summaries.find((s) => s.scope === site && s.month === month) : undefined;
  const tipStyle = { borderRadius: 8, fontSize: 12, border: "1px solid hsl(var(--border))" };

  return (
    <Sheet open={!!site} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[640px]">
        {site && r && info && (
          <>
            <SheetHeader className="border-b bg-primary-soft/50 px-5 pb-4 pt-5 text-left">
              <div className="flex items-center gap-2">
                <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">{info.code}</span>
                {info.isHq && <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">{t.common.hq}</span>}
                <TrendBadge trend={leaverTrend(site, month)} month={fmtMonth(month, t)} />
              </div>
              <SheetTitle className="text-xl" data-testid="text-drawer-site">{site} · {fmtMonth(month, t, true)}</SheetTitle>
              <SheetDescription>{info.region} · Workday</SheetDescription>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {[
                  [t.common.planned, fmtNum(r.planned, lang)], [t.common.actual, fmtNum(r.actual, lang)],
                  [t.common.gap, `${fmtSigned(r.actual - r.planned, lang)} (${fmtPct((r.actual - r.planned) / r.planned, lang)})`],
                  [t.common.hires, fmtNum(r.hires, lang)], [t.common.leavers, fmtNum(r.leavers, lang)],
                ].map(([l, v], i) => (
                  <div key={l} className={cn("rounded-md border bg-card px-2 py-1.5", i === 2 && "col-span-1")}>
                    <p className="text-[10.5px] text-muted-foreground">{l}</p>
                    <p className={cn("text-[13px] font-semibold tabular", i === 2 && "text-destructive")}>{v}</p>
                  </div>
                ))}
              </div>
            </SheetHeader>
            <Tabs value={tab} onValueChange={onTabChange} className="px-5 py-4">
              <TabsList className="mb-3">
                <TabsTrigger value="trend" data-testid="tab-trend">{t.sites.tabTrend}</TabsTrigger>
                <TabsTrigger value="evidence" data-testid="tab-evidence">{t.sites.tabEvidence}</TabsTrigger>
                <TabsTrigger value="summary" data-testid="tab-summary">{t.sites.tabSummary}</TabsTrigger>
              </TabsList>
              <TabsContent value="trend" className="space-y-5">
                <div>
                  <h3 className="mb-2 text-[13px] font-semibold">{t.sites.trendHeadcount}</h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer>
                      <LineChart data={trendData} margin={{ left: -8, right: 8 }}>
                        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} fontSize={11} domain={["dataMin - 10", "dataMax + 5"]} />
                        <RTooltip contentStyle={tipStyle} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                        <Line name={t.sites.headcountPlan} dataKey="plan" stroke="hsl(var(--chart-3))" strokeDasharray="5 4" strokeWidth={2} dot={false} />
                        <Line name={t.sites.headcountActual} dataKey="actual" stroke="hsl(var(--chart-1))" strokeWidth={2.4} dot={{ r: 3.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 text-[13px] font-semibold">{t.sites.trendMovement}</h3>
                  <div className="h-[190px]">
                    <ResponsiveContainer>
                      <BarChart data={trendData} margin={{ left: -20, right: 8 }}>
                        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                        <RTooltip contentStyle={tipStyle} cursor={{ fill: "hsl(var(--muted))" }} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                        <Bar name={t.common.hires} dataKey="hires" fill="hsl(var(--chart-1))" radius={[3, 3, 0, 0]} />
                        <Bar name={t.common.leavers} dataKey="leavers" fill="hsl(var(--chart-2))" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="evidence" className="space-y-5">
                <div>
                  <h3 className="mb-2 text-[13px] font-semibold">{t.sites.sourceSnapshots}</h3>
                  <div className="space-y-2">
                    {sourceSnapshots.filter((x) => x.month === month).map((x) => (
                      <div key={x.id} className="rounded-md border bg-card px-3 py-2.5" data-testid={`evidence-${x.id}`}>
                        <div className="flex items-center gap-2 text-[13px]">
                          {x.system === "Workday" ? <Database className="size-4 text-primary" /> : <FileSpreadsheet className="size-4 text-warning" />}
                          <span className="font-medium">{x.system}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">{x.id}</span>
                          <span className="ml-auto text-[11px] text-muted-foreground">{tpl(t.sites.extracted, { date: fmtDateTime(x.extractedAt, t) })}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{t.sites.file}: <span className="font-mono text-foreground/80">{x.file}</span></p>
                        <div className="mt-2 overflow-x-auto rounded bg-muted/60 px-2 py-1.5 font-mono text-[11px] text-foreground/80">
                          {x.system === "Workday"
                            ? <>site,month,planned_headcount,actual_headcount,hires,leavers<br />{`${r.site},${r.month},${r.planned},${r.actual},${r.hires},${r.leavers}`}</>
                            : <>site,month,planned_headcount<br />{`${r.site},${r.month},${r.planned}`}</>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 text-[13px] font-semibold">{t.sites.dqNotes}</h3>
                  <ul className="space-y-2">
                    {dataQualityNotes.filter((n) => n.site === site && n.month === month).map((n) => {
                      const rec = reconciliation(site, month);
                      const text = n.kind === "reconciliation" && rec
                        ? tpl(t.sites.dq.reconciliation, { prev: rec.prev, hires: rec.hires, leavers: rec.leavers, calc: rec.calc, actual: rec.actual, diff: fmtSigned(rec.diff, lang) })
                        : n.kind === "plan_flat" ? tpl(t.sites.dq.plan_flat, { planned: fmtNum(r.planned, lang), ref: PLAN_REFERENCE })
                        : tpl(t.sites.dq.plan_reference, { ref: PLAN_REFERENCE });
                      return (
                        <li key={n.id} className="flex gap-2.5 rounded-md border border-dashed bg-card px-3 py-2.5 text-[12.5px] leading-relaxed" data-testid={`dq-${n.id}`}>
                          <Info className="mt-0.5 size-4 shrink-0 text-primary" /><span>{text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </TabsContent>
              <TabsContent value="summary">
                {summary ? <SummaryPanel summaryId={summary.id} /> : (
                  <EmptyState icon={<FilePlus2 className="size-5" />} title={t.sites.noSummaryTitle}
                    body={tpl(t.sites.noSummaryBody, { month: fmtMonth(month, t, true), scope: site })}
                    action={
                      <GatedButton gate={can(person, "draft_summary", { scope: site })} size="sm" data-testid="button-create-summary"
                        onClick={() => { const res = actions.createSummary(month, site); toast(res.ok ? { title: t.toasts.created, description: res.id } : { title: t.toasts.denied, variant: "destructive" }); }}>
                        <FilePlus2 />{t.sites.createSummary}
                      </GatedButton>
                    } />
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
