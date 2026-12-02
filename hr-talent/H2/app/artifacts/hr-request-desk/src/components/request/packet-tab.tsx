import { useEffect, useState } from "react";
import { BookOpen, Check, CircleDot, FileEdit, Info, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Gated, OutcomeBadge, StatusBadge } from "@/components/common";
import { DecisionButtons, SodLine, SodNotice } from "@/components/actions/decision";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { can, packetEditBlock, reviseBlock, submitBlock } from "@/lib/permissions";
import { isPrepared } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";
import { DESTINATIONS, type AuditAction, type Destination, type HRRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

const EVENT_ICON: Partial<Record<AuditAction, typeof Check>> = {
  create: CircleDot, edit: FileEdit, ai_draft: Sparkles, submit: Send, approve: Check, reject: X, revise: RotateCcw,
};

export function PacketTab({ req }: { req: HRRequest }) {
  const { t, fmtDateTime } = useT();
  const { me, state, prepare, savePacket, submitPacket, revise } = useStore();
  const { toast } = useToast();
  const packet = state.packets[req.id];
  const [text, setText] = useState(packet.text);
  const [dest, setDest] = useState<Destination>(packet.destination);
  useEffect(() => { setText(packet.text); setDest(packet.destination); }, [req.id, packet.text, packet.destination]);

  const prepared = isPrepared(packet);
  const editBlock = packetEditBlock(me.id, req, packet);
  const dirty = text !== packet.text || dest !== packet.destination;
  const sBlock = submitBlock(me.id, req, packet, text);
  const rBlock = reviseBlock(me.id, req, packet);
  const prepBlock = can(me.id, "prepare", req);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-muted-foreground">{t("packet.status")}</span>
          <StatusBadge status={packet.status} />
          {packet.status === "approved" && <OutcomeBadge route={req.route} />}
        </div>
        {packet.aiCitation && (
          <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground"><BookOpen className="h-3 w-3" />{t("packet.aiCitation", { section: packet.aiCitation })}</span>
        )}
      </div>

      {!prepared && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-primary/30 bg-primary/[0.03] px-3 py-2.5">
          <p className="text-[12.5px] text-muted-foreground">{t("packet.notPrepared")}</p>
          <Gated reason={prepBlock ? t(prepBlock) : null}>
            <Button size="sm" variant="outline" disabled={!!prepBlock} onClick={() => { prepare([req.id]); toast({ title: t("toast.preparedOne", { id: req.id }) }); }} data-testid="button-prepare-packet">
              {t("packet.prepare")}
            </Button>
          </Gated>
        </div>
      )}

      {packet.status === "rejected" && packet.rejectionReason && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[12.5px] text-destructive" data-testid="text-rejection">
          {t("packet.rejectedBecause", { name: personName(packet.decidedBy) ?? "", reason: packet.rejectionReason })}
        </div>
      )}

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="packet-text">{t("packet.textLabel")}</Label>
          <Textarea id="packet-text" rows={8} value={text} disabled={!!editBlock} placeholder={t("packet.textHint")}
            onChange={(e) => setText(e.target.value)} className="bg-card text-[13px] leading-relaxed" data-testid="input-packet-text" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Label>{t("packet.destination")}</Label>
            <Select value={dest} onValueChange={(v) => setDest(v as Destination)} disabled={!!editBlock}>
              <SelectTrigger className="h-9 w-72 text-[13px]" data-testid="select-destination"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DESTINATIONS.map((d) => <SelectItem key={d} value={d}>{t(`dest.${d}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            {packet.status === "rejected" && (
              <Gated reason={rBlock ? t(rBlock) : null}>
                <Button variant="outline" size="sm" disabled={!!rBlock} className="gap-1.5" onClick={() => { revise(req.id); toast({ title: t("toast.revised", { id: req.id }) }); }} data-testid="button-revise">
                  <RotateCcw className="h-3.5 w-3.5" />{t("packet.revise")}
                </Button>
              </Gated>
            )}
            <Gated reason={editBlock ? t(editBlock) : !dirty ? t("reason.unchanged") : null}>
              <Button variant="outline" size="sm" disabled={!!editBlock || !dirty} onClick={() => { savePacket(req.id, text, dest); toast({ title: t("toast.packetSaved"), description: req.id }); }} data-testid="button-save-packet">
                {t("packet.save")}
              </Button>
            </Gated>
            <Gated reason={sBlock ? t(sBlock) : null}>
              <Button size="sm" disabled={!!sBlock} className="gap-1.5" onClick={() => { submitPacket(req.id, text, dest); toast({ title: t("toast.submitted", { id: req.id }), description: t(`dest.${dest}`) }); }} data-testid="button-submit-packet">
                <Send className="h-3.5 w-3.5" />{t("packet.submit")}
              </Button>
            </Gated>
          </div>
        </div>
      </div>

      <section className="space-y-3 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("packet.approval")}</h3>
          <DecisionButtons req={req} packet={packet} />
        </div>
        <SodLine packet={packet} />
        <SodNotice packet={packet} />
        {packet.status === "approved" && packet.decidedAt && (
          <p className="text-[12.5px] text-success">{t("packet.approvedBy", { name: personName(packet.decidedBy) ?? "", time: fmtDateTime(packet.decidedAt) })}</p>
        )}
        {packet.status === "submitted" && packet.submittedAt && (
          <p className="text-[12.5px] text-muted-foreground">{t("packet.submittedBy", { name: personName(packet.submittedBy) ?? "", time: fmtDateTime(packet.submittedAt) })}</p>
        )}
        <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t("packet.scope")}</p>
      </section>

      {packet.clarificationsRequested.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="text-muted-foreground">{t("packet.clarifications")}:</span>
          {packet.clarificationsRequested.map((f) => <span key={f} className="rounded-full bg-accent/25 px-2 py-0.5 text-accent-foreground">{t(`missing.${f}`)}</span>)}
        </div>
      )}

      <section>
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("packet.timeline")}</h3>
        {packet.events.length === 0 ? (
          <p className="text-[12.5px] italic text-muted-foreground">{t("packet.noEvents")}</p>
        ) : (
          <ol className="relative space-y-3 border-l border-border pl-5">
            {[...packet.events].reverse().map((ev) => {
              const Icon = EVENT_ICON[ev.action] ?? CircleDot;
              return (
                <li key={ev.id} className="relative">
                  <span className={cn("absolute -left-[29px] flex h-[18px] w-[18px] items-center justify-center rounded-full border bg-card",
                    ev.action === "approve" ? "border-success text-success" : ev.action === "reject" ? "border-destructive text-destructive" : "border-primary/30 text-primary")}>
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <p className="text-[12.5px]"><span className="font-medium">{t(`action.${ev.action}`)}</span> <span className="text-muted-foreground">· {personName(ev.by)} · {fmtDateTime(ev.at)}</span></p>
                  {ev.note && <p className="mt-0.5 text-[12px] text-muted-foreground">{ev.note}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
