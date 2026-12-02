import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { CalendarClock, ChevronRight, Inbox, Play } from "lucide-react";
import { ActionButton, Avatar, EmptyState, PageHeader, Panel, RuleChip } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import * as seed from "@/data/seed";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/translations";
import { fmtDateTime, fmtMoney, fmtTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import { RULE_IDS } from "@/lib/rules";
import type { ReviewStatus } from "@/lib/types";
import { lineById, userById, useWorkspace } from "@/store/workspace";

const STATUSES: ReviewStatus[] = ["not_started", "draft", "submitted", "approved", "rejected"];
const STATUS_COLOR: Record<ReviewStatus, string> = { not_started: "hsl(38 18% 80%)", draft: "hsl(43 74% 62%)", submitted: "hsl(215 50% 45%)", approved: "hsl(160 45% 35%)", rejected: "hsl(4 60% 50%)" };

export function moneyTotals(reviews: ReturnType<typeof useWorkspace>["periodReviews"]) {
  const gross = reviews.reduce((s, r) => s + (lineById(r.lineId)?.amount_eur ?? 0), 0);
  const corr = reviews.filter((r) => r.disposition === "propose_correction");
  const proposed = corr.filter((r) => r.status !== "approved" && r.status !== "rejected").reduce((s, r) => s + (r.proposedRecoverableEur ?? 0), 0);
  const confirmed = corr.filter((r) => r.status === "approved").reduce((s, r) => s + (r.proposedRecoverableEur ?? 0), 0);
  return { gross, proposed, confirmed };
}

export default function Overview() {
  const ws = useWorkspace();
  const t = useT();
  const lang = ws.data.language;
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  const period = seed.periods.find((p) => p.id === ws.data.periodId)!;
  const runs = ws.data.checkRuns.filter((r) => r.period === ws.data.periodId);
  const latest = runs[0];
  const exceptions = ws.evaluations.filter((e) => e.failedRuleIds.length > 0);
  const reviews = ws.periodReviews;
  const decided = reviews.filter((r) => r.status === "approved" || r.status === "rejected").length;
  const byRule = RULE_IDS.map((id) => ({ id, n: ws.evaluations.filter((e) => e.failedRuleIds.includes(id)).length }));
  const maxN = Math.max(1, ...byRule.map((b) => b.n));
  const totals = moneyTotals(reviews);
  const payroll = ws.lines.filter((l) => l.type === "payroll").length;
  const runCheck = can(ws.user, "run_checks");

  const run = () => {
    setProgress(0);
    const start = Date.now();
    timer.current = window.setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / 1500) * 100);
      setProgress(p);
      if (p >= 100) {
        window.clearInterval(timer.current!);
        timer.current = null;
        const r = ws.runChecks();
        setProgress(null);
        toast({ title: t("toast.checks"), description: t("toast.checksBody", { lines: r.linesEvaluated, evals: r.evaluations, exceptions: r.exceptions }) });
      }
    }, 60);
  };

  return (
    <div>
      <PageHeader title={t("overview.title")} subtitle={t("overview.subtitle")}>
        <Select value={ws.data.periodId} onValueChange={ws.setPeriod}>
          <SelectTrigger className="h-9 w-auto min-w-[240px] gap-2 whitespace-nowrap bg-card" data-testid="select-period"><CalendarClock className="h-4 w-4 text-muted-foreground" /><SelectValue /></SelectTrigger>
          <SelectContent>
            {seed.periods.map((p) => <SelectItem key={p.id} value={p.id}>{t(`period.${p.id}`)} · {t(`periodStatus.${p.status}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <ActionButton check={runCheck} data-testid="button-run-checks" disabled={progress !== null || ws.lines.length === 0} onClick={run}><Play />{t("overview.runChecks")}</ActionButton>
      </PageHeader>

      {progress !== null && (
        <div className="rise mb-4 rounded-lg border border-accent/60 bg-accent/10 px-4 py-3" data-testid="run-progress">
          <div className="mb-2 flex justify-between text-[12.5px]"><span className="font-medium text-primary">{t("overview.running", { n: ws.lines.length })}</span><span className="num text-muted-foreground">{Math.round((progress / 100) * ws.lines.length * 6)} / {ws.lines.length * 6}</span></div>
          <Progress value={progress} className="h-1.5" />
        </div>
      )}

      {period.lineCount === 0 || ws.lines.length === 0 ? (
        <Panel><EmptyState icon={Inbox} title={t("overview.emptyTitle")} body={t("overview.emptyBody")}><Button variant="outline" onClick={() => ws.setPeriod("2026-10")} data-testid="button-goto-october">{t("overview.viewOctober")}</Button></EmptyState></Panel>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi i={0} label={t("overview.kpiLines")} value={String(ws.lines.length)} sub={t("overview.linesSub", { p: payroll, e: ws.lines.length - payroll })} testid="kpi-lines" />
            <Kpi i={1} label={t("overview.kpiRules")} value={String(RULE_IDS.length)} sub={t("overview.rulesSub", { n: ws.lines.length * RULE_IDS.length })} testid="kpi-rules" />
            <Kpi i={2} label={t("overview.kpiExceptions")} value={String(exceptions.length)} sub={t("overview.exceptionsSub", { pct: ((exceptions.length / ws.lines.length) * 100).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 1 }) })} accent testid="kpi-exceptions" />
            <div className="rise rounded-lg border border-card-border bg-card px-4 py-3" style={{ animationDelay: "180ms" }} data-testid="kpi-progress">
              <div className="eyebrow">{t("overview.kpiProgress")}</div>
              <div className="mt-1 flex items-baseline gap-1.5"><span className="num text-[26px] font-semibold text-primary">{decided}</span><span className="text-[13px] text-muted-foreground">/ {reviews.length} {t("overview.decided")}</span></div>
              <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-muted">
                {STATUSES.map((s) => { const n = reviews.filter((r) => r.status === s).length; return n ? <div key={s} className="grow h-full" style={{ width: `${(n / reviews.length) * 100}%`, background: STATUS_COLOR[s] }} /> : null; })}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                {STATUSES.map((s) => <span key={s} className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />{t(`status.${s}`)} <b className="num font-semibold text-foreground">{reviews.filter((r) => r.status === s).length}</b></span>)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
            <Panel title={t("overview.byRule")} sub={t("overview.byRuleSub")} style={{ animationDelay: "220ms" }}>
              <ul className="px-2 py-2">
                {byRule.map((b, i) => (
                  <li key={b.id}>
                    <button data-testid={`bar-rule-${b.id}`} onClick={() => navigate(`/lines?rule=${b.id}`)} className="group grid w-full grid-cols-[minmax(0,230px)_1fr_42px_14px] items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/10">
                      <span className="flex min-w-0 items-center gap-2"><RuleChip id={b.id} /><span className="truncate text-[13px]">{t(`rules.${b.id}.name`)}</span></span>
                      <span className="relative h-5 overflow-hidden rounded bg-muted/70">
                        <span className="grow absolute inset-y-0 left-0 rounded bg-primary transition-colors group-hover:bg-[hsl(var(--primary)/0.85)]" style={{ width: b.n ? `${Math.max(6, (b.n / maxN) * 100)}%` : "0%", animationDelay: `${300 + i * 60}ms` }} />
                        {b.n > 0 && <span className="absolute inset-y-0 left-0 w-1 bg-accent" />}
                      </span>
                      <span className="num text-right text-[14px] font-semibold text-primary">{b.n}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>

            <div className="space-y-4">
              <Panel title={t("overview.latestRun")} style={{ animationDelay: "260ms" }} right={latest && <span className="font-mono text-[11px] text-muted-foreground">{latest.id}</span>}>
                {latest ? (
                  <div className="space-y-3 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar initials={userById(latest.ranBy)?.initials ?? "?"} className="h-8 w-8" />
                      <div className="text-[13px]"><div className="font-medium" data-testid="text-latest-run">{fmtDateTime(latest.ranAt, lang)}</div><div className="text-[11.5px] text-muted-foreground">{t("overview.ranBy")} {userById(latest.ranBy)?.name} · {t(`roles.${userById(latest.ranBy)?.role ?? "expense_accountant"}`)}</div></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Cov label={t("common.lines")} a={latest.linesEvaluated} b={ws.lines.length} />
                      <Cov label={t("overview.evaluationsLabel")} a={latest.evaluations} b={ws.lines.length * 6} />
                    </div>
                    <div>
                      <div className="eyebrow mb-1">{t("overview.history")}</div>
                      <ul className="space-y-0.5 text-[12px]">
                        {runs.slice(0, 4).map((r) => <li key={r.id} className="flex justify-between text-muted-foreground"><span>{fmtTime(r.ranAt, lang)}</span><span className="num">{r.linesEvaluated} · {r.exceptions} exc.</span></li>)}
                      </ul>
                    </div>
                  </div>
                ) : <p className="px-4 py-6 text-[13px] text-muted-foreground">{t("overview.noRun")}</p>}
              </Panel>
              <Panel title={t("overview.value")} style={{ animationDelay: "300ms" }}>
                <div className="grid grid-cols-3 divide-x divide-border">
                  <Money label={t("overview.gross")} sub={t("overview.grossSub")} v={fmtMoney(totals.gross, lang, 0)} testid="text-gross" />
                  <Money label={t("overview.proposed")} sub={t("overview.proposedSub")} v={fmtMoney(totals.proposed, lang, 0)} testid="text-proposed" />
                  <Money label={t("overview.confirmed")} sub={t("overview.confirmedSub")} v={fmtMoney(totals.confirmed, lang, 0)} testid="text-confirmed" strong />
                </div>
              </Panel>
            </div>
          </div>

          <Panel title={t("overview.activity")} className="mt-4" style={{ animationDelay: "340ms" }} right={<Button variant="ghost" size="sm" onClick={() => navigate("/audit")}>{t("nav.audit")}<ChevronRight /></Button>}>
            <ul className="divide-y divide-border/70">
              {[...ws.data.auditTrail].reverse().slice(0, 6).map((a) => {
                const u = userById(a.userId);
                return (
                  <li key={a.id} className="row-hover flex items-center gap-3 px-4 py-2 text-[12.5px]">
                    <Avatar initials={u?.initials ?? "?"} />
                    <span className="font-medium">{u?.name}</span>
                    <span className="text-muted-foreground">{t(`audit.actions.${a.action}`)}</span>
                    <span className="font-mono text-[11.5px]">{a.recordId}</span>
                    <span className="ml-auto text-[11.5px] text-muted-foreground">{fmtDateTime(a.at, lang)}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, sub, accent, i, testid }: { label: string; value: string; sub: string; accent?: boolean; i: number; testid: string }) {
  return (
    <div className="rise relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3" style={{ animationDelay: `${i * 60}ms` }} data-testid={testid}>
      {accent && <span className="absolute inset-y-0 left-0 w-1 bg-accent" />}
      <div className="eyebrow">{label}</div>
      <div className="num mt-1 text-[26px] font-semibold leading-tight text-primary">{value}</div>
      <div className="text-[11.5px] text-muted-foreground">{sub}</div>
    </div>
  );
}

function Cov({ label, a, b }: { label: string; a: number; b: number }) {
  return (
    <div className="rounded-md bg-muted/50 px-2.5 py-1.5">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="num text-[14px] font-semibold text-primary">{a}/{b} <span className="text-[11px] font-normal text-muted-foreground">({b ? Math.round((a / b) * 100) : 0}%)</span></div>
    </div>
  );
}

function Money({ label, sub, v, strong, testid }: { label: string; sub: string; v: string; strong?: boolean; testid: string }) {
  return (
    <div className="px-3 py-3">
      <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
      <div className={`num mt-0.5 text-[18px] font-semibold ${strong ? "text-[hsl(160_45%_28%)]" : "text-primary"}`} data-testid={testid}>{v}</div>
      <div className="text-[10.5px] leading-tight text-muted-foreground">{sub}</div>
    </div>
  );
}
