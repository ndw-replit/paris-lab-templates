import { useState } from 'react';
import { Check, Info, Scale, ShieldAlert, X } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { GuardedButton } from '@/components/guarded-button';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { checkSegregation } from '@/domain/permissions';
import type { Resolution } from '@/domain/types';

export function DecisionPanel({ resolution }: { resolution: Resolution }) {
  const { t } = useI18n();
  const { can, person, approveResolution, rejectResolution } = useWorkspace();
  const feedback = useActionFeedback();
  const [comment, setComment] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const sod = checkSegregation(person.id, resolution);
  const decided = resolution.status === 'approved';

  return (
    <section className="overflow-hidden rounded-lg border border-primary/20 bg-card">
      <header className="flex items-center gap-2 bg-primary px-3 py-2 text-primary-foreground">
        <Scale className="h-4 w-4 text-accent" />
        <h3 className="text-[12.5px] font-semibold">{t('review.decision')}</h3>
      </header>
      <div className="space-y-3 p-3">
        {!sod.allowed && (
          <p className="flex items-start gap-2 rounded-md border border-accent bg-accent/20 px-3 py-2 text-[12.5px] font-medium text-accent-foreground" data-testid="text-sod-block">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> {t(sod.reasonKey, sod.params)}
          </p>
        )}
        {!decided && (
          <Textarea rows={2} className="bg-background text-[12.5px]" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('review.commentHint')} aria-label={t('field.decisionComment')} disabled={!can.approve(resolution.id).allowed} data-testid="input-decision-comment" />
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <GuardedButton check={can.reject(resolution.id)} size="sm" variant="outline" className="h-8 gap-1.5 text-destructive" onClick={() => setRejecting(true)} data-testid="button-reject">
            <X className="h-3.5 w-3.5" /> {t('review.reject')}
          </GuardedButton>
          <GuardedButton
            check={can.approve(resolution.id)}
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => { const r = feedback(approveResolution(resolution.id, comment)); if (r.ok) setComment(''); }}
            data-testid="button-approve"
          >
            <Check className="h-3.5 w-3.5" /> {t('review.approve')}
          </GuardedButton>
        </div>
        <div className="space-y-1 border-t border-border pt-2.5 text-[11.5px] leading-snug text-muted-foreground">
          <p className="flex gap-1.5"><ShieldAlert className="mt-px h-3.5 w-3.5 shrink-0" />{t('sod.rule')}</p>
          <p className="flex gap-1.5"><Info className="mt-px h-3.5 w-3.5 shrink-0" />{t('payment.note')}</p>
        </div>
      </div>

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('review.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('review.rejectBody')}</DialogDescription>
          </DialogHeader>
          <Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('field.rejectionReason')} data-testid="input-reject-reason" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejecting(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              disabled={!reason.trim()}
              data-testid="button-confirm-reject"
              onClick={() => {
                const r = feedback(rejectResolution(resolution.id, reason));
                if (r.ok) { setRejecting(false); setReason(''); }
              }}
            >
              {t('review.reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
