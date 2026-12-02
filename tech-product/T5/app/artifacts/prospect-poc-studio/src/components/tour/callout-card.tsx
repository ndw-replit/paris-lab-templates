import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourStep } from '@/data/types';
import { useI18n } from '@/i18n';

export function CalloutCard({ steps, index, accent, onPrev, onNext, onFinish, dark }: {
  steps: TourStep[];
  index: number;
  accent: string;
  onPrev: () => void;
  onNext: () => void;
  onFinish?: () => void;
  dark?: boolean;
}) {
  const { t, stepTitle, stepCallout } = useI18n();
  const step = steps[index];
  const last = index === steps.length - 1;
  return (
    <div className={dark ? 'rounded-xl border border-white/10 bg-white/[0.06] p-5 text-white backdrop-blur' : 'rounded-xl border border-border bg-card p-4 shadow-lg'}>
      <div className="mb-3 flex items-center gap-1.5">
        {steps.map((s, i) => (
          <span key={s.id} className="h-1 flex-1 rounded-full transition-all duration-500" style={{ background: i <= index ? accent : dark ? 'rgba(255,255,255,0.15)' : 'hsl(var(--muted))' }} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.25 }}>
          <div className={dark ? 'text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50' : 'text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground'} data-testid="text-step-counter">
            {t('tour.stepOf', { n: index + 1, total: steps.length })}
          </div>
          <h3 className={dark ? 'mt-1 text-[22px] font-semibold tracking-tight' : 'mt-1 text-[15px] font-semibold'} data-testid="text-step-title">{stepTitle(step)}</h3>
          <p className={dark ? 'mt-2 text-[14.5px] leading-relaxed text-white/80' : 'mt-1 text-[13px] leading-relaxed text-muted-foreground'} data-testid="text-step-callout">{stepCallout(step)}</p>
        </motion.div>
      </AnimatePresence>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Button size="sm" variant={dark ? 'secondary' : 'outline'} onClick={onPrev} disabled={index === 0} data-testid="button-step-prev" className={dark ? 'bg-white/10 text-white hover:bg-white/20' : ''}>
          <ChevronLeft className="mr-1 h-4 w-4" />{t('tour.previous')}
        </Button>
        {last && onFinish ? (
          <Button size="sm" onClick={onFinish} data-testid="button-step-finish" style={{ background: accent, color: '#13213a' }}>{t('tour.finish')}</Button>
        ) : (
          <Button size="sm" onClick={onNext} disabled={last} data-testid="button-step-next" style={{ background: accent, color: '#13213a' }}>
            {t('tour.next')}<ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
