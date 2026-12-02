import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { CalendarX2, CheckCircle2, Flame, Inbox, Layers, type LucideIcon } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { EmptyState, OwnerSelect, PageHeader, Panel, ScopeLabel, StageBadge, StatusBadge, WaitCell } from "@/components/kit";
import { useTicketParam } from "@/components/ticket-drawer";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import { SNAPSHOT_DATE, SOURCE_QUEUE, isE14, isRisk, type ItemStatus } from "@/data/seed";
import { cn } from "@/lib/utils";

function Kpi({ label, value, sub, icon: Icon, tone, delay, testId }: { label: string; value: number; sub: string; icon: LucideIcon; tone: "navy" | "risk" | "accent" | "ok"; delay: number; testId: string }) {
  const toneCls = { navy: "bg-primary/8 text-primary", risk: "bg-[hsl(12_70%_94%)] text-[hsl(12_60%_42%)]", accent: "bg-[hsl(var(--brand-accent-soft))] text-[hsl(38_60%_30%)]", ok: "bg-[hsl(152_35%_92%)] text-[hsl(152_45%_26%)]" }[tone];
  return (
    <Panel className="rise relative overflow-hidden p-4" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between">
        <div className="text-[12px] font-medium text-muted-foreground">{label}</div>
        <div className={cn("flex h-7 w-7 items-center justify-center rounded-md", toneCls)}><Icon className="h-3.5 w-3.5" /></div>
      </div>
      <div data-testid={testId} className="mt-2 text-[32px] font-semibold leading-none tracking-tight tnum">{value}</div>
      <div className="mt-1.5 text-[11.5px] text-muted-foreground">{sub}</div>
      {tone === "risk" && <div className="absolute inset-x-0 bottom-0 h-[3px] bg-[hsl(var(--chart-4))]" />}
      {tone === "accent" && <div className="absolute inset-x-0 bottom-0 h-[3px] bg-accent" />}
    </Panel>
  );
}

