import { cloneElement, type ReactElement, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, type LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/use-t';
import { useCan, useWorkspace } from '@/lib/store';
import type { Permission } from '@/lib/permissions';
import type { ApprovalStatus, AuditChange, BookingStatus, IntegrationStatus, Person, Priority, ThemeId } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Shows children; when a reason is given, disables them and explains why in a tooltip. */
export function Guarded({ reason, children, className }: { reason?: string | null; children: ReactElement<{ disabled?: boolean }>; className?: string }) {
  if (!reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('inline-flex cursor-not-allowed', className)} data-testid="guarded-disabled">
          {cloneElement(children, { disabled: true })}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs leading-snug">{reason}</TooltipContent>
    </Tooltip>
  );
}

export function GButton({ perm, block, wrapClassName, ...props }: ButtonProps & { perm?: Permission; block?: string | null; wrapClassName?: string }) {
  const can = useCan(perm ?? 'feedback.view');
  const reason = block || (perm && !can.allowed ? can.reason : null);
  return (
    <Guarded reason={reason} className={wrapClassName}>
      <Button {...props} />
    </Guarded>
  );
}

const tone = {
  slate: 'bg-[hsl(215_20%_93%)] text-[hsl(215_30%_32%)] [--dot:hsl(215_15%_55%)]',
  navy: 'bg-[hsl(215_45%_92%)] text-[hsl(215_50%_25%)] [--dot:hsl(215_50%_35%)]',
  gold: 'bg-[hsl(43_80%_90%)] text-[hsl(36_70%_28%)] [--dot:hsl(40_75%_48%)]',
  green: 'bg-[hsl(158_32%_90%)] text-[hsl(160_45%_22%)] [--dot:hsl(158_45%_36%)]',
  rust: 'bg-[hsl(8_60%_93%)] text-[hsl(6_55%_36%)] [--dot:hsl(6_60%_50%)]',
} as const;
type Tone = keyof typeof tone;

export function Pill({ t, children, className, testId }: { t: Tone; children: ReactNode; className?: string; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-[3px] text-[11px] font-medium leading-none', tone[t], className)}
    >
      <span className="size-1.5 rounded-full bg-[var(--dot)]" />
      {children}
    </span>
  );
}

const approvalTone: Record<ApprovalStatus, Tone> = { draft: 'slate', submitted: 'gold', approved: 'green', rejected: 'rust' };
const bookingTone: Record<BookingStatus, Tone> = { received: 'slate', scheduled: 'navy', onTheWay: 'gold', completed: 'green' };
const priorityTone: Record<Priority, Tone> = { critical: 'rust', high: 'gold', medium: 'navy', low: 'slate' };
const integrationTone: Record<IntegrationStatus, Tone> = { connected: 'green', syncing: 'navy', warning: 'gold' };

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const { t } = useT();
  return <Pill t={approvalTone[status]} testId={`status-approval-${status}`}>{t.approval[status]}</Pill>;
}
export function BookingBadge({ status }: { status: BookingStatus }) {
  const { t } = useT();
  return <Pill t={bookingTone[status]} testId={`status-booking-${status}`}>{t.bookingStatus[status]}</Pill>;
}
export function PriorityBadge({ priority }: { priority: Priority }) {
  const { t } = useT();
  return <Pill t={priorityTone[priority]}>{t.priority[priority]}</Pill>;
}
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  return <Pill t={integrationTone[status]}>{t.integrations.status[status]}</Pill>;
}

export function Satisfaction({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 tnum" title={`${value}/5`}>
      <span className="flex gap-[2px]">
        {[1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className={cn('h-2.5 w-1.5 rounded-[1px]', i <= value ? (value <= 1 ? 'bg-[hsl(6_60%_50%)]' : value <= 2 ? 'bg-[hsl(36_75%_50%)]' : 'bg-primary/70') : 'bg-border')}
          />
        ))}
      </span>
      <span className="text-xs text-muted-foreground">{value}</span>
    </span>
  );
}

