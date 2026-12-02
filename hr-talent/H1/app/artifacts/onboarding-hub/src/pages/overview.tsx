import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Activity, AlertCircle, CalendarOff, CalendarDays, HardHat, Save, ShieldCheck, UserX, Users, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { emailFor } from "@/config/brand";
import { COHORT_MONTH, HIRES, SITES, START_DATES, TODAY, TRAINING_RECORDS } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { bySite, cohortStats, daysUntil, gapsOf, hasGap } from "@/lib/derive";
import { useStarterDrawer } from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { ApprovalStatus, Site } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader, Panel, PersonAvatar } from "@/components/common/layout-bits";
import { GapChip, StatusBadge } from "@/components/common/badges";
import { Guarded } from "@/components/common/guarded";
import { useAuditFormat } from "@/components/common/audit-value";
import { useReminderTemplate } from "@/components/starter/reminder-template";

const MONTHS = ["2026-11", "2026-12", "2027-01", "2027-02"];
type Group = "ready" | "gaps";

function Kpi({ label, value, hint, sub, icon: Icon, tone, testid }: { label: string; value: number; hint: string; sub?: string; icon: typeof Users; tone: "primary" | "warn" | "ok"; testid: string }) {
  const toneCls = tone === "warn" ? "text-warning bg-warning/10" : tone === "ok" ? "text-success bg-success/10" : "text-primary bg-primary-soft";
  return (
    <div className="group rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-18px_hsl(var(--primary)/0.45)] animate-rise">
      <div className="flex items-start justify-between">
        <span className="text-[12px] font-medium text-muted-foreground">{label}</span>
        <span className={cn("grid size-7 place-items-center rounded-md", toneCls)}><Icon className="size-4" /></span>
      </div>
      <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight tabular" data-testid={testid}>{value}</div>
      <div className="mt-2 text-[11.5px] text-muted-foreground">{hint}</div>
      {sub && <div className="mt-1 text-[11px] font-medium text-accent-strong">{sub}</div>}
    </div>
  );
}

