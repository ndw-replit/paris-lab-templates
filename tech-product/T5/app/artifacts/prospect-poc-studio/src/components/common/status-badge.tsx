import { CheckCircle2, CircleDashed, Send, XCircle } from 'lucide-react';
import type { PackStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

const STYLES: Record<PackStatus, string> = {
  draft: 'bg-[hsl(var(--st-draft-bg))] text-[hsl(var(--st-draft))] border-[hsl(var(--st-draft)/0.25)]',
  submitted: 'bg-[hsl(var(--st-submitted-bg))] text-[hsl(var(--st-submitted))] border-[hsl(var(--st-submitted)/0.25)]',
  approved: 'bg-[hsl(var(--st-approved-bg))] text-[hsl(var(--st-approved))] border-[hsl(var(--st-approved)/0.25)]',
  rejected: 'bg-[hsl(var(--st-rejected-bg))] text-[hsl(var(--st-rejected))] border-[hsl(var(--st-rejected)/0.25)]',
};

const ICONS = { draft: CircleDashed, submitted: Send, approved: CheckCircle2, rejected: XCircle };

export function StatusBadge({ status, className }: { status: PackStatus; className?: string }) {
  const { t } = useI18n();
  const Icon = ICONS[status];
  return (
    <span
      data-testid={`status-${status}`}
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-wide',
        STYLES[status],
        className,
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={2.4} />
      {t(`status.${status}`)}
    </span>
  );
}