export function PersonAvatar({ person, size = 'sm', className }: { person?: Person | null; size?: 'xs' | 'sm' | 'md'; className?: string }) {
  const s = size === 'xs' ? 'size-5 text-[9px]' : size === 'sm' ? 'size-7 text-[10.5px]' : 'size-9 text-xs';
  const hue: Record<string, string> = {
    sofia: 'bg-[hsl(215_50%_23%)] text-[hsl(43_74%_80%)]',
    camille: 'bg-[hsl(43_74%_66%)] text-[hsl(215_50%_18%)]',
    nadia: 'bg-[hsl(170_28%_40%)] text-white/95',
    paul: 'bg-[hsl(14_45%_52%)] text-white/95',
  };
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide', s, hue[person?.id ?? ''] ?? 'bg-muted text-muted-foreground', className)}>
      {person?.initials ?? '?'}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rise">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, hint, actions, children, className, bodyClassName }: { title?: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('panel', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {hint && <p className="text-[11.5px] text-muted-foreground">{hint}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, hint, action, compact }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-6' : 'py-12')} data-testid="empty-state">
      <div className="relative mb-3">
        <div className="absolute inset-0 -m-2 rounded-full bg-accent/25" />
        <div className="relative flex size-10 items-center justify-center rounded-full border border-border bg-card">
          <Icon className="size-[18px] text-primary/70" />
        </div>
      </div>
      <p className="text-[13px] font-medium text-foreground">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export type SortDir = 'asc' | 'desc';
export function SortHead<K extends string>({ label, k, sort, onSort, className }: { label: string; k: K; sort: { key: K; dir: SortDir }; onSort: (k: K) => void; className?: string }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(k)}
      data-testid={`sort-${k}`}
      className={cn('inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide transition-colors hover:text-foreground', active ? 'text-foreground' : 'text-muted-foreground', className)}
    >
      {label}
      <Icon className="size-3" />
    </button>
  );
}

export function useSort<K extends string>(sort: { key: K; dir: SortDir }, setSort: (s: { key: K; dir: SortDir }) => void) {
  return (k: K) => setSort(sort.key === k ? { key: k, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key: k, dir: 'asc' });
}

/** Renders an audit before/after value translated according to its valueType. */
export function useAuditValue() {
  const { t } = useT();
  const { data } = useWorkspace();
  return (c: AuditChange, v: string | null): string => {
    if (v === null || v === '') return '—';
    switch (c.valueType) {
      case 'approvalStatus':
        return t.approval[v as ApprovalStatus] ?? v;
      case 'bookingStatus':
        return t.bookingStatus[v as BookingStatus] ?? v;
      case 'role':
        return t.roles[v as keyof typeof t.roles] ?? v;
      case 'person':
        return data.people.find((p) => p.id === v)?.name ?? v;
      case 'priority':
        return t.priority[v as Priority] ?? v;
      case 'theme':
        return t.themes[v as ThemeId] ?? v;
      case 'siteType':
        return t.siteType[v as keyof typeof t.siteType] ?? v;
      case 'category':
        return t.category[v as keyof typeof t.category] ?? v;
      case 'slotPeriod':
        return t.slotPeriod[v as keyof typeof t.slotPeriod] ?? v;
      case 'integrationStatus':
        return t.integrations.status[v as IntegrationStatus] ?? v;
      case 'list':
        if (c.field === 'themes') return v.split(', ').map((x) => t.themes[x as ThemeId] ?? x).join(', ');
        return v;
      default:
        return v;
    }
  };
}

export function fieldLabel(t: ReturnType<typeof useT>['t'], field: string) {
  return t.fields[field] ?? field;
}

export function KpiCard({ label, value, hint, icon: Icon, children, testId }: { label: string; value?: ReactNode; hint?: ReactNode; icon: LucideIcon; children?: ReactNode; testId?: string }) {
  return (
    <div className="panel group relative overflow-hidden px-4 py-3.5 transition-shadow hover:shadow-[0_4px_18px_-8px_hsl(var(--primary)/0.25)]" data-testid={testId}>
      <div className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100" />
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <Icon className="size-4 text-primary/40" />
      </div>
      {value !== undefined && <div className="mt-1.5 text-[28px] font-semibold leading-none tracking-tight text-foreground tnum">{value}</div>}
      {children}
      {hint && <div className="mt-2 text-[11.5px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function IconButton({ label, children, ...props }: ButtonProps & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent className="text-xs">{label}</TooltipContent>
    </Tooltip>
  );
}
