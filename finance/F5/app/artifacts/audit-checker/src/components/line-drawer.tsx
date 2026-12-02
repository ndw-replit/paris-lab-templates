import { useState } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, FileText, Link2, Paperclip, RotateCw, ShieldAlert, Sparkles } from "lucide-react";
import { useDraftReviewNote, type ReviewNoteDraft } from "@workspace/api-client-react";
import { ActionButton, Avatar, EmptyState, OutcomeBadge, RuleChip, StatusBadge } from "@/components/common";
import { ApproveDialog, EvidenceDialog, RejectDialog } from "@/components/dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import * as seed from "@/data/seed";
import { useToast } from "@/hooks/use-toast";
import { useLang, useT } from "@/i18n/translations";
import { fmtDateTime, fmtDay, fmtMoney } from "@/lib/format";
import { can, isBlockedBySod } from "@/lib/permissions";
import { linesSharingReceipt } from "@/lib/rules";
import type { Disposition, ExceptionReview, SourceLine } from "@/lib/types";
import { evalForLine, lineById, userById, useWorkspace } from "@/store/workspace";

const DISPOSITIONS: Disposition[] = ["hold", "request_evidence", "propose_correction", "clear_with_evidence"];
const FIELDS: (keyof SourceLine)[] = ["line_id", "employee", "type", "category", "amount_eur", "date", "receipt", "approval_ref", "note"];

