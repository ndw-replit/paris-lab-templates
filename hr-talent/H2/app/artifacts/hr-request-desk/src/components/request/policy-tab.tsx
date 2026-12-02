import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, BookOpen, RotateCcw, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useDraftReply, type DraftReply } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Gated } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { brand } from "@/config/brand";
import { HANDBOOK } from "@/data/seed";
import { can, packetEditBlock } from "@/lib/permissions";
import { missingFields, rationaleKey, targetKey } from "@/lib/routing";
import { useStore } from "@/lib/store";
import type { HRRequest } from "@/lib/types";

function errorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as { data?: { error?: string } | null; message?: string };
    if (e.data && typeof e.data === "object" && e.data.error) return e.data.error;
    if (e.message) return e.message;
  }
  return String(err);
}

export function PolicyTab({ req, onUsed }: { req: HRRequest; onUsed: () => void }) {
  const { t, lang } = useT();
  const { me, state, applyAiDraft } = useStore();
  const { toast } = useToast();
  const section = HANDBOOK.find((s) => s.id === req.type)!;
  const packet = state.packets[req.id];
  const draft = useDraftReply();
  const [result, setResult] = useState<DraftReply | null>(null);
  const [text, setText] = useState("");

  useEffect(() => { setResult(null); setText(""); draft.reset(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.id]);

  const aiBlock = can(me.id, "draftAI", req);
  const useBlock = aiBlock ?? packetEditBlock(me.id, req, packet);

  const run = () => {
    draft.mutate({
      data: {
        requestId: req.id,
        employee: req.employee,
        requestType: req.sourceText,
        amountEur: req.amountEur,
        route: t(`route.${req.route}`),
        destination: t(`dest.${packet.destination}`),
        handbookSection: { title: t(`section.${section.id}`), text: section.text },
        handlingNotes: req.notes || undefined,
        missingFields: missingFields(req).map((f) => t(`missing.${f}`)),
        language: lang,
        companyName: brand.companyName,
      },
    }, {
      onSuccess: (d) => { setResult(d); setText(d.reply); },
    });
  };

  const use = () => {
    if (!result) return;
    applyAiDraft(req.id, text, result.citedSection, result.missingInformation);
    toast({ title: t("toast.aiUsed"), description: req.id });
    onUsed();
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-lg border border-border bg-card">
        <div className="absolute inset-y-0 left-0 w-1 bg-accent" />
        <div className="p-4 pl-5">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5" /> {t("policy.section")}
          </div>
          <p className="text-[15px] font-semibold text-primary" data-testid="text-section-title">{t(`section.${section.id}`)}</p>
          <blockquote className="mt-2 text-[14px] leading-relaxed text-foreground" data-testid="text-section-body">"{section.text}"</blockquote>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("policy.rationale")}</p>
          <p className="mt-1 text-[13px]">{t(rationaleKey(req))}</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t("policy.target")}</p>
          <p className="mt-1 text-[13px] font-medium">{t(targetKey(req.type))}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{t("policy.targetNote")}</p>
        </div>
      </div>

      <section className="rounded-lg border border-primary/15 bg-primary/[0.03] p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[13px] font-semibold text-primary"><Sparkles className="h-4 w-4 text-accent-foreground" /> {t("policy.aiTitle")}</p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{t("policy.aiSub", { lang: t("policy.langName") })}</p>
          </div>
          <Gated reason={aiBlock ? t(aiBlock) : null}>
            <Button size="sm" onClick={run} disabled={!!aiBlock || draft.isPending} className="gap-1.5" data-testid="button-draft-reply">
              <Sparkles className="h-3.5 w-3.5" /> {result ? t("policy.redraft") : t("policy.draft")}
            </Button>
          </Gated>
        </div>

        <div className="mt-4">
          {draft.isPending && (
            <div className="space-y-2" data-testid="state-drafting">
              <p className="text-[12px] text-muted-foreground">{t("policy.drafting")}</p>
              <Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-4/5" /><Skeleton className="h-3 w-2/3" />
            </div>
          )}
          {draft.isError && !draft.isPending && (
            <div className="flex items-start justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3" data-testid="state-ai-error">
              <div className="flex gap-2 text-[12.5px] text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div><p className="font-medium">{t("policy.aiError")}</p><p className="mt-0.5 text-destructive/80">{errorMessage(draft.error)}</p></div>
              </div>
              <Button size="sm" variant="outline" onClick={run} className="gap-1.5" data-testid="button-retry-draft"><RotateCcw className="h-3.5 w-3.5" />{t("common.retry")}</Button>
            </div>
          )}
          {!draft.isPending && !draft.isError && !result && (
            <p className="text-[12px] italic text-muted-foreground">{t("policy.aiIdle")}</p>
          )}
          {result && !draft.isPending && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3" data-testid="ai-result">
              <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="bg-card text-[13px] leading-relaxed" data-testid="input-ai-reply" />
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="text-muted-foreground">{t("policy.cited")}:</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-accent bg-accent/20 px-2 py-0.5 font-medium text-accent-foreground"><BookOpen className="h-3 w-3" />{result.citedSection}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className="text-muted-foreground">{t("policy.missingInfo")}:</span>
                {result.missingInformation.length === 0 ? <span className="text-muted-foreground">{t("policy.noMissing")}</span> :
                  result.missingInformation.map((m, i) => (
                    <span key={i} className="rounded-full border border-border bg-muted px-2 py-0.5">{m}</span>
                  ))}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">{t("policy.model", { model: result.model })}</span>
                <Gated reason={useBlock ? t(useBlock) : null}>
                  <Button size="sm" onClick={use} disabled={!!useBlock || !text.trim()} className="gap-1.5" data-testid="button-use-in-packet">
                    {t("policy.useInPacket")} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Gated>
              </div>
            </motion.div>
          )}
        </div>
      </section>
    </div>
  );
}
