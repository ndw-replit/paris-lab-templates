import { useState } from 'react';
import { Check, RefreshCw, ShieldCheck, Sparkles, TriangleAlert, X } from 'lucide-react';
import { useDraftAssessment, type AssessmentDraft, type CriterionKey } from '@workspace/api-client-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { GuardedButton } from '@/components/guarded-button';
import { ResultBadge } from '@/components/badges';
import { EvidenceValue, KindTag } from '@/components/evidence-tab';
import { JOB } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { ALL_CRITERIA, evaluate } from '@/lib/criteria';
import { fmtDateTime, nowStamp } from '@/lib/format';
import { decisionGates, personById } from '@/lib/permissions';
import type { Application, Assessment, Decision } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

export function AssessmentTab({ app, decision }: { app: Application; decision: Decision }) {
  const { t, lang } = useI18n();
  const { person, ws, saveAssessment, applyAiDraft } = useStore();
  const gates = decisionGates(person, decision);
  const ev = evaluate(app);
  const [draft, setDraft] = useState<Assessment>(decision.assessment);
  const [review, setReview] = useState<AssessmentDraft | null>(null);
  const mutation = useDraftAssessment();
  const dirty =
    draft.summary !== decision.assessment.summary ||
    ALL_CRITERIA.some((k) => (draft.criteria[k] ?? '') !== (decision.assessment.criteria[k] ?? ''));
  const editable = gates.editAssessment.allowed;

  const run = () => {
    setReview(null);
    const notes = ws.notes.filter((n) => n.appId === app.id).map((n) => n.text);
    mutation.mutate(
      {
        data: {
          language: lang,
          jobTitle: JOB.title,
          jobDescription: JOB.description,
          application: {
            applicationId: app.id,
            yearsHvac: app.yearsHvac,
            fGasCat1: app.fGasCat1,
            licenceB: app.licenceB,
            brClearance: app.brClearance,
            english: app.english,
            location: app.location,
          },
          evidenceNotes: notes,
        },
      },
      // Stamp with the workspace's business date/time so it lines up with the audit trail.
      { onSuccess: (res) => setReview({ ...res, generatedAt: nowStamp() }) },
    );
  };

  const err = mutation.error as unknown as { data?: { error?: string } | null; message?: string } | null;
  const errMsg = err ? err.data?.error || err.message || t('ai.errorGeneric') : '';

  const setReviewExplanation = (k: CriterionKey, v: string) =>
    setReview((r) => (r ? { ...r, criteria: r.criteria.map((c) => (c.criterion === k ? { ...c, explanation: v } : c)) } : r));

  const apply = () => {
    if (!review) return;
    applyAiDraft(app.id, {
      criteria: Object.fromEntries(review.criteria.map((c) => [c.criterion, c.explanation])),
      summary: review.summary,
      aiModel: review.model,
      aiGeneratedAt: review.generatedAt,
    });
  };

  const editor = decision.lastEditedBy ? personById(decision.lastEditedBy) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-card-border bg-card px-4 py-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold">{ev.mustHavesMet ? t('assess.allMet') : t('assess.missed', { n: ev.missedMustHaves.length })}</p>
          <p className="text-[11.5px] text-muted-foreground">{t('assess.deterministic')}</p>
        </div>
        <GuardedButton gate={gates.runAi} size="sm" onClick={run} disabled={mutation.isPending} className="gap-1.5" data-testid="button-assess-ai">
          <Sparkles className="h-3.5 w-3.5" />
          {mutation.isPending ? t('ai.running') : t('ai.run')}
        </GuardedButton>
      </div>

      {mutation.isPending && (
        <div className="overflow-hidden rounded-lg border border-primary/25 bg-card p-4 rise-in" data-testid="status-ai-loading">
          <div className="mb-3 flex items-center gap-2 text-[12.5px] font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {t('ai.progress')}
          </div>
          <div className="relative h-1 overflow-hidden rounded-full bg-secondary">
            <div className="ai-scan absolute inset-y-0 w-1/3 rounded-full bg-primary/70" />
          </div>
          <div className="mt-4 space-y-2">
            {[82, 64, 74, 52].map((w, i) => (
              <div key={i} className="h-2.5 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">{t('ai.progressNote')}</p>
        </div>
      )}

      {mutation.isError && !mutation.isPending && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-danger-soft p-3 rise-in" data-testid="status-ai-error">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-destructive">{t('ai.errorTitle')}</p>
            <p className="mt-0.5 break-words text-[12px] text-foreground/80">{errMsg}</p>
          </div>
          <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={run} data-testid="button-ai-retry">
            <RefreshCw className="h-3.5 w-3.5" />
            {t('common.retry')}
          </Button>
        </div>
      )}

      {review && (
        <div className="rounded-lg border-2 border-accent bg-card rise-in" data-testid="panel-ai-review">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-accent-soft/60 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-accent px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-accent-foreground">
                <Sparkles className="h-3 w-3" />
                {t('ai.draftLabel')}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {t('ai.meta', { model: review.model, date: fmtDateTime(review.generatedAt, lang) })}
              </span>
            </div>
            <button onClick={() => setReview(null)} className="text-muted-foreground hover:text-foreground" aria-label={t('ai.discard')}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3 p-4">
            <p className="text-[11.5px] text-muted-foreground">{t('ai.reviewHint')}</p>
            {review.criteria.map((c) => {
              const det = ev.results[c.criterion];
              return (
                <div key={c.criterion}>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-[12px] font-medium">{t(`crit.${c.criterion}`)}</span>
                    <ResultBadge outcome={det} criterion={c.criterion} />
                    {c.result !== det && <span className="text-[10.5px] text-warning">{t('ai.resultDiffers')}</span>}
                  </div>
                  <Textarea
                    value={c.explanation}
                    onChange={(e) => setReviewExplanation(c.criterion, e.target.value)}
                    className="min-h-[52px] text-[12.5px]"
                    data-testid={`input-ai-${c.criterion}`}
                  />
                </div>
              );
            })}
            <div>
              <p className="mb-1 text-[12px] font-medium">{t('assess.overall')}</p>
              <Textarea
                value={review.summary}
                onChange={(e) => setReview((r) => (r ? { ...r, summary: e.target.value } : r))}
                className="min-h-[70px] text-[12.5px]"
                data-testid="input-ai-summary"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="ghost" onClick={() => setReview(null)} data-testid="button-ai-discard">
                {t('ai.discard')}
              </Button>
              <GuardedButton gate={gates.runAi} size="sm" onClick={apply} className="gap-1.5" data-testid="button-ai-apply">
                <Check className="h-3.5 w-3.5" />
                {t('ai.apply')}
              </GuardedButton>
            </div>
          </div>
        </div>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{t('assess.criteria')}</h3>
          {decision.assessment.aiModel && (
            <span className="text-[11px] text-muted-foreground">
              {t('assess.aiReviewed', { model: decision.assessment.aiModel })}
            </span>
          )}
        </div>
        <div className="divide-y divide-border/60 overflow-hidden rounded-lg border border-card-border bg-card">
          {ALL_CRITERIA.map((k) => (
            <div key={k} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-4 py-3" data-testid={`row-assessment-${k}`}>
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-[12.5px] font-medium">{t(`crit.${k}`)}</span>
                <KindTag k={k} />
              </div>
              <div className="flex items-center gap-2">
                <EvidenceValue app={app} k={k} />
                <ResultBadge outcome={ev.results[k]} criterion={k} />
              </div>
              <div className="col-span-2">
                {editable ? (
                  <Textarea
                    value={draft.criteria[k] ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, criteria: { ...d.criteria, [k]: e.target.value } }))}
                    placeholder={t('assess.explainPlaceholder')}
                    className="min-h-[40px] resize-y text-[12.5px]"
                    data-testid={`input-explanation-${k}`}
                  />
                ) : (
                  <p className={cn('text-[12.5px] leading-relaxed', draft.criteria[k] ? 'text-foreground/85' : 'italic text-muted-foreground')}>
                    {draft.criteria[k] || t('assess.noExplanation')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{t('assess.overall')}</h3>
        {editable ? (
          <Textarea
            value={draft.summary}
            onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
            placeholder={t('assess.overallPlaceholder')}
            className="min-h-[72px] text-[12.5px]"
            data-testid="input-overall"
          />
        ) : (
          <p className={cn('rounded-lg border border-card-border bg-card px-4 py-3 text-[12.5px] leading-relaxed', !draft.summary && 'italic text-muted-foreground')}>
            {draft.summary || t('assess.noExplanation')}
          </p>
        )}
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted-foreground">
            {editor && t('assess.lastEdited', { name: editor.name, date: fmtDateTime(decision.lastEditedAt, lang) })}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <Button size="sm" variant="ghost" onClick={() => setDraft(decision.assessment)} data-testid="button-assessment-discard">
                {t('common.discard')}
              </Button>
            )}
            <GuardedButton gate={gates.editAssessment} size="sm" variant="outline" disabled={!dirty} onClick={() => saveAssessment(app.id, draft)} data-testid="button-save-assessment">
              {t('assess.save')}
            </GuardedButton>
          </div>
        </div>
      </section>

      <div className="flex items-start gap-2.5 rounded-lg bg-secondary/70 px-4 py-3 text-[11.5px] leading-relaxed text-secondary-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t('assess.fairness')}</span>
      </div>
    </div>
  );
}
