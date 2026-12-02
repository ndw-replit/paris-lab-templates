import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import type { ExceptionReason, PaymentDecision, ReviewStatus } from '@/domain/types';

const STATUS: Record<ReviewStatus, string> = {
  matched: 'bg-[hsl(var(--success-soft))] text-[hsl(var(--success))]',
  open: 'bg-[hsl(var(--danger-soft))] text-destructive',
  draft: 'bg-muted text-muted-foreground ring-1 ring-inset ring-border',
  submitted: 'bg-accent/30 text-[hsl(var(--warn))] ring-1 ring-inset ring-accent/70',
  approved: 'bg-primary text-primary-foreground',
  rejected: 'bg-[hsl(var(--danger-soft))] text-destructive ring-1 ring-inset ring-destructive/30',
};

export function ReviewStatusBadge({ status, className }: { status: ReviewStatus; className?: string }) {
  const { t } = useI18n();
  const key = (status === 'matched' || status === 'open' ? `review.${status}` : `status.${status}`) as TranslationKey;
  return (
    <span data-testid={`status-${status}`} className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium', STATUS[status], className)}>
      {t(key)}
    </span>
  );
}

const REASON_DOT: Record<ExceptionReason, string> = {
  over_tolerance: 'bg-[hsl(var(--chart-4))]',
  duplicate: 'bg-destructive',
  missing_po: 'bg-accent',
  po_not_found: 'bg-[hsl(var(--chart-5))]',
};

export function ReasonBadge({ reason }: { reason: ExceptionReason | null }) {
  const { t } = useI18n();
  if (!reason) return <span className="text-xs text-muted-foreground">{t('common.notAvailable')}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-foreground">
      <span className={cn('h-1.5 w-1.5 rounded-full', REASON_DOT[reason])} />
      {t(`reason.${reason}` as TranslationKey)}
    </span>
  );
}

const PAY: Record<PaymentDecision, string> = {
  auto_cleared: 'text-[hsl(var(--success))]',
  cleared_by_approval: 'text-[hsl(var(--success))]',
  held: 'text-destructive',
  awaiting_correction: 'text-[hsl(var(--warn))]',
};
export function PaymentLabel({ decision }: { decision: PaymentDecision }) {
  const { t } = useI18n();
  return <span className={cn('text-xs font-medium', PAY[decision])}>{t(`payment.${decision}` as TranslationKey)}</span>;
}
