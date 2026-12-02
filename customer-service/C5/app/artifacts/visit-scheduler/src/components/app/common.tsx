import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, type LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n';
import type { Gate } from '@/domain/permissions';
import type { ProposalStatus } from '@/domain/types';
import type { VisitRow } from './model';

const STATUS_STYLE: Record<ProposalStatus, string> = {
  Draft: 'bg-muted text-muted-foreground border-border',
  Submitted: 'bg-primary-soft text-primary border-primary/20',
  Approved: 'bg-success-soft text-success border-success/25',
  Rejected: 'bg-danger-soft text-destructive border-destructive/25',
};
const STATUS_DOT: Record<ProposalStatus, string> = {
  Draft: 'bg-muted-foreground/60',
  Submitted: 'bg-primary',
  Approved: 'bg-success',
  Rejected: 'bg-destructive',
};

export function StatusBadge({ status, className }: { status: ProposalStatus; className?: string }) {
  const t = useT();
  return (
    <span
      data-testid={`status-${status}`}
      className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', STATUS_STYLE[status], className)}
    >
      <span className={cn('size-1.5 rounded-full', STATUS_DOT[status])} />
      {t(`status_${status}`)}
    </span>
  );
}

export function CapacityBadge({ row, short = false }: { row: VisitRow; short?: boolean }) {
  const t = useT();
  if (row.gap && !row.tech)
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-destructive/25 bg-danger-soft px-2 py-0.5 text-[11px] font-medium text-destructive whitespace-nowrap">
        {short ? t('cap_gap_short') : t('cap_gap')}
      </span>
    );
  if (row.cap?.tentative)
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-warn/30 bg-warn-soft px-2 py-0.5 text-[11px] font-medium text-warn whitespace-nowrap">
        <span className="size-1.5 rounded-full border border-warn" />
        {short ? t('cap_tentative_short') : t('cap_tentative')}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
      <span className="size-1.5 rounded-full bg-success/70" />
      {short ? t('cap_eligible_short') : t('cap_eligible')}
    </span>
  );
}

export function GatedButton({ gate, children, tooltipSide = 'top', ...props }: ButtonProps & { gate: Gate; tooltipSide?: 'top' | 'bottom' | 'left' | 'right' }) {
  const t = useT();
  if (gate.ok) return <Button {...props}>{children}</Button>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('inline-flex cursor-not-allowed', props.className?.includes('w-full') && 'w-full')}>
          <Button {...props} disabled>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide} className="max-w-[260px] text-xs">
        {gate.reason ? t(gate.reason) : ''}
      </TooltipContent>
    </Tooltip>
  );
}

export function EmptyState({ icon: Icon, title, body, action, className }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center fade', className)} data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-accent-soft" />
        <div className="relative flex size-12 items-center justify-center rounded-full border border-border bg-card shadow-sm">
          <Icon className="size-5 text-primary-mid" strokeWidth={1.75} />
        </div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, sub, actions, eyebrow }: { title: string; sub?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rise">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground">{title}</h1>
        {sub && <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, sub, actions, children, className, bodyClassName }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-xs', className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function KV({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-[13px] text-foreground">{children}</dd>
    </div>
  );
}

export function Initials({ name, className, tone = 'primary' }: { name: string; className?: string; tone?: 'primary' | 'accent' | 'muted' }) {
  const ini = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
        tone === 'primary' && 'bg-primary text-primary-foreground',
        tone === 'accent' && 'bg-accent text-accent-foreground',
        tone === 'muted' && 'bg-secondary text-secondary-foreground',
        className,
      )}
    >
      {ini}
    </span>
  );
}

export type SortDir = 'asc' | 'desc';
export function SortTh({
  label,
  active,
  dir,
  onClick,
  className,
  testId,
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  className?: string;
  testId?: string;
}) {
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={cn('px-3 py-2 text-left font-medium', className)}>
      <button
        type="button"
        data-testid={testId}
        onClick={onClick}
        className={cn('group relative inline-flex items-center rounded px-0.5 text-left text-[11px] uppercase tracking-[0.06em] transition-colors hover:text-foreground', active ? 'text-foreground' : 'text-muted-foreground')}
      >
        {label}
        <Icon className={cn('absolute -right-3 top-1/2 size-3 -translate-y-1/2 transition-opacity', active ? 'opacity-100' : 'opacity-0 group-hover:opacity-60')} />
      </button>
    </th>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn('px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground', className)}>{children}</th>;
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('whitespace-nowrap font-mono text-[12px] tracking-tight', className)}>{children}</span>;
}

export function RefOnlyNote({ text }: { text: string }) {
  return (
    <p className="rounded-md border border-dashed border-accent-strong/40 bg-accent-soft/60 px-3 py-2 text-xs text-accent-foreground">{text}</p>
  );
}

export function FilterSelectLabel({ children }: { children: ReactNode }) {
  return <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{children}</span>;
}
