import { useI18n } from '@/i18n/i18n';
import type { Decision, DecisionStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
export function DecisionBadge({ decision }: { decision: Decision }) {
  const { t } = useI18n();
  return <span className={cn('inline-flex whitespace-nowrap border px-2 py-1 text-[11px] font-semibold', {
    'border-success/20 bg-success-soft text-success': decision === 'redeploy',
    'border-accent/20 bg-accent-soft text-accent': decision === 'share',
    'border-warning/20 bg-warning-soft text-warning': decision === 'train_redeploy',
    'border-destructive/20 bg-danger-soft text-destructive': decision === 'hire',
  })}>{t(`decision.${decision}`)}</span>;
}
export function StatusBadge({ status }: { status: DecisionStatus }) {
  const { t } = useI18n();
  return <span className={cn('inline-flex border px-2 py-1 text-[11px] font-medium', status === 'approved' ? 'bg-success-soft text-success' : status === 'submitted' ? 'bg-accent-soft text-accent' : status === 'rejected' ? 'bg-danger-soft text-destructive' : 'bg-muted text-muted-foreground')}>{t(`status.${status}`)}</span>;
}
