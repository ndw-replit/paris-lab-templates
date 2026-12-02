import { Clock3 } from 'lucide-react';
import type { CommentaryStatus } from '@/data/seed';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export type StatusLike = CommentaryStatus | 'not_started';

const STYLES: Record<StatusLike, string> = {
  not_started: 'bg-muted text-muted-foreground border-border',
  draft: 'bg-secondary text-secondary-foreground border-[hsl(var(--primary)/0.18)]',
  submitted: 'bg-[hsl(var(--accent)/0.28)] text-[hsl(var(--accent-foreground))] border-[hsl(var(--accent)/0.7)]',
  approved: 'bg-[hsl(var(--ok)/0.12)] text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.35)]',
  rejected: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))] border-[hsl(var(--destructive)/0.35)]',
};
const DOT: Record<StatusLike, string> = {
  not_started: 'bg-muted-foreground/50',
  draft: 'bg-primary/60',
  submitted: 'bg-[hsl(var(--accent-foreground))]',
  approved: 'bg-[hsl(var(--ok))]',
  rejected: 'bg-[hsl(var(--destructive))]',
};

export function StatusBadge({ status, className }: { status: StatusLike; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      data-testid={`status-${status}`}
      className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-[1px] text-[11px] font-medium leading-5', STYLES[status], className)}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[status])} />
      {t(`status.${status}`)}
    </span>
  );
}

export function OverdueBadge({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[hsl(var(--destructive)/0.3)] px-2 py-[1px] text-[11px] font-medium leading-5 text-[hsl(var(--destructive))]', className)}>
      <Clock3 className="h-3 w-3" />
      {t('common.overdue')}
    </span>
  );
}

export function FlagMark({ flagged, className }: { flagged: boolean; className?: string }) {
  const { t } = useI18n();
  if (!flagged) return <span className={cn('inline-block h-2 w-2 rounded-full bg-border', className)} aria-hidden />;
  return (
    <span title={t('common.flagged')} className={cn('relative inline-flex h-2.5 w-2.5', className)} data-testid="flag-indicator">
      <span className="absolute inset-0 animate-ping rounded-full bg-[hsl(var(--destructive)/0.35)] [animation-duration:2.4s]" />
      <span className="relative h-2.5 w-2.5 rounded-full bg-[hsl(var(--destructive))]" />
    </span>
  );
}
