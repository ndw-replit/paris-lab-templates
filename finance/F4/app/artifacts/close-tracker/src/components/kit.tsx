import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { CommStatus, IntegrationStatus, TaskStatus } from '@/data/seed';
import type { Check } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/state/store';
import { initials } from '@/lib/close';
import type { TKey } from '@/i18n/translations';

const TASK_TONE: Record<TaskStatus, string> = {
  done: 'text-st-done bg-st-done/10 ring-st-done/25',
  in_progress: 'text-st-progress bg-st-progress/10 ring-st-progress/25',
  not_started: 'text-muted-foreground bg-muted ring-border',
  blocked: 'text-st-blocked bg-st-blocked/10 ring-st-blocked/30',
};
const DOT: Record<TaskStatus, string> = {
  done: 'bg-st-done',
  in_progress: 'bg-st-progress',
  not_started: 'bg-st-idle',
  blocked: 'bg-st-blocked',
};

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap';

export function StatusBadge({ status }: { status: TaskStatus }) {
  const { t } = useStore();
  return (
    <span className={cn(pill, TASK_TONE[status])} data-testid={`status-${status}`}>
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[status])} />
      {t(`status.${status}` as TKey)}
    </span>
  );
}

export function LateFlag() {
  const { t } = useStore();
  return <span className={cn(pill, 'text-st-late bg-st-late/10 ring-st-late/30 uppercase tracking-wide text-[10px] font-semibold')}>{t('flag.late')}</span>;
}
export function BlockedFlag() {
  const { t } = useStore();
  return <span className={cn(pill, 'text-st-blocked bg-st-blocked/10 ring-st-blocked/30 uppercase tracking-wide text-[10px] font-semibold')}>{t('flag.blocked')}</span>;
}

const COMM_TONE: Record<CommStatus, string> = {
  draft: 'text-muted-foreground bg-muted ring-border',
  submitted: 'text-[hsl(38_70%_32%)] bg-accent/30 ring-accent/70',
  approved: 'text-st-done bg-st-done/10 ring-st-done/25',
  rejected: 'text-st-late bg-st-late/10 ring-st-late/30',
};
export function CommBadge({ status }: { status: CommStatus }) {
  const { t } = useStore();
  return <span className={cn(pill, COMM_TONE[status])}>{t(`comm.${status}` as TKey)}</span>;
}

const INT_TONE: Record<IntegrationStatus, string> = {
  connected: 'text-st-done bg-st-done/10 ring-st-done/25',
  syncing: 'text-st-progress bg-st-progress/10 ring-st-progress/25',
  warning: 'text-st-blocked bg-st-blocked/10 ring-st-blocked/30',
};
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useStore();
  return <span className={cn(pill, INT_TONE[status])}>{t(`int.${status}` as TKey)}</span>;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary ring-1 ring-primary/15', className)}>
      {initials(name)}
    </span>
  );
}

/** A button that is always visible; disabled with an explanatory tooltip when the check fails. */
export function Guarded({ check, children, ...props }: ButtonProps & { check: Check; children: ReactNode }) {
  const { t } = useStore();
  if (check.allowed) return <Button {...props}>{children}</Button>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">
          <Button {...props} disabled onClick={undefined}>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs">{check.reasonKey ? t(check.reasonKey) : ''}</TooltipContent>
    </Tooltip>
  );
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center rise">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-primary/20" />
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/25 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rise">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(38_60%_38%)]">{eyebrow}</p>
        <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-primary">{title}</h1>
        {sub && <div className="mt-1 text-[13px] text-muted-foreground">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, right, children, className, bodyClass }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-sm', className)}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-primary">{title}</h2>
          {right}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Seg<T extends string>({ value, options, onChange, testid }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; testid?: string }) {
  return (
    <div className="inline-flex rounded-md border bg-muted/60 p-0.5" data-testid={testid}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          data-testid={`${testid}-${o.value}`}
          className={cn(
            'flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
