import { useState } from "react";
import { ExternalLink, Inbox, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { HIRES } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { daysUntil, gapsOf, hireById } from "@/lib/derive";
import { useStarterDrawer } from "@/lib/nav";
import { isSodBlocked } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { ApprovalStatus } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Guarded } from "@/components/common/guarded";
import { EmptyState, Panel } from "@/components/common/layout-bits";
import { GapChip, StatusBadge } from "@/components/common/badges";
import { RejectDialog } from "@/components/common/reject-dialog";

const STATUSES: ApprovalStatus[] = ["draft", "submitted", "approved", "rejected"];

export function ApprovalQueue() {
  const { t, fmt } = useT();
  const ws = useWorkspace();
  const drawer = useStarterDrawer();
  const [status, setStatus] = useState<"all" | ApprovalStatus>("all");
  const [reject, setReject] = useState<{ kind: "plan" | "answer"; id: string } | null>(null);

  const plans = HIRES.map((h) => ws.data.plans[h.id]).filter((p) => status === "all" || p.status === status);
  const answers = ws.data.answers.filter((a) => status === "all" || a.status === status);
  const Due = ({ iso }: { iso: string }) => {
    const d = daysUntil(iso);
    return <span className={cn("tabular whitespace-nowrap", d === 0 && "text-warning font-semibold", d < 0 && "text-destructive font-semibold")}>{fmt(iso, "day")}{d === 0 ? ` · ${t("dueToday")}` : d < 0 ? ` · ${t("overdue")}` : ""}</span>;
  };
  const SodIcon = ({ blocked }: { blocked: boolean }) => blocked ? (
    <Tooltip><TooltipTrigger asChild><span className="text-[10px] rounded bg-warning/10 text-warning border border-warning/30 px-1.5 py-0.5 font-semibold">SoD</span></TooltipTrigger><TooltipContent className="max-w-64 text-xs">{t("sod_notice")}</TooltipContent></Tooltip>
  ) : null;
  const th = "px-3 py-2.5 text-left font-medium";

  return (
    <Panel title={t("pn_queue")} bodyClassName="p-0">
      <Tabs defaultValue="plans">
        <div className="flex items-center justify-between px-4 pt-3">
          <TabsList>
            <TabsTrigger value="plans" data-testid="tab-queue-plans">{t("pn_queuePlans")}</TabsTrigger>
            <TabsTrigger value="answers" data-testid="tab-queue-answers">{t("pn_queueAnswers")} <span className="ml-1.5 text-[10px] rounded-full bg-muted px-1.5">{ws.data.answers.length}</span></TabsTrigger>
          </TabsList>
          <Select value={status} onValueChange={(v) => setStatus(v as ApprovalStatus | "all")}>
            <SelectTrigger className="h-8 w-[170px] text-xs" data-testid="select-queue-status"><span className="text-muted-foreground mr-1">{t("pn_statusFilter")}:</span><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("all")}</SelectItem>{STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`status_${s}`)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <TabsContent value="plans" className="mt-3">
          {plans.length === 0 ? <EmptyState compact icon={Inbox} title={t("pn_queueEmptyTitle")} body={t("pn_queueEmptyBody")} /> : (
            <table className="w-full text-[13px]">
              <thead className="bg-muted/50 text-[11.5px] text-muted-foreground border-y"><tr><th className={th}>{t("rem_starter")}</th><th className={th}>{t("col_author")}</th><th className={th}>{t("col_due")}</th><th className={th}>{t("col_gaps")}</th><th className={th}>{t("col_status")}</th><th className={cn(th, "text-right")}>{t("col_actions")}</th></tr></thead>
              <tbody className="divide-y">
                {plans.map((p) => {
                  const h = hireById(p.hireId)!;
                  const g = gapsOf(h);
                  const ctx = { status: p.status, createdBy: p.createdBy, lastEditedBy: p.lastEditedBy };
                  return (
                    <tr key={p.hireId} className="hover:bg-muted/40" data-testid={`row-queue-plan-${p.hireId}`}>
                      <td className="px-3 py-2"><div className="font-medium">{h.name}</div><div className="text-[11px] text-muted-foreground">{h.id} · {h.site}</div></td>
                      <td className="px-3 py-2">{p.createdBy}</td>
                      <td className="px-3 py-2"><Due iso={p.dueDate} /></td>
                      <td className="px-3 py-2"><div className="flex flex-wrap gap-1">{g.buddy && <GapChip kind="buddy" />}{g.safety && <GapChip kind="safety" />}{!g.buddy && !g.safety && <span className="text-xs text-muted-foreground">{t("pn_noGaps")}</span>}</div></td>
                      <td className="px-3 py-2"><div className="flex items-center gap-1.5"><StatusBadge status={p.status} /><SodIcon blocked={isSodBlocked(ws.me, p)} /></div></td>
                      <td className="px-3 py-2"><div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-7" onClick={() => drawer.open(p.hireId, "plan")} data-testid={`button-open-plan-${p.hireId}`}><ExternalLink className="size-3.5" />{t("open")}</Button>
                        <Guarded denial={ws.can("decidePlan", ctx)}><Button size="sm" variant="outline" className="h-7 text-success" onClick={() => { if (ws.decidePlan(p.hireId, true)) toast.success(t("pl_approved", { id: p.hireId })); }} data-testid={`button-queue-approve-${p.hireId}`}><ThumbsUp className="size-3.5" /></Button></Guarded>
                        <Guarded denial={ws.can("decidePlan", ctx)}><Button size="sm" variant="outline" className="h-7 text-destructive" onClick={() => setReject({ kind: "plan", id: p.hireId })} data-testid={`button-queue-reject-${p.hireId}`}><ThumbsDown className="size-3.5" /></Button></Guarded>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </TabsContent>
        <TabsContent value="answers" className="mt-3">
          {answers.length === 0 ? <EmptyState compact icon={Inbox} title={t("pn_queueEmptyTitle")} body={t("hb_answersEmptyBody")} /> : (
            <table className="w-full text-[13px]">
              <thead className="bg-muted/50 text-[11.5px] text-muted-foreground border-y"><tr><th className={th}>{t("rem_starter")}</th><th className={th}>{t("col_question")}</th><th className={th}>{t("col_author")}</th><th className={th}>{t("col_due")}</th><th className={th}>{t("col_status")}</th><th className={cn(th, "text-right")}>{t("col_actions")}</th></tr></thead>
              <tbody className="divide-y">
                {answers.map((a) => {
                  const h = hireById(a.hireId)!;
                  const ctx = { status: a.status, createdBy: a.createdBy, lastEditedBy: a.lastEditedBy };
                  return (
                    <tr key={a.id} className="hover:bg-muted/40" data-testid={`row-queue-answer-${a.id}`}>
                      <td className="px-3 py-2"><div className="font-medium">{h.name}</div><div className="text-[11px] text-muted-foreground">{a.id} · {h.id}</div></td>
                      <td className="px-3 py-2 max-w-[280px]"><div className="truncate">{a.question}</div></td>
                      <td className="px-3 py-2">{a.createdBy}</td>
                      <td className="px-3 py-2"><Due iso={ws.data.plans[a.hireId].dueDate} /></td>
                      <td className="px-3 py-2"><div className="flex items-center gap-1.5"><StatusBadge status={a.status} /><SodIcon blocked={isSodBlocked(ws.me, a)} /></div></td>
                      <td className="px-3 py-2"><div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-7" onClick={() => drawer.open(a.hireId, "handbook")}><ExternalLink className="size-3.5" />{t("open")}</Button>
                        <Guarded denial={ws.can("decideAnswer", ctx)}><Button size="sm" variant="outline" className="h-7 text-success" onClick={() => { if (ws.decideAnswer(a.id, true)) toast.success(t("hb_approved", { id: a.id })); }}><ThumbsUp className="size-3.5" /></Button></Guarded>
                        <Guarded denial={ws.can("decideAnswer", ctx)}><Button size="sm" variant="outline" className="h-7 text-destructive" onClick={() => setReject({ kind: "answer", id: a.id })}><ThumbsDown className="size-3.5" /></Button></Guarded>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </TabsContent>
      </Tabs>
      <RejectDialog open={!!reject} onOpenChange={(o) => !o && setReject(null)}
        item={reject ? t(reject.kind === "plan" ? "record_plan" : "record_answer", { ref: reject.id }) : ""}
        onConfirm={(r) => {
          if (!reject) return;
          if (reject.kind === "plan" ? ws.decidePlan(reject.id, false, r) : ws.decideAnswer(reject.id, false, r))
            toast.success(t(reject.kind === "plan" ? "pl_rejected" : "hb_rejected", { id: reject.id }));
        }} />
    </Panel>
  );
}
