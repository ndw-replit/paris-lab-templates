import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2 } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/translations';
import type { Check } from '@/lib/permissions';
import type { IntegrationStatus, PackStatus } from '@/lib/types';
import type { RateStatus } from '@/lib/costing';

const PACK_STYLES: Record<PackStatus, string> = {
  draft: 'bg-[hsl(214_28%_92%)] text-[hsl(215_40%_30%)] ring-[hsl(215_30%_80%)]',
  submitted: 'bg-[hsl(var(--accent-soft))] text-[hsl(35_70%_28%)] ring-[hsl(43_60%_62%)]',
  approved: 'bg-[hsl(160_40%_92%)] text-[hsl(160_50%_24%)] ring-[hsl(160_30%_70%)]',
  rejected: 'bg-[hsl(9_70%_94%)] text-[hsl(9_60%_36%)] ring-[hsl(9_50%_78%)]',
};
const DOT: Record<PackStatus, string> = {
  draft: 'bg-[hsl(215_30%_55%)]', submitted: 'bg-[hsl(38_80%_48%)]', approved: 'bg-[hsl(160_45%_36%)]', rejected: 'bg-[hsl(9_60%_48%)]',
};

export function StatusBadge({ status, className }: { status: PackStatus; className?: string }) {
  const { status: label } = useT();
  return (
    <span data-testid={`status-${status}`} className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap', PACK_STYLES[status], className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', DOT[status])} />
      {label(status)}
    </span>
  );
}

export function RateStatusBadge({ status }: { status: RateStatus }) {
  const { t } = useT();
  const cls = status === 'active' ? PACK_STYLES.approved : status === 'scheduled' ? PACK_STYLES.submitted : 'bg-muted text-muted-foreground ring-border';
  return <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', cls)}>{t(`rateStatus.${status}`)}</span>;
}

export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  const cls = status === 'connected' ? PACK_STYLES.approved : status === 'warning' ? PACK_STYLES.submitted : PACK_STYLES.draft;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset', cls)} data-testid={`integration-status-${status}`}>
      {status === 'syncing' && <Loader2 className="h-3 w-3 animate-spin" />}
      {t(`integration.${status}`)}
    </span>
  );
}

/** Button that stays visible when not permitted, disabled with a tooltip explaining why. */
export function GuardedButton({ check, children, disabled, ...props }: ButtonProps & { check: Check }) {
  const { t } = useT();
  const btn = (
    <Button {...props} disabled={!check.ok || disabled}>
      {children}
    </Button>
  );
  if (check.ok) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">{btn}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{check.reason ? t(check.reason) : ''}</TooltipContent>
    </Tooltip>
  );
}

export function Hint({ text, children }: { text?: string | null; children: ReactNode }) {
  if (!text) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="block">{children}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{text}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(35_60%_38%)]">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, actions, children, className, bodyClassName }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div className="min-w-[200px] flex-1">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function KpiCard({ label, value, sub, icon, tone = 'default', testId, delay = 0 }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: 'default' | 'accent' | 'ok' | 'bad'; testId?: string; delay?: number }) {
  const bar = tone === 'accent' ? 'bg-accent' : tone === 'ok' ? 'bg-[hsl(var(--ok))]' : tone === 'bad' ? 'bg-[hsl(var(--bad))]' : 'bg-primary';
  return (
    <div className="rise relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5 shadow-sm" style={{ animationDelay: `${delay}ms` }}>
      <span className={cn('absolute inset-y-0 left-0 w-[3px]', bar)} />
      <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        <span>{label}</span>
        <span className="text-muted-foreground/70 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
      </div>
      <div className="num mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-primary" data-testid={testId}>{value}</div>
      {sub && <div className="mt-2 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, body, action, compact }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-8' : 'py-14')} data-testid="empty-state">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full border border-dashed border-[hsl(43_60%_62%)] bg-[hsl(var(--accent-soft))] text-[hsl(35_60%_34%)] [&_svg]:h-5 [&_svg]:w-5">{icon}</div>
      <div className="text-sm font-semibold text-foreground">{title}</div>
      {body && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SortHead<K extends string>({ label, k, sort, onSort, align = 'left' }: { label: string; k: K; sort: { key: K; dir: 'asc' | 'desc' }; onSort: (k: K) => void; align?: 'left' | 'right' }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={cn('sticky top-0 z-10 bg-[hsl(38_35%_94%)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground whitespace-nowrap', align === 'right' && 'text-right')}>
      <button type="button" onClick={() => onSort(k)} className={cn('inline-flex items-center gap-1 hover:text-primary', active && 'text-primary', align === 'right' && 'flex-row-reverse')} data-testid={`sort-${k}`}>
        {label}
        <Icon className="h-3 w-3 opacity-60" />
      </button>
    </th>
  );
}
export function Th({ children, align = 'left', className }: { children?: ReactNode; align?: 'left' | 'right'; className?: string }) {
  return <th className={cn('sticky top-0 z-10 bg-[hsl(38_35%_94%)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground whitespace-nowrap', align === 'right' && 'text-right', className)}>{children}</th>;
}

export function DiffPct({ pct, exception }: { pct: number; exception: boolean }) {
  const { pct: f } = useT();
  const zero = Math.abs(pct) < 0.005;
  return (
    <span className={cn('num inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium', zero ? 'text-muted-foreground' : exception ? 'bg-[hsl(9_70%_94%)] text-[hsl(9_60%_38%)]' : 'text-[hsl(35_70%_32%)]')}>
      {zero ? f(0).replace('+', '') : f(pct)}
    </span>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('whitespace-nowrap font-mono text-[12px] tracking-tight', className)}>{children}</span>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-7 animate-pulse rounded bg-muted" style={{ opacity: 1 - i * 0.12 }} />
      ))}
    </div>
  );
}
