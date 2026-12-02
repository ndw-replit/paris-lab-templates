import { useState } from "react";
import { Check, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Gated } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { decideBlock, sodBlock } from "@/lib/permissions";
import { outcomeKey } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";
import type { HRRequest, Packet } from "@/lib/types";

export function SodLine({ packet }: { packet: Packet }) {
  const { t } = useT();
  return (
    <p className="text-[11.5px] text-muted-foreground" data-testid={`text-sod-${packet.requestId}`}>
      {t("sod.line", {
        prepared: personName(packet.createdBy) ?? t("packet.nobody"),
        edited: personName(packet.lastEditedBy) ?? t("packet.nobody"),
      })}
    </p>
  );
}

export function SodNotice({ packet }: { packet: Packet }) {
  const { t } = useT();
  const { me } = useStore();
  const sod = packet.status === "submitted" ? sodBlock(me.id, packet) : null;
  if (!sod) return null;
  return (
    <div className="flex items-start gap-2 rounded-md border border-accent bg-accent/15 px-3 py-2 text-[12.5px] text-accent-foreground" data-testid="notice-sod">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{t(sod)}</span>
    </div>
  );
}

export function DecisionButtons({ req, packet, size = "sm" }: { req: HRRequest; packet: Packet; size?: "sm" | "default" }) {
  const { t } = useT();
  const { me, approve, reject } = useStore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const block = decideBlock(me.id, req, packet);
  const reasonText = block ? t(block) : null;

  const doApprove = () => {
    approve(req.id);
    toast({ title: t("toast.approved", { id: req.id }), description: t("toast.approvedDesc", { outcome: t(outcomeKey(req.route)) }) });
  };
  const doReject = () => {
    if (!reason.trim()) { setError(t("validation.reasonRequired")); return; }
    reject(req.id, reason.trim());
    setOpen(false);
    setReason("");
    toast({ title: t("toast.rejected", { id: req.id }), description: reason.trim() });
  };

  return (
    <div className="flex items-center gap-2">
      <Gated reason={reasonText}>
        <Button size={size} disabled={!!block} onClick={doApprove} className="gap-1.5" data-testid={`button-approve-${req.id}`}>
          <Check className="h-3.5 w-3.5" /> {t("packet.approve")}
        </Button>
      </Gated>
      <Gated reason={reasonText}>
        <Button size={size} variant="outline" disabled={!!block} onClick={() => { setError(null); setOpen(true); }} className="gap-1.5" data-testid={`button-reject-${req.id}`}>
          <X className="h-3.5 w-3.5" /> {t("packet.reject")}
        </Button>
      </Gated>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("packet.rejectTitle", { id: req.id })}</DialogTitle>
            <DialogDescription>{t("packet.rejectBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">{t("packet.rejectReason")}</Label>
            <Textarea id="reject-reason" rows={4} value={reason} placeholder={t("packet.rejectHint")}
              onChange={(e) => { setReason(e.target.value); setError(null); }} data-testid="input-reject-reason" />
            {error && <p className="text-xs text-destructive" data-testid="error-reject-reason">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="destructive" onClick={doReject} data-testid="button-confirm-reject">{t("packet.reject")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
