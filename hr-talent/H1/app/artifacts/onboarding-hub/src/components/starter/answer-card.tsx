import { useState } from "react";
import { Bot, Check, Paperclip, Pencil, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { isSodBlocked } from "@/lib/permissions";
import type { AnswerRecord, Plan } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Guarded } from "@/components/common/guarded";
import { StatusBadge } from "@/components/common/badges";
import { SodNotice } from "@/components/common/layout-bits";
import { RejectDialog } from "@/components/common/reject-dialog";

export function AnswerCard({ answer: a, plan }: { answer: AnswerRecord; plan: Plan }) {
  const { t, fmt } = useT();
  const ws = useWorkspace();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(a.answer);
  const [rejectOpen, setRejectOpen] = useState(false);
  const editCtx = { hireId: a.hireId, status: a.status, createdBy: a.createdBy };
  const decideCtx = { status: a.status, createdBy: a.createdBy, lastEditedBy: a.lastEditedBy };
  const attached = plan.attachedAnswers.includes(a.id);

  return (
    <article className="rounded-xl border bg-card p-4 space-y-3" data-testid={`card-answer-${a.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-mono">{a.id}</span>
            {a.aiDrafted && <span className="inline-flex items-center gap-1"><Bot className="size-3" />{t("hb_aiTag")}</span>}
            <span>· {a.createdBy} · {fmt(a.createdAt, "datetime")}</span>
          </div>
          <p className="mt-1 text-[13px] font-semibold">{a.question}</p>
        </div>
        <StatusBadge status={a.status} />
      </div>
      {editing ? (
        <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} data-testid={`input-answer-${a.id}`} />
      ) : (
        <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-foreground/90">{a.answer}</p>
      )}
      {a.citations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {a.citations.map((c) => <span key={c} className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[11px] text-primary">{c}</span>)}
        </div>
      )}
      {a.status === "rejected" && a.rejectReason && (
        <p className="text-xs rounded-md bg-destructive/8 border border-destructive/20 px-3 py-2 text-destructive">{t("pl_rejectedReason", { name: a.decidedBy ?? "", reason: a.rejectReason })}</p>
      )}
      {isSodBlocked(ws.me, a) && <SodNotice />}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {editing ? (
          <>
            <Button size="sm" onClick={() => { if (ws.editAnswer(a.id, text.trim())) toast.success(t("hb_edited", { id: a.id })); setEditing(false); }} data-testid={`button-save-answer-${a.id}`}><Check />{t("save")}</Button>
            <Button size="sm" variant="ghost" onClick={() => { setText(a.answer); setEditing(false); }}>{t("cancel")}</Button>
          </>
        ) : (
          <>
            <Guarded denial={ws.can("editAnswer", editCtx)}>
              <Button size="sm" variant="outline" onClick={() => { setText(a.answer); setEditing(true); }} data-testid={`button-edit-answer-${a.id}`}><Pencil />{t("edit")}</Button>
            </Guarded>
            <Guarded denial={ws.can("editAnswer", editCtx)}>
              <Button size="sm" variant="outline" onClick={() => { if (ws.submitAnswer(a.id)) toast.success(t("hb_submitted", { id: a.id })); }} data-testid={`button-submit-answer-${a.id}`}><Send />{t("action_submit")}</Button>
            </Guarded>
            <Guarded denial={ws.can("decideAnswer", decideCtx)}>
              <Button size="sm" className="bg-success text-primary-foreground border-success" onClick={() => { if (ws.decideAnswer(a.id, true)) toast.success(t("hb_approved", { id: a.id })); }} data-testid={`button-approve-answer-${a.id}`}><ThumbsUp />{t("pl_approve")}</Button>
            </Guarded>
            <Guarded denial={ws.can("decideAnswer", decideCtx)}>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => setRejectOpen(true)} data-testid={`button-reject-answer-${a.id}`}><ThumbsDown />{t("pl_reject")}</Button>
            </Guarded>
            <div className="flex-1" />
            {attached ? (
              <span className="inline-flex items-center gap-1 text-xs text-success font-medium"><Paperclip className="size-3.5" />{t("hb_attached")}</span>
            ) : (
              <Guarded denial={ws.can("attachAnswer", { hireId: a.hireId, status: plan.status, answerStatus: a.status })}>
                <Button size="sm" variant="secondary" onClick={() => { if (ws.attachAnswer(a.hireId, a.id)) toast.success(t("hb_attachedToast", { id: a.id, hire: a.hireId })); }} data-testid={`button-attach-answer-${a.id}`}><Paperclip />{t("hb_attach")}</Button>
              </Guarded>
            )}
          </>
        )}
      </div>
      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} item={t("record_answer", { ref: a.id })}
        onConfirm={(r) => { if (ws.decideAnswer(a.id, false, r)) toast.success(t("hb_rejected", { id: a.id })); }} />
    </article>
  );
}
