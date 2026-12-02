import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, type LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { hours } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IntegrationStatus, PlanStatus, Risk } from '@/types';

const riskStyle: Record<Risk, string> = {
  breached: 'bg-[hsl(var(--risk-breached)/0.1)] text-[hsl(var(--risk-breached))] ring-[hsl(var(--risk-breached)/0.3)]',
  at_risk: 'bg-[hsl(var(--risk-at-risk)/0.1)] text-[hsl(var(--risk-at-risk))] ring-[hsl(var(--risk-at-risk)/0.3)]',
  on_track: 'bg-[hsl(var(--risk-on-track)/0.09)] text-[hsl(var(--risk-on-track))] ring-[hsl(var(--risk-on-track)/0.25)]',
};
const dotStyle: Record<Risk, string> = {
  breached: 'bg-[hsl(var(--risk-breached))]',
  at_risk: 'bg-[hsl(var(--risk-at-risk))]',
  on_track: 'bg-[hsl(var(--risk-on-track))]',
};

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap';

export function RiskBadge({ risk }: { risk: Risk }) {
  const { t } = useLanguage();
  return (
    <span className={cn(pill, riskStyle[risk])} data-testid={`badge-risk-${risk}`}>
      <span className={cn('size-1.5 rounded-full', dotStyle[risk], risk === 'breached' && 'animate-pulse')} />
      {t(`risk.${risk}` as TKey)}
    </span>
  );
}

const statusStyle: Record<PlanStatus, string> = {
  draft: 'bg-muted text-muted-foreground ring-border',
  submitted: 'bg-[hsl(var(--accent)/0.22)] text-[hsl(var(--accent-foreground))] ring-[hsl(var(--accent)/0.6)]',
  approved: 'bg-[hsl(var(--risk-on-track)/0.1)] text-[hsl(var(--risk-on-track))] ring-[hsl(var(--risk-on-track)/0.3)]',
  rejected: 'bg-[hsl(var(--risk-breached)/0.08)] text-[hsl(var(--risk-breached))] ring-[hsl(var(--risk-breached)/0.25)]',
};
export function StatusBadge({ status, className }: { status: PlanStatus; className?: string }) {
  const { t } = useLanguage();
  return (
    <span key={status} className={cn(pill, statusStyle[status], 'pop', className)} data-testid={`badge-status-${status}`}>
      {t(`status.${status}` as TKey)}
    </span>
  );
}

const integStyle: Record<IntegrationStatus, string> = {
  connected: riskStyle.on_track,
  syncing: 'bg-primary/5 text-primary ring-primary/20',
  warning: riskStyle.at_risk,
};
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useLanguage();
  return <span className={cn(pill, integStyle[status])}>{t(`integ.${status}` as TKey)}</span>;
}

