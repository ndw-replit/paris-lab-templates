import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, ChevronRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { TODAY } from "@/data/seed";
import { meetingBriefStatus, personName, type BriefStatusOrNone } from "@/lib/domain";
import { BriefStatusBadge, EmptyState, PageHeader, Panel, PersonAvatar, StageBadge } from "@/components/shared";
import type { StageCode } from "@/data/types";
import { cn } from "@/lib/utils";

type SortKey = "account" | "owner" | "deal" | "amount" | "stage" | "close" | "lastActivity" | "brief";
const STAGE_ORDER: StageCode[] = ["discovery", "qualified", "proposal_sent", "negotiation"];

export default function Accounts() {
  const { ws } = useWorkspace();
  const { t, tx, fmtMoney, fmtDate } = useI18n();
  const [, navigate] = useLocation();
  const [owner, setOwner] = useState("all");
  const [stage, setStage] = useState("all");
  const [missing, setMissing] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "amount", dir: -1 });

  const rows = useMemo(() => {
    return ws.deals.map((d) => {
      const acc = ws.accounts.find((a) => a.id === d.accountId)!;
      const next = ws.meetings.filter((m) => m.accountId === acc.id && m.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
      const brief: BriefStatusOrNone = next ? meetingBriefStatus(ws, next.id) : "not_started";
      return { d, acc, next, brief, ownerName: personName(ws, d.ownerId) };
    });
  }, [ws]);

  const filtered = rows
    .filter((r) => owner === "all" || r.d.ownerId === owner)
    .filter((r) => stage === "all" || r.d.stage === stage)
    .filter((r) => !missing || r.brief === "not_started")
    .sort((a, b) => {
      const k = sort.key;
      const v = (r: typeof a): string | number =>
        k === "account" ? r.acc.name : k === "owner" ? r.ownerName : k === "deal" ? r.d.name : k === "amount" ? r.d.amountEur : k === "stage" ? STAGE_ORDER.indexOf(r.d.stage) : k === "close" ? r.d.closeDate : k === "lastActivity" ? r.d.lastActivity : r.brief;
      const va = v(a);
      const vb = v(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
    });

  const owners = [...new Set(ws.deals.map((d) => d.ownerId))];
  const Th = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={cn("px-3 py-2 font-medium", right && "text-right")}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? ((s.dir * -1) as 1 | -1) : 1 }))}
        className={cn("inline-flex items-center gap-1 hover:text-foreground", sort.key === k && "text-foreground")}
        data-testid={`sort-${k}`}
      >
        {label}
        {sort.key === k ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  const anyFilter = owner !== "all" || stage !== "all" || missing;

  return (
    <div>
      <PageHeader title={t("accounts.title")} subtitle={t("accounts.subtitle", { count: ws.accounts.length })} />
      <div className="rise mb-3 flex flex-wrap items-center gap-2">
        <Select value={owner} onValueChange={setOwner}>
          <SelectTrigger className="h-8 w-[180px] bg-card text-[12.5px]" data-testid="filter-owner">
            <span className="mr-1 text-muted-foreground">{t("accounts.filter.owner")}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {owners.map((o) => (
              <SelectItem key={o} value={o}>
                {personName(ws, o)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={stage} onValueChange={setStage}>
          <SelectTrigger className="h-8 w-[190px] bg-card text-[12.5px]" data-testid="filter-stage">
            <span className="mr-1 text-muted-foreground">{t("accounts.filter.stage")}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {STAGE_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {tx(`stage.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-2.5 text-[12.5px]">
          <Switch checked={missing} onCheckedChange={setMissing} data-testid="filter-missing-brief" className="scale-75" />
          {t("accounts.filter.missing")}
        </label>
        {anyFilter && (
          <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => { setOwner("all"); setStage("all"); setMissing(false); }} data-testid="button-clear-filters">
            {t("common.clearFilters")}
          </Button>
        )}
        <span className="ml-auto text-[11.5px] text-muted-foreground">{t("common.results", { count: filtered.length })}</span>
      </div>
      <Panel className="rise overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState icon={Building2} title={t("accounts.empty")} hint={t("accounts.emptyHint")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[12.5px]">
              <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                <tr>
                  <Th k="account" label={t("accounts.col.account")} />
                  <Th k="owner" label={t("accounts.col.owner")} />
                  <Th k="deal" label={t("accounts.col.deal")} />
                  <Th k="amount" label={t("accounts.col.amount")} right />
                  <Th k="stage" label={t("accounts.col.stage")} />
                  <Th k="close" label={t("accounts.col.close")} />
                  <Th k="lastActivity" label={t("accounts.col.lastActivity")} />
                  <Th k="brief" label={t("accounts.col.brief")} />
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody className="stagger">
                {filtered.map((r) => (
                  <tr key={r.d.id} onClick={() => navigate(`/accounts/${r.acc.id}`)} className="group cursor-pointer border-b border-border/60 last:border-0 hover:bg-accent/[0.08]" data-testid={`row-account-${r.acc.id}`}>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-foreground">{r.acc.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {r.acc.city} · {r.acc.sector}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-1.5">
                        <PersonAvatar name={r.ownerName} size={20} />
                        {r.ownerName}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">{r.d.name}</td>
                    <td className="px-3 py-2.5 text-right font-semibold tnum">{fmtMoney(r.d.amountEur)}</td>
                    <td className="px-3 py-2.5">
                      <StageBadge stage={r.d.stage} />
                    </td>
                    <td className="px-3 py-2.5 tnum">{fmtDate(r.d.closeDate)}</td>
                    <td className="px-3 py-2.5 tnum text-muted-foreground">{fmtDate(r.d.lastActivity)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <BriefStatusBadge status={r.brief} testId={`status-brief-${r.acc.id}`} />
                        {r.brief === "not_started" && r.next && <span className="text-[10.5px] font-medium text-destructive">{t("accounts.missingBrief")}</span>}
                      </div>
                    </td>
                    <td className="pr-3">
                      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
