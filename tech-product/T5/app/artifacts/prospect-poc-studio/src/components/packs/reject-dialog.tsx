import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n';

export function RejectDialog({ open, onOpenChange, onReject, prospectName }: { open: boolean; onOpenChange: (o: boolean) => void; onReject: (reason: string) => void; prospectName: string }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (open) { setReason(''); setTouched(false); }
  }, [open]);
  const invalid = !reason.trim();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px]">
        <form onSubmit={(e) => { e.preventDefault(); setTouched(true); if (!invalid) onReject(reason.trim()); }}>
          <DialogHeader>
            <DialogTitle>{t('review.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('review.rejectBody', { prospect: prospectName })}</DialogDescription>
          </DialogHeader>
          <div className="my-4 space-y-1.5">
            <Label htmlFor="reject-reason" className="text-[12px]">{t('review.reason')} *</Label>
            <Textarea id="reject-reason" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder={t('review.reasonHint')} data-testid="input-reject-reason" aria-invalid={touched && invalid} className={touched && invalid ? 'border-destructive' : ''} />
            {touched && invalid && <p className="text-[11.5px] text-destructive" data-testid="error-reject-reason">{t('review.reasonRequired')}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button type="submit" variant="destructive" data-testid="button-confirm-reject">{t('review.reject')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
