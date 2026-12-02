import { useState } from 'react';
import { useI18n } from '@/i18n/i18n';
import { useStore, originalRecord } from '@/store/store';
import type { Gap, OriginalRecord, Evidence, Rule } from '@/lib/types';
import { canDecide, sodBlock } from '@/lib/permissions';
import { evidenceValidity } from '@/lib/rules';
import { personName } from '@/data/seed';
import { ApprovalBadge, GatedButton, PersonChip, DueLabel } from '@/components/common';
import { ValidityTag } from '@/components/evidence';
import { PacketHistory } from '@/components/packet-editor';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Check, X, ShieldAlert, ArrowRight, Info, TriangleAlert } from 'lucide-react';

export function OriginalBox({ rec, superseded }: { rec: OriginalRecord; superseded?: boolean }) {
  const { t, tk, fmtDate } = useI18n();
  const dateLabel = rec.rule === 'insurance' ? t('field.expiryDate') : rec.rule === 'dpa' ? t('field.signedDate') : t('field.issueDate');
  return (
    <div className={cn('rounded-md border p-3', superseded ? 'border-dashed border-border bg-muted/50' : rec.status === 'on_file' ? 'border-border bg-card' : 'border-bad/30 bg-bad/5')} data-testid="box-original">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{superseded ? t('compare.superseded') : t('compare.original')}</span>
        <span className={cn('text-[11px] font-semibold', rec.status === 'on_file' ? 'text-ok' : 'text-bad', superseded && 'text-muted-foreground line-through')}>{tk('recordStatus.' + rec.status)}</span>
      </div>
      <div className={cn('mt-2 text-sm font-medium', superseded && 'text-muted-foreground')}>{tk('doc.' + rec.rule)}</div>
      <dl className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between"><dt className="text-muted-foreground">{t('field.reference')}</dt><dd className={cn('id-mono', superseded && 'line-through text-muted-foreground')}>{rec.reference ?? '—'}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">{dateLabel}</dt><dd className={cn('tabular', superseded && 'line-through text-muted-foreground')}>{fmtDate(rec.date)}</dd></div>
      </dl>
    </div>
  );
}

