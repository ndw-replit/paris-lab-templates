import { forwardRef, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Permission } from '@/lib/permissions';

/** Button that stays visible when not allowed, disabled with a reason tooltip. */
export const GatedButton = forwardRef<HTMLButtonElement, ButtonProps & { reason?: string | null }>(
  ({ reason, disabled, children, ...props }, ref) => {
    const blocked = !!reason || disabled;
    if (!reason) {
      return (
        <Button ref={ref} disabled={blocked} {...props}>
          {children}
        </Button>
      );
    }
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex cursor-not-allowed">
            <Button ref={ref} disabled {...props} className={cn(props.className, 'pointer-events-none')}>
              {children}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs leading-relaxed">{reason}</TooltipContent>
      </Tooltip>
    );
  },
);
GatedButton.displayName = 'GatedButton';

/** Returns the translated "role can't do this" reason, or null when allowed. */
export function useDeny() {
  const { t } = useI18n();
  const { person, can } = useStore();
  return (p: Permission) => (can(p) ? null : fmt(t.denied.role, { role: t.roles[person.role] }));
}

const tones: Record<string, string> = {
  draft: 'bg-secondary text-secondary-foreground ring-primary/15',
  submitted: 'bg-accent/30 text-accent-foreground ring-accent/60',
  approved: 'bg-[hsl(158_38%_92%)] text-[hsl(158_45%_24%)] ring-[hsl(158_35%_70%)]',
  rejected: 'bg-[hsl(4_70%_95%)] text-[hsl(4_60%_38%)] ring-[hsl(4_60%_80%)]',
  scheduled: 'bg-secondary text-secondary-foreground ring-primary/15',
  en_route: 'bg-accent/30 text-accent-foreground ring-accent/60',
  on_site: 'bg-primary text-primary-foreground ring-primary',
  completed: 'bg-[hsl(158_38%_92%)] text-[hsl(158_45%_24%)] ring-[hsl(158_35%_70%)]',
  connected: 'bg-[hsl(158_38%_92%)] text-[hsl(158_45%_24%)] ring-[hsl(158_35%_70%)]',
  syncing: 'bg-secondary text-secondary-foreground ring-primary/15',
  warning: 'bg-accent/35 text-accent-foreground ring-accent/70',
  sent: 'bg-secondary text-secondary-foreground ring-primary/15',
  neutral: 'bg-muted text-muted-foreground ring-border',
};

export function StatusBadge({ tone, children, className, testId }: { tone: string; children: ReactNode; className?: string; testId?: string }) {
  return (
    <span
      data-testid={testId}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        tones[tone] ?? tones.neutral,
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="rise flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-primary" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, hint, actions, children, className, bodyClassName }: { title?: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-xl border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.04),0_8px_24px_-18px_hsl(var(--primary)/0.25)]', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold text-foreground">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, body, action, compact }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-8' : 'py-14')} data-testid="empty-state">
      <div className="relative mb-3">
        <div className="absolute inset-0 -m-2 rounded-full bg-accent/25" />
        <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-primary/15 bg-card text-primary">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SodBanner({ kind }: { kind: 'sodCreated' | 'sodEdited' }) {
  const { t } = useI18n();
  return (
    <div className="flex items-start gap-3 rounded-lg border border-accent/70 bg-accent/20 px-3.5 py-3 text-sm text-accent-foreground" data-testid="banner-sod">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="leading-snug">{t.denied[kind]}</p>
    </div>
  );
}

export function Note({ icon: Icon, children, tone = 'neutral' }: { icon: LucideIcon; children: ReactNode; tone?: 'neutral' | 'info' | 'warn' }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs leading-relaxed',
        tone === 'neutral' && 'border-border bg-muted/50 text-muted-foreground',
        tone === 'info' && 'border-primary/15 bg-secondary text-secondary-foreground',
        tone === 'warn' && 'border-accent/70 bg-accent/20 text-accent-foreground',
      )}
    >
      <Icon className="mt-px h-3.5 w-3.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export type SortDir = 'asc' | 'desc';
export function SortHead<K extends string>({ label, k, sort, onSort, align = 'left' }: { label: string; k: K; sort: { key: K; dir: SortDir }; onSort: (k: K) => void; align?: 'left' | 'right' }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(k)}
      data-testid={`sort-${k}`}
      className={cn(
        'group inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors hover:text-primary',
        active ? 'text-primary' : 'text-muted-foreground',
        align === 'right' && 'flex-row-reverse',
      )}
    >
      {label}
      <Icon className={cn('h-3 w-3 transition-opacity', active ? 'opacity-100' : 'opacity-40 group-hover:opacity-80')} />
    </button>
  );
}

export function useSort<K extends string>(sort: { key: K; dir: SortDir }, setSort: (s: { key: K; dir: SortDir }) => void) {
  return (k: K) => setSort({ key: k, dir: sort.key === k && sort.dir === 'asc' ? 'desc' : 'asc' });
}

export function compare(a: string | number, b: string | number, dir: SortDir) {
  const r = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));
  return dir === 'asc' ? r : -r;
}

export function Ref({ children }: { children: ReactNode }) {
  return <span className="ref-chip rounded bg-secondary/80 px-1.5 py-0.5 text-primary">{children}</span>;
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <span className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold tracking-wide text-primary-foreground', className)}>
      {ini}
    </span>
  );
}

export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-sm text-foreground">{children}</dd>
    </div>
  );
}
