import { useState } from "react";
import { Paperclip } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/i18n/translations";
import type { EvidenceKind } from "@/lib/types";

interface Base { open: boolean; onOpenChange: (o: boolean) => void; reviewId: string }

export function ApproveDialog({ open, onOpenChange, reviewId, onConfirm }: Base & { onConfirm: () => void }) {
  const t = useT();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("decision.approveTitle", { id: reviewId })}</AlertDialogTitle>
          <AlertDialogDescription>{t("decision.approveBody")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="button-approve-cancel">{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction data-testid="button-approve-confirm" onClick={onConfirm}>{t("decision.approveConfirm")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RejectDialog({ open, onOpenChange, reviewId, onConfirm }: Base & { onConfirm: (reason: string) => void }) {
  const t = useT();
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setReason(""); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("decision.rejectTitle", { id: reviewId })}</DialogTitle>
          <DialogDescription>{t("decision.rejectBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">{t("decision.reason")} *</Label>
          <Textarea id="reject-reason" data-testid="input-reject-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("decision.reasonPh")} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button data-testid="button-reject-confirm" variant="destructive" disabled={!reason.trim()} onClick={() => { onConfirm(reason.trim()); setReason(""); }}>{t("decision.rejectConfirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CorrectionDialog({ open, onOpenChange, reviewId, initial, onConfirm }: Base & { initial: number | null; onConfirm: (amount: number) => void }) {
  const t = useT();
  const [amount, setAmount] = useState(initial != null ? String(initial) : "");
  const n = Number(amount);
  const valid = amount.trim() !== "" && Number.isFinite(n) && n >= 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("decision.correctionTitle", { id: reviewId })}</DialogTitle>
          <DialogDescription>{t("decision.correctionBody")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="corr-amount">{t("decision.amount")}</Label>
          <Input id="corr-amount" data-testid="input-correction-amount" type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="num" />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button data-testid="button-correction-confirm" disabled={!valid} onClick={() => onConfirm(n)}>{t("decision.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const KINDS: EvidenceKind[] = ["receipt", "folio", "approval", "timesheet", "email", "statement", "note"];

export function EvidenceDialog({ open, onOpenChange, onConfirm }: Omit<Base, "reviewId"> & { onConfirm: (e: { name: string; kind: EvidenceKind; description: string }) => void }) {
  const t = useT();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<EvidenceKind>("receipt");
  const [desc, setDesc] = useState("");
  const clear = () => { setName(""); setKind("receipt"); setDesc(""); };
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) clear(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t("evidenceForm.title")}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t("evidenceForm.file")} *</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-input bg-muted/40 px-3 py-2.5 text-sm transition-colors hover:border-primary/50 hover:bg-accent/10">
              <Paperclip className="h-4 w-4 text-muted-foreground" />
              <span className={name ? "font-medium text-foreground" : "text-muted-foreground"}>{name || t("evidenceForm.chooseFile")}</span>
              <input data-testid="input-evidence-file" type="file" className="sr-only" onChange={(e) => setName(e.target.files?.[0]?.name ?? "")} />
            </label>
          </div>
          <div className="space-y-1.5">
            <Label>{t("evidenceForm.kind")}</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as EvidenceKind)}>
              <SelectTrigger data-testid="select-evidence-kind"><SelectValue /></SelectTrigger>
              <SelectContent>{KINDS.map((k) => <SelectItem key={k} value={k}>{t(`evidenceForm.kinds.${k}`)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("evidenceForm.description")} *</Label>
            <Textarea data-testid="input-evidence-description" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={t("evidenceForm.descPh")} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
          <Button data-testid="button-evidence-confirm" disabled={!name || !desc.trim()} onClick={() => { onConfirm({ name, kind, description: desc.trim() }); clear(); }}>{t("evidenceForm.attach")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