export function ReplacementBox({ ev, rule, reviewDate, approved }: { ev: Evidence | null; rule: Rule; reviewDate: string; approved?: boolean }) {
  const { t, tk, fmtDate } = useI18n();
  if (!ev)
    return (
      <div className="flex min-h-[118px] flex-col items-center justify-center rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground" data-testid="box-replacement-empty">
        <TriangleAlert className="mb-1 size-4 text-warn" />
        {t('compare.noEvidence')}
      </div>
    );
  return (
    <div className={cn('rounded-md border p-3', approved ? 'border-ok/40 bg-ok/5' : 'border-primary/25 bg-secondary/40')} data-testid="box-replacement">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{approved ? t('compare.approvedReplacement') : t('compare.proposed')}</span>
        <ValidityTag ev={ev} rule={rule} reviewDate={reviewDate} />
      </div>
      <div className="mt-2 text-sm font-medium">{tk('doc.' + ev.documentType)}</div>
      <dl className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between"><dt className="text-muted-foreground">{t('field.reference')}</dt><dd className="id-mono">{ev.reference}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">{t('field.effectiveDate')}</dt><dd className="tabular">{fmtDate(ev.effectiveDate)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">{t('field.expiryDate')}</dt><dd className="tabular">{fmtDate(ev.expiryDate)}</dd></div>
      </dl>
    </div>
  );
}

export function DecisionPanel({ gap }: { gap: Gap }) {
  const { t, tk, fmtDateTime } = useI18n();
  const store = useStore();
  const sup = store.supplier(gap.supplierId)!;
  const p = gap.packet;
  const reviewDate = store.state.lastRun.reviewDate;
  const me = store.me;
  const perm = canDecide(me, gap);
  const sod = sodBlock(me, gap);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const superseded = sup.superseded.find((x) => x.gapId === gap.id);
  const original = superseded ? superseded.original : originalRecord(sup, gap.rule, reviewDate);
  const valid = !!p.evidence && evidenceValidity(p.evidence, gap.rule, reviewDate).valid;

  const approve = () => {
    const r = store.approvePacket(gap.id);
    setApproveOpen(false);
    if (!r.ok) return;
    if (r.resolved) toast.success(t('toast.approvedResolved'), { description: t('toast.approvedResolvedBody', { name: sup.name }) });
    else toast(t('toast.approvedOpen'), { description: t('toast.approvedOpenBody') });
  };
  const reject = () => {
    if (store.rejectPacket(gap.id, reason)) {
      toast(t('toast.rejected'), { description: sup.name + ' · ' + reason.trim() });
      setRejectOpen(false);
      setReason('');
    }
  };

  return (
    <div className="space-y-5" data-testid={'decision-panel-' + gap.id}>
      <div className="flex flex-wrap items-center gap-3">
        <ApprovalBadge status={p.approvalStatus} />
        <span className="text-xs text-muted-foreground">{tk('gapTitle.' + gap.rule + '.' + gap.issue)}</span>
        <span className="ml-auto"><DueLabel due={gap.dueDate} done={!!gap.resolvedAt} /></span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
        <OriginalBox rec={original} superseded={!!superseded} />
        <div className="flex items-center"><ArrowRight className="size-4 text-muted-foreground" /></div>
        <ReplacementBox ev={superseded ? superseded.replacement : p.evidence} rule={gap.rule} reviewDate={reviewDate} approved={!!superseded} />
      </div>

      <div className="rounded-md border border-border bg-background/60 p-3">
        <div className="eyebrow mb-1.5">{t('packet.request')}</div>
        {p.requestText ? (
          <>
            <div className="text-sm font-medium">{p.requestSubject || '—'}</div>
            <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/85">{p.requestText}</p>
          </>
        ) : <p className="text-xs text-muted-foreground">{t('review.noRequest')}</p>}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <span>{t('packet.createdBy')}: {personName(p.createdBy)}</span>
          <span>{t('packet.lastEditedBy')}: {personName(p.lastEditedBy)}</span>
          {p.submittedAt && <span>{t('packet.submittedAt', { name: personName(p.submittedBy), at: fmtDateTime(p.submittedAt) })}</span>}
        </div>
      </div>

      <div className="rounded-lg border border-primary/15 bg-secondary/40 p-4" data-testid="area-approval">
        <div className="mb-2 text-sm font-semibold">{t('review.decision')}</div>
        {sod && (
          <div className="mb-3 flex items-start gap-2 rounded-md border border-primary/25 bg-card px-3 py-2 text-[13px]" data-testid="text-sod">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{t(sod.kind === 'edited' ? 'reason.sodEdited' : 'reason.sodCreated', { name: sod.name })}</span>
          </div>
        )}
        {p.approvalStatus === 'submitted' && !valid && (
          <div className="mb-3 flex items-start gap-2 text-xs text-warn" data-testid="text-invalid-warning">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            {p.evidence ? t('review.invalidWarn') : t('review.noEvidenceWarn')}
          </div>
        )}
        {p.decidedAt && (
          <div className="mb-3 text-xs text-muted-foreground">
            {t('review.decidedBy', { status: tk('approval.' + p.approvalStatus), name: personName(p.decidedBy), at: fmtDateTime(p.decidedAt) })}
            {p.rejectionReason && <div className="mt-1 rounded bg-bad/5 px-2 py-1 text-bad">{p.rejectionReason}</div>}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <GatedButton perm={perm} onClick={() => setApproveOpen(true)} className="bg-ok text-white hover:bg-ok/90" data-testid="button-approve"><Check className="size-4" />{t('common.approve')}</GatedButton>
          <GatedButton perm={perm} variant="outline" onClick={() => setRejectOpen(true)} className="border-bad/40 text-bad hover:bg-bad/5" data-testid="button-reject"><X className="size-4" />{t('common.reject')}</GatedButton>
          {!perm.allowed && !sod && perm.reasonKey && <span className="text-xs text-muted-foreground">{t(perm.reasonKey, perm.vars)}</span>}
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground"><Info className="mt-px size-3 shrink-0" />{t('review.internalOnly')}</p>
      </div>

      <div>
        <div className="eyebrow mb-2">{t('packet.history')}</div>
        <PacketHistory gap={gap} />
      </div>

      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('review.approveTitle', { name: sup.name })}</DialogTitle>
            <DialogDescription>{t('review.internalOnly')}</DialogDescription>
          </DialogHeader>
          <div className={cn('rounded-md px-3 py-2 text-sm', valid ? 'bg-ok/10 text-ok' : 'bg-brand-accent/20 text-brand-accent-foreground')}>
            {valid ? t('review.approveValid', { doc: tk('doc.' + gap.rule) }) : p.evidence ? t('review.invalidWarn') : t('review.noEvidenceWarn')}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)} data-testid="button-cancel-approve">{t('common.cancel')}</Button>
            <Button onClick={approve} className="bg-ok text-white hover:bg-ok/90" data-testid="button-confirm-approve"><Check className="size-4" />{t('review.confirmApprove')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('review.rejectTitle', { name: sup.name })}</DialogTitle>
            <DialogDescription>{t('review.rejectBody')}</DialogDescription>
          </DialogHeader>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('review.reasonHint')} className="min-h-[100px]" data-testid="input-reject-reason" />
          {reason.length > 0 && reason.trim().length < 5 && <p className="text-xs text-bad">{t('review.reasonMin')}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)} data-testid="button-cancel-reject">{t('common.cancel')}</Button>
            <Button variant="destructive" disabled={reason.trim().length < 5} onClick={reject} data-testid="button-confirm-reject">{t('review.confirmReject')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function PersonLine({ id }: { id: string }) {
  return <PersonChip id={id} />;
}
