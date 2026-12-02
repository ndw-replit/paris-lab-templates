import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center" data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-accent/20" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <h3 className="text-[14px] font-semibold text-foreground">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
