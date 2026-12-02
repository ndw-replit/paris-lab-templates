import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { GuardedButton } from '@/components/kit';

export function RejectDialog({ open, onOpenChange, planId }: { open: boolean; onOpenChange: (o: boolean) => void; planId: string | null }) {
  const { t } = useT();
  const ws = useWorkspace();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const close = (o: boolean) => {
    if (!o) setReason('');
    onOpenChange(o);
  };
  const confirm = () => {
    if (!planId || !reason.trim()) return;
    ws.rejectPlan(planId, reason);
    toast({ title: t('plan.rejected'), description: t('plan.rejectedBody', { id: planId }) });
    close(false);
  };
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('reject.title')} <span className="font-mono text-sm text-muted-foreground">{planId}</span></DialogTitle>
          <DialogDescription>{t('reject.body')}</DialogDescription>
        </DialogHeader>
        <Textarea autoFocus rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('reject.ph')} data-testid="input-reject-reason" />
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)}>{t('common.cancel')}</Button>
          <GuardedButton variant="destructive" disabled={!reason.trim()} reasons={[t('reason.missing_reason')]} onClick={confirm} data-testid="button-confirm-reject">
            {t('reject.confirm')}
          </GuardedButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
