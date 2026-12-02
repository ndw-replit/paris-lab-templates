import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, CalendarClock, CheckCircle2, Circle, FileCheck2, AlarmClock, Wallet, UserPlus, FileSignature, CalendarX2, History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { TODAY } from "@/data/seed";
import { addDays, diffDays } from "@/lib/dates";
import { isOverdueTask, latestVersion, meetingBriefStatus, personName, readiness } from "@/lib/domain";
import { formatChange } from "@/lib/audit-format";
import { BriefStatusBadge, EmptyState, GuardedButton, Panel, PersonAvatar, ReadinessBadge, usePerm } from "@/components/shared";
import { AssignPreparerDialog } from "@/components/meeting-dialogs";
import type { Meeting } from "@/data/types";
import { cn } from "@/lib/utils";

type Range = "7" | "14" | "30" | "all";

export default function Overview() {
  const { ws, me } = useWorkspace();
  const i18n = useI18n();
  const { t, tx, fmtMoney, fmtDate, fmtDateTime } = i18n;
  const perm = usePerm();
  const [, navigate] = useLocation();
  const [acc, setAcc] = useState<string>("all");
  const [range, setRange] = useState<Range>("all");
  const [assignFor, setAssignFor] = useState<Meeting | null>(null);

  const accName = (id: string) => ws.accounts.find((a) => a.id === id)?.name ?? "";
  const inAcc = (id: string) => acc === "all" || acc === id;
  const inRange = (d: string) => range === "all" || (d >= TODAY && d <= addDays(TODAY, Number(range)));

  const deals = ws.deals.filter((d) => inAcc(d.accountId));
  const pipeline = deals.reduce((s, d) => s + d.amountEur, 0);
  const upcoming = useMemo(
    () => ws.meetings.filter((m) => m.date >= TODAY && inAcc(m.accountId) && inRange(m.date)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ws.meetings, acc, range],
  );
  const next = upcoming[0];
  const approved = ws.briefs.filter((b) => inAcc(b.accountId) && b.versions.some((v) => v.status === "approved")).length;
  const awaiting = ws.briefs.filter((b) => inAcc(b.accountId) && latestVersion(b)?.status === "submitted").length;
  const overdue = ws.prepTasks.filter((tk) => {
    const m = ws.meetings.find((x) => x.id === tk.meetingId);
    return isOverdueTask(tk) && m && inAcc(m.accountId);
  });

  const [selMeetingId, setSelMeetingId] = useState<string>("");
  const selMeeting = upcoming.find((m) => m.id === selMeetingId) ?? next;
  const rd = selMeeting ? readiness(ws, selMeeting) : null;

  const chartData = ws.accounts
    .map((a) => ({ id: a.id, name: a.name, value: ws.deals.filter((d) => d.accountId === a.id).reduce((s, d) => s + d.amountEur, 0) }))
    .sort((a, b) => b.value - a.value);

  const rma = ws.accounts.find((a) => a.id === "acc-rma")!;
  const rmaDeal = ws.deals.find((d) => d.accountId === rma.id)!;
  const rmaNext = ws.meetings.filter((m) => m.accountId === rma.id && m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
  const rmaRd = rmaNext ? readiness(ws, rmaNext) : null;
  const assignPerm = perm("meeting.assignPreparer");

  const recent = [...ws.audit].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  const rel = (d: string) => {
    const n = diffDays(d, TODAY);
    if (n === 0) return t("overview.todayLabel");
    if (n === 1) return t("overview.tomorrow");
    if (n > 1) return t("overview.daysAway", { count: n });
    return t("overview.daysAgo", { count: -n });
  };

  return (
    <div>
      <div className="rise mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-caps mb-1">{fmtDate(TODAY, "full")}</div>
          <h1 className="text-[22px] font-semibold tracking-[-0.015em]" data-testid="text-greeting">
            {t("overview.greeting", { name: me.firstName })}
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{t("overview.subtitle", { date: fmtDate(TODAY, "long") })}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <div className="label-caps">{t("overview.filter.account")}</div>
            <Select value={acc} onValueChange={setAcc}>
              <SelectTrigger className="h-8 w-[210px] bg-card text-[12.5px]" data-testid="select-overview-account">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("overview.allAccounts")}</SelectItem>
                {ws.accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <div className="label-caps">{t("overview.filter.range")}</div>
            <Select value={range} onValueChange={(v) => setRange(v as Range)}>
              <SelectTrigger className="h-8 w-[160px] bg-card text-[12.5px]" data-testid="select-overview-range">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(["7", "14", "30", "all"] as Range[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {tx(`overview.range.${r}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* KPI band */}
      <div className="stagger mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi icon={Wallet} label={t("overview.kpi.pipeline")} value={fmtMoney(pipeline)} hint={t("overview.kpi.pipelineHint", { count: deals.length })} testId="kpi-pipeline" accent />
        <Kpi
          icon={CalendarClock}
          label={t("overview.kpi.nextMeeting")}
          value={next ? accName(next.accountId) : t("overview.kpi.nextMeetingNone")}
          valueClass={next ? "text-[17px]" : "text-[15px] text-muted-foreground"}
          hint={next ? `${fmtDate(next.date, "weekday")} ${fmtDate(next.date, "short").slice(-4)} · ${next.title}` : ""}
          testId="kpi-next-meeting"
          onClick={next ? () => navigate(`/meetings?meeting=${next.id}`) : undefined}
        />
        <Kpi icon={FileCheck2} label={t("overview.kpi.approved")} value={String(approved)} hint={t("overview.kpi.approvedHint", { count: awaiting })} testId="kpi-approved" onClick={() => navigate("/briefs")} />
        <Kpi
          icon={AlarmClock}
          label={t("overview.kpi.overdue")}
          value={String(overdue.length)}
          hint={overdue.length ? overdue.map((o) => o.title).join(", ") : t("overview.kpi.overdueNone")}
          testId="kpi-overdue"
          warn={overdue.length > 0}
          onClick={() => navigate("/meetings")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        {/* RMA spotlight */}
        <section className="rise relative overflow-hidden rounded-lg bg-primary text-primary-foreground shadow-[0_20px_40px_-28px_hsl(var(--primary))]" data-testid="card-rma-spotlight">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-accent/25" />
          <div className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 rounded-full border border-accent/15" />
          <div className="relative grid gap-5 p-5 md:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent">
                <span className="h-px w-6 bg-accent" /> {t("overview.spotlight")}
              </div>
              <Link href={`/accounts/${rma.id}`} className="mt-2 inline-flex items-center gap-1.5 text-[20px] font-semibold tracking-tight hover:underline" data-testid="link-rma-account">
                {rma.name} <ArrowUpRight className="h-4 w-4 opacity-60" />
              </Link>
              <div className="mt-0.5 text-[12.5px] text-primary-foreground/70">
                {rmaDeal.name} · {tx(`stage.${rmaDeal.stage}`)} · {personName(ws, rmaDeal.ownerId)}
              </div>
              <div className="mt-4 text-[30px] font-semibold leading-none tracking-tight tnum">{fmtMoney(rmaDeal.amountEur)}</div>
              <div className="mt-1 text-[11.5px] text-primary-foreground/60">{t("overview.spotlight.atRisk", { amount: fmtMoney(rmaDeal.amountEur) })}</div>
            </div>
            <div className="min-w-[250px] rounded-md border border-primary-foreground/15 bg-primary-foreground/[0.06] p-3.5">
              {rmaNext && rmaRd ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-semibold">{rmaNext.title}</div>
                      <div className="text-[11.5px] text-primary-foreground/70 tnum">
                        {fmtDate(rmaNext.date, "full")} · {rmaNext.time}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 text-[12px]">
                    <div className="flex justify-between gap-3">
                      <span className="text-primary-foreground/60">{t("common.preparer")}</span>
                      <span className="font-medium" data-testid="text-rma-preparer">
                        {rmaNext.preparerId ? personName(ws, rmaNext.preparerId) : t("common.unassigned")}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-primary-foreground/60">{t("common.briefDue")}</span>
                      <span className="font-medium tnum">{fmtDate(rmaNext.briefDueDate, "weekday")}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-primary-foreground/60">{t("common.status")}</span>
                      <span className="font-medium">{tx(`status.${meetingBriefStatus(ws, rmaNext.id)}`)}</span>
                    </div>
                  </div>
                  <div className="mt-3 h-1 overflow-hidden rounded-full bg-primary-foreground/15">
                    <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${rmaRd.pct}%` }} />
                  </div>
                  <div className="mt-1 text-[10.5px] text-primary-foreground/60">{t("readiness.score", { done: rmaRd.done, total: rmaRd.checks.length })}</div>
                  <div className="mt-3 flex gap-2">
                    <GuardedButton
                      perm={assignPerm}
                      size="sm"
                      variant="outline"
                      className="h-8 flex-1 border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                      onClick={() => setAssignFor(rmaNext)}
                      data-testid="button-rma-assign-preparer"
                    >
                      <UserPlus /> {t("overview.spotlight.assign")}
                    </GuardedButton>
                    <button
                      type="button"
                      onClick={() => navigate(`/briefs?meeting=${rmaNext.id}`)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-3 text-[12px] font-semibold text-accent-foreground transition-transform hover:-translate-y-px"
                      data-testid="button-rma-open-brief"
                    >
                      <FileSignature className="h-3.5 w-3.5" /> {t("overview.spotlight.openBrief")}
                    </button>
                  </div>
                  <div className="mt-2 text-[10.5px] text-primary-foreground/55">{t("overview.spotlight.due", { date: fmtDate(rmaNext.briefDueDate, "dayMonth") })}</div>
                </>
              ) : (
                <div className="py-6 text-center text-[12.5px] text-primary-foreground/70">{t("overview.spotlight.noMeeting")}</div>
              )}
            </div>
          </div>
        </section>

        {/* Readiness */}
        <Panel
          className="rise"
          title={t("readiness.title")}
          actions={
            upcoming.length > 0 && (
              <Select value={selMeeting?.id ?? ""} onValueChange={setSelMeetingId}>
                <SelectTrigger className="h-7 w-[220px] text-[12px]" data-testid="select-readiness-meeting">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {upcoming.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {accName(m.accountId)} · {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          }
          bodyClass="p-4"
        >
          {selMeeting && rd ? (
            <div>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-[13px] font-semibold">{accName(selMeeting.accountId)}</div>
                  <div className="text-[11.5px] text-muted-foreground tnum">
                    {selMeeting.title} · {fmtDate(selMeeting.date, "weekday")} · {rel(selMeeting.date)}
                  </div>
                </div>
                <ReadinessBadge level={rd.level} />
              </div>
              <div className="mt-3 flex gap-1" data-testid="bar-readiness">
                {rd.checks.map((c, i) => (
                  <div key={c.key} className="h-2 flex-1 overflow-hidden rounded-sm bg-muted">
                    <div className={cn("h-full origin-left transition-transform duration-700", c.ok ? "bg-primary" : "bg-transparent")} style={{ transform: c.ok ? "scaleX(1)" : "scaleX(0)", transitionDelay: `${i * 70}ms` }} />
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tnum">
                <span>{t("readiness.score", { done: rd.done, total: rd.checks.length })}</span>
                <span className="font-semibold text-foreground">{rd.pct}%</span>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {rd.checks.map((c) => (
                  <li key={c.key} className={cn("flex items-center gap-1.5 text-[12px]", c.ok ? "text-foreground" : "text-muted-foreground")}>
                    {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(152_45%_32%)]" /> : <Circle className="h-3.5 w-3.5 text-border" />}
                    {tx(`readiness.check.${c.key}`)}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState icon={CalendarX2} title={t("overview.upcomingEmpty")} compact />
          )}
        </Panel>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel className="rise" title={t("overview.chart.title")} subtitle={t("overview.chart.subtitle")} bodyClass="px-2 pb-3 pt-3">
          <div className="h-[230px]" data-testid="chart-pipeline">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={10}>
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="2 4" />
                <XAxis type="number" tickFormatter={(v: number) => new Intl.NumberFormat(i18n.locale, { style: "currency", currency: "EUR", notation: "compact" }).format(v)} tick={{ fontSize: 10.5, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 11.5, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                <RTooltip
                  cursor={{ fill: "hsl(var(--muted))" }}
                  contentStyle={{ borderRadius: 6, border: "1px solid hsl(var(--border))", fontSize: 12, background: "hsl(var(--card))" }}
                  formatter={(v: number) => [fmtMoney(v), t("accounts.col.amount")]}
                />
                <Bar dataKey="value" radius={[0, 3, 3, 0]} animationDuration={900}>
                  {chartData.map((d) => (
                    <Cell key={d.id} fill={acc === "all" || acc === d.id ? (d.id === "acc-rma" ? "hsl(var(--primary))" : "hsl(var(--chart-3))") : "hsl(var(--muted))"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="rise" title={t("overview.upcoming")} actions={<Link href="/meetings" className="text-[11.5px] font-medium text-primary hover:underline">{t("nav.meetings")}</Link>}>
          {upcoming.length === 0 ? (
            <EmptyState icon={CalendarX2} title={t("overview.upcomingEmpty")} compact />
          ) : (
            <ul className="stagger divide-y divide-border/70">
              {upcoming.map((m) => {
                const st = meetingBriefStatus(ws, m.id);
                return (
                  <li key={m.id}>
                    <Link href={`/briefs?meeting=${m.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40" data-testid={`row-upcoming-${m.id}`}>
                      <div className="w-11 shrink-0 rounded border border-border bg-background py-1 text-center leading-none">
                        <div className="text-[9.5px] uppercase text-muted-foreground">{fmtDate(m.date, "dayMonth").replace(/[\d\s.]/g, "").slice(0, 4)}</div>
                        <div className="mt-0.5 text-[15px] font-semibold tnum">{m.date.slice(8)}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-medium">{accName(m.accountId)}</div>
                        <div className="truncate text-[11.5px] text-muted-foreground">
                          {m.title} · {rel(m.date)}
                        </div>
                      </div>
                      <BriefStatusBadge status={st} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="rise mt-4" title={t("overview.recent")} actions={<Link href="/audit" className="text-[11.5px] font-medium text-primary hover:underline">{t("nav.audit")}</Link>}>
        {recent.length === 0 ? (
          <EmptyState icon={History} title={t("overview.recentEmpty")} compact />
        ) : (
          <ul className="stagger divide-y divide-border/70">
            {recent.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-2 text-[12.5px]">
                <PersonAvatar name={personName(ws, a.personId)} size={22} />
                <span className="w-[130px] shrink-0 truncate font-medium">{personName(ws, a.personId)}</span>
                <span className="w-[120px] shrink-0 text-muted-foreground">{tx(`audit.action.${a.action}`)}</span>
                <span className="min-w-0 flex-1 truncate">
                  {a.recordLabel}
                  {a.changes[0] && <span className="ml-2 text-muted-foreground">{formatChange(a.changes[0], ws, i18n)}</span>}
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground tnum">{fmtDateTime(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <AssignPreparerDialog meeting={assignFor} onOpenChange={(o) => !o && setAssignFor(null)} />
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  testId,
  accent,
  warn,
  valueClass,
  onClick,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
  testId: string;
  accent?: boolean;
  warn?: boolean;
  valueClass?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      data-testid={testId}
      className={cn(
        "group relative overflow-hidden rounded-lg border border-card-border bg-card p-3.5 text-left transition-all disabled:cursor-default",
        onClick && "hover:-translate-y-px hover:border-primary/25 hover:shadow-[0_10px_24px_-18px_hsl(var(--primary)/0.5)]",
      )}
    >
      {accent && <span className="absolute inset-x-0 top-0 h-[2px] bg-accent" />}
      {warn && <span className="absolute inset-x-0 top-0 h-[2px] bg-destructive/70" />}
      <div className="flex items-center justify-between">
        <span className="label-caps">{label}</span>
        <Icon className={cn("h-4 w-4", warn ? "text-destructive" : "text-muted-foreground/70")} strokeWidth={1.75} />
      </div>
      <div className={cn("mt-2 truncate text-[22px] font-semibold leading-tight tracking-tight tnum", valueClass)} data-testid={`${testId}-value`}>
        {value}
      </div>
      <div className="mt-1 truncate text-[11.5px] text-muted-foreground">{hint}</div>
    </button>
  );
}
