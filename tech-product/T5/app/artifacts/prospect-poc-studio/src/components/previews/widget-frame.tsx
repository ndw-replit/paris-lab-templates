import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface ScreenProps {
  accent: string;
  visible: Record<string, boolean>;
  active?: string | null;
}

export function WidgetFrame({ id, title, accent, active, children, className, aside }: {
  id: string;
  title: string;
  accent: string;
  active?: string | null;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  const isActive = active === id;
  const dimmed = !!active && !isActive;
  return (
    <div
      data-widget={id}
      data-testid={`widget-${id}`}
      className={cn(
        'relative rounded-lg border bg-white/80 p-3.5 transition-all duration-500',
        dimmed && 'opacity-35 saturate-50',
        className,
      )}
      style={{
        borderColor: isActive ? accent : 'hsl(var(--border))',
        boxShadow: isActive ? `0 0 0 3px ${accent}33, 0 18px 40px -24px ${accent}` : undefined,
        transform: isActive ? 'translateY(-2px)' : undefined,
      }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-600">
          <span className="h-2 w-2 rounded-sm" style={{ background: accent }} />
          {title}
        </h4>
        {aside}
      </div>
      {children}
    </div>
  );
}
