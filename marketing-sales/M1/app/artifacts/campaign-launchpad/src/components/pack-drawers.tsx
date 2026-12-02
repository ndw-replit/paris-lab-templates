import { useEffect, useMemo, useState } from "react";
import { useDraftCallOpeners } from "@workspace/api-client-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, Gate, LeadId, PackStatusBadge } from "@/components/common";
import { useScoreReason } from "@/components/lead-controls";
import { brand } from "@/config/brand";
import { useI18n } from "@/i18n";
import { can, isSodBlocked, type PermResult } from "@/lib/permissions";
import { scoreLead } from "@/lib/scoring";
import { useStore } from "@/store";
import { useToast } from "@/hooks/use-toast";
import type { Opener, Pack } from "@/store/types";
import { AlertTriangle, Check, Lock, RotateCw, Scale, Send, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

function PackMeta({ pack }: { pack: Pack }) {
  const { personById } = useStore();
  const { t, dateTime } = useI18n();
  const c = personById(pack.createdBy);
  const e = personById(pack.lastEditedBy);
  const d = personById(pack.decidedBy);
  return (
    <div className="grid grid-cols-2 gap-3 text-xs">
      <div><p className="text-muted-foreground">{t("pack.createdBy")}</p><p className="mt-0.5 flex items-center gap-1.5 font-medium"><Avatar person={c} size="xs" />{c?.firstName} {c?.lastName}</p><p className="tnum text-muted-foreground">{dateTime(pack.createdAt)}</p></div>
      <div><p className="text-muted-foreground">{t("pack.lastEditedBy")}</p><p className="mt-0.5 flex items-center gap-1.5 font-medium"><Avatar person={e} size="xs" />{e?.firstName} {e?.lastName}</p><p className="tnum text-muted-foreground">{dateTime(pack.lastEditedAt)}</p></div>
      {d && pack.decidedAt && (
        <div className="col-span-2"><p className="text-muted-foreground">{t("pack.decidedBy")}</p><p className="mt-0.5 flex items-center gap-1.5 font-medium"><Avatar person={d} size="xs" />{d.firstName} {d.lastName} · <span className="tnum font-normal text-muted-foreground">{dateTime(pack.decidedAt)}</span></p></div>
      )}
    </div>
  );
}

function RejectionNote({ pack }: { pack: Pack }) {
  const { t } = useI18n();
  if (pack.status !== "rejected" || !pack.rejectReason) return null;
  return (
    <div className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm" data-testid="text-reject-reason">
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">{t("pack.rejectReason")}</p>
      <p className="leading-relaxed">{pack.rejectReason}</p>
    </div>
  );
}

export function PackEditor({ packId, onClose }: { packId: string | null; onClose: () => void }) {
  const { state, person, savePack, submitPack } = useStore();
  const { t, lang, num } = useI18n();
  const { toast } = useToast();
  const reason = useScoreReason();
  const pack = state.packs.find((p) => p.id === packId) ?? null;
  const campaign = state.campaigns.find((c) => c.id === pack?.campaignId);
  const [openers, setOpeners] = useState<Opener[]>([]);
  const [aiIds, setAiIds] = useState<string[]>([]);
  const [loadingIds, setLoadingIds] = useState<string[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const draft = useDraftCallOpeners();

  useEffect(() => {
    if (pack) {
      setOpeners(pack.openers.map((o) => ({ ...o })));
      setAiIds([]);
      setAiError(null);
    }
    // re-init only when another pack is opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packId]);

  const leadsById = useMemo(() => new Map(state.leads.map((l) => [l.id, l])), [state.leads]);
  if (!pack) return <Sheet open={false} />;

  const editPerm = can(person, "edit_openers", { pack });
  const aiPerm = can(person, "draft_ai", { pack });
  const submitPerm = can(person, "submit_pack", { pack });
  const eligible = openers.filter((o) => can(person, "edit_openers", { pack, lead: leadsById.get(o.leadId) }).ok);
  const dirty = JSON.stringify(openers) !== JSON.stringify(pack.openers);
  const allFilled = openers.length === 5 && openers.every((o) => o.text.trim().length > 0);
  const submitGate: PermResult = submitPerm.ok && !allFilled ? { ok: false, reason: "openersIncomplete" } : submitPerm;

  const runDraft = () => {
    if (!campaign) return;
    const targets = eligible.map((o) => leadsById.get(o.leadId)!).filter(Boolean);
    if (!targets.length) return;
    setAiError(null);
    setLoadingIds(targets.map((l) => l.id));
    draft.mutate(
      {
        data: {
          language: lang,
          campaign: { companyName: brand.companyName, headline: pack.copy.headline, offer: pack.copy.offer, audience: pack.copy.audience, callToAction: pack.copy.callToAction },
          leads: targets.map((l) => ({ leadId: l.id, organisation: l.organisation, pupils: l.pupils, intent: l.intent, region: l.region, score: scoreLead(l).total })),
        },
      },
      {
        onSuccess: (res) => {
          const got = res.openers.filter((o) => targets.some((l) => l.id === o.leadId) && o.opener.trim());
          setOpeners((cur) => cur.map((o) => {
            const d = got.find((g) => g.leadId === o.leadId);
            return d ? { ...o, text: d.opener.trim(), source: "ai" } : o;
          }));
          setAiIds((cur) => Array.from(new Set([...cur, ...got.map((g) => g.leadId)])));
          setLoadingIds([]);
          toast({ title: t("toast.aiDrafted", { n: got.length }), description: t("toast.aiDraftedBody", { model: res.model }) });
        },
        onError: (err) => {
          setLoadingIds([]);
          setAiError(err.data?.error ?? err.message ?? t("ai.errorGeneric"));
        },
      },
    );
  };

  const save = () => {
    savePack(pack.id, openers, aiIds.filter((id) => openers.find((o) => o.leadId === id)?.source === "ai"));
    setAiIds([]);
    toast({ title: pack.status === "rejected" ? t("toast.packBackToDraft") : t("toast.packSaved"), description: pack.week });
  };
  const submit = () => {
    submitPack(pack.id, openers, aiIds);
    setAiIds([]);
    toast({ title: t("toast.packSubmitted"), description: t("toast.packSubmittedBody", { week: pack.week }) });
    onClose();
  };

  return (
    <Sheet open={!!pack} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[680px]" data-testid="drawer-pack-editor">
        <SheetHeader className="border-b bg-secondary/40 px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{pack.week}</span>
            <PackStatusBadge status={pack.status} testId="status-pack" />
          </div>
          <SheetTitle className="text-lg">{t("pack.editTitle", { week: pack.week })}</SheetTitle>
          <SheetDescription>{t("pack.editBody")}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-6 py-5">
          <PackMeta pack={pack} />
          <RejectionNote pack={pack} />
          {!editPerm.ok && editPerm.reason === "packLocked" && (
            <div className="flex items-start gap-2 rounded-md border bg-muted/60 p-3 text-xs" data-testid="text-pack-locked">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t("deny.packLocked")}
            </div>
          )}
          {person.role === "sales_exec" && editPerm.ok && (
            <p className="rounded-md border border-accent/60 bg-accent/15 p-3 text-xs">{t("pack.assignedOnlyNote", { n: eligible.length })}</p>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("pack.openers")}</p>
            <Gate result={aiPerm.ok && !eligible.length ? { ok: false, reason: "assignedElsewhere" } : aiPerm}>
              <Button size="sm" variant="outline" className="border-accent bg-accent/20 hover:bg-accent/40" disabled={!aiPerm.ok || !eligible.length || draft.isPending} onClick={runDraft} data-testid="button-draft-openers">
                {draft.isPending ? <RotateCw className="animate-spin" /> : <Sparkles />} {draft.isPending ? t("ai.drafting") : t("ai.draft")}
              </Button>
            </Gate>
          </div>
          {aiError && (
            <div className="flex items-start justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs" data-testid="text-ai-error">
              <span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" /><span><span className="font-semibold">{t("ai.errorTitle")}</span> {aiError}</span></span>
              <Button size="sm" variant="outline" onClick={runDraft} data-testid="button-retry-draft"><RotateCw /> {t("common.retry")}</Button>
            </div>
          )}

          <ol className="space-y-3">
            {openers.map((o, i) => {
              const lead = leadsById.get(o.leadId);
              const perm = can(person, "edit_openers", { pack, lead });
              const loading = loadingIds.includes(o.leadId);
              return (
                <li key={o.leadId} className="rise rounded-md border bg-card p-3" style={{ animationDelay: `${i * 50}ms` }} data-testid={`opener-${o.leadId}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary text-[10px] font-semibold text-primary-foreground tnum">{i + 1}</span>
                      <LeadId id={o.leadId} />
                      <span className="truncate text-sm font-medium">{lead?.organisation}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {o.source === "ai" && <span className="rounded border border-accent bg-accent/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide" data-testid={`badge-ai-${o.leadId}`}>{t("pack.aiDraft")}</span>}
                      {lead && <span className="tnum text-xs text-muted-foreground">{num(scoreLead(lead).total)}</span>}
                    </div>
                  </div>
                  {lead && <p className="mb-2 text-[11px] text-muted-foreground">{reason(lead)}</p>}
                  {loading ? (
                    <div className="space-y-1.5 py-1" data-testid={`loading-opener-${o.leadId}`}><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-2/3" /></div>
                  ) : (
                    <Gate result={perm}>
                      <Textarea
                        value={o.text}
                        disabled={!perm.ok}
                        onChange={(e) => setOpeners((cur) => cur.map((x) => (x.leadId === o.leadId ? { ...x, text: e.target.value, source: x.source } : x)))}
                        className={cn("min-h-[76px] w-full text-sm leading-relaxed", !o.text.trim() && "border-dashed")}
                        placeholder={t("pack.openerPrompt")}
                        data-testid={`input-opener-${o.leadId}`}
                      />
                    </Gate>
                  )}
                </li>
              );
            })}
          </ol>
          {!allFilled && <p className="text-xs text-muted-foreground" data-testid="text-submit-requirement">{t("pack.submitRequirement")}</p>}
        </div>
        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-card/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" onClick={onClose}>{t("common.close")}</Button>
          <Gate result={editPerm}>
            <Button variant="outline" disabled={!editPerm.ok || !dirty} onClick={save} data-testid="button-save-pack">{t("pack.save")}</Button>
          </Gate>
          <Gate result={submitGate}>
            <Button disabled={!submitPerm.ok || !allFilled} onClick={submit} data-testid="button-submit-pack"><Send /> {t("pack.submit")}</Button>
          </Gate>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function PackReview({ packId, onClose }: { packId: string | null; onClose: () => void }) {
  const { state, person, approvePack, rejectPack } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [reasonText, setReasonText] = useState("");
  const pack = state.packs.find((p) => p.id === packId) ?? null;
  useEffect(() => { setRejecting(false); setReasonText(""); }, [packId]);
  if (!pack) return <Sheet open={false} />;
  const perm = can(person, "approve_pack", { pack });
  const sod = isSodBlocked(person, pack);
  const leadsById = new Map(state.leads.map((l) => [l.id, l]));

  return (
    <Sheet open={!!pack} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[640px]" data-testid="drawer-pack-review">
        <SheetHeader className="border-b bg-primary px-6 pb-5 pt-6 text-left text-primary-foreground">
          <div className="flex items-center gap-2"><Scale className="h-4 w-4 text-accent" /><span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">{t("review.eyebrow")}</span></div>
          <SheetTitle className="text-lg text-primary-foreground">{t("review.title", { week: pack.week })}</SheetTitle>
          <SheetDescription className="text-primary-foreground/70">{t("review.body")}</SheetDescription>
          <div><PackStatusBadge status={pack.status} testId="status-review-pack" /></div>
        </SheetHeader>
        <div className="space-y-5 px-6 py-5">
          {sod && (
            <div className="flex items-start gap-2.5 rounded-md border border-accent bg-accent/20 p-3 text-sm" data-testid="text-sod-notice">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(35_70%_35%)]" />
              <span>{t("review.sod")}</span>
            </div>
          )}
          <PackMeta pack={pack} />
          <RejectionNote pack={pack} />
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("review.copySnapshot")}</p>
            <dl className="divide-y rounded-md border text-sm">
              {(["headline", "audience", "offer", "callToAction"] as const).map((k) => (
                <div key={k} className="grid grid-cols-[120px_1fr] gap-3 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">{t(`campaign.field.${k}`)}</dt>
                  <dd className="break-words">{pack.copy[k]}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("pack.openers")}</p>
            <ol className="space-y-2">
              {pack.openers.map((o, i) => (
                <li key={o.leadId} className="rounded-md border p-3">
                  <p className="mb-1 flex items-center gap-2 text-xs"><span className="tnum font-semibold">{i + 1}.</span><LeadId id={o.leadId} /><span className="font-medium">{leadsById.get(o.leadId)?.organisation}</span>{o.source === "ai" && <span className="rounded border border-accent bg-accent/25 px-1 text-[10px] font-semibold uppercase">{t("pack.aiDraft")}</span>}</p>
                  <p className="text-sm leading-relaxed">{o.text || <span className="text-muted-foreground">{t("pack.openerEmpty")}</span>}</p>
                </li>
              ))}
            </ol>
          </section>
          {rejecting && (
            <div className="space-y-2 rounded-md border border-destructive/30 p-3">
              <p className="text-xs font-semibold">{t("review.rejectReasonLabel")}</p>
              <Textarea value={reasonText} onChange={(e) => setReasonText(e.target.value)} className="min-h-[80px]" placeholder={t("review.rejectPrompt")} data-testid="input-reject-reason" autoFocus />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>{t("common.cancel")}</Button>
                <Button size="sm" variant="destructive" disabled={!reasonText.trim()} onClick={() => { rejectPack(pack.id, reasonText.trim()); toast({ title: t("toast.packRejected"), description: pack.week }); onClose(); }} data-testid="button-confirm-reject">{t("review.confirmReject")}</Button>
              </div>
            </div>
          )}
        </div>
        <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t bg-card/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" onClick={onClose}>{t("common.close")}</Button>
          <Gate result={perm}>
            <Button variant="outline" className="text-destructive" disabled={!perm.ok || rejecting} onClick={() => setRejecting(true)} data-testid="button-reject-pack"><X /> {t("review.reject")}</Button>
          </Gate>
          <Gate result={perm}>
            <Button disabled={!perm.ok} onClick={() => { approvePack(pack.id); toast({ title: t("toast.packApproved"), description: pack.week }); onClose(); }} data-testid="button-approve-pack"><Check /> {t("review.approve")}</Button>
          </Gate>
        </div>
      </SheetContent>
    </Sheet>
  );
}
