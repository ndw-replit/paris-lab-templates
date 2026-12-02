import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n';

export function RejectDialog({ open, onOpenChange, subject, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; subject: string; onConfirm: (reason: string) => void }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (open) {
      setReason('');
      setTouched(false);
    }
  }, [open]);
  const invalid = reason.trim().length < 5;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('reject.title')}</DialogTitle>
          <DialogDescription>{t('reject.desc', { subject })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="reject-reason" className="text-[12px]">{t('reject.reason')}</Label>
          <Textarea
            id="reject-reason"
            autoFocus
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={t('reject.hint')}
            data-testid="input-reject-reason"
          />
          {touched && invalid && <p className="text-[12px] text-[hsl(var(--destructive))]">{t('reject.required')}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-reject">{t('common.cancel')}</Button>
          <Button
            variant="destructive"
            onClick={() => {
              setTouched(true);
              if (invalid) return;
              onConfirm(reason.trim());
            }}
            data-testid="button-confirm-reject"
          >
            {t('reject.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
