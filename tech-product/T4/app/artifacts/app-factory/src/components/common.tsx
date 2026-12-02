import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Gate } from '@/store/store';
import { personById } from '@/store/store';
import type { IntegrationStatus, RequestStatus, RiskBand, SheetStatus } from '@/data/types';

export type Tone = 'success' | 'warn' | 'danger' | 'info' | 'neutral' | 'accent';

export function StatusBadge({ tone, children, className, testId }: { tone: Tone; children: ReactNode; className?: string; testId?: string }) {
  return (
    <span data-testid={testId} className={cn('tone', `tone-${tone}`, className)}>
      {children}
    </span>
  );
}

export const bandTone: Record<RiskBand, Tone> = { high: 'danger', medium: 'warn', low: 'success' };
export const sheetStatusTone: Record<SheetStatus, Tone> = {
  inventoried: 'neutral',
  request_drafted: 'info',
  submitted: 'accent',
  approved_for_build: 'success',
  live: 'success',
};
export const requestTone: Record<RequestStatus, Tone> = { draft: 'neutral', submitted: 'accent', approved: 'success', rejected: 'danger' };
export const integrationTone: Record<IntegrationStatus, Tone> = { connected: 'success', syncing: 'info', warning: 'warn' };

export const BAND_COLOR: Record<RiskBand, string> = {
  high: 'hsl(4 58% 48%)',
  medium: 'hsl(var(--accent))',
  low: 'hsl(var(--chart-3))',
};

/** Score pill: number plus a thin bar coloured by band. */
export function RiskScore({ score, band }: { score: number; band: RiskBand }) {
  return (
    <span className="inline-flex items-center gap-2" data-testid="risk-score">
      <span className="w-7 text-right font-semibold text-foreground num">{score}</span>
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
        <span className="block h-full rounded-full" style={{ width: `${score}%`, background: BAND_COLOR[band] }} />
      </span>
    </span>
  );
}

/** Shows a tooltip explaining why the wrapped control is disabled. */
export function GuardTip({ gate, children, side }: { gate: Gate; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  if (gate.ok) return <>{children}</>;
  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side={side} className="max-w-[280px] text-[12px] leading-snug">
        {gate.reason}
      </TooltipContent>
    </Tooltip>
  );
}

export function GuardedButton({ gate, disabled, ...props }: ButtonProps & { gate: Gate }) {
  return (
    <GuardTip gate={gate}>
      <Button {...props} disabled={!gate.ok || disabled} />
    </GuardTip>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, hint, actions, children, className, bodyClassName }: { title?: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn('rounded-lg border bg-card shadow-[0_1px_0_hsl(var(--border))]', className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {hint && <p className="mt-0.5 text-[12px] text-muted-foreground">{hint}</p>}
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
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex flex-col items-center justify-center text-center', compact ? 'py-6' : 'py-14')}
      data-testid="empty-state"
    >
      <div className="relative mb-3">
        <div className="absolute inset-0 -m-2 rounded-full bg-accent/25" />
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-accent/60 bg-card text-primary">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
      </div>
      <div className="text-[13px] font-semibold text-foreground">{title}</div>
      {body && <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function Initials({ id, size = 'sm' }: { id: string | null | undefined; size?: 'sm' | 'md' }) {
  const p = personById(id);
  const txt = p ? `${p.firstName[0]}${p.lastName[0]}` : '—';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-primary ring-1 ring-primary/10',
        size === 'sm' ? 'h-5 w-5 text-[9.5px]' : 'h-8 w-8 text-[11px]',
      )}
    >
      {txt}
    </span>
  );
}

export function PersonChip({ id }: { id: string | null | undefined }) {
  const p = personById(id);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Initials id={id} />
      <span>{p ? `${p.firstName} ${p.lastName}` : '—'}</span>
    </span>
  );
}

export function SortHead({ label, active, dir, onClick, className }: { label: string; active: boolean; dir: 'asc' | 'desc'; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('inline-flex items-center gap-1 text-left font-medium hover:text-foreground', active && 'text-foreground', className)}
    >
      {label}
      <span className={cn('text-[9px] transition-opacity', active ? 'opacity-100' : 'opacity-0')}>{dir === 'asc' ? '▲' : '▼'}</span>
    </button>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('flex flex-col gap-1', className)}>
      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function Banner({ tone, icon: Icon, children, testId }: { tone: Tone; icon: LucideIcon; children: ReactNode; testId?: string }) {
  const styles: Record<Tone, string> = {
    success: 'bg-[hsl(152_32%_95%)] border-[hsl(152_28%_84%)] text-[hsl(155_45%_24%)]',
    warn: 'bg-[hsl(43_80%_94%)] border-[hsl(43_60%_78%)] text-[hsl(35_70%_26%)]',
    danger: 'bg-[hsl(6_60%_96%)] border-[hsl(6_45%_86%)] text-[hsl(4_55%_36%)]',
    info: 'bg-secondary border-[hsl(215_25%_85%)] text-primary',
    neutral: 'bg-muted border-border text-muted-foreground',
    accent: 'bg-accent/20 border-accent/60 text-[hsl(35_60%_24%)]',
  };
  return (
    <div data-testid={testId} className={cn('flex items-start gap-2 rounded-md border px-3 py-2 text-[12.5px] leading-snug', styles[tone])}>
      <Icon className="mt-[1px] h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/** Download rows as a UTF-8 CSV (with BOM so Excel opens accents correctly). */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [header.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))];
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
