import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2, Lock, Save, Send, ShieldAlert, Sparkles, XCircle } from "lucide-react";
import { useDraftLeadershipSummary } from "@workspace/api-client-react";
import { brand } from "@/config/brand";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { actions, getPerson, useAppState, useCurrentPerson, type Result } from "@/store/store";
import { canSummary, isSodBlocked } from "@/lib/permissions";
import { fmtDateTime, fmtMonth, scopeLabel } from "@/lib/format";
import { scenarioForecast, snapshotsInScope } from "@/lib/workforce";
import { GatedButton, StatusBadge } from "@/components/common/ui-bits";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const NONE = "__none";

export function SummaryPanel({ summaryId }: { summaryId: string }) {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const s = data.summaries.find((x) => x.id === summaryId);
  const [text, setText] = useState("");
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [aiApplied, setAiApplied] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const initFor = useRef<string | null>(null);
  const draft = useDraftLeadershipSummary();

  useEffect(() => {
    if (s && initFor.current !== s.id) {
      initFor.current = s.id;
      setText(s.text);
      setScenarioId(s.scenarioId);
      setAiApplied(false);
    }
  }, [s]);

  if (!s) return null;
  const dirty = text !== s.text || scenarioId !== s.scenarioId;
  const editGate = canSummary(person, "edit", s);
  const aiGate = canSummary(person, "ai_draft", s);
  const subGate0 = canSummary(person, "submit", s);
  const subGate = subGate0.allowed && dirty ? { allowed: false, reasonKey: "unsaved" as const } : subGate0;
  const apGate = canSummary(person, "approve", s);
  const sod = s.status === "submitted" && isSodBlocked(person, s);
  const scenarios = data.scenarios.filter((x) => s.scope === "All sites" || x.site === s.scope);
  const readOnly = !editGate.allowed;

  const feedback = (r: Result, title: string) => {
    if (r.ok) { toast({ title, description: `${s.id} · ${scopeLabel(s.scope, t)}` }); setFlash(title); setTimeout(() => setFlash(null), 1800); }
    else toast({ title: t.toasts.denied, description: r.reasonKey ? t.reasons[r.reasonKey] : undefined, variant: "destructive" });
  };

  const runAi = () => {
    const sc = scenarioId ? data.scenarios.find((x) => x.id === scenarioId) : null;
    draft.mutate({
      data: {
        language: lang, companyName: brand.companyName, scope: s.scope, month: s.month,
        snapshots: snapshotsInScope(s.scope, s.month), scenario: sc ? scenarioForecast(sc) : null,
      },
    }, {
      onSuccess: (res) => { setText(res.text); setAiApplied(true); toast({ title: t.toasts.aiReady, description: tpl(t.summary.model, { model: res.model }) }); },
    });
  };
  const err = draft.error as { data?: { error?: string } | null; message?: string } | null;

  return (
    <div className="space-y-4" data-testid={`summary-panel-${s.id}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground" data-testid="text-summary-id">{s.id}</span>
        <StatusBadge status={s.status} />
        {s.aiDrafted && <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary"><Sparkles className="size-3" />{t.summary.aiTag}</span>}
        <AnimatePresence>{flash && (
          <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
            <CheckCircle2 className="size-3.5" />{flash}
          </motion.span>
        )}</AnimatePresence>
        <span className="ml-auto text-[11px] text-muted-foreground">{scopeLabel(s.scope, t)} · {fmtMonth(s.month, t, true)}</span>
      </div>

      <div className="grid gap-x-4 gap-y-1 rounded-md bg-muted/50 px-3 py-2 text-[11.5px] text-muted-foreground sm:grid-cols-2">
        <span>{tpl(t.summary.createdBy, { name: getPerson(s.createdBy).name, date: fmtDateTime(s.createdAt, t) })}</span>
        <span>{tpl(t.summary.lastEdited, { name: getPerson(s.lastEditedBy).name, date: fmtDateTime(s.lastEditedAt, t) })}</span>
        {s.submittedAt && <span>{tpl(t.summary.submittedOn, { date: fmtDateTime(s.submittedAt, t) })}</span>}
        {s.status === "approved" && s.decidedBy && s.decidedAt && <span className="text-success">{tpl(t.summary.approvedBy, { name: getPerson(s.decidedBy).name, date: fmtDateTime(s.decidedAt, t) })}</span>}
      </div>

      {s.status === "rejected" && s.rejectionReason && (
        <div className="flex gap-2.5 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5" data-testid="text-rejection-reason">
          <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="text-[13px]">
            <p className="font-medium text-destructive">{s.decidedBy && s.decidedAt ? tpl(t.summary.rejectedBecause, { name: getPerson(s.decidedBy).name, date: fmtDateTime(s.decidedAt, t) }) : t.status.rejected}</p>
            <p className="mt-0.5 text-foreground">{s.rejectionReason}</p>
          </div>
        </div>
      )}
      {sod && (
        <div className="flex gap-2.5 rounded-md border border-accent bg-accent-soft px-3 py-2.5" data-testid="notice-sod">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
          <div className="text-[13px]"><p className="font-semibold">{t.summary.sodTitle}</p><p className="text-foreground/80">{t.summary.sodBody}</p></div>
        </div>
      )}
      {(s.status === "submitted" || s.status === "approved") && !sod && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" />{tpl(t.summary.lockedNotice, { status: t.status[s.status].toLowerCase() })}</p>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs">{t.summary.scenario}</Label>
        <Select value={scenarioId ?? NONE} onValueChange={(v) => setScenarioId(v === NONE ? null : v)} disabled={readOnly}>
          <SelectTrigger className="h-9 bg-card" data-testid="select-summary-scenario"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{t.summary.noScenario}</SelectItem>
            {scenarios.map((x) => <SelectItem key={x.id} value={x.id}>{x.id} · {x.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs">{t.summary.text}</Label>
          {dirty && <span className="text-[11px] font-medium text-warning">{t.summary.unsaved}</span>}
        </div>
        <div className="relative">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} readOnly={readOnly || draft.isPending} placeholder={t.summary.textPlaceholder}
            className="min-h-[220px] resize-y bg-card text-[13px] leading-relaxed" data-testid="input-summary-text" />
          {draft.isPending && (
            <div className="absolute inset-0 grid place-items-center rounded-md bg-card/80 backdrop-blur-[1px]">
              <span className="inline-flex items-center gap-2 text-[13px] font-medium text-primary"><Loader2 className="size-4 animate-spin" />{t.summary.drafting}</span>
            </div>
          )}
        </div>
        {aiApplied && dirty && <p className="text-[11.5px] text-primary">{t.summary.aiApplied}</p>}
        {draft.isError && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12.5px]" data-testid="error-ai">
            <AlertCircle className="size-4 shrink-0 text-destructive" />
            <span className="flex-1"><span className="font-medium">{t.summary.aiError}</span> {err?.data?.error ?? err?.message}</span>
            <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry">{t.common.retry}</Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <GatedButton gate={aiGate} variant="outline" size="sm" onClick={runAi} disabled={draft.isPending} data-testid="button-ai-draft">
          {draft.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}{draft.isPending ? t.summary.drafting : t.summary.draftAi}
        </GatedButton>
        <GatedButton gate={editGate} variant="outline" size="sm" disabled={!dirty || draft.isPending} data-testid="button-save-summary"
          onClick={() => { const r = actions.saveSummary(s.id, text, scenarioId, aiApplied); feedback(r, aiApplied ? t.toasts.savedAi : t.toasts.saved); if (r.ok) setAiApplied(false); }}>
          <Save />{t.summary.save}
        </GatedButton>
        <GatedButton gate={subGate} size="sm" data-testid="button-submit-summary" onClick={() => feedback(actions.submitSummary(s.id), t.toasts.submitted)}>
          <Send />{t.summary.submit}
        </GatedButton>
        <div className="ml-auto flex gap-2">
          <GatedButton gate={apGate} size="sm" variant="outline" className="border-destructive/40 text-destructive" data-testid="button-reject-summary" onClick={() => { setReason(""); setRejectOpen(true); }}>
            <XCircle />{t.summary.reject}
          </GatedButton>
          <GatedButton gate={apGate} size="sm" className="bg-[hsl(var(--success))] text-white" data-testid="button-approve-summary" onClick={() => feedback(actions.approveSummary(s.id), t.toasts.approved)}>
            <CheckCircle2 />{t.summary.approve}
          </GatedButton>
        </div>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t.summary.rejectTitle}</DialogTitle><DialogDescription>{t.summary.rejectBody}</DialogDescription></DialogHeader>
          <Label className="text-xs">{t.summary.rejectReason}</Label>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[100px]" data-testid="input-reject-reason" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>{t.common.cancel}</Button>
            <Button className="bg-destructive text-destructive-foreground" disabled={!reason.trim()} data-testid="button-confirm-reject"
              onClick={() => { feedback(actions.rejectSummary(s.id, reason), t.toasts.rejected); setRejectOpen(false); }}>{t.summary.rejectConfirm}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
