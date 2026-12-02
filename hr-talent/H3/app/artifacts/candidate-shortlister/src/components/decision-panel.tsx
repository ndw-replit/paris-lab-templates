import { useState } from 'react';
import { Check, CircleSlash, Gavel, Lock, MailX, PenLine, RotateCcw, Send, ShieldAlert, Sparkles, Undo2, X } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GuardedButton } from '@/components/guarded-button';
import { RecBadge, StatusBadge } from '@/components/badges';
import { useI18n } from '@/i18n/i18n';
import { fmtDateTime } from '@/lib/format';
import { decisionGates, personById } from '@/lib/permissions';
import type { ActionKey, Application, Decision, DecisionStatus, Recommendation } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

const RECS: Recommendation[] = ['include', 'hold', 'exclude'];

const HIST_ICON: Partial<Record<ActionKey, typeof Check>> = {
  create: PenLine,
  edit: PenLine,
  ai_draft: Sparkles,
  submit: Send,
  approve: Check,
  reject: X,
  revise: Undo2,
  recommendation_change: RotateCcw,
};

export function DecisionPanel({ app, decision }: { app: Application; decision: Decision }) {
  const { t, lang } = useI18n();
  const { person, saveDraft, submit, approve, reject, revise } = useStore();
  const gates = decisionGates(person, decision);
  const [rec, setRec] = useState<Recommendation>(decision.recommendation);
  const [rationale, setRationale] = useState(decision.rationale);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
  const dirty = rec !== decision.recommendation || rationale.trim() !== decision.rationale;
  const canEdit = gates.editRecommendation.allowed;
  const name = (id?: string) => personById(id as never)?.name ?? '';

  const doSubmit = () => {
    if (dirty) saveDraft(app.id, { recommendation: rec, rationale });
    submit(app.id);
  };

  const meta: { label: string; who?: string; at?: string }[] = [
    { label: t('decision.createdBy'), who: name(decision.createdBy), at: decision.createdAt },
    { label: t('decision.lastEditedBy'), who: name(decision.lastEditedBy), at: decision.lastEditedAt },
    { label: t('decision.submittedBy'), who: name(decision.submittedBy), at: decision.submittedAt },
    { label: t('decision.decidedBy'), who: name(decision.decidedBy), at: decision.decidedAt },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2.5 rounded-lg border border-primary/15 bg-secondary/60 px-4 py-3 text-[12px] leading-relaxed text-secondary-foreground" data-testid="notice-no-contact">
        <MailX className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t('decision.noContact')}</span>
      </div>

      {gates.sod && (
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-[12px] leading-relaxed text-foreground rise-in" data-testid="notice-sod">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>
            <span className="font-semibold">{t('sod.title')}: </span>
            {t(gates.sod)}
          </span>
        </div>
      )}

      {decision.rejectionReason && (decision.status === 'rejected' || decision.status === 'draft') && (
        <div className="rounded-lg border border-destructive/25 bg-danger-soft px-4 py-3" data-testid="text-rejection-reason">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-destructive">
            {decision.status === 'rejected' ? t('decision.rejectedBecause', { name: name(decision.decidedBy) }) : t('decision.previouslyRejected')}
          </p>
          <p className="mt-1 text-[12.5px] text-foreground">{decision.rejectionReason}</p>
        </div>
      )}

      <section className="rounded-lg border border-card-border bg-card">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Gavel className="h-4 w-4 text-primary" />
            <h3 className="text-[13px] font-semibold">{t('decision.title')}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            {decision.status !== 'draft' && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
            <StatusBadge status={decision.status} />
          </div>
        </div>
        <div className="space-y-4 p-4">
          <div>
            <p className="mb-1.5 text-[12px] font-medium">{t('decision.recommendation')}</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {RECS.map((r) => (
                <button
                  key={r}
                  role="radio"
                  aria-checked={rec === r}
                  disabled={!canEdit}
                  onClick={() => setRec(r)}
                  data-testid={`button-rec-${r}`}
                  className={cn(
                    'rounded-md border px-3 py-2 text-left transition-all',
                    rec === r ? 'border-primary bg-primary/[0.06] ring-1 ring-primary' : 'border-border hover:border-primary/40',
                    !canEdit && 'cursor-not-allowed opacity-70 hover:border-border',
                  )}
                >
                  <RecBadge rec={r} />
                  <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">{t(`rec.${r}.hint`)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-medium">{t('decision.rationale')}</p>
            {canEdit ? (
              <Textarea value={rationale} onChange={(e) => setRationale(e.target.value)} className="min-h-[80px] text-[12.5px]" data-testid="input-rationale" />
            ) : (
              <p className="rounded-md bg-muted/60 px-3 py-2.5 text-[12.5px] leading-relaxed" data-testid="text-rationale">{decision.rationale}</p>
            )}
          </div>
          {decision.status !== 'draft' && <p className="text-[11px] text-muted-foreground">{t('decision.locked')}</p>}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-3">
            {decision.status === 'draft' && (
              <>
                <GuardedButton gate={gates.editRecommendation} size="sm" variant="outline" disabled={!dirty || !rationale.trim()} onClick={() => saveDraft(app.id, { recommendation: rec, rationale })} data-testid="button-save-draft">
                  {t('decision.saveDraft')}
                </GuardedButton>
                <GuardedButton gate={gates.submit} size="sm" disabled={!rationale.trim()} onClick={doSubmit} className="gap-1.5" data-testid="button-submit">
                  <Send className="h-3.5 w-3.5" />
                  {t('decision.submit')}
                </GuardedButton>
              </>
            )}
            {decision.status === 'submitted' && (
              <>
                <GuardedButton gate={gates.reject} size="sm" variant="outline" className="gap-1.5 border-destructive/40 text-destructive hover:bg-danger-soft" onClick={() => { setReason(''); setReasonTouched(false); setRejectOpen(true); }} data-testid="button-reject">
                  <CircleSlash className="h-3.5 w-3.5" />
                  {t('decision.reject')}
                </GuardedButton>
                <GuardedButton gate={gates.approve} size="sm" className="gap-1.5 bg-success text-primary-foreground hover:bg-success/90" onClick={() => approve(app.id)} data-testid="button-approve">
                  <Check className="h-3.5 w-3.5" />
                  {t('decision.approve')}
                </GuardedButton>
              </>
            )}
            {decision.status === 'rejected' && (
              <GuardedButton gate={gates.revise} size="sm" variant="outline" className="gap-1.5" onClick={() => revise(app.id)} data-testid="button-revise">
                <Undo2 className="h-3.5 w-3.5" />
                {t('decision.revise')}
              </GuardedButton>
            )}
            {decision.status === 'approved' && (
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-success">
                <Check className="h-4 w-4" />
                {t('decision.approvedOn', { name: name(decision.decidedBy), date: fmtDateTime(decision.decidedAt!, lang) })}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-card-border bg-border/60">
        {meta.map((m) => (
          <div key={m.label} className="bg-card px-3 py-2">
            <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{m.label}</p>
            <p className="text-[12px] font-medium">{m.who || <span className="font-normal text-muted-foreground">—</span>}</p>
            {m.at && <p className="text-[10.5px] text-muted-foreground">{fmtDateTime(m.at, lang)}</p>}
          </div>
        ))}
      </section>

      <section>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{t('decision.history')}</h3>
        <ol className="relative ml-2 border-l border-border pl-5">
          {[...decision.history].reverse().map((h, i) => {
            const Icon = HIST_ICON[h.action] ?? PenLine;
            const isStatus = h.from && h.to && ['draft', 'submitted', 'approved', 'rejected'].includes(h.to) && ['submit', 'approve', 'reject', 'revise', 'create'].includes(h.action);
            const isRec = h.from && h.to && RECS.includes(h.to as Recommendation) && h.from !== h.to;
            return (
              <li key={i} className="relative pb-3.5 last:pb-0" data-testid={`history-${i}`}>
                <span className="absolute -left-[29px] flex h-[18px] w-[18px] items-center justify-center rounded-full border border-border bg-card text-primary">
                  <Icon className="h-2.5 w-2.5" />
                </span>
                <p className="text-[12.5px]">
                  <span className="font-medium">{t(`action.${h.action}`)}</span>
                  <span className="text-muted-foreground"> · {name(h.by)}</span>
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span>{fmtDateTime(h.at, lang)}</span>
                  {isStatus && h.from && (
                    <>
                      <StatusBadge status={h.from as DecisionStatus} />→<StatusBadge status={h.to as DecisionStatus} />
                    </>
                  )}
                  {!isStatus && h.action === 'create' && h.to && <StatusBadge status={h.to as DecisionStatus} />}
                  {isRec && (
                    <>
                      <RecBadge rec={h.from as Recommendation} />→<RecBadge rec={h.to as Recommendation} />
                    </>
                  )}
                </div>
                {h.note && h.action === 'reject' && <p className="mt-1 text-[11.5px] italic text-foreground/80">“{h.note}”</p>}
              </li>
            );
          })}
        </ol>
      </section>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{t('decision.rejectTitle', { id: app.id })}</DialogTitle>
            <DialogDescription>{t('decision.rejectBody')}</DialogDescription>
          </DialogHeader>
          <div>
            <label className="mb-1.5 block text-[12px] font-medium" htmlFor="reject-reason">
              {t('decision.rejectReason')} <span className="text-destructive">*</span>
            </label>
            <Textarea
              id="reject-reason"
              autoFocus
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onBlur={() => setReasonTouched(true)}
              className={cn('min-h-[96px] text-[13px]', reasonTouched && !reason.trim() && 'border-destructive')}
              placeholder={t('decision.rejectPlaceholder')}
              data-testid="input-reject-reason"
            />
            {reasonTouched && !reason.trim() && <p className="mt-1 text-[11.5px] text-destructive">{t('decision.rejectReasonRequired')}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (!reason.trim()) {
                  setReasonTouched(true);
                  return;
                }
                reject(app.id, reason);
                setRejectOpen(false);
              }}
              data-testid="button-reject-confirm"
            >
              {t('decision.rejectConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
