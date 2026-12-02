import { useI18n } from '@/i18n/use-i18n';
import type { RefreshStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

type S = RefreshStatus | 'monitoring';
const styles: Record<S, string> = {
  backlog: 'bg-muted text-muted-foreground border-border',
  draft: 'bg-[hsl(var(--primary-soft))] text-primary border-primary/20',
  submitted: 'bg-[hsl(var(--accent-soft))] text-[hsl(32_70%_30%)] border-accent/60',
  approved: 'bg-[hsl(158_40%_93%)] text-[hsl(var(--success))] border-[hsl(158_35%_80%)]',
  rejected: 'bg-[hsl(8_70%_95%)] text-destructive border-destructive/25',
  monitoring: 'bg-transparent text-muted-foreground border-dashed border-border',
};
const dots: Record<S, string> = {
  backlog: 'bg-muted-foreground/60', draft: 'bg-primary', submitted: 'bg-[hsl(var(--warning))]',
  approved: 'bg-[hsl(var(--success))]', rejected: 'bg-destructive', monitoring: 'bg-muted-foreground/40',
};

export function StatusBadge({ status, className }: { status: S; className?: string }) {
  const { t } = useI18n();
  return (
    <span data-testid={`status-${status}`} className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium', styles[status], className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dots[status])} />
      {t(`status.${status}`)}
    </span>
  );
}