export default function Overview() {
  const { t, fmt, tv } = useT();
  const ws = useWorkspace();
  const drawer = useStarterDrawer();
  const af = useAuditFormat();
  const template = useReminderTemplate();
  const [month, setMonth] = useState(COHORT_MONTH);
  const [site, setSite] = useState<"all" | Site>("all");
  const [sel, setSel] = useState<{ site: Site; group: Group } | null>(null);
  const [remHire, setRemHire] = useState<string | null>(null);
  const [rem, setRem] = useState({ subject: "", body: "" });

  const hires = useMemo(() => HIRES.filter((h) => h.startDate.startsWith(month) && (site === "all" || h.site === site)), [month, site]);
  const stats = cohortStats(hires);
  const chart = bySite(hires, site === "all" ? SITES : [site]);
  const plans = ws.data.plans;
  const buddyFixes = hires.filter((h) => !h.buddy && plans[h.id]?.proposedBuddy).map((h) => plans[h.id].status);
  const safetyFixes = hires.filter((h) => h.safety !== "done" && plans[h.id]?.proposedSafetyDate).map((h) => plans[h.id].status);
  const pend = (statuses: string[]) => {
    const approved = statuses.filter((s) => s === "approved").length;
    const pending = statuses.length - approved;
    if (statuses.length === 0) return t("kpi_noProposals");
    const parts: string[] = [];
    if (pending) parts.push(pending === 1 ? t("kpi_pendingProposals", { n: pending }) : t("kpi_pendingProposalsMany", { n: pending }));
    if (approved) parts.push(approved === 1 ? t("kpi_approvedProposals", { n: approved }) : t("kpi_approvedProposalsMany", { n: approved }));
    return parts.join(" · ");
  };
  const selected = sel ? hires.filter((h) => h.site === sel.site && (sel.group === "gaps" ? hasGap(h) : !hasGap(h))) : hires;

  const pick = (id: string) => {
    const h = HIRES.find((x) => x.id === id)!;
    setRemHire(id);
    const p = plans[id];
    setRem(p.reminder.body ? p.reminder : template(h, ws.me.name));
  };
  const selectSegment = (s: Site, group: Group) => {
    setSel({ site: s, group });
    const first = hires.find((h) => h.site === s && (group === "gaps" ? hasGap(h) : !hasGap(h)));
    if (first) pick(first.id); else setRemHire(null);
  };
  const remPlan = remHire ? plans[remHire] : null;
  const remH = remHire ? HIRES.find((h) => h.id === remHire) : null;

  const statusCounts = (["draft", "submitted", "approved", "rejected"] as ApprovalStatus[]).map((s) => ({ s, n: hires.filter((h) => plans[h.id]?.status === s).length }));
  const certs = TRAINING_RECORDS.filter((c) => c.expires.startsWith(month) && (site === "all" || c.site === site));
  const activity = ws.data.audit.slice(-7).reverse();

  return (
    <div>
      <PageHeader title={t("ov_title")} subtitle={t("ov_subtitle")} actions={<>
        <Select value={month} onValueChange={(v) => { setMonth(v); setSel(null); }}>
          <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="select-month"><CalendarDays className="size-4 text-muted-foreground" /><SelectValue /></SelectTrigger>
          <SelectContent>{MONTHS.map((m) => <SelectItem key={m} value={m}><span className="capitalize">{fmt(`${m}-01`, "month")}</span></SelectItem>)}</SelectContent>
        </Select>
        <Select value={site} onValueChange={(v) => { setSite(v as Site | "all"); setSel(null); }}>
          <SelectTrigger className="h-9 w-[160px] bg-card" data-testid="select-site"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("ov_allSites")}</SelectItem>{SITES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
      </>} />

      {hires.length === 0 ? (
        <Panel><EmptyState icon={CalendarOff} title={t("ov_emptyMonthTitle", { month: fmt(`${month}-01`, "month") })} body={t("ov_emptyMonthBody")}
          action={<Button onClick={() => { setMonth(COHORT_MONTH); setSite("all"); }} data-testid="button-back-december">{t("ov_backToDec")}</Button>} /></Panel>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <Kpi testid="kpi-starters" label={t("kpi_starters")} value={stats.total} icon={Users} tone="primary"
              hint={t("kpi_startersHint", { a: hires.filter((h) => h.startDate === START_DATES[0]).length, b: hires.filter((h) => h.startDate === START_DATES[1]).length, c: hires.filter((h) => h.startDate === START_DATES[2]).length })} />
            <Kpi testid="kpi-missing-buddies" label={t("kpi_missingBuddy")} value={stats.missingBuddy} icon={UserX} tone="warn" hint={t("kpi_fromHr")} sub={pend(buddyFixes)} />
            <Kpi testid="kpi-safety" label={t("kpi_safety")} value={stats.safety} icon={HardHat} tone="warn" hint={t("kpi_fromHr")} sub={pend(safetyFixes)} />
            <Kpi testid="kpi-ready" label={t("kpi_ready")} value={stats.ready} icon={ShieldCheck} tone="ok" hint={t("kpi_readyHint", { n: stats.gaps })} />
          </div>

          <div className="grid xl:grid-cols-[1.35fr_1fr] gap-4">
            <Panel title={t("chart_title")} hint={t("chart_hint")}>
              <div className="h-[250px]" data-testid="chart-site">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} barSize={38} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="site" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                    <RTooltip cursor={{ fill: "hsl(var(--muted) / 0.6)" }} contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", background: "hsl(var(--popover))", fontSize: 12 }} />
                    <Bar dataKey="ready" name={t("chart_ready")} stackId="a" fill="hsl(var(--chart-1))" className="cursor-pointer" onClick={(d: { site?: string }) => d.site && selectSegment(d.site as Site, "ready")}>
                      {chart.map((c) => <Cell key={c.site} fillOpacity={!sel || (sel.site === c.site && sel.group === "ready") ? 1 : 0.35} />)}
                    </Bar>
                    <Bar dataKey="gaps" name={t("chart_gaps")} stackId="a" fill="hsl(var(--chart-2))" radius={[5, 5, 0, 0]} className="cursor-pointer" onClick={(d: { site?: string }) => d.site && selectSegment(d.site as Site, "gaps")}>
                      {chart.map((c) => <Cell key={c.site} fillOpacity={!sel || (sel.site === c.site && sel.group === "gaps") ? 1 : 0.35} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-1" />{t("chart_ready")}</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-2" />{t("chart_gaps")}</span>
              </div>
            </Panel>

            <Panel title={sel ? t("sel_title", { group: t(sel.group === "ready" ? "gap_ready" : "gap_gaps"), site: sel.site }) : t("nav_starters")}
              actions={sel && <Button size="sm" variant="ghost" onClick={() => { setSel(null); setRemHire(null); }} data-testid="button-clear-selection"><X />{t("sel_clear")}</Button>}
              bodyClassName="p-0">
              {selected.length === 0 ? <EmptyState compact icon={Users} title={t("sel_empty")} /> : (
                <ul className="divide-y max-h-[290px] overflow-y-auto scrollbar-thin" data-testid="list-overview-starters">
                  {selected.map((h) => {
                    const g = gapsOf(h);
                    return (
                      <li key={h.id}>
                        <button onClick={() => drawer.open(h.id)} className={cn("w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/50 transition-colors", remHire === h.id && "bg-accent-soft/50")} data-testid={`row-overview-${h.id}`}>
                          <PersonAvatar name={h.name} size="sm" />
                          <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium truncate">{h.name}</span><span className="block text-[11px] text-muted-foreground">{h.id} · {tv(h.role)} · {fmt(h.startDate, "day")}</span></span>
                          <span className="flex gap-1">{g.buddy && <GapChip kind="buddy" />}{g.safety && <GapChip kind="safety" />}{!g.buddy && !g.safety && <GapChip kind="none" />}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          {sel && (
            <Panel title={t("rem_title")} className="animate-rise border-accent/60" hint={remH ? `${t("pl_to")}: ${emailFor(remH.manager)}` : undefined}
              actions={remH && <Button size="sm" variant="outline" onClick={() => setRem(template(remH, ws.me.name))} data-testid="button-overview-template"><Wand2 />{t("pl_useTemplate")}</Button>}>
              {!remH || !remPlan ? <EmptyState compact icon={AlertCircle} title={t("sel_empty")} /> : (
                <div className="grid lg:grid-cols-[220px_1fr] gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-muted-foreground">{t("rem_starter")}</div>
                    <Select value={remHire ?? undefined} onValueChange={pick}>
                      <SelectTrigger className="h-9" data-testid="select-reminder-starter"><SelectValue /></SelectTrigger>
                      <SelectContent>{selected.map((h) => <SelectItem key={h.id} value={h.id}>{h.id} · {h.name}</SelectItem>)}</SelectContent>
                    </Select>
                    <div className="pt-2"><StatusBadge status={remPlan.status} /></div>
                  </div>
                  <div className="space-y-2">
                    <Input value={rem.subject} onChange={(e) => setRem({ ...rem, subject: e.target.value })} aria-label={t("pl_subject")} className="h-9" data-testid="input-overview-subject" />
                    <Textarea rows={7} value={rem.body} onChange={(e) => setRem({ ...rem, body: e.target.value })} aria-label={t("pl_body")} className="text-[13px]" data-testid="input-overview-body" />
                    <div className="flex justify-end">
                      <Guarded denial={ws.can("editPlan", { hireId: remH.id, status: remPlan.status })}>
                        <Button size="sm" data-testid="button-save-overview-reminder" onClick={() => { if (ws.saveReminder(remH.id, rem)) toast.success(t("rem_saved", { id: remH.id })); }}><Save />{t("rem_saveToPlan")}</Button>
                      </Guarded>
                    </div>
                  </div>
                </div>
              )}
            </Panel>
          )}

          <div className="grid lg:grid-cols-2 xl:grid-cols-4 gap-4">
            <Panel title={t("plansByStatus")}>
              <ul className="space-y-2.5">
                {statusCounts.map(({ s, n }) => (
                  <li key={s} className="flex items-center gap-3">
                    <span className="w-24"><StatusBadge status={s} /></span>
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden"><div className="h-full bg-primary origin-left transition-transform duration-500" style={{ transform: `scaleX(${hires.length ? n / hires.length : 0})` }} /></div>
                    <span className="tabular text-sm font-semibold w-5 text-right">{n}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title={t("upcoming")}>
              <ul className="space-y-2">
                {START_DATES.filter((d) => d.startsWith(month)).map((d) => {
                  const list = hires.filter((h) => h.startDate === d);
                  const days = daysUntil(d);
                  return (
                    <li key={d} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                      <div className="text-center w-10"><div className="text-[10px] uppercase text-muted-foreground">{fmt(d, "dayShort").split(" ")[0]}</div><div className="text-lg font-semibold leading-none">{fmt(d, "dayShort").split(" ")[1]}</div></div>
                      <div className="flex-1"><div className="text-[13px] font-medium">{t("upcomingCount", { n: list.length })}</div><div className="text-[11px] text-muted-foreground">{t("daysUntil", { n: days })}</div></div>
                      <div className="flex -space-x-1.5">{list.map((h) => <PersonAvatar key={h.id} name={h.name} size="sm" />)}</div>
                    </li>
                  );
                })}
              </ul>
            </Panel>
            <Panel title={t("certs_title")} hint={t("certs_hint")}>
              {certs.length === 0 ? <p className="text-xs text-muted-foreground">{t("certs_empty")}</p> : (
                <ul className="space-y-2">{certs.map((c) => (
                  <li key={c.employee} className="text-[13px]"><div className="flex justify-between gap-2"><span className="font-medium">{c.employee}</span><span className="text-[11px] text-muted-foreground">{c.site}</span></div>
                    <div className="text-xs text-muted-foreground">{tv(c.course)} · <span className={cn(daysUntil(c.expires) <= 14 && "text-warning font-medium")}>{t("certs_expires", { date: fmt(c.expires, "short") })}</span></div></li>
                ))}</ul>
              )}
            </Panel>
            <Panel title={t("activity_title")} actions={<Link href="/audit" className="text-xs text-primary hover:underline" data-testid="link-view-audit">{t("viewAll")}</Link>}>
              {activity.length === 0 ? <EmptyState compact icon={Activity} title={t("activity_empty")} /> : (
                <ul className="space-y-2.5">{activity.map((e) => (
                  <li key={e.id} className="text-[12px] leading-snug"><span className="font-medium">{e.person}</span> <span className="text-muted-foreground">· {t(`action_${e.action}`)} ·</span> {af.record(e)}
                    <div className="text-[10.5px] text-muted-foreground tabular">{e.ts.startsWith(TODAY) ? fmt(e.ts, "time") : fmt(e.ts, "datetime")}</div></li>
                ))}</ul>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
