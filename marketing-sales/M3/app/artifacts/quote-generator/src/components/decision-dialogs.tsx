import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { AuthorityBadge } from '@/components/kit';
import { useI18n } from '@/i18n';
import { computeTotals, requiredAuthority } from '@/lib/pricing';
import { latestVersion } from '@/lib/workflow';
import { recordLabel, useWorkspace } from '@/store/workspace';

export type DecisionKind = 'approve' | 'reject' | 'director';
export interface DecisionTarget {
  kind: DecisionKind;
  quoteId: string;
}

export function DecisionDialog({ target, onClose }: { target: DecisionTarget | null; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [confirmCfo, setConfirmCfo] = useState(false);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    setConfirmCfo(false);
    setReason('');
    setTouched(false);
  }, [target?.quoteId, target?.kind]);

  const quote = target ? ws.state.quotes.find((q) => q.id === target.quoteId) : undefined;
  if (!target || !quote) return null;
  const v = latestVersion(quote);
  const totals = computeTotals(v.lines, v.discountPercent, v.termYears);
  const authority = requiredAuthority(v.discountPercent);
  const record = recordLabel(quote, v.version);
  const pct = fmt.percent(v.discountPercent);

  const summary = (
    <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border text-[12px]">
      {[
        [t('totals.annualList'), fmt.money(totals.annualList)],
        [t('totals.discount'), `${pct} · −${fmt.money(totals.annualSaving)}`],
        [t('totals.annualNet'), fmt.money(totals.annualNet)],
        [t('totals.term'), fmt.years(v.termYears)],
        [t('totals.termNet'), fmt.money(totals.termNet)],
        [t('totals.authority'), <AuthorityBadge key="a" authority={authority} />],
      ].map(([k, val], i) => (
        <div key={i} className="bg-card px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</div>
          <div className="tnum mt-0.5 font-semibold text-primary">{val}</div>
        </div>
      ))}
    </div>
  );

  const doApprove = () => {
    const r = ws.approve(quote.id, authority === 'cfo');
    toast.success(t('dialog.approvedToast'), { description: t('dialog.approvedBody', { record: r }) });
    onClose();
  };
  const doReject = () => {
    setTouched(true);
    if (!reason.trim()) return;
    const r = ws.reject(quote.id, reason.trim());
    toast(t('dialog.rejectedToast'), { description: t('dialog.rejectedBody', { record: r }) });
    onClose();
  };
  const doDirector = () => {
    const r = ws.authoriseDirector(quote.id);
    toast.success(t('dialog.directorToast'), { description: t('dialog.directorToastBody', { record: r }) });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        {target.kind === 'approve' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-primary">
                <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
                {t('dialog.approveTitle', { record })}
              </DialogTitle>
              <DialogDescription>{t('dialog.approveBody')}</DialogDescription>
            </DialogHeader>
            {summary}
            {authority === 'cfo' && (
              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-accent bg-[hsl(var(--accent-soft))] p-3" data-testid="label-cfo-confirm">
                <Checkbox checked={confirmCfo} onCheckedChange={(c) => setConfirmCfo(c === true)} className="mt-0.5" data-testid="checkbox-cfo-confirm" />
                <span>
                  <span className="block text-[13px] font-semibold text-accent-foreground">{t('dialog.cfoConfirm', { p: pct })}</span>
                  <span className="block text-[11.5px] text-accent-foreground/80">{t('dialog.cfoConfirmHint')}</span>
                </span>
              </label>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
              <Button onClick={doApprove} disabled={authority === 'cfo' && !confirmCfo} data-testid="button-confirm-approve">
                {t('dialog.approveConfirm')}
              </Button>
            </DialogFooter>
          </>
        )}
        {target.kind === 'reject' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-primary">
                <XCircle className="h-4 w-4 text-destructive" />
                {t('dialog.rejectTitle', { record })}
              </DialogTitle>
              <DialogDescription>{t('dialog.rejectBody')}</DialogDescription>
            </DialogHeader>
            {summary}
            <div>
              <label className="text-[12px] font-semibold text-primary" htmlFor="reject-reason">{t('dialog.rejectReason')}</label>
              <Textarea
                id="reject-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('dialog.rejectReasonHint')}
                className="mt-1 min-h-[90px] bg-card"
                data-testid="input-reject-reason"
                autoFocus
              />
              {touched && !reason.trim() && <p className="mt-1 text-[12px] text-destructive">{t('dialog.rejectRequired')}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
              <Button variant="destructive" onClick={doReject} data-testid="button-confirm-reject">
                {t('dialog.rejectConfirm')}
              </Button>
            </DialogFooter>
          </>
        )}
        {target.kind === 'director' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-primary">
                <ShieldCheck className="h-4 w-4" />
                {t('dialog.directorTitle')}
              </DialogTitle>
              <DialogDescription>{t('dialog.directorBody', { p: pct, record })}</DialogDescription>
            </DialogHeader>
            {summary}
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
              <Button onClick={doDirector} data-testid="button-confirm-director">{t('dialog.directorConfirm')}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
