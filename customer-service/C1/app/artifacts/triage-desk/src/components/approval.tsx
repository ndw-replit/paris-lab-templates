import { useEffect, useMemo, useRef, useState } from "react";
import { useDraftReply } from "@workspace/api-client-react";
import type { DraftReplyInput } from "@workspace/api-client-react";
import { AlertTriangle, Check, CircleSlash, Lock, PackageCheck, RotateCw, Send, ShieldAlert, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GatedButton, Initials, StatusBadge, useAuditValue } from "@/components/kit";
import { useI18n } from "@/i18n";
import { useStore, type ApprovalRef } from "@/lib/store";
import { sodBlocked } from "@/lib/permissions";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

export function ItemEditor({ refItem, buildInput, warning }: {
  refItem: ApprovalRef; buildInput: (currentDraft: string) => DraftReplyInput["ticket"] | DraftReplyInput["problem"]; warning?: string;
}) {
  const { t, lang, fmtTime } = useI18n();
  const store = useStore();
  const item = refItem.kind === "reply"
    ? store.state.tickets.find((x) => x.id === refItem.id)?.reply
    : store.state.problems.find((x) => x.id === refItem.id)?.update;
  const [text, setText] = useState(item?.text ?? "");
  const [aiError, setAiError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const draft = useDraftReply();
  const key = `${refItem.kind}:${refItem.id}`;
  const serverText = item?.text ?? "";
  useEffect(() => { setText(serverText); setAiError(null); }, [key, serverText]);

  if (!item) return null;
  const draftPerm = refItem.kind === "reply" ? "reply.draft" : "update.draft";
  const submitPerm = refItem.kind === "reply" ? "reply.submit" : "update.submit";
  const locked = item.status === "submitted" || item.status === "approved";
  const canEdit = store.can(draftPerm) && !locked;
  const dirty = text !== item.text;

  const runAi = () => {
    setAiError(null);
    const ctx = buildInput(text);
    const input: DraftReplyInput = {
      mode: refItem.kind === "reply" ? "ticket" : "problem", language: lang, companyName: brand.companyName,
      authorName: store.person, authorRole: t(`role.${store.role}`), currentDraft: text || undefined,
      ...(refItem.kind === "reply" ? { ticket: ctx as DraftReplyInput["ticket"] } : { problem: ctx as DraftReplyInput["problem"] }),
    };
    draft.mutate({ data: input }, {
      onSuccess: (res) => {
        setText(res.text); setFlash(true); setTimeout(() => setFlash(false), 900);
        store.recordAiDraft(refItem, res.text.length);
      },
      onError: (err) => {
        const e = err as { data?: { error?: string } | null; message?: string };
        setAiError(e?.data?.error || e?.message || t("rp.aiError"));
      },
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusBadge status={item.status} />
          {dirty && canEdit && <span className="text-[11px] font-medium text-[hsl(38_70%_38%)]">{t("rp.unsaved")}</span>}
        </div>
        <div className="text-[11px] text-muted-foreground tnum">{t("common.due")} {fmtTime(item.due)}</div>
      </div>

      {item.status === "rejected" && item.rejectionReason && (
        <div className="rise rounded-lg border border-[hsl(4_50%_85%)] bg-[hsl(4_70%_97%)] p-3 text-[13px]">
          <div className="flex items-center gap-2 font-medium text-[hsl(4_60%_38%)]"><CircleSlash className="h-4 w-4" />{t("rp.rejectedBy", { person: item.decidedBy ?? "" })}</div>
          <p className="mt-1 text-foreground">{item.rejectionReason}</p>
          <p className="mt-1.5 text-[12px] text-muted-foreground">{t("rp.rejectedHint")}</p>
        </div>
      )}
      {item.status === "approved" && <ReadyBanner />}
      {locked && item.status === "submitted" && (
        <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-[12px] text-muted-foreground"><Lock className="h-3.5 w-3.5" />{t("rp.locked", { status: t("status.submitted").toLowerCase() })}</div>
      )}
      {warning && (
        <div className="flex items-start gap-2 rounded-lg border border-accent/60 bg-[hsl(var(--brand-accent-soft))] px-3 py-2 text-[12px] text-[hsl(38_60%_24%)]"><ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{warning}</div>
      )}

      <div className={cn("relative rounded-lg transition-shadow", flash && "ring-2 ring-accent")}>
        <Textarea data-testid="input-reply-text" value={text} onChange={(e) => setText(e.target.value)} disabled={!canEdit || draft.isPending}
          placeholder={t("rp.editorPh")} className="min-h-[220px] resize-y bg-card text-[13px] leading-relaxed" />
        {draft.isPending && (
          <div className="absolute inset-0 space-y-2 rounded-lg bg-card/90 p-4">
            {[92, 80, 86, 60, 74, 40].map((w, i) => <div key={i} className="h-2.5 animate-pulse rounded bg-primary/10" style={{ width: `${w}%`, animationDelay: `${i * 80}ms` }} />)}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tnum">{t("rp.chars", { n: text.length })}</span>
        <span>{t("rp.aiNote")}</span>
      </div>

      {aiError && (
        <div data-testid="text-ai-error" className="flex items-start justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
          <span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{aiError}</span>
          <Button size="sm" variant="outline" className="h-7" onClick={runAi} data-testid="button-ai-retry"><RotateCw className="h-3.5 w-3.5" />{t("common.retry")}</Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <GatedButton perm={draftPerm} blocked={locked ? t("deny.locked") : null} variant="outline" size="sm" onClick={runAi} disabled={draft.isPending} data-testid="button-ai-draft"
          className="border-accent/70 bg-[hsl(var(--brand-accent-soft))] text-primary hover:bg-accent/40">
          <Sparkles className={cn("h-3.5 w-3.5", draft.isPending && "animate-spin")} />{draft.isPending ? t("rp.aiDrafting") : t("rp.aiDraft")}
        </GatedButton>
        <div className="flex-1" />
        <GatedButton perm={draftPerm} blocked={locked ? t("deny.locked") : null} variant="outline" size="sm" disabled={!dirty} data-testid="button-save-reply"
          onClick={() => store.saveItem(refItem, text)}>{t("rp.save")}</GatedButton>
        <GatedButton perm={submitPerm} blocked={locked ? t("deny.locked") : !text.trim() ? t("deny.empty") : null} size="sm" data-testid="button-submit-reply"
          onClick={() => store.submitItem(refItem, text)}><Send className="h-3.5 w-3.5" />{t("rp.submit")}</GatedButton>
      </div>
      <div className="flex gap-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span>{t("rp.author")}: <b className="font-medium text-foreground">{item.createdBy ?? "—"}</b></span>
        <span>{t("rp.lastEdit")}: <b className="font-medium text-foreground">{item.lastEditedBy ?? "—"}</b></span>
      </div>
    </div>
  );
}

export function ReadyBanner() {
  const { t } = useI18n();
  return (
    <div className="pop flex items-start gap-2.5 rounded-lg border border-[hsl(152_30%_78%)] bg-[hsl(152_35%_95%)] px-3 py-2.5 text-[12px]">
      <PackageCheck className="mt-0.5 h-4 w-4 text-[hsl(152_45%_28%)]" />
      <div><div className="font-semibold text-[hsl(152_45%_22%)]">{t("rp.ready")}</div><div className="text-muted-foreground">{t("rp.readyBody")}</div></div>
    </div>
  );
}

export function ApprovalActions({ refItem }: { refItem: ApprovalRef }) {
  const { t } = useI18n();
  const store = useStore();
  const item = store.getItem(refItem);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!item) return null;
  const perm = refItem.kind === "reply" ? "reply.approve" : "update.approve";
  const sod = store.can(perm) && item.status === "submitted" && sodBlocked(item, store.person);
  const notSubmitted = item.status !== "submitted" ? t("ap.notSubmitted", { status: t(`status.${item.status}`) }) : null;
  const block = sod ? t("sod.tooltip") : notSubmitted;
  return (
    <div className="space-y-2.5">
      {sod && (
        <div data-testid="banner-sod" className="rise flex items-start gap-2 rounded-lg border border-accent/70 bg-[hsl(var(--brand-accent-soft))] px-3 py-2.5 text-[12px] text-[hsl(38_60%_22%)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /><span className="font-medium">{t("sod.banner")}</span>
        </div>
      )}
      <div className="flex gap-2">
        <GatedButton perm={perm} blocked={block} size="sm" data-testid="button-approve" onClick={() => store.approveItem(refItem)}
          className="bg-[hsl(152_40%_30%)] text-white hover:bg-[hsl(152_40%_26%)] active:scale-[.97] transition-transform"><Check className="h-3.5 w-3.5" />{t("ap.approve")}</GatedButton>
        <GatedButton perm={perm} blocked={block} size="sm" variant="outline" data-testid="button-reject" onClick={() => { setReason(""); setOpen(true); }}
          className="text-destructive hover:bg-destructive/5"><X className="h-3.5 w-3.5" />{t("ap.reject")}</GatedButton>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("ap.rejectTitle", { id: refItem.id })}</DialogTitle>
            <DialogDescription>{t("ap.rejectBody")}</DialogDescription>
          </DialogHeader>
          <label className="text-[12px] font-medium">{t("ap.reason")} *</label>
          <Textarea data-testid="input-reject-reason" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("ap.reasonPh")} className="min-h-[110px]" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button data-testid="button-confirm-reject" variant="destructive" disabled={!reason.trim()} onClick={() => { store.rejectItem(refItem, reason); setOpen(false); }}>{t("ap.confirmReject")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ItemHistory({ recordType, id }: { recordType: string | string[]; id: string }) {
  const { t, fmtDateTime } = useI18n();
  const { state } = useStore();
  const val = useAuditValue();
  const types = Array.isArray(recordType) ? recordType : [recordType];
  const entries = useMemo(() => state.audit.filter((e) => types.includes(e.recordType) && e.recordId === id).slice().reverse(), [state.audit, id, types.join()]);
  const listRef = useRef<HTMLOListElement>(null);
  return (
    <div>
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("rp.history")}</div>
      {entries.length === 0 ? <p className="text-[12px] text-muted-foreground">{t("rp.noHistory")}</p> : (
        <ol ref={listRef} className="relative space-y-3 border-l border-border pl-4">
          {entries.map((e) => (
            <li key={e.id} className="relative text-[12px]">
              <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary/60" />
              <div className="flex flex-wrap items-center gap-x-2">
                <Initials name={e.person} className="h-5 w-5 text-[9px]" />
                <span className="font-medium">{e.person}</span>
                <span className="text-muted-foreground">{t(`action.${e.action}`)}</span>
                <span className="ml-auto tnum text-[11px] text-muted-foreground">{fmtDateTime(e.ts)}</span>
              </div>
              {e.field && (e.before !== undefined || e.after !== undefined) && (
                <div className="mt-0.5 pl-7 text-muted-foreground">{t(`field.${e.field}`)}: {val(e, e.before)} → <span className="text-foreground">{val(e, e.after)}</span></div>
              )}
              {e.note && <div className="mt-0.5 pl-7 italic text-foreground/80">“{e.note}”</div>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
