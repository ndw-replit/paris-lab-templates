import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { translate, formatParams, useT } from '@/i18n';
import { getState, type ActionResult } from '@/state/workspace';
import type { Check, PlanStatus, Scenario } from '@/domain/types';

/** Wraps a (possibly disabled) control so the denial tooltip still shows */
export function Gate({ check, children, className }: { check: Check; children: ReactNode; className?: string }) {
  const { denial } = useT();
  if (check.allowed) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn('inline-flex cursor-not-allowed', className)} data-testid="gate-disabled">
          <span className="pointer-events-none inline-flex w-full">{children}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-relaxed">
        {check.reasons.map((r, i) => (
          <div key={i}>{denial(r)}</div>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}

/** Toast both outcomes of a store action. Returns ok */
export function report(res: ActionResult, successKey: string, params?: Record<string, string | number>): boolean {
  const lang = getState().language;
  if (res.ok) {
    toast({ title: translate(lang, successKey, params) });
    return true;
  }
  toast({
    variant: 'destructive',
    title: translate(lang, 'common.actionBlocked'),
    description: res.reasons.map((r) => translate(lang, `deny.${r.code}`, formatParams(r.params, lang))).join(' '),
  });
  return false;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pb-4">
      <div className="min-w-0">
        <h1 className="text-[19px] font-semibold tracking-tight text-primary" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(35_20%_86%)]', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-2 border-b border-card-border px-4 py-2.5">
          <div className="text-[13px] font-semibold text-primary">{title}</div>
          {action}
        </header>
      )}
      <div className={cn('p-4', bodyClass)}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, tone = 'neutral', icon: Icon, delay = 0, testId }: { label: string; value: string; sub?: string; tone?: 'neutral' | 'bad' | 'good' | 'warn'; icon?: LucideIcon; delay?: number; testId?: string }) {
  const bar = { neutral: 'bg-primary/70', bad: 'bg-destructive', good: 'bg-[hsl(var(--positive))]', warn: 'bg-accent' }[tone];
  return (
    <div className="rise relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3" style={{ animationDelay: `${delay}ms` }} data-testid={testId}>
      <span className={cn('absolute left-0 top-0 h-full w-[3px]', bar)} />
      <div className="flex items-center justify-between">
        <span className="label-caps">{label}</span>
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
      </div>
      <div className={cn('num mt-1 text-[22px] font-semibold leading-tight tracking-tight', tone === 'bad' ? 'text-destructive' : 'text-primary')}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

const statusStyles: Record<PlanStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  submitted: 'bg-accent/25 text-[hsl(36_70%_28%)] border-accent/60',
  approved: 'bg-[hsl(160_40%_92%)] text-[hsl(var(--positive))] border-[hsl(160_30%_78%)]',
  rejected: 'bg-destructive/10 text-destructive border-destructive/30',
};

export function StatusBadge({ status }: { status: PlanStatus }) {
  const { t } = useT();
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium', statusStyles[status])} data-testid={`status-plan-${status}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {t(`status.${status}`)}
    </span>
  );
}

export function Pill({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'bad' | 'good' | 'warn' | 'navy'; className?: string }) {
  const s = {
    neutral: 'bg-muted text-muted-foreground border-border',
    bad: 'bg-destructive/10 text-destructive border-destructive/25',
    good: 'bg-[hsl(160_40%_92%)] text-[hsl(var(--positive))] border-[hsl(160_30%_80%)]',
    warn: 'bg-accent/25 text-[hsl(36_70%_28%)] border-accent/50',
    navy: 'bg-primary/8 text-primary border-primary/20',
  }[tone];
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-px text-[10.5px] font-medium', s, className)}>{children}</span>;
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center" data-testid="empty-state">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-full border border-dashed border-primary/30 bg-secondary">
        <Icon className="h-5 w-5 text-primary/70" />
      </div>
      <div className="text-sm font-semibold text-primary">{title}</div>
      {body && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ScenarioSelect({ scenarios, value, onChange, className, testId = 'select-scenario' }: { scenarios: Scenario[]; value: string; onChange: (id: string) => void; className?: string; testId?: string }) {
  const { t, scenarioName } = useT();
  const presets = scenarios.filter((s) => s.kind !== 'saved');
  const saved = scenarios.filter((s) => s.kind === 'saved');
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-[300px] bg-card text-[12.5px]', className)} data-testid={testId}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel className="label-caps">{t('scenario.presets')}</SelectLabel>
          {presets.map((s) => (
            <SelectItem key={s.id} value={s.id} className="text-[12.5px]">{scenarioName(s)}</SelectItem>
          ))}
        </SelectGroup>
        {saved.length > 0 && (
          <SelectGroup>
            <SelectLabel className="label-caps">{t('scenario.saved')}</SelectLabel>
            {saved.map((s) => (
              <SelectItem key={s.id} value={s.id} className="text-[12.5px]">
                {scenarioName(s)}
                {s.compareRole && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">· {t(`scenario.${s.compareRole}`)}</span>}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  );
}

export function WeekSelect({ value, onChange, testId, disabled, max = 13 }: { value: number; onChange: (w: number) => void; testId?: string; disabled?: boolean; max?: number }) {
  const { t } = useT();
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))} disabled={disabled}>
      <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid={testId}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Array.from({ length: max }, (_, i) => i + 1).map((w) => (
          <SelectItem key={w} value={String(w)} className="text-[12.5px]">{t('common.weekN', { week: w })}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