export function LineDrawer() {
  const ws = useWorkspace();
  const t = useT();
  const id = ws.drawerLineId;
  const line = id ? lineById(id) : undefined;
  const review = id ? ws.data.reviews.find((r) => r.lineId === id) : undefined;
  const ev = id ? evalForLine(id) : undefined;
  const [tab, setTab] = useState("source");
  const [lastId, setLastId] = useState<string | null>(null);
  if (id !== lastId) {
    setLastId(id);
    if (id) setTab(ev && ev.failedRuleIds.length > 0 ? "review" : "source");
  }

  return (
    <Sheet open={!!line} onOpenChange={(o) => !o && ws.closeLine()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden border-l border-card-border bg-background p-0 sm:max-w-[680px]">
        {line && ev && (
          <>
            <SheetHeader className="space-y-0 border-b border-border bg-card px-5 pb-0 pt-4 text-left">
              <div className="flex items-center gap-2 pr-8">
                <span className="font-mono text-xs text-muted-foreground">{line.line_id}</span>
                {ev.failedRuleIds.map((r) => <RuleChip key={r} id={r} />)}
                {review && <StatusBadge status={review.status} />}
                {review && <span className="font-mono text-[11px] text-muted-foreground">{review.id}</span>}
              </div>
              <SheetTitle className="mt-1 text-lg text-primary" data-testid="text-drawer-employee">{line.employee}</SheetTitle>
              <SheetDescription className="text-[13px]">
                {t(`type.${line.type}`)} · {t(`category.${line.category}`)} · <span className="num font-medium text-foreground">{fmtMoney(line.amount_eur, ws.data.language)}</span> · {fmtDay(line.date, ws.data.language)}
              </SheetDescription>
              <Tabs value={tab} onValueChange={setTab} className="mt-3">
                <TabsList className="h-9 gap-1 rounded-none bg-transparent p-0">
                  {(["source", "rules", "review"] as const).map((k) => (
                    <TabsTrigger key={k} value={k} data-testid={`tab-${k}`} className="relative rounded-none border-b-2 border-transparent px-3 pb-2 text-[13px] data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">
                      {t(`drawer.${k}`)}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <Tabs value={tab}>
                <TabsContent value="source" className="mt-0"><SourceTab line={line} /></TabsContent>
                <TabsContent value="rules" className="mt-0"><RulesTab lineId={line.line_id} /></TabsContent>
                <TabsContent value="review" className="mt-0">
                  {review ? (
                    <ReviewTab key={`${review.id}-${review.status}-${review.lastEditedAt ?? ""}-${ws.data.currentUserId}`} review={review} line={line} />
                  ) : (
                    <EmptyState icon={CheckCircle2} title={t("drawer.cleanTitle")} body={t("drawer.cleanBody")}>
                      <Button variant="outline" size="sm" onClick={() => setTab("rules")}>{t("drawer.rules")}</Button>
                    </EmptyState>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function SourceTab({ line }: { line: SourceLine }) {
  const t = useT();
  const ws = useWorkspace();
  const enr = seed.enrichment[line.line_id];
  const ev = evalForLine(line.line_id)!;
  const r3 = ev.results.find((r) => r.ruleId === "R3")!;
  const sharing = linesSharingReceipt(line.line_id, seed.sourceLines, seed.enrichment);
  return (
    <div className="space-y-5">
      <section className="rise">
        <div className="mb-2 flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-primary" /><span className="eyebrow">{t("drawer.sourceTitle")}</span></div>
        <p className="mb-2 text-[12px] text-muted-foreground">{t("drawer.sourceHint")}</p>
        <dl className="overflow-hidden rounded-md border border-border bg-card">
          {FIELDS.map((f, i) => {
            const v = String(line[f]);
            return (
              <div key={f} className={`grid grid-cols-[170px_1fr] items-center px-3 py-1.5 text-[13px] ${i % 2 ? "bg-muted/30" : ""}`}>
                <dt className="flex flex-col"><span className="text-muted-foreground">{t(`drawer.field.${f}`)}</span><span className="font-mono text-[10px] text-muted-foreground/70">{f}</span></dt>
                <dd className="font-mono text-[12.5px]" data-testid={`source-${f}`}>{v === "" ? <span className="italic text-muted-foreground">{t("drawer.empty")}</span> : v}</dd>
              </div>
            );
          })}
        </dl>
      </section>
      <section className="rise" style={{ animationDelay: "80ms" }}>
        <div className="mb-2 flex items-center gap-2"><Link2 className="h-3.5 w-3.5 text-primary" /><span className="eyebrow">{t("drawer.context")}</span></div>
        <p className="mb-2 text-[12px] text-muted-foreground">{t("drawer.contextHint")}</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            [t("drawer.site"), enr.site],
            [t("drawer.system"), enr.sourceSystem === "xero" ? "Xero" : "Workday"],
            [t("drawer.receiptDoc"), enr.receiptRef ?? "—"],
            [t("drawer.stayCity"), enr.stayCity ?? "—"],
            [t("drawer.attendees"), enr.attendees != null ? String(enr.attendees) : "—"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-md border border-dashed border-border bg-card/60 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{k}</div>
              <div className="text-[13px] font-medium">{v}</div>
            </div>
          ))}
        </div>
        {r3.outcome === "fail" && r3.relatedLineId && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-[hsl(6_50%_85%)] bg-[hsl(6_70%_97%)] px-3 py-2.5 text-[13px]">
            <span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[hsl(4_60%_45%)]" />{t("drawer.duplicateOf", { receipt: String(r3.params.receipt), original: r3.relatedLineId })}</span>
            <Button size="sm" variant="outline" data-testid="button-open-original" onClick={() => ws.openLine(r3.relatedLineId!)}>{t("drawer.openOriginal", { id: r3.relatedLineId })}<ArrowUpRight className="h-3.5 w-3.5" /></Button>
          </div>
        )}
        {r3.outcome !== "fail" && sharing.map((other) => (
          <div key={other} className="mt-3 flex items-center justify-between gap-3 rounded-md border border-accent/60 bg-accent/10 px-3 py-2.5 text-[13px]">
            <span>{t("drawer.reclaimedBy", { other, receipt: enr.receiptRef ?? "" })}</span>
            <Button size="sm" variant="outline" data-testid={`button-open-${other}`} onClick={() => ws.openLine(other)}>{t("drawer.openLine", { id: other })}<ArrowUpRight className="h-3.5 w-3.5" /></Button>
          </div>
        ))}
      </section>
    </div>
  );
}

function RulesTab({ lineId }: { lineId: string }) {
  const t = useT();
  const ev = evalForLine(lineId)!;
  return (
    <ol className="space-y-2">
      {ev.results.map((r, i) => (
        <li key={r.ruleId} style={{ animationDelay: `${i * 45}ms` }} className={`rise flex gap-3 rounded-md border bg-card px-3 py-2.5 ${r.outcome === "fail" ? "border-[hsl(6_50%_82%)]" : "border-border"}`} data-testid={`rule-result-${r.ruleId}`}>
          <RuleChip id={r.ruleId} className={r.outcome === "fail" ? "bg-[hsl(4_60%_45%)]" : r.outcome === "na" ? "bg-muted-foreground/50" : ""} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-primary">{t(`rules.${r.ruleId}.name`)}</span>
              <OutcomeBadge outcome={r.outcome} />
            </div>
            <p className="text-[12px] text-muted-foreground">{t(`rules.${r.ruleId}.text`)}</p>
            <p className="mt-1 text-[13px]">{t(`ruleResult.${r.reasonKey}`, r.params)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { error?: string } | null; message?: string; status?: number } | null;
  return e?.data?.error || e?.message || (e?.status ? `HTTP ${e.status}` : fallback);
}

function ReviewTab({ review, line }: { review: ExceptionReview; line: SourceLine }) {
  const ws = useWorkspace();
  const t = useT();
  const lang = useLang();
  const { toast } = useToast();
  const user = ws.user;
  const [disposition, setDisposition] = useState<Disposition | null>(review.disposition);
  const [note, setNote] = useState(review.note);
  const [recoverable, setRecoverable] = useState(review.proposedRecoverableEur != null ? String(review.proposedRecoverableEur) : "");
  const [aiResult, setAiResult] = useState<ReviewNoteDraft | null>(null);
  const [evOpen, setEvOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const ai = useDraftReviewNote();

  const evidence = ws.data.evidence.filter((e) => review.evidenceIds.includes(e.id));
  const fields = { disposition, note, proposedRecoverableEur: recoverable.trim() === "" ? null : Number(recoverable) };
  const editing = review.status === "not_started" ? "create_review" : "edit_review";
  const saveCheck = can(user, editing, review);
  const hypothetical: ExceptionReview = { ...review, ...fields, status: ["not_started", "rejected"].includes(review.status) ? "draft" : review.status };
  const submitCheck = !saveCheck.allowed ? saveCheck : can(user, "submit_review", hypothetical);
  const aiCheck = can(user, "ai_draft", review);
  const evCheck = can(user, "attach_evidence", review);
  const approveCheck = can(user, "approve_review", review);
  const rejectCheck = can(user, "reject_review", review);
  const sod = isBlockedBySod(user, review) && review.status === "submitted";
  const readOnly = !saveCheck.allowed;
  const ev = evalForLine(line.line_id)!;
  const res = ev.results.find((r) => r.ruleId === review.ruleId)!;
  const owner = review.domain === "payroll" ? "Lea Garnier" : "Julie Moreau";
  const history = ws.data.auditTrail.filter((a) => a.recordId === review.id);

  const runAi = () => {
    const enr = seed.enrichment[line.line_id];
    const related = res.relatedLineId ? lineById(res.relatedLineId) : undefined;
    ai.mutate(
      {
        data: {
          language: lang,
          line: { ...line },
          site: enr.site,
          receiptRef: enr.receiptRef,
          ruleId: review.ruleId,
          ruleText: t(`rules.${review.ruleId}.text`),
          failureDetail: t(`ruleResult.${res.reasonKey}`, res.params),
          relatedContext: related ? `Original line ${related.line_id}: ${related.employee}, ${related.type}/${related.category}, EUR ${related.amount_eur}, ${related.date}, receipt ${seed.enrichment[related.line_id].receiptRef ?? "none"}, note "${related.note}". This original line is not flagged.` : null,
          evidence: evidence.map((e) => ({ name: e.name, description: e.description })),
          currentNote: note || null,
          currentDisposition: disposition,
        },
      },
      {
        onSuccess: (d) => {
          setNote(d.note);
          setDisposition(d.suggestedDisposition);
          setRecoverable(String(d.suggestedRecoverableEur));
          setAiResult(d);
          ws.recordAiDraft(review.id, { note: d.note, disposition: d.suggestedDisposition, currentNote: note || null, currentDisposition: disposition });
          toast({ title: t("toast.aiDone"), description: t("toast.aiDoneBody") });
        },
      },
    );
  };

  const save = () => {
    const changed = ws.saveReview(review.id, fields);
    toast({ title: changed ? t("toast.draftSaved") : t("toast.nothingChanged"), description: changed ? t("toast.draftSavedBody", { id: review.id }) : undefined });
  };
  const submit = () => {
    ws.submitReview(review.id, fields);
    toast({ title: t("toast.submitted"), description: t("toast.submittedBody", { id: review.id }) });
  };

  return (
    <div className="space-y-5">
      <div className="rise flex items-start gap-3 rounded-md border border-border bg-card px-3 py-2.5">
        <RuleChip id={review.ruleId} className="mt-0.5 bg-[hsl(4_60%_45%)]" />
        <div className="flex-1 text-[13px]">
          <div className="font-semibold text-primary">{t(`rules.${review.ruleId}.name`)}</div>
          <div>{t(`ruleResult.${res.reasonKey}`, res.params)}</div>
          <div className="mt-1 text-[11.5px] text-muted-foreground">{t("drawer.owner", { name: owner })} · {t(`domain.${review.domain}`)}</div>
        </div>
      </div>

      {sod && (
        <div className="pop flex gap-3 rounded-md border border-accent bg-accent/15 px-3 py-2.5" data-testid="notice-sod">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="text-[13px]"><div className="font-semibold text-primary">{t("drawer.sodTitle")}</div><div>{t("drawer.sodBody")}</div></div>
        </div>
      )}
      {review.status === "rejected" && review.rejectionReason && (
        <div className="rounded-md border border-[hsl(6_50%_85%)] bg-[hsl(6_70%_97%)] px-3 py-2 text-[13px] text-[hsl(4_60%_35%)]">{t("drawer.rejectedNote", { reason: review.rejectionReason })}</div>
      )}
      {review.status === "approved" && review.decidedBy && review.decidedAt && (
        <div className={`flex items-center gap-2 rounded-md border border-[hsl(158_30%_80%)] bg-[hsl(158_35%_95%)] px-3 py-2 text-[13px] text-[hsl(160_50%_24%)] ${celebrate ? "pop" : ""}`}>
          <CheckCircle2 className="h-4 w-4" />{t("drawer.decidedBy", { name: userById(review.decidedBy)?.name ?? "", at: fmtDateTime(review.decidedAt, lang) })}
        </div>
      )}

      <section className="rise" style={{ animationDelay: "40ms" }}>
        <div className="mb-2 flex items-center justify-between">
          <span className="eyebrow">{t("drawer.evidence")} · {evidence.length}</span>
          <ActionButton check={evCheck} size="sm" variant="outline" data-testid="button-attach-evidence" onClick={() => setEvOpen(true)}><Paperclip />{t("drawer.attach")}</ActionButton>
        </div>
        {evidence.length === 0 ? (
          <p className="rounded-md border border-dashed border-border px-3 py-3 text-center text-[12.5px] text-muted-foreground">{t("drawer.noEvidence")}</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            {evidence.map((e) => (
              <li key={e.id} className="flex gap-3 px-3 py-2" data-testid={`evidence-${e.id}`}>
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary/70" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><span className="truncate text-[13px] font-medium">{e.name}</span><span className="shrink-0 rounded bg-muted px-1.5 text-[10.5px] text-muted-foreground">{t(`evidenceForm.kinds.${e.kind}`)}</span></div>
                  <p className="text-[12px] text-muted-foreground">{e.description}</p>
                  <p className="text-[11px] text-muted-foreground/80">{e.addedBy ? t("drawer.addedBy", { name: userById(e.addedBy)?.name ?? "" }) : t("drawer.syncedFrom", { source: t(`evidenceForm.sources.${e.source}`) })} · {fmtDateTime(e.addedAt, lang)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rise space-y-3" style={{ animationDelay: "80ms" }}>
        <div className="flex items-center justify-between">
          <span className="eyebrow">{t("drawer.review")}</span>
          <ActionButton check={aiCheck} size="sm" variant="secondary" data-testid="button-ai-draft" disabled={ai.isPending} onClick={runAi} className="border-accent/70 bg-accent/20">
            {ai.isPending ? <RotateCw className="animate-spin" /> : <Sparkles />}{ai.isPending ? t("drawer.aiDrafting") : t("drawer.aiDraft")}
          </ActionButton>
        </div>
        {readOnly && <p className="text-[12px] text-muted-foreground">{t("drawer.readOnly")}</p>}
        {ai.isError && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-[hsl(6_50%_85%)] bg-[hsl(6_70%_97%)] px-3 py-2 text-[12.5px] text-[hsl(4_60%_35%)]" data-testid="ai-error">
            <span>{t("drawer.aiError", { msg: errorMessage(ai.error, t("drawer.aiUnknownError")) })}</span>
            <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry"><RotateCw />{t("common.retry")}</Button>
          </div>
        )}
        {(aiResult || (review.aiDrafted && review.status !== "approved")) && !ai.isPending && (
          <div className="flex items-center gap-2 rounded-md border border-accent/70 bg-accent/10 px-3 py-1.5 text-[12px] text-primary" data-testid="ai-label">
            <Sparkles className="h-3.5 w-3.5" />{t("drawer.aiLabel")}{aiResult && <span className="ml-auto font-mono text-[10.5px] text-muted-foreground">{t("drawer.aiModel", { model: aiResult.model })}</span>}
          </div>
        )}
        <div className="grid grid-cols-[1fr_170px] gap-3">
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t("drawer.disposition")}</Label>
            <Select value={disposition ?? ""} onValueChange={(v) => setDisposition(v as Disposition)} disabled={readOnly}>
              <SelectTrigger data-testid="select-disposition"><SelectValue placeholder={t("drawer.chooseDisposition")} /></SelectTrigger>
              <SelectContent>{DISPOSITIONS.map((d) => <SelectItem key={d} value={d}>{t(`disposition.${d}`)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t("drawer.recoverable")}</Label>
            <Input data-testid="input-recoverable" type="number" min={0} step="0.01" className="num" value={recoverable} disabled={readOnly} onChange={(e) => setRecoverable(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t("drawer.note")}</Label>
          <Textarea data-testid="input-note" rows={6} value={note} disabled={readOnly} onChange={(e) => setNote(e.target.value)} placeholder={t("drawer.notePh")} className={`text-[13px] leading-relaxed transition-opacity ${ai.isPending ? "opacity-50" : ""}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <ActionButton check={saveCheck} variant="outline" size="sm" data-testid="button-save-draft" onClick={save}>{t("drawer.saveDraft")}</ActionButton>
          <ActionButton check={submitCheck} size="sm" data-testid="button-submit" onClick={submit}>{t("drawer.submit")}</ActionButton>
          <div className="ml-auto flex gap-2">
            <ActionButton check={rejectCheck} variant="outline" size="sm" data-testid="button-reject" onClick={() => setRejectOpen(true)}>{t("drawer.reject")}</ActionButton>
            <ActionButton check={approveCheck} size="sm" data-testid="button-approve" className="bg-[hsl(160_45%_30%)] text-white" onClick={() => setApproveOpen(true)}><CheckCircle2 />{t("drawer.approve")}</ActionButton>
          </div>
        </div>
        {review.submittedBy && review.submittedAt && review.status === "submitted" && (
          <p className="text-[11.5px] text-muted-foreground">{t("drawer.submittedBy", { name: userById(review.submittedBy)?.name ?? "", at: fmtDateTime(review.submittedAt, lang) })}</p>
        )}
      </section>

      <section className="rise" style={{ animationDelay: "120ms" }}>
        <div className="eyebrow mb-2">{t("drawer.history")}</div>
        {history.length === 0 ? <p className="text-[12.5px] text-muted-foreground">{t("drawer.noHistory")}</p> : (
          <ol className="relative ml-2 border-l border-border">
            {history.map((h) => {
              const u = userById(h.userId);
              const st = h.changes.find((c) => c.field === "status");
              return (
                <li key={h.id} className="relative pb-3 pl-4">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <Avatar initials={u?.initials ?? "?"} className="h-5 w-5 text-[9px]" />
                    <span className="font-medium">{t(`audit.actions.${h.action}`)}</span>
                    {st && st.after && <StatusBadge status={st.after as ExceptionReview["status"]} />}
                    <span className="ml-auto text-[11px] text-muted-foreground">{fmtDateTime(h.at, lang)}</span>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground">{u?.name} · {t(`roles.${h.role}`)}</div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <EvidenceDialog open={evOpen} onOpenChange={setEvOpen} onConfirm={(e) => { ws.attachEvidence(review.id, e); setEvOpen(false); toast({ title: t("toast.evidence"), description: t("toast.evidenceBody", { name: e.name, id: review.id }) }); }} />
      <ApproveDialog open={approveOpen} onOpenChange={setApproveOpen} reviewId={review.id} onConfirm={() => { setCelebrate(true); ws.approveReview(review.id); toast({ title: t("toast.approved"), description: t("toast.approvedBody", { id: review.id }) }); }} />
      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} reviewId={review.id} onConfirm={(r) => { ws.rejectReview(review.id, r); setRejectOpen(false); toast({ title: t("toast.rejected"), description: t("toast.rejectedBody", { id: review.id }) }); }} />
    </div>
  );
}
