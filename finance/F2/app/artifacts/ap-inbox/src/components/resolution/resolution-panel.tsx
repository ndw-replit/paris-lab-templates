import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RotateCw, Send, Sparkles, ShieldCheck } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { GuardedButton, denyWith, firstDenied } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { ReviewStatusBadge } from '@/components/status-badge';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { ALLOWED_RESOLUTION_ACTIONS, MIN_RELEASE_JUSTIFICATION, RESOLUTION_ACTIONS } from '@/domain/permissions';
import { buildDraftRequest, useResolutionAiDraft } from '@/domain/ai';
import type { ResolutionAction } from '@/domain/types';
import { DecisionPanel } from './decision-panel';
import { ResolutionTimeline } from './resolution-timeline';

type ResolutionDraftResult = { nextAction: string; explanation: string; releaseJustification: string | null; model: string };

export function ResolutionPanel({ invoiceKey }: { invoiceKey: string }) {
  const { t, lang } = useI18n();
  const { getRow, can, data, person, saveResolution, submitResolution, recordAiDraft } = useWorkspace();
  const feedback = useActionFeedback();
  const ai = useResolutionAiDraft();
  const row = getRow(invoiceKey);
  const res = row?.resolution;
  const defaultAction: ResolutionAction = ALLOWED_RESOLUTION_ACTIONS[person.role][0] ?? 'hold';

  const [action, setAction] = useState<ResolutionAction>(res?.action ?? defaultAction);
  const [explanation, setExplanation] = useState(res?.explanation ?? '');
  const [justification, setJustification] = useState(res?.releaseJustification ?? '');
  const [aiAssisted, setAiAssisted] = useState(false);

  useEffect(() => {
    setAction(res?.action ?? defaultAction);
    setExplanation(res?.explanation ?? '');
    setJustification(res?.releaseJustification ?? '');
    setAiAssisted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceKey, res?.id, res?.lastEditedAt, res?.status]);

  useEffect(() => {
    ai.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceKey]);

  if (!row) return null;
  if (!row.match.flagged) return <EmptyState icon={ShieldCheck} title={t('review.matched')} body={t('deny.notException')} />;

  const editCheck = res ? can.editResolution(res.id) : can.createResolution(invoiceKey);
  const editable = editCheck.allowed;
  const dirty = !res || action !== res.action || explanation.trim() !== res.explanation || (action === 'release' ? justification.trim() : '') !== res.releaseJustification;
  const isDuplicate = row.match.reason === 'duplicate';

  const applyDraft = (d: ResolutionDraftResult) => {
    const next = d.nextAction as ResolutionAction;
    setAction(next);
    setExplanation(d.explanation);
    setJustification(d.releaseJustification ?? '');
    setAiAssisted(true);
    recordAiDraft(invoiceKey, next, d.model);
  };
  const runAi = async () => {
    const req = buildDraftRequest(data, invoiceKey, person, lang);
    if (!req) return;
    const d = await ai.run(req);
    if (d) applyDraft(d);
  };
  const retryAi = async () => {
    const d = await ai.retry();
    if (d) applyDraft(d);
  };
  const save = () => feedback(saveResolution(invoiceKey, { action, explanation, releaseJustification: justification, aiAssisted }));

  const submitCheck = res ? firstDenied(can.submit(res.id), dirty && editable ? denyWith('resolution.saveFirst') : { allowed: true }) : denyWith('resolution.saveFirst');
  const loading = ai.state.status === 'loading';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {res ? <ReviewStatusBadge status={res.status} /> : <ReviewStatusBadge status="open" />}
        {res && <span className="text-[12px] font-medium text-muted-foreground">{res.id}</span>}
        {(res?.aiAssisted || aiAssisted) && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/8 px-2 py-0.5 text-[10.5px] font-medium text-primary ring-1 ring-inset ring-primary/15">
            <Sparkles className="h-3 w-3" /> {t('resolution.aiAssisted')}
          </span>
        )}
        <div className="ml-auto">
          <GuardedButton check={can.aiDraft(invoiceKey)} size="sm" variant="outline" className="h-8 gap-1.5 border-primary/25" onClick={runAi} disabled={loading} data-testid="button-ai-draft">
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--warn))]" />}
            {loading ? t('ai.drafting') : ai.state.status === 'ready' ? t('ai.redraft') : t('ai.draft')}
          </GuardedButton>
        </div>
      </div>
      <p className="-mt-3 text-right text-[11px] text-muted-foreground">{t('ai.source')}</p>

      {ai.state.status === 'error' && (
        <div className="pop flex items-start gap-2 rounded-lg border border-destructive/30 bg-[hsl(var(--danger-soft))] p-3 text-[12.5px] text-destructive" data-testid="text-ai-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{t('ai.error', { message: ai.state.message })}</span>
          <Button size="sm" variant="outline" className="h-7 gap-1 bg-card" onClick={retryAi} data-testid="button-ai-retry">
            <RotateCw className="h-3 w-3" /> {t('common.retry')}
          </Button>
        </div>
      )}
      {ai.state.status === 'ready' && (
        <div className="pop flex items-center gap-2 rounded-lg border border-accent/60 bg-accent/15 px-3 py-2 text-[12px]">
          <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--warn))]" />
          <span className="flex-1 font-medium">{t('ai.label')}</span>
          <span className="text-muted-foreground">{t('ai.model', { model: ai.state.draft.model })}</span>
        </div>
      )}

      {!editable && (
        <p className="flex items-start gap-1.5 rounded-md bg-muted/70 px-3 py-2 text-[12px] text-muted-foreground">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t(editCheck.reasonKey, editCheck.params)}
        </p>
      )}

      <fieldset disabled={!editable || loading} className={cn('space-y-4', loading && 'opacity-60')}>
        <div>
          <Label className="text-[12px] font-semibold">{t('review.actions')}</Label>
          <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {RESOLUTION_ACTIONS.map((a) => {
              const c = can.chooseAction(a);
              const selected = action === a;
              const card = (
                <button
                  type="button"
                  key={a}
                  data-testid={`option-action-${a}`}
                  disabled={!c.allowed || !editable}
                  onClick={() => setAction(a)}
                  className={cn(
                    'w-full rounded-lg border p-2.5 text-left transition-all',
                    selected ? 'border-primary bg-primary/[0.04] ring-1 ring-primary' : 'border-border bg-card hover:border-primary/40',
                    (!c.allowed || !editable) && 'cursor-not-allowed opacity-55 hover:border-border',
                  )}
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-semibold">
                    <span className={cn('flex h-3.5 w-3.5 items-center justify-center rounded-full border', selected ? 'border-primary' : 'border-muted-foreground/40')}>
                      {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                    </span>
                    {t(`action.${a}` as TranslationKey)}
                  </span>
                  <span className="mt-1 block pl-5.5 text-[11.5px] leading-snug text-muted-foreground">{t(`actionDesc.${a}` as TranslationKey)}</span>
                </button>
              );
              return c.allowed ? (
                card
              ) : (
                <Tooltip key={a}>
                  <TooltipTrigger asChild><span tabIndex={0} className="block">{card}</span></TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">{t(c.reasonKey, c.params)}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>

        {isDuplicate && (
          <p className="flex items-start gap-1.5 rounded-md border border-destructive/20 bg-[hsl(var(--danger-soft))] px-3 py-2 text-[12px] text-destructive" data-testid="text-duplicate-rule">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t('deny.duplicateNeedsJustification')}
          </p>
        )}

        <div>
          <Label htmlFor="res-expl" className="text-[12px] font-semibold">{t('field.explanation')}</Label>
          <Textarea id="res-expl" rows={5} className="mt-1.5 bg-card text-[12.5px] leading-relaxed" value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder={t('resolution.explanationHint')} data-testid="input-explanation" />
        </div>

        {action === 'release' && (
          <div className="pop">
            <Label htmlFor="res-just" className="text-[12px] font-semibold">{t('field.releaseJustification')}</Label>
            <Textarea id="res-just" rows={3} className="mt-1.5 bg-card text-[12.5px]" value={justification} onChange={(e) => setJustification(e.target.value)} placeholder={t('resolution.justificationHint')} data-testid="input-release-justification" />
            {isDuplicate && (
              <p className={cn('tnum mt-1 text-[11px]', justification.trim().length >= MIN_RELEASE_JUSTIFICATION ? 'text-[hsl(var(--success))]' : 'text-muted-foreground')}>
                {t('resolution.chars', { count: justification.trim().length, min: MIN_RELEASE_JUSTIFICATION })}
              </p>
            )}
          </div>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        {editable && dirty && res && <span className="mr-auto text-[11.5px] text-[hsl(var(--warn))]">{t('resolution.unsaved')}</span>}
        <GuardedButton check={editCheck} size="sm" variant="outline" className="h-8 gap-1.5" onClick={save} disabled={!dirty || loading} data-testid="button-save-resolution">
          <CheckCircle2 className="h-3.5 w-3.5" /> {t('common.save')}
        </GuardedButton>
        <GuardedButton check={submitCheck} size="sm" className="h-8 gap-1.5" onClick={() => res && feedback(submitResolution(res.id))} data-testid="button-submit-resolution">
          <Send className="h-3.5 w-3.5" /> {t('resolution.submit')}
        </GuardedButton>
      </div>

      {res ? (
        <>
          <ResolutionTimeline resolution={res} />
          <DecisionPanel resolution={res} />
        </>
      ) : (
        <p className="text-center text-[12px] text-muted-foreground">{t('resolution.none')}</p>
      )}
    </div>
  );
}