/** Wraps an action; if a deny reason is given the child is disabled and a tooltip explains why. */
export function Gate({ reason, children, block = false }: { reason: TKey | null; children: ReactElement; block?: boolean }) {
  const { t } = useLanguage();
  if (!reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('cursor-not-allowed', block ? 'flex w-full' : 'inline-flex')} data-testid="gate-disabled">
          <span className={cn('pointer-events-none opacity-50', block ? 'block w-full' : 'inline-flex')}>{children}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-xs">{t(reason)}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: string; eyebrow?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, sub, right, children, className, delay = 0 }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; delay?: number }) {
  return (
    <section className={cn('fade-up rounded-lg border bg-card shadow-[0_1px_0_hsl(var(--border)),0_8px_24px_-18px_hsl(var(--primary)/0.35)]', className)} style={{ animationDelay: `${delay}ms` }}>
      {(title || right) && (
        <header className="flex items-start justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {sub && <p className="mt-0.5 text-[11.5px] text-muted-foreground">{sub}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function KpiCard({ label, value, sub, sub2, tone = 'neutral', icon: Icon, delay = 0, testId }: {
  label: string; value: ReactNode; sub?: ReactNode; sub2?: ReactNode; tone?: 'neutral' | Risk; icon?: LucideIcon; delay?: number; testId?: string;
}) {
  const bar = tone === 'neutral' ? 'bg-primary/80' : dotStyle[tone];
  return (
    <div className="fade-up relative overflow-hidden rounded-lg border bg-card px-4 py-3.5" style={{ animationDelay: `${delay}ms` }} data-testid={testId}>
      <span className={cn('absolute inset-y-0 left-0 w-[3px]', bar)} />
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        {Icon && <Icon className="size-3.5 text-muted-foreground" />}
      </div>
      <div className={cn('tabular mt-2 text-[28px] font-semibold leading-none tracking-tight', tone === 'breached' && 'text-[hsl(var(--risk-breached))]', tone === 'at_risk' && 'text-[hsl(var(--risk-at-risk))]')}>
        {value}
      </div>
      {sub && <div className="mt-2 text-[11.5px] text-muted-foreground">{sub}</div>}
      {sub2 && <div className="mt-0.5 text-[11px] text-muted-foreground/80">{sub2}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, action }: { icon: LucideIcon; title: string; action?: ReactNode }) {
  return (
    <div className="fade-up flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="relative">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-border" />
        <div className="grid size-11 place-items-center rounded-full bg-muted">
          <Icon className="size-5 text-muted-foreground" />
        </div>
      </div>
      <p className="mt-2 max-w-xs text-[13px] text-muted-foreground">{title}</p>
      {action}
    </div>
  );
}

export function Remaining({ h }: { h: number }) {
  const { lang } = useLanguage();
  const cls = h < 0 ? 'text-[hsl(var(--risk-breached))]' : 'text-foreground';
  return <span className={cn('tabular font-medium', cls)}>{hours(h, lang, true)}</span>;
}

/* Sorting */
export type SortDir = 'asc' | 'desc';
export function useSort<T, K extends string>(rows: T[], accessors: Record<K, (r: T) => string | number>, initial: K, initialDir: SortDir = 'asc') {
  const [key, setKey] = useState<K>(initial);
  const [dir, setDir] = useState<SortDir>(initialDir);
  const sorted = useMemo(() => {
    const acc = accessors[key];
    return [...rows].sort((a, b) => {
      const x = acc(a);
      const y = acc(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return dir === 'asc' ? c : -c;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, key, dir]);
  const toggle = (k: K) => {
    if (k === key) setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setKey(k);
      setDir('asc');
    }
  };
  return { sorted, key, dir, toggle };
}

export function SortHead({ label, active, dir, onClick, align = 'left', testId }: { label: string; active: boolean; dir: SortDir; onClick: () => void; align?: 'left' | 'right'; testId?: string }) {
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={cn('h-9 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground', align === 'right' ? 'text-right' : 'text-left')}>
      <button type="button" onClick={onClick} data-testid={testId} className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', active && 'text-foreground', align === 'right' && 'flex-row-reverse')}>
        {label}
        <Icon className={cn('size-3', !active && 'opacity-40')} />
      </button>
    </th>
  );
}
export function Th({ children, align = 'left' }: { children?: ReactNode; align?: 'left' | 'right' }) {
  return <th className={cn('h-9 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground', align === 'right' ? 'text-right' : 'text-left')}>{children}</th>;
}

export function FilterSelect({ value, onChange, options, testId, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; testId?: string; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-36 bg-card text-xs', className)} data-testid={testId}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Segmented<T extends string>({ value, onChange, options, testId }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: TKey | null }[]; testId?: string }) {
  return (
    <div className="inline-flex rounded-md border bg-muted/60 p-0.5" data-testid={testId}>
      {options.map((o) => {
        const btn = (
          <button
            type="button"
            key={o.value}
            disabled={!!o.disabled}
            onClick={() => onChange(o.value)}
            data-testid={`${testId}-${o.value}`}
            className={cn('rounded px-3 py-1 text-xs font-medium transition-all', value === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
          >
            {o.label}
          </button>
        );
        return o.disabled ? <Gate key={o.value} reason={o.disabled}>{btn}</Gate> : btn;
      })}
    </div>
  );
}
