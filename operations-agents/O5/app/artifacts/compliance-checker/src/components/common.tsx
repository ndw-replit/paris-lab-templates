import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/i18n';
import type { PermResult } from '@/lib/permissions';
import type { ApprovalStatus, Column, Rule } from '@/lib/types';
import { PEOPLE, personName } from '@/data/seed';
import { daysLate, dueIn } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { CircleCheck, CircleX, Lock } from 'lucide-react';

export function usePermText() {
  const { t } = useI18n();
  return (p: PermResult) => (p.reasonKey ? t(p.reasonKey, p.vars) : '');
}

export function GatedButton({ perm, children, disabled, ...props }: ButtonProps & { perm: PermResult }) {
  const reason = usePermText()(perm);
  const btn = (
    <Button {...props} disabled={disabled || !perm.allowed}>
      {!perm.allowed && <Lock className="opacity-70" />}
      {children}
    </Button>
  );
  if (perm.allowed) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed" data-testid="tooltip-disabled-reason">
          {btn}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

const APPROVAL_STYLE: Record<ApprovalStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  submitted: 'bg-brand-accent/25 text-brand-accent-foreground border-brand-accent/60',
  approved: 'bg-ok/10 text-ok border-ok/30',
  rejected: 'bg-bad/10 text-bad border-bad/30',
};
export function ApprovalBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const { tk } = useI18n();
  return (
    <span data-testid={'status-approval-' + status} className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', APPROVAL_STYLE[status], className)}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {tk('approval.' + status)}
    </span>
  );
}

const COL_STYLE: Record<Column, string> = {
  open: 'text-bad',
  evidence_received: 'text-warn',
  resolved: 'text-ok',
};
export function ColumnBadge({ column }: { column: Column }) {
  const { tk } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide', COL_STYLE[column])}>
      <span className="size-1.5 rounded-full bg-current" />
      {tk('column.' + column)}
    </span>
  );
}

export function RuleChip({ rule }: { rule: Rule }) {
  const { tk } = useI18n();
  return <span className="inline-flex rounded border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium text-foreground/80">{tk('rule.' + rule)}</span>;
}

export function PassFail({ pass }: { pass: boolean }) {
  const { t } = useI18n();
  return pass ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-ok"><CircleCheck className="size-3.5" />{t('common.pass')}</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-bad"><CircleX className="size-3.5" />{t('common.fail')}</span>
  );
}

export function Initials({ id, size = 'sm' }: { id: string; size?: 'sm' | 'md' }) {
  const p = PEOPLE.find((x) => x.id === id);
  const ini = p ? p.firstName[0] + p.lastName[0] : '?';
  const hue = { hugo: 'bg-primary text-primary-foreground', amelie: 'bg-brand-accent text-brand-accent-foreground', elise: 'bg-secondary text-secondary-foreground border border-primary/20', paul: 'bg-muted text-foreground border border-border' }[id] ?? 'bg-muted';
  return <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', size === 'sm' ? 'size-5 text-[9px]' : 'size-8 text-xs', hue)}>{ini}</span>;
}

export function PersonChip({ id }: { id: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
      <Initials id={id} />
      {personName(id)}
    </span>
  );
}

export function DueLabel({ due, done }: { due: string; done?: boolean }) {
  const { t, fmtDate } = useI18n();
  const late = daysLate(due);
  const inN = dueIn(due);
  return (
    <span className="inline-flex flex-col leading-tight">
      <span className="tabular text-xs">{fmtDate(due)}</span>
      {!done && (
        <span className={cn('text-[11px] tabular', late > 0 ? 'text-bad font-medium' : 'text-muted-foreground')}>
          {late > 0 ? t('due.late', { n: late }) : inN === 0 ? t('due.today') : t('due.inDays', { n: inN })}
        </span>
      )}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground" data-testid="text-page-title">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center rise" data-testid="state-empty">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-brand-accent/20" />
        <div className="relative flex size-12 items-center justify-center rounded-full border border-border bg-card text-primary [&_svg]:size-5">{icon}</div>
      </div>
      <div className="text-sm font-semibold">{title}</div>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--border))]', className)}>
      {title && (
        <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>
          {action}
        </header>
      )}
      <div className={cn('p-4', bodyClass)}>{children}</div>
    </section>
  );
}

export function SelectNative({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn('h-8 rounded-md border border-input bg-card px-2 pr-7 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-50', className)}
    >
      {children}
    </select>
  );
}
