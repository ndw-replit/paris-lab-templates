import { useMemo, useState } from "react";
import { CheckCircle2, ClipboardCheck, Download, FileSearch, MoreHorizontal, PauseCircle, Pencil, SearchX, ShieldCheck, XCircle } from "lucide-react";
import { ActionButton, Avatar, EmptyState, PageHeader, Panel, RuleChip, StatusBadge } from "@/components/common";
import { ApproveDialog, CorrectionDialog, RejectDialog } from "@/components/dialogs";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/translations";
import { downloadCsv, fmtMoney } from "@/lib/format";
import { can, type PermissionCheck } from "@/lib/permissions";
import { RULE_IDS } from "@/lib/rules";
import type { Disposition, ExceptionReview } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FilterSelect } from "@/pages/lines";
import { moneyTotals } from "@/pages/overview";
import { lineById, userById, useWorkspace } from "@/store/workspace";

const STATUSES = ["not_started", "draft", "submitted", "approved", "rejected"];

export default function ReviewQueue() {
  const ws = useWorkspace();
  const t = useT();
  const lang = ws.data.language;
  const { toast } = useToast();
  const [status, setStatus] = useState("all");
  const [rule, setRule] = useState("all");
  const [domain, setDomain] = useState("all");
  const [dialog, setDialog] = useState<{ kind: "approve" | "reject" | "correct"; review: ExceptionReview } | null>(null);

  const rows = useMemo(() => ws.periodReviews.filter((r) => (status === "all" || r.status === status) && (rule === "all" || r.ruleId === rule) && (domain === "all" || r.domain === domain)).sort((a, b) => a.id.localeCompare(b.id)), [ws.periodReviews, status, rule, domain]);
  const totals = moneyTotals(ws.periodReviews);
  const exportCheck = can(ws.user, "export_report");

  const setDisp = (r: ExceptionReview, d: Disposition, amount?: number) => {
    ws.saveReview(r.id, { disposition: d, note: r.note, proposedRecoverableEur: amount !== undefined ? amount : r.proposedRecoverableEur });
    toast({ title: t("toast.disposition"), description: t("toast.dispositionBody", { id: r.id, action: t(`disposition.${d}`) }) });
  };

  const exportCsv = () => {
    const header = [t("queue.col.exception"), t("lines.col.line"), t("queue.col.employee"), t("queue.col.rule"), t("queue.col.amount"), t("queue.col.evidence"), t("queue.col.action"), t("drawer.recoverable"), t("queue.col.author"), t("queue.col.status"), t("drawer.note")];
    const data = rows.map((r) => {
      const l = lineById(r.lineId)!;
      return [r.id, r.lineId, l.employee, `${r.ruleId} ${t(`rules.${r.ruleId}.name`)}`, l.amount_eur, r.evidenceIds.length, r.disposition ? t(`disposition.${r.disposition}`) : "", r.proposedRecoverableEur ?? "", userById(r.createdBy)?.name ?? "", t(`status.${r.status}`), r.note];
    });
    downloadCsv(`exception-report-${ws.data.periodId}.csv`, header, data);
    ws.recordExport(`exception-report-${ws.data.periodId}`);
    toast({ title: t("toast.exported"), description: t("toast.exportedBody", { n: data.length }) });
  };

  return (
    <div>
      <PageHeader title={t("queue.title")} subtitle={`${t(`period.${ws.data.periodId}`)} · ${t("queue.subtitle")}`}>
        <ActionButton check={exportCheck} variant="outline" data-testid="button-export-report" onClick={exportCsv} disabled={rows.length === 0}><Download />{t("common.export")}</ActionButton>
      </PageHeader>

      <div className="rise mb-4 grid grid-cols-3 overflow-hidden rounded-lg border border-card-border bg-card">
        <Total label={t("queue.gross")} v={fmtMoney(totals.gross, lang)} sub={`${ws.periodReviews.length} ${t("overview.kpiExceptions").toLowerCase()}`} testid="total-gross" />
        <Total label={t("queue.proposed")} v={fmtMoney(totals.proposed, lang)} sub={t("overview.proposedSub")} testid="total-proposed" />
        <Total label={t("queue.confirmed")} v={fmtMoney(totals.confirmed, lang)} sub={t("overview.confirmedSub")} testid="total-confirmed" good />
      </div>

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <FilterSelect value={status} onChange={setStatus} testid="filter-status" all={t("queue.allStatuses")} options={STATUSES.map((s) => [s, t(`status.${s}`)])} />
          <FilterSelect value={rule} onChange={setRule} testid="filter-rule" all={t("lines.allRules")} options={RULE_IDS.map((r) => [r, `${r} · ${t(`rules.${r}.name`)}`])} width="w-[230px]" />
          <FilterSelect value={domain} onChange={setDomain} testid="filter-domain" all={t("queue.allDomains")} options={[["payroll", t("domain.payroll")], ["expense", t("domain.expense")]]} />
          {(status !== "all" || rule !== "all" || domain !== "all") && <Button variant="ghost" size="sm" onClick={() => { setStatus("all"); setRule("all"); setDomain("all"); }}>{t("common.clearFilters")}</Button>}
        </div>
        {ws.periodReviews.length === 0 ? <EmptyState icon={ClipboardCheck} title={t("queue.emptyPeriod")} /> : rows.length === 0 ? <EmptyState icon={SearchX} title={t("queue.empty")} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="text-left text-[11.5px] text-muted-foreground">
                <tr className="border-b border-border">
                  {[t("queue.col.exception"), t("queue.col.employee"), t("queue.col.rule"), t("queue.col.amount"), t("queue.col.evidence"), t("queue.col.action"), t("queue.col.author"), t("queue.col.status"), ""].map((h, i) => <th key={i} className={cn("px-3 py-2 font-medium", (i === 3 || i === 4) && "text-right")}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const l = lineById(r.lineId)!;
                  const author = userById(r.createdBy);
                  const editKey = r.status === "not_started" ? "create_review" : "edit_review";
                  const editCheck = can(ws.user, editKey, r);
                  const clearCheck: PermissionCheck = !editCheck.allowed ? editCheck : r.evidenceIds.length === 0 ? { allowed: false, reasonKey: "needsEvidence" } : { allowed: true };
                  const approveCheck = can(ws.user, "approve_review", r);
                  const rejectCheck = can(ws.user, "reject_review", r);
                  return (
                    <tr key={r.id} data-testid={`row-review-${r.id}`} className="rise row-hover border-b border-border/60" style={{ animationDelay: `${i * 40}ms` }}>
                      <td className="cursor-pointer px-3 py-2" onClick={() => ws.openLine(r.lineId)}>
                        <div className="font-mono text-[12px] font-semibold text-primary hover:underline">{r.id}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{r.lineId} · {t(`domain.${r.domain}`)}</div>
                      </td>
                      <td className="px-3 py-2 font-medium">{l.employee}</td>
                      <td className="px-3 py-2"><span className="flex items-center gap-1.5"><RuleChip id={r.ruleId} /><span className="text-muted-foreground">{t(`rules.${r.ruleId}.name`)}</span></span></td>
                      <td className="num px-3 py-2 text-right font-medium">{fmtMoney(l.amount_eur, lang)}</td>
                      <td className="num px-3 py-2 text-right">{r.evidenceIds.length}</td>
                      <td className="px-3 py-2">{r.disposition ? <span>{t(`disposition.${r.disposition}`)}{r.disposition === "propose_correction" && r.proposedRecoverableEur != null && <span className="num text-muted-foreground"> · {fmtMoney(r.proposedRecoverableEur, lang, 0)}</span>}</span> : <span className="text-muted-foreground">—</span>}</td>
                      <td className="px-3 py-2">{author ? <span className="flex items-center gap-1.5"><Avatar initials={author.initials} className="h-5 w-5 text-[9px]" />{author.name}</span> : <span className="text-muted-foreground">—</span>}</td>
                      <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1">
                          {r.status === "submitted" && (
                            <ActionButton check={approveCheck} size="sm" className="h-7 bg-[hsl(160_45%_30%)] text-white" data-testid={`button-approve-${r.id}`} onClick={() => setDialog({ kind: "approve", review: r })}><CheckCircle2 />{t("drawer.approve")}</ActionButton>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" data-testid={`button-actions-${r.id}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-64">
                              <DropdownMenuItem onSelect={() => ws.openLine(r.lineId)}><FileSearch className="h-4 w-4" />{t("queue.details")}</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel className="eyebrow">{t("queue.setAction")}</DropdownMenuLabel>
                              <MenuAction check={editCheck} icon={PauseCircle} label={t("disposition.hold")} onSelect={() => setDisp(r, "hold")} testid={`action-hold-${r.id}`} />
                              <MenuAction check={editCheck} icon={FileSearch} label={t("disposition.request_evidence")} onSelect={() => setDisp(r, "request_evidence")} testid={`action-request-${r.id}`} />
                              <MenuAction check={editCheck} icon={Pencil} label={t("disposition.propose_correction")} onSelect={() => setDialog({ kind: "correct", review: r })} testid={`action-correct-${r.id}`} />
                              <MenuAction check={clearCheck} icon={ShieldCheck} label={t("disposition.clear_with_evidence")} onSelect={() => setDisp(r, "clear_with_evidence")} testid={`action-clear-${r.id}`} />
                              <DropdownMenuSeparator />
                              <MenuAction check={approveCheck} icon={CheckCircle2} label={t("drawer.approve")} onSelect={() => setDialog({ kind: "approve", review: r })} testid={`action-approve-${r.id}`} />
                              <MenuAction check={rejectCheck} icon={XCircle} label={t("drawer.reject")} onSelect={() => setDialog({ kind: "reject", review: r })} testid={`action-reject-${r.id}`} />
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {dialog && (
        <>
          <ApproveDialog open={dialog.kind === "approve"} onOpenChange={(o) => !o && setDialog(null)} reviewId={dialog.review.id} onConfirm={() => { ws.approveReview(dialog.review.id); toast({ title: t("toast.approved"), description: t("toast.approvedBody", { id: dialog.review.id }) }); setDialog(null); }} />
          <RejectDialog open={dialog.kind === "reject"} onOpenChange={(o) => !o && setDialog(null)} reviewId={dialog.review.id} onConfirm={(reason) => { ws.rejectReview(dialog.review.id, reason); toast({ title: t("toast.rejected"), description: t("toast.rejectedBody", { id: dialog.review.id }) }); setDialog(null); }} />
          <CorrectionDialog key={dialog.review.id} open={dialog.kind === "correct"} onOpenChange={(o) => !o && setDialog(null)} reviewId={dialog.review.id} initial={dialog.review.proposedRecoverableEur} onConfirm={(n) => { setDisp(dialog.review, "propose_correction", n); setDialog(null); }} />
        </>
      )}
    </div>
  );
}

function MenuAction({ check, icon: Icon, label, onSelect, testid }: { check: PermissionCheck; icon: typeof CheckCircle2; label: string; onSelect: () => void; testid: string }) {
  const t = useT();
  return (
    <DropdownMenuItem disabled={!check.allowed} onSelect={onSelect} data-testid={testid} className="items-start">
      <Icon className="mt-0.5 h-4 w-4" />
      <span className="flex flex-col">
        <span>{label}</span>
        {!check.allowed && <span className="text-[10.5px] leading-tight text-muted-foreground">{t(`perm.${check.reasonKey}`, check.reasonParams)}</span>}
      </span>
    </DropdownMenuItem>
  );
}

function Total({ label, v, sub, good, testid }: { label: string; v: string; sub: string; good?: boolean; testid: string }) {
  return (
    <div className="border-r border-border px-4 py-3 last:border-r-0">
      <div className="eyebrow">{label}</div>
      <div className={cn("num mt-0.5 text-[20px] font-semibold", good ? "text-[hsl(160_45%_28%)]" : "text-primary")} data-testid={testid}>{v}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}
