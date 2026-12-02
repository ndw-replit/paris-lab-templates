import { useEffect, useMemo, useRef, useState } from 'react';
import { useScoreAndDraftCoaching } from '@workspace/api-client-react';
import type { ReviewDraft } from '@workspace/api-client-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, Circle, Info, Lock, RefreshCw, Sparkles, X, BadgeCheck } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { CRITERIA, convById, personById, type Review, type Scores, type CriterionKey } from '@/data/seed';
import { check } from '@/lib/permissions';
import { missingForSubmit, totalOf } from '@/lib/review-utils';
import { FlagChips, Guarded, PriorityBadge, StatusBadge, Initials } from '@/components/common';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

export function Transcript({ id, compact }: { id: string; compact?: boolean }) {
  const { t } = useWorkspace();
  const conv = convById(id);
  return (
    <ol className={cn('space-y-3', compact && 'space-y-2')} data-testid={`transcript-${id}`}>
      {conv.turns.map((turn, i) => {
        const agent = turn.speaker === 'agent';
        return (
          <li key={i} className={cn('flex gap-2.5', agent && 'flex-row-reverse')}>
            <Initials name={agent ? conv.agent : conv.customerOrg} className={cn('mt-4', agent ? 'bg-primary text-primary-foreground' : 'bg-accent/50 text-accent-foreground')} />
            <div className={cn('max-w-[78%]', agent && 'text-right')}>
              <div className="mb-1 text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
                {agent ? `${t('speaker_agent')} · ${conv.agent}` : t('speaker_customer')}
              </div>
              <div className={cn('inline-block rounded-lg px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed', agent ? 'rounded-tr-sm bg-primary text-primary-foreground' : 'rounded-tl-sm border border-border bg-card')}>
                {turn.text}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type AiMeta = { model: string; generatedAt: string } | null;

function ScorePicker({ value, onChange, disabled, testId }: { value: number | null; onChange: (n: number) => void; disabled: boolean; testId: string }) {
  return (
    <div className="flex gap-1" role="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            disabled={disabled}
            data-testid={`${testId}-${n}`}
            onClick={() => onChange(n)}
            className={cn(
              'h-8 w-8 rounded-md border text-[13px] font-semibold tnum transition-all disabled:cursor-not-allowed',
              active
                ? n <= 2 ? 'border-[hsl(4_60%_48%)] bg-[hsl(4_60%_48%)] text-white' : n === 3 ? 'border-[hsl(38_85%_50%)] bg-[hsl(38_85%_50%)] text-white' : 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground disabled:hover:border-border',
            )}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

export function ReviewDrawer({ reviewId, onClose }: { reviewId: string | null; onClose: () => void }) {
  const ws = useWorkspace();
  const { t, state, person, fmtDateTime, fmtTime, lang } = ws;
  const review = state.reviews.find((r) => r.id === reviewId) ?? null;
  const [tab, setTab] = useState('transcript');
  const [scores, setScores] = useState<Scores | null>(null);
  const [note, setNote] = useState('');
  const [ai, setAi] = useState<AiMeta>(null);
  const initFor = useRef<string | null>(null);
  const mutation = useScoreAndDraftCoaching();

  useEffect(() => {
    if (!review) {
      initFor.current = null;
      return;
    }
    const sig = `${review.id}|${review.updatedAt}|${review.status}`;
    if (initFor.current !== sig) {
      if (initFor.current?.split('|')[0] !== review.id) {
        setTab('transcript');
        setAi(null);
        mutation.reset();
      }
      initFor.current = sig;
      setScores(structuredClone(review.scores));
      setNote(review.coachingNote);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [review]);

  const dirty = useMemo(() => !!review && !!scores && (JSON.stringify(scores) !== JSON.stringify(review.scores) || note !== review.coachingNote), [review, scores, note]);

  if (!review || !scores) {
    return <Sheet open={false} onOpenChange={() => onClose()}><SheetContent /></Sheet>;
  }
  const conv = convById(review.id);
  const editCheck = check(person, 'edit_review', t, review);
  const aiCheck = check(person, 'run_ai', t, review);
  const submitCheck = check(person, 'submit_review', t, review);
  const canEdit = editCheck.allowed;
  const missing = missingForSubmit(scores, note);
  const total = totalOf(scores);

  const update = (c: CriterionKey, patch: Partial<Scores[CriterionKey]>) => setScores((s) => (s ? { ...s, [c]: { ...s[c], ...patch } } : s));

  const runAi = () => {
    mutation.mutate(
      {
        data: {
          conversationId: review.id,
          agentName: review.agent,
          language: lang,
          transcript: conv.turns.map((x) => ({ speaker: x.speaker, text: x.text })),
        },
      },
      {
        onSuccess: (d: ReviewDraft) => {
          const next = structuredClone(scores);
          for (const s of d.scores) {
            if (!next[s.criterion]) continue;
            next[s.criterion] = {
              score: Math.max(1, Math.min(5, Math.round(s.score))),
              quote: s.evidenceQuote ?? '',
              rationale: s.rationale,
              evidenceMissing: s.evidenceMissing,
              missingStatement: s.evidenceMissing ? t('evidence_missing_ai') : '',
            };
          }
          setScores(next);
          setNote(d.coachingNote);
          setAi({ model: d.model, generatedAt: d.generatedAt });
          setTab('scorecard');
          ws.recordAiDraft(review.id, d.model, d.total);
          toast({ title: t('ai_toast'), description: t('ai_toast_desc', { total: d.total }) });
        },
      },
    );
  };
  const err = mutation.error as { data?: { error?: string } | null; message?: string } | null;
  const errMsg = err ? err.data?.error ?? err.message ?? '' : '';

  const save = (submit: boolean) => {
    ws.saveReview(review.id, scores, note, submit);
    setAi(null);
    toast(submit ? { title: t('toast_submitted'), description: t('toast_submitted_desc', { id: review.id }) } : { title: t('toast_saved'), description: t('toast_saved_desc', { id: review.id }) });
  };

  const missingText = missing.map((m) => t(m.key, m.criterion ? { criterion: t(`crit_${m.criterion}`) } : undefined));
  const submitGate = submitCheck.allowed && missing.length > 0 ? { allowed: false, reason: `${t('reason_incomplete')} ${missingText.slice(0, 4).join(' · ')}${missingText.length > 4 ? ` (+${missingText.length - 4})` : ''}` } : submitCheck;

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[880px]" data-testid="drawer-review">
        <SheetHeader className="space-y-0 border-b border-border bg-card px-6 pb-0 pt-5 text-left">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <SheetTitle className="text-lg font-semibold tnum">{review.id}</SheetTitle>
            <StatusBadge status={review.status} />
            {review.priority && <PriorityBadge />}
            {dirty && <span className="rounded bg-accent/30 px-1.5 py-0.5 text-[10.5px] font-medium text-accent-foreground">{t('unsaved')}</span>}
          </div>
          <SheetDescription className="mt-1 text-[12.5px]">
            {review.agent} · {conv.customerOrg}, {conv.customerSite} · {t(`channel_${conv.channel}`)} · {fmtDateTime(conv.receivedAt)}
          </SheetDescription>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mt-4 h-auto gap-5 rounded-none bg-transparent p-0">
              {(['transcript', 'scorecard', 'coaching'] as const).map((k) => (
                <TabsTrigger key={k} value={k} data-testid={`tab-${k}`} className="rounded-none border-b-2 border-transparent px-0 pb-2.5 pt-0 text-[13px] data-[state=active]:border-accent data-[state=active]:bg-transparent data-[state=active]:shadow-none">
                  {t(`tab_${k}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto scroll-thin bg-background px-6 py-5">
          {review.decision && review.decision.kind !== 'approved' && (
            <div className="mb-4 flex gap-2 rounded-md border border-[hsl(6_50%_82%)] bg-[hsl(6_70%_96%)] px-3 py-2.5 text-[12.5px] text-[hsl(4_55%_34%)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t(review.decision.kind === 'rejected' ? 'rejected_notice' : 'returned_notice', { name: personById(review.decision.by).name, reason: review.decision.reason })}{review.status === 'rejected' && canEdit ? ` ${t('edit_returns_draft')}` : ''}</span>
            </div>
          )}
          {(review.status === 'submitted' || review.status === 'approved') && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-secondary/60 px-3 py-2 text-[12.5px] text-secondary-foreground">
              <Lock className="h-3.5 w-3.5" />
              {t(review.status === 'submitted' ? 'locked_submitted' : 'locked_approved')}
            </div>
          )}
          {review.status !== 'submitted' && review.status !== 'approved' && !canEdit && (
            <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-secondary/60 px-3 py-2 text-[12.5px]">
              <Info className="h-3.5 w-3.5" />
              {t('readonly_banner')} {editCheck.reason}
            </div>
          )}

          {tab === 'transcript' && (
            <div className="space-y-5">
              <div className="grid grid-cols-4 gap-px overflow-hidden rounded-lg border border-border bg-border text-[12px]">
                {[
                  [t('meta_customer'), `${conv.customerOrg}`],
                  [t('meta_received'), fmtDateTime(conv.receivedAt)],
                  [t('meta_agent_site'), `${conv.agent} · ${conv.agentSite}`],
                  [t('meta_source'), `${conv.source} · ${t(`channel_${conv.channel}`)}`],
                ].map(([k, v]) => (
                  <div key={k} className="bg-card px-3 py-2.5">
                    <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{k}</div>
                    <div className="mt-0.5 truncate font-medium">{v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-border bg-card p-5">
                <Transcript id={review.id} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('source_flags')}</div>
                  <FlagChips flags={review.flags} />
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('positive_markers')}</div>
                  {review.positives.length ? (
                    <div className="flex flex-wrap gap-1">
                      {review.positives.map((p) => (
                        <span key={p} className="inline-flex items-center gap-1 rounded border border-[hsl(160_30%_75%)] bg-[hsl(160_35%_95%)] px-1.5 py-0.5 text-[11px] font-medium text-[hsl(165_45%_24%)]">
                          <BadgeCheck className="h-3 w-3" />{p}
                        </span>
                      ))}
                    </div>
                  ) : <span className="text-xs text-muted-foreground">{t('none')}</span>}
                </div>
              </div>
            </div>
          )}

          {tab === 'scorecard' && (
            <div className="space-y-3">
              <AiBar
                pending={mutation.isPending}
                errMsg={mutation.isError ? errMsg : ''}
                ai={ai}
                aiCheck={aiCheck}
                onRun={runAi}
                onDiscard={() => { setScores(structuredClone(review.scores)); setNote(review.coachingNote); setAi(null); }}
                fmtTime={fmtTime}
              />
              {mutation.isPending ? (
                CRITERIA.map((c) => <Skeleton key={c} className="h-[132px] w-full rounded-lg" />)
              ) : (
                CRITERIA.map((c, i) => {
                  const s = scores[c];
                  return (
                    <div key={c} className={cn('rounded-lg border bg-card p-4 transition-colors', ai ? 'border-accent/70' : 'border-border')} data-testid={`criterion-${c}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-muted-foreground tnum">0{i + 1}</span>
                            <span className="text-[13.5px] font-semibold">{t(`crit_${c}`)}</span>
                            {review.flags.includes(c) && <FlagChips flags={[c]} />}
                          </div>
                          {c === 'accurate_information' && <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted-foreground"><Info className="h-3 w-3" />{t('accuracy_note')}</p>}
                          {c === 'greeting_empathy' && <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted-foreground"><Info className="h-3 w-3" />{t('greeting_note')}</p>}
                        </div>
                        <ScorePicker value={s.score} onChange={(n) => update(c, { score: n })} disabled={!canEdit} testId={`score-${c}`} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <label className="text-[11px] font-medium text-muted-foreground">{s.evidenceMissing ? t('evidence_missing') : t('quote')}</label>
                            <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <Switch checked={s.evidenceMissing} disabled={!canEdit} onCheckedChange={(v) => update(c, { evidenceMissing: v })} className="scale-75" data-testid={`toggle-missing-${c}`} />
                              {t('evidence_missing')}
                            </label>
                          </div>
                          {s.evidenceMissing ? (
                            <Textarea rows={2} disabled={!canEdit} value={s.missingStatement} onChange={(e) => update(c, { missingStatement: e.target.value })} placeholder={t('evidence_missing_ph')} className="resize-none border-dashed bg-[hsl(6_70%_98%)] text-[12.5px]" data-testid={`input-missing-${c}`} />
                          ) : (
                            <Textarea rows={2} disabled={!canEdit} value={s.quote} onChange={(e) => update(c, { quote: e.target.value })} placeholder={t('quote_ph')} className="resize-none text-[12.5px] italic" data-testid={`input-quote-${c}`} />
                          )}
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">{t('rationale')}</label>
                          <Textarea rows={2} disabled={!canEdit} value={s.rationale} onChange={(e) => update(c, { rationale: e.target.value })} placeholder={t('rationale_ph')} className="resize-none text-[12.5px]" data-testid={`input-rationale-${c}`} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'coaching' && (
            <div className="grid grid-cols-[1fr_260px] gap-4">
              <div className="rounded-lg border border-border bg-card p-4">
                {ai && <div className="mb-3 flex items-center gap-1.5 text-[11.5px] font-medium text-accent-foreground"><Sparkles className="h-3.5 w-3.5" />{t('ai_banner')}</div>}
                <label className="text-[13px] font-semibold">{t('coaching_note')}</label>
                <p className="mb-2 text-[11.5px] text-muted-foreground">{t('coaching_note_help')}</p>
                <Textarea rows={10} disabled={!canEdit} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('coaching_note_ph')} className="text-[13px] leading-relaxed" data-testid="input-coaching-note" />
                <p className="mt-3 text-[11.5px] italic text-muted-foreground">{t('ov_principle')}</p>
              </div>
              <Checklist missing={missing.map((m) => `${m.key}|${m.criterion ?? ''}`)} />
            </div>
          )}
        </div>

        <footer className="flex items-center gap-3 border-t border-border bg-card px-6 py-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{t('total')}</span>
            <span className="text-xl font-semibold tnum" data-testid="text-total">{total ?? '–'}</span>
            <span className="text-xs text-muted-foreground">{t('out_of')}</span>
          </div>
          <div className="text-[11.5px] text-muted-foreground">
            {missing.length === 0 ? <span className="flex items-center gap-1 text-[hsl(165_45%_28%)]"><CheckCircle2 className="h-3.5 w-3.5" />{t('ready')}</span> : `${16 - missing.length}/16 · ${t('checklist')}`}
          </div>
          <div className="ml-auto flex gap-2">
            <Guarded variant="outline" check={editCheck} disabled={!dirty} tooltip={t('reason_no_changes')} onClick={() => save(false)} data-testid="button-save-review">{t('save')}</Guarded>
            <Guarded check={submitGate} onClick={() => save(true)} data-testid="button-submit-review">{t('submit')}</Guarded>
          </div>
        </footer>
      </SheetContent>
    </Sheet>
  );
}

function AiBar({ pending, errMsg, ai, aiCheck, onRun, onDiscard, fmtTime }: {
  pending: boolean; errMsg: string; ai: AiMeta; aiCheck: { allowed: boolean; reason: string }; onRun: () => void; onDiscard: () => void; fmtTime: (s: string) => string;
}) {
  const { t } = useWorkspace();
  return (
    <div className="space-y-2">
      <div className={cn('flex items-center gap-3 rounded-lg border px-4 py-3', ai ? 'border-accent bg-accent/15' : 'border-border bg-card')}>
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-accent"><Sparkles className={cn('h-4 w-4', pending && 'animate-pulse')} /></div>
        <div className="min-w-0 flex-1">
          {ai ? (
            <>
              <div className="text-[12.5px] font-semibold text-foreground">{t('ai_banner')}</div>
              <div className="text-[11px] text-muted-foreground">{t('ai_model', { model: ai.model, time: fmtTime(ai.generatedAt) })}</div>
            </>
          ) : (
            <div className="text-[12.5px] text-muted-foreground">{pending ? t('ai_running') : t('perm_run_ai')}</div>
          )}
        </div>
        {ai && <Button size="sm" variant="ghost" onClick={onDiscard} data-testid="button-discard-ai"><X className="mr-1 h-3.5 w-3.5" />{t('ai_discard')}</Button>}
        <Guarded size="sm" check={pending ? { allowed: false, reason: t('reason_ai_pending') } : aiCheck} onClick={onRun} data-testid="button-ai-draft" className="bg-primary">
          {pending ? <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5 text-accent" />}
          {pending ? t('ai_running') : t('ai_button')}
        </Guarded>
      </div>
      {errMsg !== '' && !pending && (
        <div className="flex items-center gap-3 rounded-lg border border-[hsl(6_50%_82%)] bg-[hsl(6_70%_96%)] px-4 py-2.5 text-[12.5px] text-[hsl(4_55%_34%)]" data-testid="text-ai-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1"><b>{t('ai_error')}.</b> {errMsg}</span>
          <Button size="sm" variant="outline" onClick={onRun} data-testid="button-ai-retry"><RefreshCw className="mr-1 h-3.5 w-3.5" />{t('retry')}</Button>
        </div>
      )}
    </div>
  );
}

function Checklist({ missing }: { missing: string[] }) {
  const { t } = useWorkspace();
  const items: { key: string; label: string }[] = [];
  for (const c of CRITERIA) {
    items.push({ key: `chk_score|${c}`, label: t('chk_score', { criterion: t(`critshort_${c}`) }) });
    items.push({ key: `chk_rationale|${c}`, label: t('chk_rationale', { criterion: t(`critshort_${c}`) }) });
    items.push({ key: `chk_evidence|${c}`, label: t('chk_evidence', { criterion: t(`critshort_${c}`) }) });
  }
  items.push({ key: 'chk_note|', label: t('chk_note') });
  return (
    <div className="rounded-lg border border-border bg-card p-4" data-testid="checklist-submit">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('checklist')}</div>
      <ul className="space-y-1">
        {items.map((it) => {
          const done = !missing.includes(it.key);
          return (
            <Tooltip key={it.key}>
              <TooltipTrigger asChild>
                <li className={cn('flex items-center gap-1.5 text-[11.5px]', done ? 'text-muted-foreground line-through decoration-muted-foreground/40' : 'text-foreground')}>
                  {done ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[hsl(165_45%_35%)]" /> : <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />}
                  <span className="truncate">{it.label}</span>
                </li>
              </TooltipTrigger>
              <TooltipContent side="left">{it.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </ul>
    </div>
  );
}

export type { Review };
