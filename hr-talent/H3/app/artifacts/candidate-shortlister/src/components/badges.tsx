import { Check, CircleDashed, Info, Minus, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/i18n';
import type { CriterionKey } from '@workspace/api-client-react';
import { criterionKind } from '@/lib/criteria';
import type { DecisionStatus, IntegrationStatus, Outcome, Recommendation } from '@/lib/types';

const base = 'inline-flex items-center gap-1 rounded-[5px] px-1.5 py-[1px] text-[11px] font-medium leading-[18px] whitespace-nowrap';

const STATUS: Record<DecisionStatus, string> = {
  draft: 'bg-muted text-muted-foreground ring-1 ring-inset ring-border',
  submitted: 'bg-warning-soft text-warning ring-1 ring-inset ring-warning/25',
  approved: 'bg-success-soft text-success ring-1 ring-inset ring-success/25',
  rejected: 'bg-danger-soft text-destructive ring-1 ring-inset ring-destructive/25',
};
const DOT: Record<DecisionStatus, string> = {
  draft: 'bg-muted-foreground/60',
  submitted: 'bg-warning',
  approved: 'bg-success',
  rejected: 'bg-destructive',
};

export function StatusBadge({ status, className }: { status: DecisionStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(base, STATUS[status], className)} data-testid={`status-${status}`}>
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[status], status === 'submitted' && 'pulse-dot')} />
      {t(`status.${status}`)}
    </span>
  );
}

const REC: Record<Recommendation, string> = {
  include: 'bg-primary text-primary-foreground',
  hold: 'bg-accent text-accent-foreground',
  exclude: 'bg-transparent text-muted-foreground ring-1 ring-inset ring-input',
};

export function RecBadge({ rec, className }: { rec: Recommendation; className?: string }) {
  const { t } = useI18n();
  return <span className={cn(base, REC[rec], className)}>{t(`rec.${rec}`)}</span>;
}

/** Pass/fail badge. A missed nice-to-have is shown neutrally as "Not held", never as a fail. */
export function ResultBadge({ outcome, criterion, compact }: { outcome: Outcome; criterion?: CriterionKey; compact?: boolean }) {
  const { t } = useI18n();
  if (outcome === 'fail' && criterion && criterionKind(criterion) === 'nice') {
    return (
      <span className={cn(base, 'bg-muted text-muted-foreground')}>
        <Minus className="h-3 w-3" />
        {!compact && t('result.not_held')}
      </span>
    );
  }
  const map: Record<Outcome, { cls: string; icon: ReactNode }> = {
    pass: { cls: 'bg-success-soft text-success', icon: <Check className="h-3 w-3" strokeWidth={2.5} /> },
    fail: { cls: 'bg-danger-soft text-destructive', icon: <X className="h-3 w-3" strokeWidth={2.5} /> },
    not_provided: { cls: 'bg-muted text-muted-foreground italic', icon: <Minus className="h-3 w-3" /> },
    info: { cls: 'bg-secondary text-secondary-foreground', icon: <Info className="h-3 w-3" /> },
  };
  const m = map[outcome];
  return (
    <span className={cn(base, m.cls)}>
      {m.icon}
      {!compact && t(`result.${outcome}`)}
    </span>
  );
}

export function MustHaveBadge({ met, missed }: { met: boolean; missed: number }) {
  const { t } = useI18n();
  return met ? (
    <span className={cn(base, 'bg-success-soft text-success ring-1 ring-inset ring-success/25')}>
      <Check className="h-3 w-3" strokeWidth={2.5} />
      {t('mh.metShort')}
    </span>
  ) : (
    <span className={cn(base, 'text-muted-foreground ring-1 ring-inset ring-border')}>
      {t('mh.missed', { n: missed })}
    </span>
  );
}

export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useI18n();
  const cls: Record<IntegrationStatus, string> = {
    connected: 'bg-success-soft text-success ring-1 ring-inset ring-success/25',
    syncing: 'bg-secondary text-secondary-foreground ring-1 ring-inset ring-primary/20',
    warning: 'bg-warning-soft text-warning ring-1 ring-inset ring-warning/25',
  };
  return (
    <span className={cn(base, cls[status])} data-testid={`integration-status-${status}`}>
      {status === 'syncing' ? (
        <CircleDashed className="h-3 w-3 animate-spin" />
      ) : (
        <span className={cn('h-1.5 w-1.5 rounded-full', status === 'connected' ? 'bg-success' : 'bg-warning')} />
      )}
      {t(`integration.status.${status}`)}
    </span>
  );
}

export function BoolValue({ value }: { value: boolean }) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs', value ? 'text-foreground' : 'text-muted-foreground')}>
      {value ? <Check className="h-3.5 w-3.5 text-success" strokeWidth={2.5} /> : <X className="h-3.5 w-3.5 text-destructive/70" strokeWidth={2.5} />}
      {value ? t('val.yes') : t('val.no')}
    </span>
  );
}
