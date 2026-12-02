import { motion } from 'framer-motion';
import { MONTHS, type MonthId } from '@/data/seed';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

export function MonthSelect({ value, onChange, id = 'month' }: { value: MonthId; onChange: (m: MonthId) => void; id?: string }) {
  const { f, t } = useI18n();
  return (
    <div className="inline-flex items-center gap-2">
      <span className="hidden text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground xl:inline">{t('common.closeMonth')}</span>
      <div className="relative inline-flex rounded-md border bg-card p-0.5" role="tablist">
        {MONTHS.map((m) => {
          const active = m === value;
          return (
            <button
              key={m}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(m)}
              data-testid={`button-month-${m}`}
              className={cn('relative z-0 rounded-[5px] px-3 py-1 text-[12.5px] font-medium tabular-nums transition-colors', active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {active && <motion.span layoutId={`month-pill-${id}`} className="absolute inset-0 -z-10 rounded-[5px] bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              {f.month(m)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
