import { useEffect, useState } from "react";
import { Info, Lock, Paperclip, Send, ThumbsDown, ThumbsUp, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { emailFor } from "@/config/brand";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { isSodBlocked } from "@/lib/permissions";
import { progressOf } from "@/lib/derive";
import type { HireRecord, Plan } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Guarded } from "@/components/common/guarded";
import { StatusBadge } from "@/components/common/badges";
import { Panel, SodNotice } from "@/components/common/layout-bits";
import { RejectDialog } from "@/components/common/reject-dialog";
import { ChangeCell, useAuditFormat } from "@/components/common/audit-value";
import { useReminderTemplate } from "./reminder-template";

export function PlanTab({ hire, plan }: { hire: HireRecord; plan: Plan }) {
  const { t, fmt } = useT();
  const ws = useWorkspace();
  const af = useAuditFormat();
  const template = useReminderTemplate();
  const [subject, setSubject] = useState(plan.reminder.subject);
  const [body, setBody] = useState(plan.reminder.body);
  const [rejectOpen, setRejectOpen] = useState(false);
  useEffect(() => { setSubject(plan.reminder.subject); setBody(plan.reminder.body); }, [hire.id, plan.reminder.subject, plan.reminder.body]);

  const editDenial = ws.can("editPlan", { hireId: hire.id, status: plan.status });
  const dirty = subject !== plan.reminder.subject || body !== plan.reminder.body;
  const decideCtx = { status: plan.status, createdBy: plan.createdBy, lastEditedBy: plan.lastEditedBy };
  const history = ws.data.audit.filter((e) => e.record.kind === "plan" && e.record.ref === hire.id).slice().reverse();
  const attached = ws.data.answers.filter((a) => plan.attachedAnswers.includes(a.id));
  const proposals: [string, string][] = [];
  if (plan.proposedBuddy) proposals.push([t("field_proposedBuddy"), plan.proposedBuddy]);
  if (plan.proposedSafetyDate) proposals.push([t("field_proposedSafetyDate"), fmt(plan.proposedSafetyDate, "day")]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-px rounded-xl border bg-border overflow-hidden text-[12px]">
        {[[t("col_status"), <StatusBadge status={plan.status} />], [t("pl_due"), fmt(plan.dueDate, "day")], [t("pl_author"), plan.createdBy], [t("pl_lastEdited"), plan.lastEditedBy]].map(([k, v], i) => (
          <div key={i} className="bg-card px-3 py-2.5"><div className="text-muted-foreground text-[11px]">{k}</div><div className="mt-1 font-medium">{v}</div></div>
        ))}
      </div>

      <Panel title={t("pl_summary")} hint={t("pc_hint")}>
        {proposals.length === 0 ? <p className="text-xs text-muted-foreground">{t("pl_noProposals")}</p> : (
          <dl className="grid grid-cols-[170px_1fr] gap-y-1.5 text-[13px]">
            {proposals.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium text-accent-strong">{v}</dd></div>))}
          </dl>
        )}
        <div className="mt-2 text-xs text-muted-foreground">{t("tasks_progress", { n: progressOf(plan) })}</div>
      </Panel>

      <Panel title={t("pl_reminder")} actions={
        <Guarded denial={editDenial}>
          <Button size="sm" variant="outline" data-testid="button-use-template" onClick={() => { const tp = template(hire, ws.me.name); setSubject(tp.subject); setBody(tp.body); }}><Wand2 />{t("pl_useTemplate")}</Button>
        </Guarded>}>
        <div className="space-y-2.5">
          <div className="grid grid-cols-[70px_1fr] items-center gap-2 text-[13px]">
            <span className="text-muted-foreground">{t("pl_to")}</span>
            <span className="rounded-md border bg-muted/50 px-2.5 py-1.5 font-mono text-xs" data-testid="text-reminder-to">{emailFor(hire.manager)}</span>
            <span className="text-muted-foreground">{t("pl_subject")}</span>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!!editDenial} className="h-8" data-testid="input-reminder-subject" />
          </div>
          <Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} disabled={!!editDenial} aria-label={t("pl_body")} className="text-[13px] leading-relaxed" data-testid="input-reminder-body" />
          <div className="flex items-center justify-end gap-2">
            {dirty && <Button size="sm" variant="ghost" onClick={() => { setSubject(plan.reminder.subject); setBody(plan.reminder.body); }}>{t("discard")}</Button>}
            <Guarded denial={editDenial}>
              <Button size="sm" disabled={!dirty} data-testid="button-save-reminder" onClick={() => { if (ws.saveReminder(hire.id, { subject, body })) toast.success(t("pl_reminderSaved")); }}>{t("pl_saveReminder")}</Button>
            </Guarded>
          </div>
        </div>
      </Panel>

      <Panel title={t("pl_attachedAnswers")}>
        {attached.length === 0 ? <p className="text-xs text-muted-foreground">{t("pl_noAttached")}</p> : (
          <ul className="space-y-2">
            {attached.map((a) => (
              <li key={a.id} className="flex gap-2.5 text-[13px]"><Paperclip className="size-3.5 mt-0.5 text-primary" /><div><span className="font-mono text-[11px] text-muted-foreground mr-1.5">{a.id}</span><span className="font-medium">{a.question}</span><p className="text-muted-foreground text-xs mt-0.5 line-clamp-2">{a.answer}</p></div></li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("pl_approval")} className="border-primary/20">
        <div className="space-y-3">
          {plan.status === "approved" && (
            <div className="flex gap-2.5 rounded-lg border border-success/25 bg-success/8 px-3 py-2.5 text-xs" data-testid="notice-approved"><Lock className="size-4 text-success shrink-0" /><span>{t("pl_approvedNote")}</span></div>
          )}
          {plan.status === "submitted" && <div className="flex gap-2 text-xs text-muted-foreground"><Lock className="size-3.5" />{t("pl_submittedNote")}</div>}
          {(plan.status === "draft") && <div className="flex gap-2 text-xs text-muted-foreground"><Info className="size-3.5" />{t("pl_draftNote")}</div>}
          {plan.status === "rejected" && plan.rejectReason && (
            <p className="text-xs rounded-md bg-destructive/8 border border-destructive/20 px-3 py-2 text-destructive">{t("pl_rejectedReason", { name: plan.decidedBy ?? "", reason: plan.rejectReason })}</p>
          )}
          {isSodBlocked(ws.me, plan) && <SodNotice />}
          <div className="flex flex-wrap gap-2">
            <Guarded denial={ws.can("submitPlan", { hireId: hire.id, status: plan.status, reminderEmpty: !plan.reminder.body.trim() })}>
              <Button size="sm" data-testid="button-submit-plan" onClick={() => { if (ws.submitPlan(hire.id)) toast.success(t("pl_submitted", { id: hire.id })); }}><Send />{t("pl_submit")}</Button>
            </Guarded>
            <Guarded denial={ws.can("decidePlan", decideCtx)}>
              <Button size="sm" className="bg-success text-primary-foreground border-success" data-testid="button-approve-plan" onClick={() => { if (ws.decidePlan(hire.id, true)) toast.success(t("pl_approved", { id: hire.id })); }}><ThumbsUp />{t("pl_approve")}</Button>
            </Guarded>
            <Guarded denial={ws.can("decidePlan", decideCtx)}>
              <Button size="sm" variant="outline" className="text-destructive" data-testid="button-reject-plan" onClick={() => setRejectOpen(true)}><ThumbsDown />{t("pl_reject")}</Button>
            </Guarded>
          </div>
        </div>
      </Panel>

      <Panel title={t("pl_history")}>
        {history.length === 0 ? <p className="text-xs text-muted-foreground">{t("pl_historyEmpty")}</p> : (
          <ol className="relative border-l border-border ml-1.5 space-y-3.5">
            {history.map((e) => (
              <li key={e.id} className="pl-4 relative">
                <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-card bg-primary" />
                <div className="flex flex-wrap items-baseline gap-x-2 text-[12.5px]">
                  <span className="font-semibold">{t(`action_${e.action}`)}</span>
                  <span className="text-muted-foreground">{e.person} · {t(`role_${e.role}`)}</span>
                  <span className="text-[11px] text-muted-foreground tabular ml-auto">{fmt(e.ts, "datetime")}</span>
                </div>
                <div className="mt-1"><ChangeCell entry={e} /></div>
                <span className="sr-only">{af.record(e)}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} item={t("record_plan", { ref: hire.id })}
        onConfirm={(r) => { if (ws.decidePlan(hire.id, false, r)) toast.success(t("pl_rejected", { id: hire.id })); }} />
    </div>
  );
}
