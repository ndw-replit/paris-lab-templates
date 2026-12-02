import { type ReactNode } from 'react';
import { AlertTriangle, CalendarCheck2, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useI18n, type I18n } from '@/i18n';
import { bookingVsDueDays, daysOverdue, daysUntilDue, isDueWithin, isOverdue } from '@/lib/dates';
import { useCurrentUser, type ActionError } from '@/lib/store';
import type { Asset, Booking, BookingStatus, Criticality } from '@/lib/types';
import { cn } from '@/lib/utils';

export type DueStatus = 'overdue' | 'due' | 'current';

export function dueStatus(asset: Asset, horizon: number): DueStatus {
  if (isOverdue(asset)) return 'overdue';
  if (isDueWithin(asset, horizon)) return 'due';
  return 'current';
}

/** First non-rejected booking for an asset (earliest slot). */
export function activeBookingFor(assetId: string, bookings: Booking[]): Booking | undefined {
  return bookings
    .filter((b) => b.assetId === assetId && b.status !== 'rejected')
    .sort((a, b) => (a.slotStart < b.slotStart ? -1 : 1))[0];
}

export function bookingHref(b: Booking): string {
  return b.status === 'submitted' ? `/approvals?booking=${b.id}` : `/planner?booking=${b.id}`;
}

export function dueComparison(i18n: I18n, slotStart: string, nextDue: string): string {
  const d = bookingVsDueDays(slotStart, nextDue);
  if (d > 0) return i18n.t('due.bookedAfter', { n: d });
  if (d < 0) return i18n.t('due.bookedBefore', { n: -d });
  return i18n.t('due.bookedOn');
}

export function useNotify() {
  const { toast } = useToast();
  const i18n = useI18n();
  const { role } = useCurrentUser();
  return {
    ok: (title: string, description?: string) => toast({ title, description }),
    err: (error: ActionError) =>
      toast({ variant: 'destructive', title: i18n.t('toast.failed'), description: i18n.describeError(error, role) }),
    errText: (title: string, description?: string) => toast({ variant: 'destructive', title, description }),
  };
}

/** Wraps a (possibly disabled) control with a tooltip explaining why it is disabled. */
export function Gated({ reason, children, className }: { reason?: string | null; children: ReactNode; className?: string }) {
  if (!reason) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('inline-flex cursor-not-allowed', className)} data-testid="gated-control">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-snug">{reason}</TooltipContent>
    </Tooltip>
  );
}

type Tone = 'neutral' | 'primary' | 'accent' | 'danger' | 'ok' | 'outline';
const TONES: Record<Tone, string> = {
  neutral: 'bg-muted text-muted-foreground border-border',
  primary: 'bg-primary/10 text-primary border-primary/20',
  accent: 'bg-accent/30 text-accent-ink border-accent/60',
  danger: 'bg-destructive/10 text-destructive border-destructive/25',
  ok: 'bg-ok/10 text-ok border-ok/25',
  outline: 'bg-transparent text-muted-foreground border-border border-dashed',
};

export function Pill({ tone = 'neutral', children, className, icon: Icon, testId }: { tone?: Tone; children: ReactNode; className?: string; icon?: LucideIcon; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-[1px] text-[11px] font-medium leading-[18px]', TONES[tone], className)}
    >
      {Icon && <Icon className="h-3 w-3" strokeWidth={2.2} />}
      {children}
    </span>
  );
}

const STATUS_TONE: Record<BookingStatus, Tone> = { draft: 'outline', submitted: 'accent', approved: 'primary', rejected: 'danger' };

export function StatusBadge({ status }: { status: BookingStatus }) {
  const i18n = useI18n();
  return <Pill tone={STATUS_TONE[status]} testId={`status-${status}`}>{i18n.tk(`status.${status}`)}</Pill>;
}

export function CriticalityBadge({ criticality }: { criticality: Criticality }) {
  const i18n = useI18n();
  if (criticality === 'safety_critical')
    return <Pill tone="danger" icon={ShieldAlert}>{i18n.tk(`criticality.${criticality}`)}</Pill>;
  return <Pill tone={criticality === 'high' ? 'accent' : 'neutral'}>{i18n.tk(`criticality.${criticality}`)}</Pill>;
}

export function DueBadge({ asset, horizon = 90 }: { asset: Asset; horizon?: number }) {
  const i18n = useI18n();
  const s = dueStatus(asset, horizon);
  if (s === 'overdue') return <Pill tone="danger" icon={AlertTriangle} testId={`badge-overdue-${asset.id}`}>{i18n.t('due.overdueDays', { n: daysOverdue(asset) })}</Pill>;
  if (s === 'due') return <Pill tone="accent">{i18n.t('due.dueIn', { n: daysUntilDue(asset) })}</Pill>;
  return <Pill tone="ok">{i18n.t('due.current')}</Pill>;
}

export function BookedChip({ booking }: { booking: Booking }) {
  const i18n = useI18n();
  return (
    <Pill tone={booking.status === 'approved' ? 'primary' : 'outline'} icon={CalendarCheck2}>
      {i18n.t('due.bookedFor', { date: i18n.formatDate(booking.slotStart.slice(0, 10)) })}
    </Pill>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 max-w-2xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, bodyClassName }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-xs', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="text-[11.5px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, body, action, compact }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-6' : 'py-12')} data-testid="empty-state">
      <div className="relative mb-3">
        <div className="hatch absolute -inset-2 rounded-xl" />
        <div className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-xs">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
      </div>
      <div className="text-sm font-semibold text-foreground">{title}</div>
      {body && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function KpiCard({ label, value, hint, tone = 'primary', icon: Icon, onClick, testId }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'primary' | 'danger' | 'accent' | 'ok'; icon: LucideIcon; onClick?: () => void; testId?: string }) {
  const bar = { primary: 'bg-primary', danger: 'bg-destructive', accent: 'bg-accent', ok: 'bg-ok' }[tone];
  const ink = { primary: 'text-primary', danger: 'text-destructive', accent: 'text-accent-ink', ok: 'text-ok' }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      data-testid={testId}
      className="group relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5 text-left shadow-xs transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:shadow-md disabled:cursor-default"
    >
      <span className={cn('absolute inset-y-0 left-0 w-[3px]', bar)} />
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
        <Icon className={cn('h-4 w-4 opacity-70', ink)} strokeWidth={1.9} />
      </div>
      <div className={cn('num mt-1.5 text-[28px] font-semibold leading-none tracking-tight', ink)}>{value}</div>
      {hint && <div className="mt-1.5 text-[11.5px] text-muted-foreground">{hint}</div>}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
      <div className="mt-0.5 truncate text-[13px] text-foreground">{children}</div>
    </div>
  );
}

export function Mark({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-md bg-accent font-bold tracking-tight text-primary', size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-[12px]')}>
      {initials}
    </span>
  );
}
