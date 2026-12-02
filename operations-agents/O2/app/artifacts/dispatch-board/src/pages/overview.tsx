import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CalendarX2, CheckCircle2, Clock, Layers, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AREAS, ASSETS, DATES, type Area } from "@/data/seed";
import { JOB_MINUTES, REASON_ORDER } from "@/lib/checks";
import { formatDate, formatDateTime, minutesToDeadline, parseLocal, toMin } from "@/lib/clock";
import { personById, setDate, useAppState, useApprovedWorld, useEvaluation } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { ConflictBadge, EmptyState, Mono, PageHeader, Panel, ProposalStatusPill, formatRemaining } from "@/components/kit";
import { cn } from "@/lib/utils";

export default function Overview() {
  const t = useT();
  const { lang, date, proposals, integrations } = useAppState();
  const world = useApprovedWorld();
  const ev = useEvaluation(date);
  const [area, setArea] = useState<"all" | Area>("all");
  const [, setLoc] = useLocation();

  const jobs = useMemo(() => world.jobs.filter((j) => j.date === date && (area === "all" || j.area === area)), [world, date, area]);
  const crews = useMemo(() => world.crews.filter((c) => !c.external && (area === "all" || c.area === area)), [world, area]);
  const conflicting = jobs.filter((j) => ev[j.id]?.conflict);
  const clear = jobs.length - conflicting.length;
  const crewsWithJobs = new Set(jobs.map((j) => j.crewId).filter(Boolean)).size;
  const openFixes = proposals.filter((p) => p.status === "draft" || p.status === "submitted");
  const mins = minutesToDeadline();

  const chart = REASON_ORDER.map((r) => ({ reason: r, label: t(`reason.${r}` as TKey), count: conflicting.filter((j) => ev[j.id].reason === r).length }));

  const areaRows = AREAS.filter((a) => area === "all" || a === area).map((a) => {
    const aj = world.jobs.filter((j) => j.date === date && j.area === a);
    return { area: a, jobs: aj.length, crews: world.crews.filter((c) => !c.external && c.area === a).length, conflicts: aj.filter((j) => ev[j.id]?.conflict).length };
  });
  const maxAreaJobs = Math.max(1, ...areaRows.map((r) => r.jobs));

  const crewLoad = crews.map((c) => {
    const cj = world.jobs.filter((j) => j.date === date && j.crewId === c.id);
    const window = toMin(c.availTo) - toMin(c.availFrom);
    return { crew: c, mins: cj.length * JOB_MINUTES, pct: Math.round(((cj.length * JOB_MINUTES) / window) * 1000) / 10, conflicts: cj.filter((j) => ev[j.id]?.conflict).length };
  });

  const kpis = [
    { key: "ov.kpiJobs" as TKey, value: jobs.length, hint: t("ov.kpiJobsHint", { date: formatDate(date, lang) }), icon: Layers, tone: "primary" },
    { key: "ov.kpiCrews" as TKey, value: crews.length, hint: t("ov.kpiCrewsHint", { n: crewsWithJobs }), icon: Users, tone: "primary" },
    { key: "ov.kpiConflicts" as TKey, value: conflicting.length, hint: t("ov.kpiConflictsHint"), icon: AlertTriangle, tone: conflicting.length ? "fail" : "primary" },
    { key: "ov.kpiClear" as TKey, value: clear, hint: t("ov.kpiClearHint", { p: jobs.length ? ((clear / jobs.length) * 100).toFixed(1) : "0" }), icon: CheckCircle2, tone: "pass" },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <PageHeader title={t("ov.title")} subtitle={t("ov.subtitle")} eyebrow={formatDate("2026-11-27", lang)}>
        <ToggleGroup type="single" value={date} onValueChange={(v) => v && setDate(v)} className="rounded-md border border-border bg-card p-0.5">
          {DATES.map((d) => (
            <ToggleGroupItem key={d} value={d} className="h-8 px-2.5 text-[12px] data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid={`toggle-date-${d}`}>
              {formatDate(d, lang)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Select value={area} onValueChange={(v) => setArea(v as "all" | Area)}>
          <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="select-area">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("ov.allAreas")}</SelectItem>
            {AREAS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {/* Deadline strip */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-lg bg-primary text-primary-foreground"
      >
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(ellipse_at_right,hsl(var(--accent)/0.22),transparent_70%)]" />
        <div className="relative flex flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4">
          <div className="flex items-center gap-4">
            <div className="grid size-12 place-items-center rounded-full border-2 border-accent">
              <Clock className="size-5 text-accent" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.16em] text-primary-foreground/60">{mins >= 0 ? t("ov.windowCloses") : t("ov.windowClosed")}</div>
              <div className="font-mono text-[26px] font-semibold leading-none text-accent">{mins >= 0 ? formatRemaining(mins, lang) : "18:00"}</div>
            </div>
          </div>
          <div className="min-w-[220px] flex-1">
            <div className="text-[15px] font-semibold">{t("ov.ctaTitle")}</div>
            <div className="text-[12.5px] text-primary-foreground/70">
              {t("ov.ctaBody", { open: openFixes.length, conf: conflicting.length, date: formatDate(date, lang) })}
            </div>
          </div>
          <Button onClick={() => setLoc("/fixes?status=open")} className="border-accent bg-accent text-accent-foreground hover:bg-accent/90" data-testid="button-review-fixes">
            {t("ov.ctaButton")}
            <ArrowRight />
          </Button>
        </div>
      </motion.div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div
            key={k.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.05 }}
            className={cn("relative overflow-hidden rounded-lg border bg-card px-4 py-3.5", k.tone === "fail" ? "border-fail/35" : "border-card-border")}
            data-testid={`kpi-${k.key.split(".")[1]}`}
          >
            <div className={cn("absolute inset-x-0 top-0 h-[3px]", k.tone === "fail" ? "bg-fail" : k.tone === "pass" ? "bg-pass" : "bg-primary")} />
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-muted-foreground">{t(k.key)}</span>
              <k.icon className={cn("size-4", k.tone === "fail" ? "text-fail" : k.tone === "pass" ? "text-pass" : "text-primary/60")} />
            </div>
            <div className={cn("mt-1 text-[32px] font-semibold leading-none tracking-tight", k.tone === "fail" ? "text-fail" : "text-primary")}>{k.value}</div>
            <div className="mt-1.5 truncate text-[11.5px] text-muted-foreground">{k.hint}</div>
          </motion.div>
        ))}
      </div>

      {jobs.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<CalendarX2 className="size-5" />}
            title={t("ov.emptyDay", { date: formatDate(date, lang) })}
            body={t("ov.emptyDayBody")}
            action={
              <Button variant="outline" size="sm" onClick={() => setDate("2026-11-28")}>
                {formatDate("2026-11-28", lang)}
              </Button>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
          <Panel title={t("ov.chartTitle")} hint={t("ov.chartHint")}>
            <div className="h-[220px] px-2 py-3">
              {conflicting.length === 0 ? (
                <EmptyState icon={<CheckCircle2 className="size-5" />} title={t("ov.chartEmpty")} />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} layout="vertical" margin={{ left: 8, right: 28, top: 4, bottom: 4 }}>
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                    <RTooltip
                      cursor={{ fill: "hsl(var(--accent) / 0.15)" }}
                      contentStyle={{ borderRadius: 6, border: "1px solid hsl(var(--border))", fontSize: 12, background: "hsl(var(--popover))" }}
                    />
                    <Bar
                      dataKey="count"
                      name={t("ov.kpiConflicts")}
                      radius={[0, 4, 4, 0]}
                      barSize={22}
                      cursor="pointer"
                      onClick={(d: { reason?: string }) => d?.reason && setLoc(`/board?reason=${d.reason}${area !== "all" ? `&area=${area}` : ""}`)}
                      label={{ position: "right", fontSize: 12, fill: "hsl(var(--foreground))" }}
                    >
                      {chart.map((c) => (
                        <Cell key={c.reason} fill={c.count ? "hsl(var(--fail))" : "hsl(var(--border))"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>

          <Panel title={t("ov.conflictList")} action={<Link href="/board" className="text-[12px] font-medium text-primary hover:underline">{t("nav.board")}</Link>}>
            {conflicting.length === 0 ? (
              <EmptyState icon={<CheckCircle2 className="size-5" />} title={t("ov.noConflicts")} />
            ) : (
              <ul className="divide-y divide-border/70">
                {conflicting.map((j, i) => (
                  <motion.li key={j.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <Link href={`/board?date=${j.date}&job=${j.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40" data-testid={`link-conflict-${j.id}`}>
                      <Mono className="w-[68px] font-semibold text-primary">{j.id}</Mono>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-medium">{j.site}</div>
                        <div className="text-[11.5px] text-muted-foreground">
                          {j.area} · {t(`skill.${j.skill}` as TKey)} · {j.start} · {j.crewId ?? t("common.unassigned")}
                        </div>
                      </div>
                      <ConflictBadge reason={ev[j.id].reason} />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title={t("ov.areaLoad")}>
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 font-semibold">{t("common.area")}</th>
                <th className="px-2 py-2 font-semibold">{t("fx.jobs")}</th>
                <th className="px-2 py-2 text-right font-semibold">{t("ov.kpiCrews")}</th>
                <th className="px-4 py-2 text-right font-semibold">{t("common.conflict")}</th>
              </tr>
            </thead>
            <tbody>
              {areaRows.map((r) => (
                <tr key={r.area} className="border-t border-border/60">
                  <td className="px-4 py-2 font-medium">{r.area}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(r.jobs / maxAreaJobs) * 100}%` }} />
                      </div>
                      <span className="font-mono text-[11.5px]">{r.jobs}</span>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-right font-mono text-[11.5px]">{r.crews}</td>
                  <td className={cn("px-4 py-2 text-right font-mono text-[11.5px]", r.conflicts ? "font-semibold text-fail" : "text-muted-foreground")}>{r.conflicts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel title={t("ov.crewLoad")} hint={t("ov.crewLoadHint")}>
          <ul className="space-y-2 px-4 py-3">
            {crewLoad.map((c) => (
              <li key={c.crew.id} className="flex items-center gap-3 text-[12px]">
                <Link href={`/resources?crew=${encodeURIComponent(c.crew.id)}`} className="w-[56px] font-medium text-primary hover:underline">
                  {c.crew.name}
                </Link>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.6 }}
                    style={{ width: `${Math.min(100, c.pct)}%`, transformOrigin: "left" }}
                    className={cn("h-full rounded-full", c.conflicts ? "bg-fail" : "bg-primary")}
                  />
                </div>
                <span className="w-[46px] text-right font-mono text-[11px] text-muted-foreground">{c.pct}%</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t("ov.openFixes")} action={<Link href="/fixes?status=open" className="text-[12px] font-medium text-primary hover:underline">{t("nav.fixes")}</Link>}>
          {openFixes.length === 0 ? (
            <EmptyState icon={<CheckCircle2 className="size-5" />} title={t("ov.noOpenFixes")} />
          ) : (
            <ul className="divide-y divide-border/70">
              {openFixes.map((p) => (
                <li key={p.id}>
                  <Link href={`/fixes?fix=${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
                    <Mono className="font-semibold text-primary">{p.id}</Mono>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px]">{p.jobIds.join(", ")}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {personById(p.createdBy).name} · {formatDateTime(p.updatedAt, lang)}
                      </div>
                    </div>
                    <ProposalStatusPill p={p} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("ov.assets")} className="xl:col-span-2">
          <div className="grid gap-px bg-border/60 sm:grid-cols-2 xl:grid-cols-4">
            {ASSETS.filter((a) => area === "all" || a.area === area).map((a) => {
              const overdue = parseLocal(a.nextDue) < parseLocal("2026-11-27");
              const days = Math.round((parseLocal("2026-11-27").getTime() - parseLocal(a.nextDue).getTime()) / 86400000);
              return (
                <Link key={a.id} href={`/resources?asset=${a.id}`} className="bg-card px-4 py-3 hover:bg-muted/30">
                  <div className="flex items-center justify-between">
                    <Mono className="shrink-0 whitespace-nowrap font-semibold text-primary">{a.id}</Mono>
                    <span className={cn("ml-2 rounded px-1.5 py-0.5 text-[10.5px] font-semibold", overdue ? "bg-fail/10 text-fail" : "bg-pass/10 text-pass")}>
                      {overdue ? t("res.serviceOverdue", { n: days }) : t("res.serviceOk")}
                    </span>
                  </div>
                  <div className="mt-1 text-[12.5px] font-medium">{t(`assetType.${a.type}` as TKey)}</div>
                  <div className="text-[11.5px] text-muted-foreground">{a.area}</div>
                </Link>
              );
            })}
          </div>
        </Panel>

        <Panel title={t("ov.integrations")} action={<Link href="/admin" className="text-[12px] font-medium text-primary hover:underline">{t("nav.admin")}</Link>}>
          <ul className="divide-y divide-border/70">
            {integrations.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-2 text-[12.5px]">
                <span className={cn("size-2 rounded-full", i.status === "warning" ? "bg-pending" : "bg-pass")} />
                <span className="flex-1 font-medium">{i.name}</span>
                <span className="font-mono text-[11px] text-muted-foreground">{formatDateTime(i.lastSync, lang)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
