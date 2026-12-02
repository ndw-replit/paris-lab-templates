import type { ComponentProps, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { Authority, AuditChange, IntegrationStatus, PersonId, VersionStatus } from '@/data/types';
import { personById } from '@/data/seed';
import { useI18n, type Formatters, type TFn } from '@/i18n';
import type { Check } from '@/lib/workflow';
import { cn } from '@/lib/utils';

/* ----------------------------------------------------------- badges */
const statusStyles: Record<VersionStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  submitted: 'bg-[hsl(var(--accent-soft))] text-accent-foreground border-accent/60',
  approved: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))] border-[hsl(var(--success)/0.3)]',
  rejected: 'bg-destructive/10 text-destructive border-destructive/30',
};
const statusDot: Record<VersionStatus, string> = {
  draft: 'bg-muted-foreground/60',
  submitted: 'bg-accent kf-pulse',
  approved: 'bg-[hsl(var(--success))]',
  rejected: 'bg-destructive',
};

export function StatusBadge({ status, className }: { status: VersionStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      data-testid={`status-${status}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap',
        statusStyles[status],
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', statusDot[status])} />
      {t(`status.${status}`)}
    </span>
  );
}

const authStyles: Record<Authority, string> = {
  rep: 'text-primary border-primary/20 bg-primary/[0.04]',
  director: 'text-primary border-primary/40 bg-secondary',
  cfo: 'text-primary-foreground border-primary bg-primary',
};

export function AuthorityBadge({ authority }: { authority: Authority }) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center rounded border px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide whitespace-nowrap', authStyles[authority])}>
      {t(`authority.${authority}`)}
    </span>
  );
}

const integStyles: Record<IntegrationStatus, string> = {
  connected: 'text-[hsl(var(--success))] bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.25)]',
  syncing: 'text-primary bg-secondary border-primary/20',
  warning: 'text-[hsl(var(--warning))] bg-[hsl(var(--warning)/0.1)] border-[hsl(var(--warning)/0.3)]',
};
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold', integStyles[status])}>
      <span className={cn('h-1.5 w-1.5 rounded-full bg-current', status === 'syncing' && 'kf-pulse')} />
      {t(`integStatus.${status}`)}
    </span>
  );
}

/* ------------------------------------------------------------ people */
export function Initials({ id, size = 'sm' }: { id: PersonId; size?: 'sm' | 'md' }) {
  const p = personById(id);
  const ini = p.name
    .split(' ')
    .map((x) => x[0])
    .join('');
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-primary ring-1 ring-primary/10',
        size === 'sm' ? 'h-5 w-5 text-[9px]' : 'h-8 w-8 text-[11px]',
      )}
    >
      {ini}
    </span>
  );
}

export function PersonChip({ id }: { id: PersonId }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Initials id={id} />
      <span>{personById(id).name}</span>
    </span>
  );
}

/* ---------------------------------------------------- guarded button */
type BtnProps = ComponentProps<typeof Button> & { check: Check; tooltipSide?: 'top' | 'bottom' | 'left' | 'right' };

export function GuardedButton({ check, children, tooltipSide = 'top', className, ...props }: BtnProps) {
  const { t } = useI18n();
  if (check.ok) return <Button className={className} {...props}>{children}</Button>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed" data-testid={`${props['data-testid' as keyof typeof props] ?? 'button'}-disabled`}>
          <Button {...props} className={cn('pointer-events-none', className)} disabled onClick={undefined}>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide} className="max-w-xs text-xs">
        {check.reason ? t(check.reason) : ''}
      </TooltipContent>
    </Tooltip>
  );
}

/* ------------------------------------------------------------- layout */
export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">
          {title}
        </h1>
        <div className="ledger-rule mt-2 h-[2px] w-full" />
        {subtitle && <p className="mt-2 max-w-3xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, bodyClassName }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.04)]', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-primary">{title}</h2>}
            {subtitle && <p className="text-[11.5px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center px-6 py-12 text-center"
      data-testid="empty-state"
    >
      <div className="relative mb-4">
        <div className="absolute -inset-3 rounded-full bg-accent/20" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-primary/15 bg-card text-primary">{icon}</div>
      </div>
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-[13px] text-foreground">{children}</div>
    </div>
  );
}

/* ------------------------------------------------- audit value render */
export function formatChangeValue(field: AuditChange['field'], value: string | number | null | undefined, t: TFn, fmt: Formatters): string {
  if (value === null || value === undefined || value === '') return '—';
  switch (field) {
    case 'status':
      return t(`status.${value}` as 'status.draft');
    case 'discount':
      return fmt.percent(Number(value));
    case 'term':
      return fmt.years(Number(value));
    case 'annualList':
    case 'annualNet':
    case 'termNet':
      return fmt.money(Number(value));
    case 'directorAuth':
    case 'cfoDiscountAuth':
      return t(`authValue.${value}` as 'authValue.none');
    case 'role':
      return t(`role.${value}` as 'role.cfo');
    case 'integrationStatus':
      return t(`integStatus.${value}` as 'integStatus.connected');
    case 'language':
      return String(value).toUpperCase();
    case 'entries':
      return fmt.number(Number(value));
    case 'quantities':
      // Stored as "<priceItemId> × <qty>; …" so the trail reads in the current language.
      return String(value)
        .split('; ')
        .map((part) => {
          const m = /^(ecall|hvac|elec|tech|energy) × (\d+(?:\.\d+)?)$/.exec(part);
          return m ? `${t(`service.${m[1]}` as 'service.ecall')} × ${fmt.number(Number(m[2]))}` : part;
        })
        .join('; ');
    default:
      return String(value);
  }
}

export function SortIcon({ dir }: { dir: 'asc' | 'desc' | null }) {
  return (
    <span className={cn('ml-1 inline-block text-[9px] transition-opacity', dir ? 'opacity-100 text-primary' : 'opacity-0 group-hover:opacity-40')}>
      {dir === 'desc' ? '▼' : '▲'}
    </span>
  );
}