export default function Overview() {
  const { t, fmtDate, fmtHours, fmtTime } = useI18n();
  const store = useStore();
  const { open } = useTicketParam();
  const [date, setDate] = useState(SNAPSHOT_DATE);
  const [mode, setMode] = useState<"risk" | "e14">("risk");
  const { tickets, problems } = store.state;
  const risks = useMemo(() => tickets.filter(isRisk).sort((a, b) => b.waitingHours - a.waitingHours || a.id.localeCompare(b.id)), [tickets]);
  const e14 = useMemo(() => tickets.filter(isE14).sort((a, b) => b.waitingHours - a.waitingHours), [tickets]);
  const pr = problems.find((p) => p.id === "PR-E14");
  const approved = tickets.filter((x) => x.reply.status === "approved").length + problems.filter((p) => p.update.status === "approved").length;
  const statusCounts = (["draft", "submitted", "approved", "rejected"] as ItemStatus[]).map((s) => ({ s, n: tickets.filter((x) => x.reply.status === s).length }));
  const chartData = risks.map((r) => ({ id: r.id, h: r.waitingHours, subject: r.subject, customer: r.customer }));
  const list = mode === "risk" ? risks : e14;

  const dateInput = (
    <label className="flex items-center gap-2 text-[12px] text-muted-foreground">
      {t("ov.date")}
      <input data-testid="input-snapshot-date" type="date" value={date} onChange={(e) => setDate(e.target.value || SNAPSHOT_DATE)}
        className="h-8 rounded-md border border-input bg-card px-2 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30" />
    </label>
  );

  if (date !== SNAPSHOT_DATE) {
    return (
      <div>
        <PageHeader title={t("ov.title")} actions={dateInput} />
        <Panel><EmptyState icon={CalendarX2} title={t("ov.noSnapshot")} body={t("ov.noSnapshotBody")}
          action={<Button data-testid="button-back-snapshot" onClick={() => setDate(SNAPSHOT_DATE)}>{t("ov.back")}</Button>} /></Panel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader eyebrow={<span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{fmtDate(`${SNAPSHOT_DATE}T15:30:00+01:00`)} · 15:30</span>}
        title={t("ov.title")} subtitle={t("ov.subtitle")} actions={dateInput} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi testId="kpi-source" label={t("ov.kpiQueue")} value={SOURCE_QUEUE} sub={t("ov.kpiQueueSub")} icon={Inbox} tone="navy" delay={0} />
        <Kpi testId="kpi-risk" label={t("ov.kpiRisk")} value={risks.length} sub={t("ov.kpiRiskSub")} icon={Flame} tone="risk" delay={60} />
        <Kpi testId="kpi-e14" label={t("ov.kpiE14")} value={e14.length} sub={t("ov.kpiE14Sub")} icon={Layers} tone="accent" delay={120} />
        <Kpi testId="kpi-approved" label={t("ov.kpiApproved")} value={approved} sub={t("ov.kpiApprovedSub")} icon={CheckCircle2} tone="ok" delay={180} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.25fr_1fr]">
        <Panel className="rise p-4" style={{ animationDelay: "200ms" }}>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold">{t("ov.chartTitle")}</h2>
            <ScopeLabel>{t("scope.risk")}</ScopeLabel>
          </div>
          <p className="mb-2 text-[11.5px] text-muted-foreground">{t("ov.chartHint")} · {t("ov.longest")}</p>
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 36, left: 4, bottom: 4 }} barCategoryGap={7}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                <XAxis type="number" domain={[0, 8]} ticks={[0, 2, 4, 6, 8]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} unit=" h" />
                <YAxis type="category" dataKey="id" width={64} tick={{ fontSize: 11, fill: "hsl(var(--foreground))", fontFamily: "ui-monospace, monospace" }} axisLine={false} tickLine={false} />
                <ReferenceLine x={4} stroke="hsl(var(--primary))" strokeDasharray="4 3" label={{ value: t("ov.threshold"), position: "top", fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <RTooltip cursor={{ fill: "hsl(var(--primary) / 0.05)" }} content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as (typeof chartData)[number];
                  return <div className="rounded-md border border-border bg-popover px-3 py-2 text-[12px] shadow-md"><div className="font-mono font-semibold text-primary">{d.id}</div><div>{d.subject}</div><div className="text-muted-foreground">{d.customer} · {fmtHours(d.h)}</div></div>;
                }} />
                <Bar dataKey="h" radius={[0, 4, 4, 0]} className="cursor-pointer" onClick={(d: { id?: string }) => d.id && open(d.id)}
                  label={{ position: "right", fontSize: 11, fill: "hsl(var(--foreground))", formatter: (v: number) => fmtHours(v) }}>
                  {chartData.map((d) => <Cell key={d.id} data-testid={`bar-${d.id}`} fill={d.h >= 7.5 ? "hsl(var(--chart-4))" : "hsl(var(--chart-1))"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="rise flex flex-col p-4" style={{ animationDelay: "260ms" }}>
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">{t("ov.progress")}</h2>
            <ScopeLabel>{t("scope.retained")}</ScopeLabel>
          </div>
          <p className="mb-4 text-[11.5px] text-muted-foreground">{t("ov.progressSub")}</p>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted">
            {statusCounts.filter((c) => c.n).map((c) => (
              <div key={c.s} className={cn("h-full transition-all duration-500", { draft: "bg-primary/25", submitted: "bg-accent", approved: "bg-[hsl(152_40%_38%)]", rejected: "bg-destructive" }[c.s])} style={{ width: `${(c.n / 16) * 100}%` }} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {statusCounts.map((c) => (
              <Link key={c.s} href="/tickets" className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/30 hover:bg-muted/50">
                <StatusBadge status={c.s} /><span className="text-[18px] font-semibold tnum">{c.n}</span>
              </Link>
            ))}
          </div>
          {pr && (
            <Link href="/problems/PR-E14" className="mt-auto block rounded-lg bg-primary p-3.5 text-primary-foreground transition-transform hover:-translate-y-0.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-primary-foreground/70"><span className="font-mono">PR-E14</span><span>{t(`stage.${pr.stage}`)}</span></div>
              <div className="mt-1 text-[13.5px] font-semibold">{pr.title}</div>
              <div className="mt-1 text-[11.5px] text-primary-foreground/75">{pr.linkedTicketIds.length} {t("pr.linked").toLowerCase()} · {t("pr.update")}: {t(`status.${pr.update.status}`)} · {t("common.due")} {fmtTime(pr.update.due)}</div>
            </Link>
          )}
        </Panel>
      </div>

      <Panel className="rise mt-4" style={{ animationDelay: "320ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-[14px] font-semibold">{t("ov.attention")}</h2>
            <ScopeLabel>{mode === "risk" ? t("scope.risk") : t("scope.e14")}</ScopeLabel>
          </div>
          <div className="flex rounded-lg bg-muted p-0.5">
            {(["risk", "e14"] as const).map((m) => (
              <button key={m} data-testid={`toggle-${m}`} onClick={() => setMode(m)}
                className={cn("h-7 rounded-md px-3 text-[12px] font-medium transition-all", mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {m === "risk" ? t("ov.modeRisk") : t("ov.modeE14")}
              </button>
            ))}
          </div>
        </div>
        {mode === "e14" && pr && (
          <div className="flex flex-wrap items-center gap-3 border-b border-border bg-[hsl(var(--brand-accent-soft))]/50 px-4 py-2.5">
            <span className="font-mono text-[12px] font-semibold text-primary">PR-E14</span>
            <span className="text-[13px] font-medium">{pr.title}</span>
            <StageBadge stage={pr.stage} />
            <div className="ml-auto flex items-center gap-2 text-[12px] text-muted-foreground">{t("ov.problemOwner")}
              <OwnerSelect testId="select-problem-owner-overview" kind="problem" value={pr.owner} onChange={(v) => store.setProblemOwner(pr.id, v)} />
            </div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <tbody>
              {list.map((x) => (
                <tr key={x.id} data-testid={`row-attention-${x.id}`} onClick={() => open(x.id)} className="cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-muted/50">
                  <td className="w-24 px-4 py-2 font-mono text-[12px] font-semibold text-primary">{x.id}</td>
                  <td className="px-3 py-2"><div className="max-w-[340px] truncate font-medium">{x.subject}</div><div className="text-[11.5px] text-muted-foreground">{x.customer} · {x.site}</div></td>
                  <td className="px-3 py-2"><WaitCell hours={x.waitingHours} /></td>
                  <td className="px-3 py-2"><StatusBadge status={x.reply.status} /></td>
                  <td className="px-3 py-2 text-[11.5px] text-muted-foreground tnum">{t("common.due")} {fmtTime(x.reply.due)}</td>
                  <td className="px-4 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                    <OwnerSelect testId={`select-owner-${x.id}`} kind="ticket" value={x.owner} onChange={(v) => store.setTicketOwner(x.id, v)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
