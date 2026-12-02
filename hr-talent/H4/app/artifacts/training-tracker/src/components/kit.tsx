import { type ComponentProps, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarX2, CircleAlert, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { brand } from '@/config/brand';
import type { AuditChange, AuditValue, IntegrationStatus, PlanStatus } from '@/data/seed';
import type { AlertStatus, PermissionResult, PlanIssueCode } from '@/lib/domain';
import { useT, type Translator } from '@/i18n/use-t';
import { cn } from '@/lib/utils';

export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <div
      className={cn('grid place-items-center rounded-lg font-semibold tracking-tight shrink-0 shadow-sm', className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: brand.colors.primary, color: brand.colors.accent, boxShadow: `inset 0 -2px 0 ${brand.colors.accent}` }}
      data-testid="brand-mark"
    >
      {brand.logoInitials}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        {eyebrow && <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-1.5">{eyebrow}</div>}
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, hint, actions, children, className, bodyClassName }: { title?: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-xl border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.04),0_8px_24px_-18px_hsl(var(--primary)/0.25)]', className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && <h2 className="text-[13.5px] font-semibold text-foreground">{title}</h2>}
            {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={cn('px-5 pb-5', !title && !actions && 'pt-5', bodyClassName)}>{children}</div>
    </section>
  );
}

type Tone = 'neutral' | 'navy' | 'gold' | 'ok' | 'warn' | 'danger' | 'muted';
const toneClass: Record<Tone, string> = {
  neutral: 'bg-secondary text-secondary-foreground border-border',
  navy: 'bg-[hsl(var(--primary-soft))] text-primary border-[hsl(var(--primary)/0.15)]',
  gold: 'bg-[hsl(var(--accent-soft))] text-[hsl(var(--accent-foreground))] border-[hsl(var(--accent)/0.6)]',
  ok: 'bg-[hsl(var(--ok)/0.1)] text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.25)]',
  warn: 'bg-[hsl(var(--warn)/0.1)] text-[hsl(var(--warn))] border-[hsl(var(--warn)/0.3)]',
  danger: 'bg-[hsl(var(--danger)/0.09)] text-[hsl(var(--danger))] border-[hsl(var(--danger)/0.28)]',
  muted: 'bg-transparent text-muted-foreground border-dashed border-border',
};

export function Pill({ tone = 'neutral', children, className, dot, ...rest }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean } & ComponentProps<'span'>) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-[2px] text-[11.5px] font-medium leading-4', toneClass[tone], className)} {...rest}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

const statusTone: Record<PlanStatus, Tone> = { draft: 'neutral', submitted: 'gold', approved: 'ok', rejected: 'danger' };
export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  const { t } = useT();
  return <Pill tone={statusTone[status]} dot data-testid={`status-plan-${status}`}>{t(`status.${status}`)}</Pill>;
}

const alertTone: Record<AlertStatus, Tone> = { expired: 'danger', alert: 'warn', clear: 'ok' };
export function AlertBadge({ status }: { status: AlertStatus }) {
  const { t } = useT();
  return <Pill tone={alertTone[status]}>{t(`alert.${status}`)}</Pill>;
}

const integTone: Record<IntegrationStatus, Tone> = { connected: 'ok', syncing: 'navy', warning: 'warn' };
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  return <Pill tone={integTone[status]} dot>{t(`integrationStatus.${status}`)}</Pill>;
}

export function IssueMarkers({ issues, lapse, compact }: { issues: PlanIssueCode[]; lapse: number; compact?: boolean }) {
  const { t } = useT();
  const shown = issues.filter((i) => i !== 'no_calendar_session' || !compact);
  if (!shown.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {shown.map((i) => (
        <Pill key={i} tone={i === 'no_calendar_session' ? 'muted' : 'danger'} className="text-[10.5px] px-1.5">
          {i === 'after_expiry' ? <Clock3 className="size-3" /> : i === 'no_calendar_session' ? null : <CalendarX2 className="size-3" />}
          {i === 'after_expiry' && lapse > 0 ? t('register.lapse', { n: lapse }) : t(`issue.${i}`)}
        </Pill>
      ))}
    </span>
  );
}

/** Button that stays visible when blocked, disabled with a tooltip listing the reasons. */
export function GuardedButton({ check, reasons, children, disabled, ...props }: ComponentProps<typeof Button> & { check?: PermissionResult; reasons?: string[] }) {
  const { t } = useT();
  const blocked = !!check && !check.allowed;
  const msgs = Array.from(new Set([...(check?.reasons.map((r) => t(`reason.${r}`)) ?? []), ...(disabled ? reasons ?? [] : [])]));
  const btn = (
    <Button {...props} disabled={disabled || blocked}>
      {children}
    </Button>
  );
  if (!msgs.length || (!blocked && !disabled)) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex cursor-not-allowed" tabIndex={0}>
          {btn}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-relaxed">
        {msgs.length === 1 ? msgs[0] : <ul className="list-disc pl-4 space-y-0.5">{msgs.map((m) => <li key={m}>{m}</li>)}</ul>}
      </TooltipContent>
    </Tooltip>
  );
}

export function auditValueText(v: AuditValue | null, tr: Translator, field?: string): string {
  if (!v) return '—';
  if (v.kind === 'unassigned' && field === 'proposedDate') return tr.t('common.notSet');
  switch (v.kind) {
    case 'text': return v.value;
    case 'status': return tr.t(`status.${v.value}`);
    case 'role': return tr.t(`role.${v.value}`);
    case 'integrationStatus': return tr.t(`integrationStatus.${v.value}`);
    case 'date': return tr.fmtDate(v.value);
    case 'datetime': return tr.fmtDateTime(v.value);
    case 'unassigned': return tr.t('common.unassigned');
    case 'empty': return '—';
  }
}

export function AuditChanges({ changes, dense }: { changes: AuditChange[]; dense?: boolean }) {
  const tr = useT();
  if (!changes.length) return <span className="text-muted-foreground">—</span>;
  return (
    <div className={cn('space-y-1', dense && 'space-y-0.5')}>
      {changes.map((c, i) => {
        const before = auditValueText(c.before, tr, c.field);
        const after = auditValueText(c.after, tr, c.field);
        return (
          <div key={i} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs min-w-0">
            <span className="text-muted-foreground shrink-0">{tr.t(`field.${c.field}`)}</span>
            {c.before && (
              <>
                <span className={cn('line-through decoration-muted-foreground/40 text-muted-foreground', before.length > 40 ? 'truncate max-w-[200px]' : 'whitespace-nowrap')} title={before}>{before}</span>
                <ArrowRight className="size-3 shrink-0 text-muted-foreground self-center" />
              </>
            )}
            <span className={cn('font-medium text-foreground', after.length > 40 ? 'truncate max-w-[240px]' : 'whitespace-nowrap')} title={after}>{after}</span>
          </div>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center text-center py-12 px-6" data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-[hsl(var(--accent-soft))] opacity-70" />
        <div className="relative grid place-items-center size-11 rounded-full border bg-card text-primary">{icon ?? <CircleAlert className="size-5" />}</div>
      </div>
      <div className="text-sm font-semibold">{title}</div>
      {body && <p className="text-xs text-muted-foreground mt-1 max-w-sm">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-2', className)}>{children}</div>;
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span className={cn('grid place-items-center size-7 rounded-full bg-[hsl(var(--primary-soft))] text-primary text-[11px] font-semibold shrink-0', className)}>{initials}</span>
  );
}
