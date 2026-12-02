import { useEffect, useState } from 'react';
import { Route as RouteIcon } from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { ModuleScreen } from '@/components/previews/module-screen';
import type { Configuration } from '@/data/types';
import { useI18n } from '@/i18n';
import { CalloutCard } from './callout-card';

/** Inline guided tour: steps through callouts over the module screen. */
export function TourPlayer({ config, prospectName }: { config: Configuration; prospectName?: string }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const steps = config.steps;
  useEffect(() => {
    if (index > steps.length - 1) setIndex(Math.max(0, steps.length - 1));
  }, [steps.length, index]);
  if (!steps.length) return <EmptyState icon={RouteIcon} title={t('tour.emptyTitle')} body={t('tour.emptyBody')} />;
  const step = steps[Math.min(index, steps.length - 1)];
  return (
    <div className="grid gap-3 xl:grid-cols-[1fr_280px]">
      <ModuleScreen config={config} prospectName={prospectName} active={step.target} />
      <div className="xl:sticky xl:top-2 xl:self-start">
        <CalloutCard steps={steps} index={Math.min(index, steps.length - 1)} accent={config.accent} onPrev={() => setIndex((i) => Math.max(0, i - 1))} onNext={() => setIndex((i) => Math.min(steps.length - 1, i + 1))} />
      </div>
    </div>
  );
}
