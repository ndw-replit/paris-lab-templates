import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n";

export function RejectDialog({ open, onOpenChange, item, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; item: string; onConfirm: (reason: string) => void;
}) {
  const { t } = useT();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const invalid = !reason.trim();
  const close = (o: boolean) => { if (!o) { setReason(""); setTouched(false); } onOpenChange(o); };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("rj_title", { item })}</DialogTitle>
          <DialogDescription>{t("rj_body")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">{t("rj_reason")}</Label>
          <Textarea id="reject-reason" data-testid="input-reject-reason" rows={4} value={reason}
            onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} />
          {touched && invalid && <p className="text-xs text-destructive">{t("rj_required")}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>{t("cancel")}</Button>
          <Button variant="destructive" data-testid="button-confirm-reject"
            onClick={() => { setTouched(true); if (invalid) return; onConfirm(reason.trim()); close(false); }}>
            {t("rj_confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
