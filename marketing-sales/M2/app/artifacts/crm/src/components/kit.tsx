import type { ComponentProps, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLang, useT } from '@/i18n';
import { cn } from '@/lib/utils';
import type { CanResult } from '@/lib/permissions';
import { fmtDate, fmtMoney, fmtDateTime, initials } from '@/lib/format';
import { useStore, personName } from '@/lib/store';
import type { FieldChange, PlanStatus, StageKey } from '@/data/seed';

/** A button that stays visible when the role cannot use it, with the reason on hover. */
export function GateButton({ check, children, className, ...props }: ComponentProps<typeof Button> & { check: CanResult }) {
  const t = useT();
  if (check.allowed) {
    return (
      <Button className={className} {...props}>
        {children}
      </Button>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Button className={cn(className, 'pointer-events-none')} {...props} disabled>
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs">{check.reasonKey ? t.reasons[check.reasonKey] : ''}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow}
        <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AsOfChip() {
  const { ws } = useStore();
  const { lang, t } = useLang();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground" data-testid="chip-as-of">
      <CalendarDays className="h-3.5 w-3.5" />
      {t.common.asOf(fmtDate(ws.asOf, lang))}
    </span>
  );
}

export function LockedValue({ children, className }: { children: ReactNode; className?: string }) {
  const t = useT();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn('inline-flex cursor-help items-center gap-1.5', className)} tabIndex={0}>
          {children}
          <Lock className="h-3 w-3 shrink-0 text-muted-foreground/70" aria-label={t.common.locked} />
        </span>
      </TooltipTrigger>
      <TooltipContent className="text-xs">{t.common.locked}</TooltipContent>
    </Tooltip>
  );
}

const STAGE_DOT: Record<StageKey, string> = {
  discovery: 'bg-[hsl(var(--chart-5))]',
  qualified: 'bg-[hsl(var(--chart-3))]',
  proposal: 'bg-[hsl(var(--chart-2))]',
  negotiation: 'bg-primary',
};

export function StageBadge({ stage, locked = true }: { stage: StageKey; locked?: boolean }) {
  const t = useT();
  const inner = (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground/80">
      <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[stage])} />
      {t.stages[stage]}
    </span>
  );
  return locked ? <LockedValue>{inner}</LockedValue> : inner;
}

const PLAN_STYLE: Record<PlanStatus | 'none', string> = {
  none: 'border-dashed border-border text-muted-foreground bg-transparent',
  draft: 'border-border bg-muted text-foreground/80',
  submitted: 'border-[hsl(var(--accent-strong)/0.25)] bg-accent-soft text-accent-strong',
  approved: 'border-[hsl(var(--success)/0.2)] bg-success-soft text-success',
  rejected: 'border-[hsl(var(--stale)/0.25)] bg-stale-soft text-stale',
};

export function PlanBadge({ status }: { status: PlanStatus | 'none' }) {
  const t = useT();
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]', PLAN_STYLE[status])}
      data-testid={`status-plan-${status}`}
    >
      {status !== 'none' && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {t.planStatus[status]}
    </span>
  );
}

export function InactivityBadge({ days, stale }: { days: number; stale: boolean }) {
  const t = useT();
  return (
    <span
      className={cn(
        'tabular inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold',
        stale ? 'bg-stale-soft text-stale' : 'bg-muted text-muted-foreground',
      )}
    >
      {t.common.daysShort(days)}
      {stale && <span className="font-medium opacity-80">· {t.common.stale}</span>}
    </span>
  );
}

export function PersonAvatar({ name, size = 'sm', tone = 'primary' }: { name: string; size?: 'xs' | 'sm' | 'md'; tone?: 'primary' | 'accent' | 'muted' }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        size === 'xs' && 'h-5 w-5 text-[9px]',
        size === 'sm' && 'h-6 w-6 text-[10px]',
        size === 'md' && 'h-9 w-9 text-xs',
        tone === 'primary' && 'bg-primary-soft text-primary',
        tone === 'accent' && 'bg-accent text-accent-foreground',
        tone === 'muted' && 'bg-muted text-muted-foreground',
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ icon, title, body, action, compact }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex flex-col items-center justify-center text-center', compact ? 'px-4 py-8' : 'px-6 py-14')}
      data-testid="empty-state"
    >
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-border" />
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function Panel({ children, className, ...rest }: ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-xl border border-card-border bg-card shadow-[0_1px_0_hsl(var(--border)),0_8px_24px_-16px_hsl(var(--primary)/0.18)]', className)} {...rest}>
      {children}
    </section>
  );
}

export function PanelHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-3.5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

/** Renders a stored field change, translating codes (status, role, stage...) at render time. */
export function useChangeFormatter() {
  const { lang, t } = useLang();
  return (c: FieldChange, v: string | undefined): string => {
    if (v === undefined || v === '') return '—';
    switch (c.kind) {
      case 'date':
        return fmtDate(v, lang);
      case 'datetime':
        return fmtDateTime(v, lang);
      case 'person':
        return personName(v) || v;
      case 'status':
        return t.planStatus[v as PlanStatus] ?? v;
      case 'role':
        return t.roles[v as keyof typeof t.roles] ?? v;
      case 'integrationStatus':
        return t.integrations.status[v as keyof typeof t.integrations.status] ?? v;
      case 'activityType':
        return t.activityTypes[v as keyof typeof t.activityTypes] ?? v;
      case 'money':
        return fmtMoney(Number(v), lang);
      case 'bool':
        return v === 'true' ? t.common.yes : t.common.no;
      default:
        return v;
    }
  };
}

export function fieldLabel(t: ReturnType<typeof useT>, field: string): string {
  return (t.fields as Record<string, string>)[field] ?? field;
}

export function Stamp({ ts }: { ts: string }) {
  const { lang } = useLang();
  return <span className="tabular">{fmtDateTime(ts, lang)}</span>;
}
