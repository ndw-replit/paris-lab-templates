import { useEffect, useState, type ReactNode } from "react";
import { HelpCircle, MessageSquareMore } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dash, Gated, Initials, RouteBadge } from "@/components/common";
import { AllowanceButton, ConfirmDirectorButton, EditRoutingButton } from "@/components/actions/route-actions";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { assignBlock, can } from "@/lib/permissions";
import { missingFields, rationaleKey } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";
import type { HRRequest, MissingField, PersonId } from "@/lib/types";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[180px_1fr] items-start gap-3 border-b border-border/60 py-2.5 last:border-0">
      <dt className="pt-0.5 text-[12px] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-[13px]">{children}</dd>
    </div>
  );
}

export function RequestTab({ req }: { req: HRRequest }) {
  const { t, fmtEur, fmtDateTime } = useT();
  const { me, state, saveNotes, assignHandler, requestClarification } = useStore();
  const { toast } = useToast();
  const packet = state.packets[req.id];
  const [notes, setNotes] = useState(req.notes);
  useEffect(() => setNotes(req.notes), [req.id, req.notes]);

  const notesBlock = can(me.id, "editNotes", req);
  const missing = missingFields(req).filter((f) => f !== "remainingAllowance");

  const clarify = (f: MissingField) => {
    requestClarification(req.id, f);
    toast({ title: t("toast.clarification", { field: t(`missing.${f}`) }), description: req.id });
  };

  const handlerOptions: PersonId[] = ["amelie", "lucie"];

  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("drawer.source")}</h3>
        <dl>
          <Field label={t("drawer.sourceType")}><span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px]">{req.sourceText}</span></Field>
          <Field label={t("col.amount")}>{req.amountEur !== null ? <span className="font-medium tabular-nums">{fmtEur(req.amountEur)}</span> : <Dash />}</Field>
          {missing.map((f) => {
            const requested = packet.clarificationsRequested.includes(f);
            return (
              <Field key={f} label={t(`missing.${f}`)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="italic text-muted-foreground">{t("common.notProvided")}</span>
                  {requested ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/25 px-2 py-0.5 text-[11px] font-medium text-accent-foreground" data-testid={`badge-clarification-${f}`}>
                      <MessageSquareMore className="h-3 w-3" /> {t("drawer.clarificationRequested")}
                    </span>
                  ) : (
                    <Gated reason={notesBlock ? t(notesBlock) : null}>
                      <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-[12px] text-primary" disabled={!!notesBlock} onClick={() => clarify(f)} data-testid={`button-clarify-${f}`}>
                        <HelpCircle className="h-3.5 w-3.5" /> {t("drawer.requestClarification")}
                      </Button>
                    </Gated>
                  )}
                </div>
              </Field>
            );
          })}
          {req.type === "training" && req.route === "budget" || req.allowance ? (
            <Field label={t("missing.remainingAllowance")}>
              {req.allowance ? (
                <div>
                  <span className="font-medium">{t("drawer.allowanceRecorded", { amount: fmtEur(req.allowance.remaining), name: personName(req.allowance.by) ?? "" })}</span>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">{req.allowance.note}</p>
                </div>
              ) : (
                <span className="font-medium text-warning" data-testid="text-allowance-not-confirmed">{t("common.notConfirmed")}</span>
              )}
            </Field>
          ) : null}
        </dl>
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("drawer.routing")}</h3>
          <RouteBadge route={req.route} />
        </div>
        <p className="text-[13px] text-foreground/90">{t(rationaleKey(req))}</p>
        {req.directorConfirmed && (
          <p className="mt-1 text-[12px] text-muted-foreground">{t("drawer.directorConfirmedBy", { name: personName(req.directorConfirmed.by) ?? "", time: fmtDateTime(req.directorConfirmed.at) })}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <EditRoutingButton req={req} />
          {req.type === "training" && <AllowanceButton req={req} />}
          <ConfirmDirectorButton req={req} />
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("drawer.handler")}</h3>
        <div className="flex items-center gap-3">
          {req.handler ? <Initials name={personName(req.handler)!} /> : <span className="inline-flex h-7 w-7 rounded-full border border-dashed border-muted-foreground/40" />}
          <Select value={req.handler ?? ""} onValueChange={(v) => {
            assignHandler(req.id, v as PersonId);
            toast({ title: t("toast.assigned", { id: req.id, name: personName(v as PersonId) ?? "" }) });
          }}>
            <SelectTrigger className="h-8 w-64 text-[13px]" disabled={!!can(me.id, "assign", req)} data-testid="select-handler">
              <SelectValue placeholder={t("common.unassigned")} />
            </SelectTrigger>
            <SelectContent>
              {handlerOptions.map((pid) => {
                const b = assignBlock(me.id, req, pid);
                return (
                  <SelectItem key={pid} value={pid} disabled={!!b}>
                    {personName(pid)}{b ? ` · ${t(b)}` : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          {can(me.id, "assign", req) && <span className="text-[11.5px] text-muted-foreground">{t(can(me.id, "assign", req)!)}</span>}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("drawer.notes")}</h3>
        <Textarea rows={4} value={notes} disabled={!!notesBlock} placeholder={notesBlock ? t("drawer.noNotes") : t("drawer.notesHint")}
          onChange={(e) => setNotes(e.target.value)} data-testid="input-notes" className="bg-card text-[13px]" />
        <div className="mt-2 flex justify-end">
          <Gated reason={notesBlock ? t(notesBlock) : notes === req.notes ? t("reason.unchanged") : null}>
            <Button size="sm" disabled={!!notesBlock || notes === req.notes}
              onClick={() => { saveNotes(req.id, notes); toast({ title: t("toast.notesSaved"), description: req.id }); }}
              data-testid="button-save-notes">{t("drawer.saveNotes")}</Button>
          </Gated>
        </div>
      </section>
    </div>
  );
}
