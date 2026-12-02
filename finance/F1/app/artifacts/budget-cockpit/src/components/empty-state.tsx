import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({ icon: Icon, title, description, action, className }: { icon: LucideIcon; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('relative flex flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed bg-card/60 px-6 py-12 text-center', className)} data-testid="empty-state">
      <div className="pointer-events-none absolute inset-0 ledger-lines opacity-60" />
      <div className="relative mb-4 grid h-12 w-12 place-items-center rounded-full border bg-background shadow-sm">
        <Icon className="h-5 w-5 text-primary" strokeWidth={1.6} />
      </div>
      <div className="relative text-sm font-semibold text-foreground">{title}</div>
      {description && <p className="relative mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  );
}
