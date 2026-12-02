import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, CheckCircle2, Pencil, Send, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { Proposal } from "@/data/seed";
import { approvalPlan } from "@/lib/checks";
import { approveProposal, rejectProposal, submitProposal, useApprovedWorld } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { Gate } from "@/components/kit";
import { useProposalRules } from "@/components/proposal-rules";
import { ProposalEditor } from "@/components/proposal-editor";

export function ApproveDialog({ p, open, onOpenChange }: { p: Proposal; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const world = useApprovedWorld();
  const plan = useMemo(() => approvalPlan(world, p), [world, p]);
  const confirm = () => {
    const r = approveProposal(p.id);
    onOpenChange(false);
    if (!r) return;
    if (r.unresolved.length) toast.warning(t("fx.approvedUnresolvedToast", { id: p.id, jobs: r.unresolved.join(", ") }));
    else toast.success(t("fx.approvedToast", { id: p.id, n: r.applied.length }));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-primary">{t("fx.approveTitle", { id: p.id })}</DialogTitle>
          <DialogDescription>{t("fx.approveBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {plan.crewLevel && <p className="text-[12px] text-muted-foreground">{t("fx.crewLevelNote")}</p>}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-pass">
              <CheckCircle2 className="size-4" />
              {t("fx.willApply")} ({plan.applicable.length})
            </div>
            {plan.applicable.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">{t("common.none")}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {plan.applicable.map((id) => (
                  <span key={id} className="rounded border border-pass/30 bg-pass/10 px-2 py-0.5 font-mono text-[12px] text-pass">
                    {id}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-fail">
              <XCircle className="size-4" />
              {t("fx.willNotApply")} ({plan.blocked.length})
            </div>
            {plan.blocked.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">{t("common.none")}</p>
            ) : (
              <ul className="space-y-1">
                {plan.blocked.map((b) => (
                  <li key={b.jobId} className="flex items-center justify-between rounded border border-fail/30 bg-fail/5 px-2 py-1 text-[12px]">
                    <span className="font-mono text-fail">{b.jobId}</span>
                    <span className="text-muted-foreground">{b.failing.map((f) => t(`check.${f}` as TKey)).join(", ")}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={confirm} data-testid="button-confirm-approve">
            <Check />
            {t("fx.approveConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RejectDialog({ p, open, onOpenChange }: { p: Proposal; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const confirm = () => {
    setTouched(true);
    if (!reason.trim()) return;
    rejectProposal(p.id, reason.trim());
    toast.success(t("fx.rejectedToast", { id: p.id }));
    setReason("");
    setTouched(false);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-primary">{t("fx.rejectTitle", { id: p.id })}</DialogTitle>
          <DialogDescription>{t("fx.rejectBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>{t("fx.rejectReason")}</Label>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("fx.rejectPh")} rows={4} data-testid="input-reject-reason" />
          {touched && !reason.trim() && <p className="text-[12px] text-fail">{t("fx.rejectRequired")}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button variant="destructive" onClick={confirm} data-testid="button-confirm-reject">
            <X />
            {t("fx.reject")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditProposalDialog({ p, open, onOpenChange }: { p: Proposal; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-primary">{t("fx.editTitle", { id: p.id })}</DialogTitle>
          <DialogDescription>{t(`type.${p.type}` as TKey)}</DialogDescription>
        </DialogHeader>
        {open && <ProposalEditor key={p.id + p.updatedAt} proposal={p} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

export function ProposalActionBar({ p, compact }: { p: Proposal; compact?: boolean }) {
  const t = useT();
  const r = useProposalRules(p);
  const [dlg, setDlg] = useState<null | "approve" | "reject" | "edit">(null);
  const size = "sm" as const;
  const iconOnly = compact;
  return (
    <div className={compact ? "flex flex-nowrap items-center gap-1.5" : "flex flex-wrap items-center gap-1.5"} onClick={(e) => e.stopPropagation()}>
      <Gate blocked={!r.canEdit} reason={r.editReason}>
        <Button size={size} variant="outline" disabled={!r.canEdit} onClick={() => setDlg("edit")} data-testid={`button-edit-${p.id}`} className={iconOnly ? "h-8 px-2" : ""}>
          <Pencil />
          {!iconOnly && t("fx.edit")}
        </Button>
      </Gate>
      <Gate blocked={!r.canSubmit} reason={r.submitReason}>
        <Button
          size={size}
          variant="outline"
          disabled={!r.canSubmit}
          className={iconOnly ? "h-8 px-2" : ""}
          onClick={() => {
            submitProposal(p.id);
            toast.success(t("fx.submittedToast", { id: p.id }));
          }}
          data-testid={`button-submit-${p.id}`}
        >
          <Send />
          {!iconOnly && t("fx.submit")}
        </Button>
      </Gate>
      <Gate blocked={!r.canReject} reason={r.rejectReason}>
        <Button size={size} variant="outline" disabled={!r.canReject} onClick={() => setDlg("reject")} className={iconOnly ? "h-8 px-2 text-fail" : "text-fail"} data-testid={`button-reject-${p.id}`}>
          <X />
          {!iconOnly && t("fx.reject")}
        </Button>
      </Gate>
      <Gate blocked={!r.canApprove} reason={r.approveReason}>
        <Button size={size} disabled={!r.canApprove} onClick={() => setDlg("approve")} className={iconOnly ? "h-8 px-2" : ""} data-testid={`button-approve-${p.id}`}>
          <Check />
          {!iconOnly && t("fx.approve")}
        </Button>
      </Gate>
      <ApproveDialog p={p} open={dlg === "approve"} onOpenChange={(o) => setDlg(o ? "approve" : null)} />
      <RejectDialog p={p} open={dlg === "reject"} onOpenChange={(o) => setDlg(o ? "reject" : null)} />
      <EditProposalDialog p={p} open={dlg === "edit"} onOpenChange={(o) => setDlg(o ? "edit" : null)} />
    </div>
  );
}
