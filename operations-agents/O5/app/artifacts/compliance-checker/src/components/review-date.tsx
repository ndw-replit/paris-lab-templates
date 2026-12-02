import { useStore } from '@/store/store';
import { useI18n } from '@/i18n/i18n';
import { GatedButton } from '@/components/common';
import { runAll } from '@/lib/rules';
import { personName } from '@/data/seed';
import { CalendarDays, Info, Play } from 'lucide-react';
import { toast } from 'sonner';

export function useRunChecks() {
  const store = useStore();
  const { t, fmtDate } = useI18n();
  return () => {
    const r = store.runChecks();
    if (!r.ok || !r.summary) return;
    toast.success(t('toast.checksRun', { date: fmtDate(store.state.selectedReviewDate) }), {
      description: t('toast.checksRunBody', { checks: r.summary.checks, fails: r.summary.fails, suppliers: r.summary.suppliersWithGaps, newGaps: r.newGaps }),
    });
  };
}

export function ReviewDateControl() {
  const store = useStore();
  const { t } = useI18n();
  const run = useRunChecks();
  return (
    <div className="flex items-center gap-2">
      <label className="flex h-8 items-center gap-2 rounded-md border border-input bg-card pl-2.5 pr-1 text-sm">
        <CalendarDays className="size-3.5 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{t('common.reviewDate')}</span>
        <input
          type="date"
          data-testid="input-review-date"
          value={store.state.selectedReviewDate}
          onChange={(e) => store.setReviewDate(e.target.value)}
          className="h-7 bg-transparent text-sm tabular outline-none"
        />
      </label>
      <GatedButton perm={store.can('run_checks')} size="sm" onClick={run} data-testid="button-run-checks">
        <Play className="size-3.5" />
        {t('checks.run')}
      </GatedButton>
    </div>
  );
}

export function StaleNotice() {
  const store = useStore();
  const { t, fmtDate, fmtDateTime } = useI18n();
  const { selectedReviewDate, lastRun, suppliers } = store.state;
  if (selectedReviewDate === lastRun.reviewDate) {
    return (
      <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground" data-testid="text-last-run">
        <span className="size-1.5 rounded-full bg-ok" />
        {t('checks.lastRun', { date: fmtDate(lastRun.reviewDate), at: fmtDateTime(lastRun.runAt), by: personName(lastRun.runBy) })}
      </div>
    );
  }
  const projected = runAll(suppliers, selectedReviewDate).suppliersWithGaps;
  return <StaleBox projected={projected} />;
}

function StaleBox({ projected }: { projected: number }) {
  const store = useStore();
  const run = useRunChecks();
  const { t, fmtDate } = useI18n();
  const { selectedReviewDate, lastRun } = store.state;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-brand-accent/70 bg-brand-accent/15 px-4 py-2.5 text-sm rise" data-testid="notice-stale">
      <Info className="size-4 text-brand-accent-foreground" />
      <div className="flex-1">
        <span className="font-medium">{t('checks.staleTitle', { date: fmtDate(lastRun.reviewDate) })}</span>{' '}
        <span className="text-muted-foreground">{t('checks.staleBody', { date: fmtDate(selectedReviewDate), n: projected })}</span>
      </div>
      <GatedButton perm={store.can('run_checks')} size="sm" variant="outline" onClick={run} data-testid="button-run-checks-notice">
        <Play className="size-3.5" />
        {t('checks.run')}
      </GatedButton>
    </div>
  );
}
