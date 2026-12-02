import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Check } from '@/lib/permissions';
import type { AuditValue, CriterionKey, IntegrationStatus, PersonId, ReviewStatus, Stage } from '@/data/seed';
import { personById } from '@/data/seed';
import { useWorkspace } from '@/store/workspace';
import type { TKey } from '@/i18n/translations';
import { AlertTriangle, Flag } from 'lucide-react';

const STATUS_STYLE: Record<ReviewStatus, string> = {
  draft: 'bg-secondary text-secondary-foreground ring-border',
  submitted: 'bg-[hsl(43_80%_92%)] text-[hsl(36_70%_28%)] ring-[hsl(43_60%_75%)]',
  approved: 'bg-[hsl(160_35%_92%)] text-[hsl(165_45%_24%)] ring-[hsl(160_30%_75%)]',
  rejected: 'bg-[hsl(6_70%_94%)] text-[hsl(4_60%_38%)] ring-[hsl(6_50%_80%)]',
};
const DOT: Record<ReviewStatus, string> = {
  draft: 'bg-muted-foreground/60',
  submitted: 'bg-[hsl(38_85%_50%)]',
  approved: 'bg-[hsl(165_45%_35%)]',
  rejected: 'bg-[hsl(4_60%_48%)]',
};

export function StatusBadge({ status }: { status: ReviewStatus }) {
  const { t } = useWorkspace();
  return (
    <span data-testid={`status-${status}`} className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap', STATUS_STYLE[status])}>
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[status])} />
      {t(`status_${status}`)}
    </span>
  );
}

const STAGE_STYLE: Record<Stage, string> = {
  planned: 'bg-secondary text-secondary-foreground ring-border',
  scheduled: 'bg-primary/10 text-primary ring-primary/20',
  complete: 'bg-[hsl(160_35%_92%)] text-[hsl(165_45%_24%)] ring-[hsl(160_30%_75%)]',
};
export function StageBadge({ stage }: { stage: Stage }) {
  const { t } = useWorkspace();
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', STAGE_STYLE[stage])}>{t(`stage_${stage}`)}</span>;
}

const INT_STYLE: Record<IntegrationStatus, string> = {
  connected: 'bg-[hsl(160_35%_92%)] text-[hsl(165_45%_24%)] ring-[hsl(160_30%_75%)]',
  syncing: 'bg-primary/10 text-primary ring-primary/20',
  warning: 'bg-[hsl(43_80%_92%)] text-[hsl(36_70%_28%)] ring-[hsl(43_60%_75%)]',
};
export function IntBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useWorkspace();
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', INT_STYLE[status])}>
    <span className={cn('h-1.5 w-1.5 rounded-full bg-current', status === 'syncing' && 'animate-pulse')} />
    {t(`int_${status}`)}
  </span>;
}

export function PriorityBadge() {
  const { t } = useWorkspace();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide bg-accent/35 text-accent-foreground ring-1 ring-inset ring-accent">
          <Flag className="h-3 w-3" />
          {t('priority')}
        </span>
      </TooltipTrigger>
      <TooltipContent>{t('priority_tip')}</TooltipContent>
    </Tooltip>
  );
}

export function FlagChips({ flags, compact }: { flags: CriterionKey[]; compact?: boolean }) {
  const { t } = useWorkspace();
  if (!flags.length) return <span className="text-xs text-muted-foreground">{t('no_flags')}</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <Tooltip key={f}>
          <TooltipTrigger asChild>
            <span className="inline-flex items-center gap-1 rounded border border-[hsl(6_50%_82%)] bg-[hsl(6_70%_96%)] px-1.5 py-0.5 text-[10.5px] font-medium text-[hsl(4_55%_38%)]">
              <AlertTriangle className="h-3 w-3" />
              {compact ? t(`critshort_${f}`) : t(`flag_${f}`)}
            </span>
          </TooltipTrigger>
          <TooltipContent>{t(`flag_${f}`)} · {t(`crit_${f}`)}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

export function ScoreCell({ score }: { score: number | null }) {
  if (score == null) return <span className="text-muted-foreground/50 tnum">·</span>;
  const tone = score <= 2 ? 'bg-[hsl(6_70%_94%)] text-[hsl(4_60%_38%)]' : score === 3 ? 'bg-[hsl(43_80%_90%)] text-[hsl(36_70%_28%)]' : 'bg-[hsl(160_35%_91%)] text-[hsl(165_45%_24%)]';
  return <span className={cn('inline-flex h-6 w-6 items-center justify-center rounded text-xs font-semibold tnum', tone)}>{score}</span>;
}

/** Button that stays visible but disabled with a tooltip explaining why. */
export function Guarded({ check, children, tooltip, ...props }: ButtonProps & { check: Check; tooltip?: string }) {
  const disabled = !check.allowed || props.disabled;
  const reason = !check.allowed ? check.reason : tooltip;
  const btn = <Button {...props} disabled={disabled}>{children}</Button>;
  if (!disabled || !reason) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">{btn}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return <span className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary', className)}>{ini}</span>;
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground" data-testid="text-page-title">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, sub, actions, children, className, bodyClass }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-[0_1px_2px_hsl(215_40%_20%/0.04)]', className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={cn('p-4', bodyClass)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center fade-up" data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-accent/20" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-accent/60 bg-card text-primary">{icon}</div>
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function useLabels() {
  const { t, fmtDate } = useWorkspace();
  const actorName = (id: PersonId | 'system') => (id === 'system' ? t('person_system') : personById(id).name);
  const valueText = (v: AuditValue): string => {
    switch (v.k) {
      case 'none': return t('none');
      case 'text': return v.v;
      case 'status': return t(`status_${v.v}`);
      case 'stage': return t(`stage_${v.v}`);
      case 'person': return actorName(v.v);
      case 'role': return t(`role_${v.v}` as TKey);
      case 'criterion': return t(`crit_${v.v}`);
      case 'date': return fmtDate(v.v);
      case 'int': return t(`int_${v.v}`);
    }
  };
  return { actorName, valueText };
}
