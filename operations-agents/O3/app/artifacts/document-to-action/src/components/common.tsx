import { useEffect, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Lock, type LucideIcon } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { useT, type TKey } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { can, type PermAction } from '@/lib/permissions';
import { personById, type ApprovalStatus, type ExecStatus, type ExtractionStatus, type Obligation, type Risk } from '@/data/seed';
import { daysFromToday } from '@/lib/format';

export function usePageTitle(key: TKey) {
  const { t } = useT();
  const label = t(key);
  useEffect(() => {
    document.title = `${label} · ${brand.productName} · ${brand.companyName}`;
  }, [label]);
}

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[11px] font-semibold leading-none whitespace-nowrap border';

const approvalTone: Record<ApprovalStatus, string> = {
  draft: 'bg-muted text-muted-foreground border-border',
  submitted: 'bg-[hsl(var(--info-soft))] text-[hsl(var(--info))] border-[hsl(var(--info)/0.2)]',
  approved: 'bg-[hsl(var(--ok-soft))] text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.25)]',
  rejected: 'bg-[hsl(var(--danger-soft))] text-[hsl(var(--danger))] border-[hsl(var(--danger)/0.25)]',
};

const dot = (cls: string) => <span className={cn('h-1.5 w-1.5 rounded-full', cls)} />;

export function ApprovalBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const { t } = useT();
  const dc = { draft: 'bg-muted-foreground/60', submitted: 'bg-[hsl(var(--info))]', approved: 'bg-[hsl(var(--ok))]', rejected: 'bg-[hsl(var(--danger))]' }[status];
  return (
    <motion.span
      key={status}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      className={cn(pill, approvalTone[status], className)}
      data-testid={`status-approval-${status}`}
    >
      {dot(dc)}
      {t(`status.${status}`)}
    </motion.span>
  );
}

export function ExecBadge({ status }: { status: ExecStatus }) {
  const { t } = useT();
  const tone = {
    open: 'bg-card text-foreground/80 border-border',
    in_progress: 'bg-[hsl(var(--warn-soft))] text-[hsl(var(--warn))] border-[hsl(var(--warn)/0.25)]',
    done: 'bg-[hsl(var(--ok-soft))] text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.25)]',
  }[status];
  const d = { open: 'border border-foreground/40 bg-transparent', in_progress: 'bg-[hsl(var(--warn))]', done: 'bg-[hsl(var(--ok))]' }[status];
  return (
    <motion.span key={status} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cn(pill, tone)} data-testid={`status-exec-${status}`}>
      {dot(d)}
      {t(`exec.${status}`)}
    </motion.span>
  );
}

export function RiskBadge({ risk }: { risk: Risk }) {
  const { t } = useT();
  const bars = { high: 3, medium: 2, low: 1 }[risk];
  const color = { high: 'bg-[hsl(var(--danger))]', medium: 'bg-[hsl(var(--warn))]', low: 'bg-[hsl(var(--ok))]' }[risk];
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/80" data-testid={`risk-${risk}`}>
      <span className="flex items-end gap-[2px]">
        {[1, 2, 3].map((i) => (
          <span key={i} className={cn('w-[3px] rounded-sm', i <= bars ? color : 'bg-border')} style={{ height: 4 + i * 3 }} />
        ))}
      </span>
      {t(`risk.${risk}`)}
    </span>
  );
}

export function AiBadge() {
  const { t } = useT();
  return (
    <span className={cn(pill, 'bg-accent/25 text-accent-foreground border-accent/60')} data-testid="badge-ai-draft">
      <Sparkles className="h-3 w-3" />
      {t('status.ai_draft')}
    </span>
  );
}

export function ExtractBadge({ status }: { status: ExtractionStatus }) {
  const { t } = useT();
  const tone = {
    extracted: 'bg-[hsl(var(--ok-soft))] text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.25)]',
    not_extracted: 'bg-muted text-muted-foreground border-border',
    in_review: 'bg-accent/25 text-accent-foreground border-accent/60',
  }[status];
  return <span className={cn(pill, tone)} data-testid={`status-extraction-${status}`}>{t(`extract.${status}`)}</span>;
}

export function ApprovalDisplay({ o }: { o: Obligation }) {
  return (
    <span className="inline-flex items-center gap-1">
      {o.needsReview ? <AiBadge /> : <ApprovalBadge status={o.status} />}
    </span>
  );
}

interface PermButtonProps extends ButtonProps {
  action: PermAction;
  record?: Obligation;
  /** extra non-permission block (e.g. validation) */
  blockedKey?: TKey | null;
  /** accessible name for icon-only buttons; also shown as a tooltip */
  label?: string;
}

