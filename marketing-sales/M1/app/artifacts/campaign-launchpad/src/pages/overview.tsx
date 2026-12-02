import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { EmptyState, IntentTag, LeadId, OutcomeBadge, PageHeader, Panel } from "@/components/common";
import { OwnerSelect, useScoreReason } from "@/components/lead-controls";
import { REGIONS } from "@/components/new-lead-form";
import { useI18n } from "@/i18n";
import { useStore } from "@/store";
import { INTENTS, rankLeads } from "@/lib/scoring";
import { daysUntil } from "@/lib/clock";
import type { Intent, Region } from "@/store/types";
import { cn } from "@/lib/utils";
import { ArrowRight, CalendarClock, Coins, FilterX, Inbox, PhoneIncoming, Target, Users } from "lucide-react";

type Seg = { type: "intent"; value: Intent } | { type: "region"; value: Region } | null;

function Kpi({ label, value, sub, icon: Icon, children, testId, delay }: { label: string; value: string; sub?: string; icon: typeof Users; children?: React.ReactNode; testId: string; delay: number }) {
  return (
    <div className="rise group relative overflow-hidden rounded-lg border bg-card p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_hsl(var(--primary)/.3)]" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-muted-foreground/60 transition-colors group-hover:text-primary" strokeWidth={1.6} />
      </div>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight tnum" data-testid={testId}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-muted-foreground">{sub}</p>}
      {children}
    </div>
  );
}

