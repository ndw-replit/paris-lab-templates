import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, Lock, ShieldAlert, UsersRound } from 'lucide-react';
import { brand } from '@/config/brand';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/language';
import type { CheckResult } from '@/domain/permissions';
import type { SlaState } from '@/domain/rules';
import type {
  ApprovalStatus,
  BookingState,
  IntegrationStatus,
  Person,
  Route,
  SourceStatus,
} from '@/data/seed';

const pillBase =
  'inline-flex items-center gap-1.5 rounded-[5px] px-1.5 py-[3px] text-[11px] font-medium leading-none whitespace-nowrap ring-1 ring-inset';

function Dot({ className }: { className?: string }) {
  return <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full bg-current', className)} />;
}

export const ROUTE_STYLE: Record<Route, string> = {
  standard: 'bg-primary/[0.06] text-primary ring-primary/15',
  value: 'bg-accent/25 text-gold-ink ring-accent/60',
  safety: 'bg-safety/10 text-safety ring-safety/30',
};

export function RouteBadge({ route, className }: { route: Route; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(pillBase, ROUTE_STYLE[route], className)} data-testid={`badge-route-${route}`}>
      {route === 'safety' ? <ShieldAlert className="h-3 w-3" /> : <Dot />}
      {t(`route.${route}`)}
    </span>
  );
}

const APPROVAL_STYLE: Record<ApprovalStatus, string> = {
  not_required: 'bg-transparent text-muted-foreground ring-border',
  draft: 'bg-card text-foreground/80 ring-foreground/20 [&>span]:opacity-40',
  submitted: 'bg-accent/25 text-gold-ink ring-accent/60',
  approved: 'bg-success/10 text-success ring-success/25',
  rejected: 'bg-destructive/10 text-destructive ring-destructive/25',
};

export function ApprovalBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(pillBase, APPROVAL_STYLE[status], className)} data-testid={`badge-approval-${status}`}>
      <Dot className={status === 'submitted' ? 'pulse-dot' : undefined} />
      {t(`approval.${status}`)}
    </span>
  );
}

export function BookingBadge({ state, className }: { state: BookingState; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        pillBase,
        state === 'booked' ? 'bg-primary text-primary-foreground ring-primary' : 'bg-transparent text-muted-foreground ring-border',
        className,
      )}
      data-testid={`badge-booking-${state}`}
    >
      <Dot className={state === 'booked' ? 'bg-accent' : undefined} />
      {t(`booking.${state}`)}
    </span>
  );
}

export function SourceBadge({ status }: { status: SourceStatus }) {
  const { t } = useI18n();
  return (
    <span className={cn(pillBase, 'bg-muted/60 text-foreground/75 ring-border')}>
      <Dot className={status === 'open' ? 'bg-success' : 'bg-muted-foreground'} />
      {t(`source.${status}`)}
    </span>
  );
}

const SLA_STYLE: Record<SlaState, string> = {
  overdue: 'bg-destructive/10 text-destructive ring-destructive/25',
  due_today: 'bg-accent/25 text-gold-ink ring-accent/60',
  on_track: 'bg-success/10 text-success ring-success/25',
};

export function SlaBadge({ state }: { state: SlaState }) {
  const { t } = useI18n();
  return (
    <span className={cn(pillBase, SLA_STYLE[state])} data-testid={`badge-sla-${state}`}>
      <Dot />
      {t(`sla.${state}`)}
    </span>
  );
}

const INTEGRATION_STYLE: Record<IntegrationStatus, string> = {
  connected: 'bg-success/10 text-success ring-success/25',
  syncing: 'bg-primary/[0.07] text-primary ring-primary/20',
  warning: 'bg-accent/30 text-gold-ink ring-accent/70',
};

export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useI18n();
  return (
    <span className={cn(pillBase, INTEGRATION_STYLE[status])} data-testid={`badge-integration-${status}`}>
      {status === 'warning' ? <AlertTriangle className="h-3 w-3" /> : <Dot className={status === 'syncing' ? 'pulse-dot' : undefined} />}
      {t(`integration.status.${status}`)}
    </span>
  );
}

export function SafetyMark({ on }: { on: boolean }) {
  const { t } = useI18n();
  if (!on) return <span className="text-[11px] text-muted-foreground/70">{t('common.no')}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-safety">
      <ShieldAlert className="h-3.5 w-3.5" />
      {t('common.yes')}
    </span>
  );
}

export function PersonAvatar({ person, size = 'sm', className }: { person: Person; size?: 'xs' | 'sm' | 'md'; className?: string }) {
  const dims = size === 'xs' ? 'h-5 w-5 text-[9px]' : size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-[11px]';
  const tone: Record<Person['roleId'], string> = {
    site_manager: 'bg-accent text-accent-foreground',
    ops_coordinator: 'bg-primary text-primary-foreground',
    site_coordinator: 'bg-chart-4 text-primary-foreground',
    auditor: 'bg-muted text-foreground ring-1 ring-border',
  };
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide', dims, tone[person.roleId], className)}>
      {person.initials}
    </span>
  );
}

export function PersonChip({ person }: { person: Person }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <PersonAvatar person={person} size="xs" />
      <span className="text-[12.5px]">{person.name}</span>
    </span>
  );
}

export function EmptyState({ icon, title, body, action, className }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center fade-in', className)} data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-border" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</div>
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rise">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Wrap any control: when `result` denies, show the translated reason as a tooltip. */
export function ReasonTooltip({ result, children, className }: { result: CheckResult; children: ReactNode; className?: string }) {
  const { t } = useI18n();
  if (result.allowed) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('inline-flex cursor-not-allowed', className)} data-testid="tooltip-reason">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-[12px] leading-snug">
        <span className="inline-flex items-start gap-1.5">
          <Lock className="mt-0.5 h-3 w-3 shrink-0" />
          {t(result.reasonKey ?? 'perm.reason.notPermitted', result.params)}
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

export function GuardedButton({ result, wrapperClassName, disabled, ...props }: ButtonProps & { result: CheckResult; wrapperClassName?: string }) {
  return (
    <ReasonTooltip result={result} className={wrapperClassName}>
      <Button {...props} disabled={!result.allowed || disabled} />
    </ReasonTooltip>
  );
}

/** Inline, always-visible segregation-of-duties notice. */
export function SodNotice({ result, compact }: { result: CheckResult; compact?: boolean }) {
  const { t } = useI18n();
  if (!result.segregationOfDuties) return null;
  if (compact) {
    return (
      <div className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-gold-ink" data-testid="notice-sod">
        <UsersRound className="mt-px h-3 w-3 shrink-0" />
        <span>{t(result.reasonKey ?? 'perm.reason.sodCreated')}</span>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2.5 rounded-md border border-accent/70 bg-accent/15 px-3 py-2.5 text-[12.5px] fade-in" data-testid="notice-sod">
      <UsersRound className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" />
      <div>
        <div className="font-semibold text-gold-ink">{t('sod.title')}</div>
        <div className="text-foreground/80">{t(result.reasonKey ?? 'perm.reason.sodCreated')} {t('sod.body')}</div>
      </div>
    </div>
  );
}

export function useDocumentTitle(page: string) {
  useEffect(() => {
    document.title = `${page} · ${brand.appName} · ${brand.companyName}`;
  }, [page]);
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-2.5">
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground/70">{children}</h2>
      {right}
    </div>
  );
}