/** Every action button goes through here: disallowed actions stay visible, disabled, with a reason tooltip. */
export function PermButton({ action, record, blockedKey, label, children, disabled, ...props }: PermButtonProps) {
  const { role } = useWorkspace();
  const { t } = useT();
  const res = can(role, action, record);
  const reason = res.reasonKey ?? blockedKey ?? null;
  if (!reason) {
    const btn = (
      <Button disabled={disabled} aria-label={label} {...props}>
        {children}
      </Button>
    );
    if (!label) return btn;
    return (
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent className="text-xs">{label}</TooltipContent>
      </Tooltip>
    );
  }
  const { onClick: _ignored, ...rest } = props;
  void _ignored;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-1 focus-visible:ring-ring" data-testid={`blocked-${action}`}>
          <Button {...rest} disabled aria-label={label} className={cn(rest.className, 'pointer-events-none')}>
            {!res.allowed && <Lock className="h-3 w-3 opacity-70" />}
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] text-xs leading-snug">
        {label && <span className="mb-0.5 block font-semibold">{label}</span>}
        {t(reason)}
      </TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
        <div className="eyebrow mb-1.5 flex items-center gap-2">
          <span className="h-[2px] w-4 bg-accent" />
          {eyebrow}
        </div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground" data-testid="text-page-title">{title}</h1>
        {sub && <p className="mt-1 text-[13px] text-muted-foreground">{sub}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, sub, action }: { icon: LucideIcon; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center" data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-border" />
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="text-sm font-semibold">{title}</div>
      {sub && <div className="mt-1 max-w-sm text-[13px] text-muted-foreground">{sub}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Initials({ id, size = 'sm' }: { id: string; size?: 'sm' | 'md' }) {
  const p = personById(id);
  const ini = (p?.name ?? '?').split(' ').map((s) => s[0]).join('').slice(0, 2);
  const hue = ({ 'p-claire': 'bg-primary text-primary-foreground', 'p-elise': 'bg-accent text-accent-foreground', 'p-camille': 'bg-[hsl(var(--chart-4))] text-white/95', 'p-paul': 'bg-[hsl(var(--chart-5))] text-white/95' } as Record<string, string>)[id] ?? 'bg-secondary text-secondary-foreground';
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', hue, size === 'sm' ? 'h-5 w-5 text-[9px]' : 'h-8 w-8 text-[11px]')}>
      {ini}
    </span>
  );
}

export function PersonChip({ id }: { id: string }) {
  const p = personById(id);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12.5px]" data-testid={`person-${id}`}>
      <Initials id={id} />
      {p?.name ?? id}
    </span>
  );
}

/** Due date / recurrence cell honouring continuous duties and unconfirmed cycles. */
export function ScheduleCell({ o, compact }: { o: Obligation; compact?: boolean }) {
  const { t, tv, date } = useT();
  const { contracts } = useWorkspace();
  const termEnd = contracts.find((c) => c.id === o.contractId)?.keyTerms.termEnd;
  const d = o.dueDate ?? o.nextOccurrence;
  const days = d ? daysFromToday(d) : null;
  return (
    <div className="min-w-0">
      {d ? (
        <div className="flex items-center gap-2">
          <span className="num whitespace-nowrap font-medium">{date(d, !!o.nextMonthOnly)}</span>
          {days !== null && days >= 0 && days <= 30 && !o.requiresConfirmation && o.execution !== 'done' && (
            <span className="whitespace-nowrap rounded bg-accent/30 px-1 text-[10.5px] font-semibold text-accent-foreground num">{t('common.inDays', { n: days })}</span>
          )}
        </div>
      ) : null}
      {o.recurrence && <div className={cn('text-muted-foreground', d ? 'text-[11.5px]' : 'text-[12.5px]')}>{tv(o.recurrence)}</div>}
      {o.requiresConfirmation && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="mt-0.5 inline-flex items-center gap-1 rounded border border-dashed border-[hsl(var(--warn)/0.5)] px-1 text-[10.5px] font-semibold text-[hsl(var(--warn))]" data-testid={`requires-confirmation-${o.id}`}>
              {t('common.requiresConfirmation')}
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-[260px] text-xs">{t('common.requiresConfirmationHint', { date: date(termEnd) })}</TooltipContent>
        </Tooltip>
      )}
      {!compact && !d && !o.recurrence && <span className="text-muted-foreground">{t('common.notStated')}</span>}
    </div>
  );
}

export function overdueLabel(t: (k: TKey, p?: Record<string, string | number>) => string, n: number): string {
  return n === 1 ? t('common.dayOverdue') : t('common.daysOverdue', { n });
}

export function ReminderCell({ o }: { o: Obligation }) {
  const { t, date } = useT();
  if (o.scheduleType === 'continuous' || !o.reminderDate) return <span className="text-muted-foreground/70">{t('common.noReminder')}</span>;
  const overdue = o.reminderDate < '9999' && daysFromToday(o.reminderDate) < 0 && o.execution !== 'done';
  return (
    <span className={cn('num whitespace-nowrap', overdue && 'font-semibold text-[hsl(var(--danger))]')} data-testid={`reminder-${o.id}`}>
      {date(o.reminderDate)}
      {overdue && <span className="block text-[10.5px] font-medium">{overdueLabel(t, -daysFromToday(o.reminderDate))}</span>}
    </span>
  );
}