export default function Overview() {
  const { state } = useStore();
  const { t, num, eurK, eur, date } = useI18n();
  const reason = useScoreReason();
  const [campaignId, setCampaignId] = useState(state.campaigns[0].id);
  const [seg, setSeg] = useState<Seg>(null);
  const campaign = state.campaigns.find((c) => c.id === campaignId)!;
  const leads = useMemo(() => state.leads.filter((l) => l.campaignId === campaignId), [state.leads, campaignId]);
  const ranked = useMemo(() => rankLeads(leads), [leads]);
  const callReqs = leads.filter((l) => l.intent === "requested_call").length;
  const meetings = leads.filter((l) => l.outcome === "meeting_booked").length;
  const days = daysUntil(campaign.goalDate);
  const costPerMeeting = campaign.budget / campaign.goalMeetings;

  const intentData = INTENTS.map((i) => ({ key: i, label: t(`intent.${i}`), count: leads.filter((l) => l.intent === i).length }));
  const regionData = REGIONS.map((r) => ({ key: r, label: r, count: leads.filter((l) => l.region === r).length }));
  const queue = ranked.filter((r) => !seg || (seg.type === "intent" ? r.lead.intent === seg.value : r.lead.region === seg.value));
  const segLabel = seg ? (seg.type === "intent" ? t(`intent.${seg.value}`) : seg.value) : null;

  const chartTip = {
    cursor: { fill: "hsl(var(--muted))" },
    contentStyle: { background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 6, fontSize: 12 },
    formatter: (v: number) => [num(v, 0), t("overview.leads")] as [string, string],
  };

  // Recharts only reads axes that are direct children of the chart, so each chart
  // declares its own axes and shares this clickable bar series.
  const renderBar = (type: "intent" | "region", data: { key: string; label: string; count: number }[]) => (
    <Bar
      dataKey="count"
      radius={type === "intent" ? [0, 4, 4, 0] : [4, 4, 0, 0]}
      barSize={type === "intent" ? 20 : 36}
      className="cursor-pointer"
      isAnimationActive={false}
      onClick={(d: { key?: string }) => {
        const key = d.key as string;
        setSeg((cur) => (cur && cur.value === key ? null : type === "intent" ? { type, value: key as Intent } : { type, value: key as Region }));
      }}
    >
      {data.map((d) => {
        const active = seg?.value === d.key;
        const fill = active ? "hsl(var(--accent))" : seg && seg.type === type ? "hsl(var(--primary) / .35)" : d.key === "requested_call" ? "hsl(var(--primary))" : "hsl(var(--primary) / .78)";
        return <Cell key={d.key} fill={fill} data-testid={`bar-${type}-${d.key}`} />;
      })}
    </Bar>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t("overview.eyebrow")}
        title={campaign.name}
        description={campaign.status === "active" ? t("overview.descActive", { date: date(campaign.goalDate) }) : t("overview.descPlanned", { date: date(campaign.startDate) })}
        actions={
          <Select value={campaignId} onValueChange={(v) => { setCampaignId(v); setSeg(null); }}>
            <SelectTrigger className="h-9 w-[280px] bg-card" data-testid="select-campaign"><SelectValue /></SelectTrigger>
            <SelectContent>
              {state.campaigns.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span className="flex items-center gap-2">{c.name} <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{t(`campaignStatus.${c.status}`)}</span></span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={t("kpi.leads")} value={num(leads.length, 0)} sub={leads.length ? t("kpi.leadsSub") : t("kpi.noLeadsYet")} icon={Users} testId="kpi-leads" delay={0} />
        <Kpi label={t("kpi.callRequests")} value={num(callReqs, 0)} sub={leads.length ? t("kpi.callRequestsSub", { pct: num((callReqs / leads.length) * 100) }) : t("kpi.noLeadsYet")} icon={PhoneIncoming} testId="kpi-call-requests" delay={60} />
        <Kpi label={t("kpi.meetings")} value={`${num(meetings, 0)} / ${num(campaign.goalMeetings, 0)}`} icon={Target} testId="kpi-meetings" delay={120}>
          <Progress value={(meetings / campaign.goalMeetings) * 100} className="mt-3 h-1.5 bg-muted [&>div]:bg-accent" />
          <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="h-3 w-3" />{campaign.status === "active" ? t("kpi.daysLeft", { n: days, date: date(campaign.goalDate) }) : t("kpi.notStarted")}</p>
        </Kpi>
        <Kpi label={t("kpi.budget")} value={eurK(campaign.budget)} sub={t("kpi.costPerMeeting", { v: eur(costPerMeeting) })} icon={Coins} testId="kpi-budget" delay={180} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {([
          ["intent", intentData, t("overview.byIntent"), "chart-intent"],
          ["region", regionData, t("overview.byRegion"), "chart-region"],
        ] as const).map(([type, data, title, tid]) => (
          <Panel key={type} title={title} subtitle={t("overview.clickToFilter")} className="rise" bodyClassName="px-2 pb-2 pt-3">
            {leads.length ? (
              <div className="h-[190px]" data-testid={tid}>
                <ResponsiveContainer width="100%" height="100%">
                  {type === "intent" ? (
                    <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="hsl(var(--border))" horizontal={false} vertical />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="label" width={170} tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                      <RTooltip {...chartTip} />
                      {renderBar(type, data)}
                    </BarChart>
                  ) : (
                    <BarChart data={data} layout="horizontal" margin={{ left: 8, right: 24, top: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="hsl(var(--border))" horizontal vertical={false} />
                      <XAxis type="category" dataKey="label" tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }} axisLine={false} tickLine={false} />
                      <YAxis type="number" allowDecimals={false} width={28} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                      <RTooltip {...chartTip} />
                      {renderBar(type, data)}
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState icon={Inbox} title={t("overview.noLeadsTitle")} body={t("overview.noLeadsBody", { date: date(campaign.startDate) })} />
            )}
          </Panel>
        ))}
      </div>

      <Panel
        className="rise mt-4"
        title={
          <span className="flex items-center gap-2">
            {t("overview.queueTitle")}
            {segLabel && (
              <button onClick={() => setSeg(null)} className="inline-flex items-center gap-1 rounded-full bg-accent/30 px-2 py-0.5 text-[11px] font-medium hover:bg-accent/50" data-testid="button-clear-segment">
                {segLabel} <FilterX className="h-3 w-3" />
              </button>
            )}
          </span>
        }
        subtitle={t("overview.queueSub", { n: queue.length })}
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/call-queue" data-testid="link-call-queue">{t("overview.openCallQueue")} <ArrowRight /></Link>
          </Button>
        }
      >
        {queue.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="table-overview-queue">
              <thead>
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2 font-medium">#</th>
                  <th className="px-2 py-2 font-medium">{t("leads.col.organisation")}</th>
                  <th className="px-2 py-2 font-medium">{t("leads.col.lastAction")}</th>
                  <th className="px-2 py-2 text-right font-medium">{t("leads.col.score")}</th>
                  <th className="hidden px-2 py-2 font-medium xl:table-cell">{t("leads.col.reason")}</th>
                  <th className="px-2 py-2 font-medium">{t("leads.col.outcome")}</th>
                  <th className="px-4 py-2 font-medium">{t("leads.col.owner")}</th>
                </tr>
              </thead>
              <tbody>
                {queue.slice(0, 10).map((r, i) => (
                  <tr key={r.lead.id} className={cn("rise border-b last:border-0 transition-colors hover:bg-secondary/40", r.rank <= 5 && "bg-accent/[0.06]")} style={{ animationDelay: `${i * 30}ms` }} data-testid={`queue-row-${r.lead.id}`}>
                    <td className="px-4 py-2 tnum text-xs text-muted-foreground">{r.rank}</td>
                    <td className="px-2 py-2"><div className="flex items-center gap-2"><LeadId id={r.lead.id} /><span className="font-medium">{r.lead.organisation}</span></div></td>
                    <td className="px-2 py-2"><IntentTag intent={r.lead.intent} /></td>
                    <td className="px-2 py-2 text-right font-semibold tnum">{num(r.total)}</td>
                    <td className="hidden px-2 py-2 text-xs text-muted-foreground xl:table-cell">{reason(r.lead)}</td>
                    <td className="px-2 py-2"><OutcomeBadge outcome={r.lead.outcome} /></td>
                    <td className="px-4 py-1.5"><OwnerSelect lead={r.lead} compact /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {queue.length > 10 && <p className="border-t px-4 py-2 text-xs text-muted-foreground">{t("overview.moreInQueue", { n: queue.length - 10 })}</p>}
          </div>
        ) : (
          <EmptyState icon={Inbox} title={leads.length ? t("overview.segmentEmpty") : t("overview.noLeadsTitle")} body={leads.length ? undefined : t("overview.noLeadsBody", { date: date(campaign.startDate) })} />
        )}
      </Panel>
    </div>
  );
}
