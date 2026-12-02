import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Gate } from "@/components/common";
import { useI18n } from "@/i18n";
import { can } from "@/lib/permissions";
import { INTENTS } from "@/lib/scoring";
import { useStore } from "@/store";
import { useToast } from "@/hooks/use-toast";
import type { Intent, Region } from "@/store/types";

export const REGIONS: Region[] = ["Lyon", "Grenoble", "Annecy", "Saint-Etienne"];

interface Props {
  onCreated?: (id: string) => void;
  fixedIntent?: Intent;
  viaLandingPage?: boolean;
  submitLabel?: string;
  variant?: "app" | "landing";
}

export function LeadForm({ onCreated, fixedIntent, viaLandingPage, submitLabel, variant = "app" }: Props) {
  const { person, createLead } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const perm = can(person, "create_lead");
  const [f, setF] = useState({ organisation: "", contactName: "", contactEmail: "", pupils: "", region: "Lyon" as Region, intent: (fixedIntent ?? "requested_call") as Intent });
  const [err, setErr] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!perm.ok) return;
    const pupils = Number(f.pupils);
    if (!f.organisation.trim() || !f.contactName.trim()) return setErr(t("form.errRequired"));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.contactEmail)) return setErr(t("form.errEmail"));
    if (!Number.isFinite(pupils) || pupils <= 0) return setErr(t("form.errPupils"));
    const id = createLead({ organisation: f.organisation.trim(), contactName: f.contactName.trim(), contactEmail: f.contactEmail.trim(), pupils, region: f.region, intent: f.intent, viaLandingPage });
    toast({ title: viaLandingPage ? t("toast.callRequestCreated") : t("toast.leadCreated"), description: `${id} · ${f.organisation.trim()}` });
    setF({ ...f, organisation: "", contactName: "", contactEmail: "", pupils: "" });
    setErr(null);
    onCreated?.(id);
  };

  const field = variant === "landing" ? "h-9 bg-card border-[hsl(var(--primary)/.2)]" : "h-9";
  const dis = !perm.ok;
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3" data-testid="form-lead">
      <div className="col-span-2 space-y-1"><Label className="text-xs">{t("form.organisation")}</Label><Input className={field} disabled={dis} value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} data-testid="input-organisation" /></div>
      <div className="space-y-1"><Label className="text-xs">{t("form.contactName")}</Label><Input className={field} disabled={dis} value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} data-testid="input-contact-name" /></div>
      <div className="space-y-1"><Label className="text-xs">{t("form.contactEmail")}</Label><Input className={field} type="email" disabled={dis} value={f.contactEmail} onChange={(e) => setF({ ...f, contactEmail: e.target.value })} data-testid="input-contact-email" /></div>
      <div className="space-y-1"><Label className="text-xs">{t("form.pupils")}</Label><Input className={field} type="number" min={1} disabled={dis} value={f.pupils} onChange={(e) => setF({ ...f, pupils: e.target.value })} data-testid="input-pupils" /></div>
      <div className="space-y-1">
        <Label className="text-xs">{t("form.region")}</Label>
        <Select value={f.region} onValueChange={(v) => setF({ ...f, region: v as Region })} disabled={dis}>
          <SelectTrigger className={field} data-testid="select-region"><SelectValue /></SelectTrigger>
          <SelectContent>{REGIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {!fixedIntent && (
        <div className="col-span-2 space-y-1">
          <Label className="text-xs">{t("form.lastAction")}</Label>
          <Select value={f.intent} onValueChange={(v) => setF({ ...f, intent: v as Intent })} disabled={dis}>
            <SelectTrigger className={field} data-testid="select-intent"><SelectValue /></SelectTrigger>
            <SelectContent>{INTENTS.map((i) => <SelectItem key={i} value={i}>{t(`intent.${i}`)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      )}
      {err && <p className="col-span-2 text-xs text-destructive" data-testid="text-form-error">{err}</p>}
      <div className="col-span-2">
        <Gate result={perm}>
          <Button type="submit" disabled={dis} className={variant === "landing" ? "w-full bg-accent text-accent-foreground hover:bg-accent/90" : "w-full"} data-testid="button-submit-lead">
            {submitLabel ?? t("leads.create")}
          </Button>
        </Gate>
      </div>
    </form>
  );
}

export function NewLeadDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t("leads.newTitle")}</DialogTitle>
          <DialogDescription>{t("leads.newBody")}</DialogDescription>
        </DialogHeader>
        <LeadForm onCreated={(id) => { onOpenChange(false); onCreated(id); }} />
        <DialogFooter className="hidden" />
      </DialogContent>
    </Dialog>
  );
}
