import { useState } from 'react';
import { CalendarCheck2, CalendarDays, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { useWorkspace } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { bookByDate, computeRoute, nextBookingSlot, slaState } from '@/domain/rules';
import { RouteBadge, SlaBadge } from '@/components/kit';

export function BookDialog({ ids, open, onOpenChange, onBooked }: { ids: string[]; open: boolean; onOpenChange: (o: boolean) => void; onBooked?: () => void }) {
  const { state, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const rows = state.requests.filter((r) => ids.includes(r.id));
  const slot = nextBookingSlot();

  const confirm = () => {
    actions.book(ids);
    onOpenChange(false);
    onBooked?.();
    toast({
      title: t('toast.booked.title', { count: ids.length }),
      description: t('toast.booked.body', { slot: fmt.dateLong(slot) }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-primary">
            <CalendarCheck2 className="h-5 w-5" />
            {t('book.title', { count: rows.length })}
          </DialogTitle>
          <DialogDescription>{t('book.description')}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2.5">
          <CalendarDays className="h-5 w-5 text-primary" />
          <div className="text-[13px]">
            <div className="font-semibold text-primary">{fmt.dateLong(slot)}</div>
            <div className="text-muted-foreground">{t('book.calendar')}</div>
          </div>
        </div>
        <div className="max-h-64 overflow-auto rounded-md border thin-scroll">
          <table className="w-full text-[12.5px]">
            <thead className="sticky top-0 bg-muted/80 text-left text-[11px] uppercase tracking-wide text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-3 py-1.5 font-medium">{t('col.request')}</th>
                <th className="px-3 py-1.5 font-medium">{t('col.site')}</th>
                <th className="px-3 py-1.5 font-medium">{t('col.route')}</th>
                <th className="px-3 py-1.5 font-medium">{t('col.bookBy')}</th>
                <th className="px-3 py-1.5 font-medium">{t('col.sla')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t" data-testid={`row-book-confirm-${r.id}`}>
                  <td className="px-3 py-1.5">
                    <div className="font-mono text-[12px] font-semibold">{r.id}</div>
                    <div className="max-w-[200px] truncate text-[11.5px] text-muted-foreground">{r.subject}</div>
                  </td>
                  <td className="px-3 py-1.5">{r.site}</td>
                  <td className="px-3 py-1.5"><RouteBadge route={computeRoute(r)} /></td>
                  <td className="px-3 py-1.5 tabular">{fmt.dateShort(bookByDate(r))}</td>
                  <td className="px-3 py-1.5"><SlaBadge state={slaState(r)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-book-cancel">{t('common.cancel')}</Button>
          <Button onClick={confirm} disabled={rows.length === 0} data-testid="button-book-confirm">
            <CalendarCheck2 />
            {t('book.confirm', { count: rows.length })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RejectDialog({ requestId, open, onOpenChange }: { requestId: string | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { actions } = useWorkspace();
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = reason.trim().length === 0;

  const close = (o: boolean) => {
    if (!o) {
      setReason('');
      setTouched(false);
    }
    onOpenChange(o);
  };

  const confirm = () => {
    setTouched(true);
    if (invalid || !requestId) return;
    actions.reject(requestId, reason.trim());
    toast({ title: t('toast.rejected.title', { id: requestId }), description: t('toast.rejected.body') });
    close(false);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-5 w-5" />
            {t('reject.title', { id: requestId ?? '' })}
          </DialogTitle>
          <DialogDescription>{t('reject.description')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">{t('reject.reason')}</Label>
          <Textarea
            id="reject-reason"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={t('reject.hint')}
            data-testid="input-reject-reason"
          />
          {touched && invalid && <p className="text-[12px] text-destructive">{t('reject.required')}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} data-testid="button-reject-cancel">{t('common.cancel')}</Button>
          <Button variant="destructive" onClick={confirm} disabled={invalid} data-testid="button-reject-confirm">
            {t('reject.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
