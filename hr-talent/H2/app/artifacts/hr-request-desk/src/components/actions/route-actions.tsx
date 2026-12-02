import { useState } from "react";
import { BadgeCheck, GitBranch, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Gated, ROUTE_TONE } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { allowanceBlock, confirmDirectorBlock, routeEditBlock } from "@/lib/permissions";
import { routeMoveBlock } from "@/lib/routing";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ROUTES, type HRRequest, type RouteId } from "@/lib/types";

export function EditRoutingButton({ req, size = "sm", variant = "outline" }: { req: HRRequest; size?: "sm" | "default"; variant?: "outline" | "ghost" }) {
  const { t } = useT();
  const { me, state, changeRoute } = useStore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<RouteId>(req.route);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const block = routeEditBlock(me.id, req, state.packets[req.id]);

  const save = () => {
    if (to === req.route) return setError(t("validation.routeSame"));
    const mv = routeMoveBlock(req, to);
    if (mv) return setError(t(mv));
    if (!reason.trim()) return setError(t("validation.reasonRequired"));
    changeRoute(req.id, to, reason.trim());
    setOpen(false);
    toast({ title: t("toast.routeChanged", { id: req.id, route: t(`route.${to}`) }), description: reason.trim() });
  };

  return (
    <>
      <Gated reason={block ? t(block) : null}>
        <Button size={size} variant={variant} disabled={!!block} className="gap-1.5"
          onClick={(e) => { e.stopPropagation(); setTo(req.route); setReason(""); setError(null); setOpen(true); }}
          data-testid={`button-edit-routing-${req.id}`}>
          <GitBranch className="h-3.5 w-3.5" /> {t("drawer.editRouting")}
        </Button>
      </Gated>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>{t("dialog.routeTitle", { id: req.id })}</DialogTitle>
            <DialogDescription>{t("dialog.routeBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("dialog.newRoute")}</Label>
              <div className="grid grid-cols-2 gap-2">
                {ROUTES.map((r) => {
                  const mv = routeMoveBlock(req, r);
                  return (
                    <button key={r} type="button" onClick={() => { setTo(r); setError(null); }}
                      data-testid={`option-route-${r}`}
                      className={cn("flex items-center gap-2 rounded-md border px-3 py-2 text-left text-[13px] transition-colors",
                        to === r ? "border-primary bg-primary/[0.06] font-medium text-primary" : "border-border hover:bg-muted",
                        mv && "opacity-60")}>
                      <span className={cn("h-3 w-1 rounded-full", ROUTE_TONE[r].bar)} />
                      {t(`route.${r}`)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="route-reason">{t("dialog.reason")}</Label>
              <Textarea id="route-reason" rows={3} value={reason} placeholder={t("dialog.reasonHint")}
                onChange={(e) => { setReason(e.target.value); setError(null); }} data-testid="input-route-reason" />
            </div>
            {error && <p className="text-xs text-destructive" data-testid="error-route">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={save} data-testid="button-save-route">{t("dialog.routeSave")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AllowanceButton({ req, size = "sm", variant = "outline" }: { req: HRRequest; size?: "sm" | "default"; variant?: "outline" | "ghost" }) {
  const { t, fmtEur } = useT();
  const { me, recordAllowance } = useStore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const block = allowanceBlock(me.id, req);

  const save = () => {
    const n = Number(amount.replace(",", "."));
    if (!amount.trim() || !Number.isFinite(n) || n < 0) return setError(t("validation.amountRequired"));
    if (!note.trim()) return setError(t("validation.noteRequired"));
    recordAllowance(req.id, n, note.trim());
    setOpen(false);
    toast({ title: t("toast.allowance", { id: req.id }), description: fmtEur(n) });
  };

  return (
    <>
      <Gated reason={block ? t(block) : null}>
        <Button size={size} variant={variant} disabled={!!block} className="gap-1.5"
          onClick={(e) => { e.stopPropagation(); setAmount(req.allowance ? String(req.allowance.remaining) : ""); setNote(req.allowance?.note ?? ""); setError(null); setOpen(true); }}
          data-testid={`button-allowance-${req.id}`}>
          <Wallet className="h-3.5 w-3.5" /> {t("drawer.recordAllowance")}
        </Button>
      </Gated>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>{t("dialog.allowanceTitle", { id: req.id })}</DialogTitle>
            <DialogDescription>{t("dialog.allowanceBody")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {req.amountEur !== null && (
              <p className="rounded-md bg-muted px-3 py-2 text-[13px]">{t("dialog.requested", { amount: fmtEur(req.amountEur) })}</p>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="allow-amount">{t("dialog.remaining")}</Label>
              <Input id="allow-amount" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} data-testid="input-allowance-amount" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="allow-note">{t("dialog.evidence")}</Label>
              <Textarea id="allow-note" rows={3} value={note} placeholder={t("dialog.evidenceHint")} onChange={(e) => { setNote(e.target.value); setError(null); }} data-testid="input-allowance-note" />
            </div>
            {error && <p className="text-xs text-destructive" data-testid="error-allowance">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={save} data-testid="button-save-allowance">{t("dialog.allowanceSave")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ConfirmDirectorButton({ req, size = "sm" }: { req: HRRequest; size?: "sm" | "default" }) {
  const { t } = useT();
  const { me, confirmDirector } = useStore();
  const { toast } = useToast();
  if (req.route !== "director") return null;
  if (req.directorConfirmed) {
    return (
      <span className="pop-in inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success" data-testid={`badge-director-confirmed-${req.id}`}>
        <BadgeCheck className="h-3.5 w-3.5" /> {t("drawer.directorConfirmed")}
      </span>
    );
  }
  const block = confirmDirectorBlock(me.id, req);
  return (
    <Gated reason={block ? t(block) : null}>
      <Button size={size} variant="outline" disabled={!!block} className="gap-1.5"
        onClick={(e) => { e.stopPropagation(); confirmDirector(req.id); toast({ title: t("toast.directorConfirmed", { id: req.id }) }); }}
        data-testid={`button-confirm-director-${req.id}`}>
        <BadgeCheck className="h-3.5 w-3.5" /> {t("drawer.confirmDirector")}
      </Button>
    </Gated>
  );
}
