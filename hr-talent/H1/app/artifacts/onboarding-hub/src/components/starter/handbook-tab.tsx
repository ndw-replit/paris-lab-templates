import { Fragment, useState } from "react";
import { AlertTriangle, BookOpen, Bot, MessageSquareText, RotateCcw, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAskHandbook } from "@workspace/api-client-react";
import { FIELD_ROLES, HANDBOOK_SECTIONS } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import type { HireRecord, Plan } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Guarded } from "@/components/common/guarded";
import { EmptyState, Panel } from "@/components/common/layout-bits";
import { AnswerCard } from "./answer-card";

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q.trim()) return <>{text}</>;
  const esc = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${esc})`, "gi"));
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="hl">{p}</mark> : <Fragment key={i}>{p}</Fragment>))}</>;
}

interface Draft { question: string; answer: string; citations: string[]; covered: boolean; model: string }

export function HandbookTab({ hire, plan }: { hire: HireRecord; plan: Plan }) {
  const { t, lang } = useT();
  const ws = useWorkspace();
  const ask = useAskHandbook();
  const [q, setQ] = useState("");
  const [question, setQuestion] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sections = HANDBOOK_SECTIONS.filter((s) => !q.trim() || `${s.title} ${s.body}`.toLowerCase().includes(q.trim().toLowerCase()));
  const answers = ws.data.answers.filter((a) => a.hireId === hire.id).slice().reverse();

  const run = async () => {
    const qq = question.trim();
    if (qq.length < 3) { toast.error(t("hb_tooShort")); return; }
    setError(null); setDraft(null);
    try {
      const res = await ask.mutateAsync({ data: { question: qq, language: lang, starterContext: `${hire.role} (${FIELD_ROLES.includes(hire.role) ? "field role" : "office role"}), ${hire.site}`, sections: HANDBOOK_SECTIONS } });
      setDraft({ question: qq, answer: res.answer, citations: res.citations, covered: res.covered, model: res.model });
    } catch (e) {
      const err = e as { data?: { error?: string } | null; message?: string };
      setError(err?.data?.error ?? err?.message ?? t("err_generic"));
    }
  };

  const save = () => {
    if (!draft) return;
    const id = ws.saveAnswerDraft({ hireId: hire.id, ...draft });
    if (id) { toast.success(t("hb_saved", { id })); setDraft(null); setQuestion(""); }
  };

  return (
    <div className="space-y-4">
      <Panel title={<span className="flex items-center gap-1.5"><BookOpen className="size-3.5 text-primary" />{t("hb_sections")}</span>}
        actions={<div className="relative w-56"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("hb_search")} className="h-8 pl-8 text-xs" data-testid="input-handbook-search" /></div>}
        bodyClassName="p-0">
        {sections.length === 0 ? <EmptyState compact icon={Search} title={t("hb_noMatch")} /> : (
          <ul className="divide-y">
            {sections.map((s) => (
              <li key={s.title} className="px-4 py-2.5">
                <div className="text-[13px] font-semibold"><Highlight text={s.title} q={q} /></div>
                <div className="text-[13px] text-muted-foreground mt-0.5"><Highlight text={s.body} q={q} /></div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={<span className="flex items-center gap-1.5"><Sparkles className="size-3.5 text-accent-strong" />{t("hb_ask")}</span>} hint={t("hb_askHint")}>
        <div className="space-y-2.5">
          <Textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("hb_questionHint")} aria-label={t("hb_question")} data-testid="input-handbook-question"
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run(); }} />
          <div className="flex justify-end">
            <Guarded denial={ws.can("askHandbook")}>
              <Button onClick={run} disabled={ask.isPending} data-testid="button-ask-handbook"><MessageSquareText />{t("hb_askBtn")}</Button>
            </Guarded>
          </div>
          {ask.isPending && (
            <div className="rounded-lg border bg-muted/40 p-4 space-y-2" data-testid="status-ai-loading">
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Bot className="size-3.5 animate-pulse" />{t("hb_thinking")}</div>
              <Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-9/12" /><Skeleton className="h-3 w-7/12" />
            </div>
          )}
          {error && !ask.isPending && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/6 p-3 flex items-start gap-2.5" data-testid="status-ai-error">
              <AlertTriangle className="size-4 text-destructive mt-0.5" />
              <div className="flex-1 text-xs"><div className="font-semibold text-destructive">{t("hb_error")}</div><div className="text-foreground/80 mt-0.5">{error}</div></div>
              <Button size="sm" variant="outline" onClick={run} data-testid="button-retry-ask"><RotateCcw />{t("retry")}</Button>
            </div>
          )}
          {draft && (
            <div className="rounded-lg border border-accent/60 bg-accent-soft/50 p-3.5 space-y-2.5 animate-rise" data-testid="card-ai-draft">
              <div className="flex items-center gap-2 text-xs text-accent-strong font-medium"><Bot className="size-3.5" />{t("hb_aiNote")}</div>
              {!draft.covered && <div className="text-xs text-warning flex items-center gap-1.5"><AlertTriangle className="size-3.5" />{t("hb_notCovered")}</div>}
              <Textarea rows={5} value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} className="bg-card" data-testid="input-ai-answer" />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-muted-foreground mr-1">{t("hb_citations")}</span>
                {draft.citations.map((c) => <span key={c} className="rounded-md border border-primary/20 bg-card px-2 py-0.5 text-[11px] text-primary">{c}</span>)}
                <span className="ml-auto text-[10.5px] text-muted-foreground">{t("hb_model", { model: draft.model })}</span>
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>{t("discard")}</Button>
                <Button size="sm" onClick={save} disabled={!draft.answer.trim()} data-testid="button-save-draft">{t("hb_saveDraft")}</Button>
              </div>
            </div>
          )}
        </div>
      </Panel>

      <div>
        <h3 className="text-[13px] font-semibold mb-2">{t("hb_answers")}</h3>
        {answers.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card/60"><EmptyState compact icon={MessageSquareText} title={t("hb_answersEmptyTitle")} body={t("hb_answersEmptyBody")} /></div>
        ) : (
          <div className="space-y-3">{answers.map((a) => <AnswerCard key={a.id} answer={a} plan={plan} />)}</div>
        )}
      </div>
    </div>
  );
}
