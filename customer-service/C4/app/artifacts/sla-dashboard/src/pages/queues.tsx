import { useMemo, useState } from 'react';
import { ChevronRight, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Segmented, SortHead } from '@/components/bits';
import { useSort } from '@/components/bits';
import { useLanguage } from '@/i18n/language';
import { hours, pct } from '@/lib/format';
import {
  resolutionBreached, resolutionOverrun, resolutionOverrunPct, responseHeadroom, responseHeadroomPct,
} from '@/lib/sla';
import { cn } from '@/lib/utils';
import { useClocks, useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { QueueMetric } from '@/types';

type F = 'all' | 'breach';
type K = 'queue' | 'respSla' | 'avgResp' | 'headroom' | 'resSla' | 'avgRes' | 'overrun' | 'overrunPct' | 'open';

export default function Queues() {
  const { t, lang } = useLanguage();
  const { queues } = useStore();
  const clocks = useClocks();
  const { openQueue } = useUi();
  const [filter, setFilter] = useState<F>('all');
  const rows = useMemo(() => (filter === 'breach' ? queues.filter(resolutionBreached) : queues), [queues, filter]);
  const openCount = (q: QueueMetric) => clocks.filter((c) => c.queue === q.queue).length;
  const { sorted, key, dir, toggle } = useSort<QueueMetric, K>(rows, {
    queue: (r) => r.queue, respSla: (r) => r.responseSla, avgResp: (r) => r.avgResponse, headroom: (r) => responseHeadroom(r),
    resSla: (r) => r.resolutionSla, avgRes: (r) => r.avgResolution, overrun: (r) => resolutionOverrun(r), overrunPct: (r) => resolutionOverrunPct(r),
    open: (r) => clocks.filter((c) => c.queue === r.queue).length,
  }, 'overrunPct', 'desc');

  const cols: { k: K; label: string; right?: boolean }[] = [
    { k: 'queue', label: t('q.col.queue') },
    { k: 'respSla', label: t('q.col.respSla'), right: true },
    { k: 'avgResp', label: t('q.col.avgResp'), right: true },
    { k: 'headroom', label: t('q.col.headroom'), right: true },
    { k: 'resSla', label: t('q.col.resSla'), right: true },
    { k: 'avgRes', label: t('q.col.avgRes'), right: true },
    { k: 'overrun', label: t('q.col.overrun'), right: true },
    { k: 'overrunPct', label: t('q.col.overrunPct'), right: true },
    { k: 'open', label: t('q.col.open'), right: true },
  ];

  return (
    <div>
      <PageHeader eyebrow={t('ov.octLabel')} title={t('q.title')} subtitle={t('q.subtitle')}
        actions={<Segmented testId="filter-queues" value={filter} onChange={(v) => setFilter(v as F)} options={[{ value: 'all', label: t('q.filter.all') }, { value: 'breach', label: t('q.filter.breach') }]} />}
      />
      <Panel title={t('ov.octLabel')} sub={`${t('ov.source')} · ${t('common.results', { n: sorted.length })}`}>
        {sorted.length === 0 ? (
          <EmptyState icon={Filter} title={t('q.empty')} action={<Button size="sm" variant="outline" onClick={() => setFilter('all')}>{t('common.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-[12.5px]" data-testid="table-queues">
              <thead className="border-b bg-muted/40">
                <tr>
                  {cols.map((c) => <SortHead key={c.k} label={c.label} active={key === c.k} dir={dir} onClick={() => toggle(c.k)} align={c.right ? 'right' : 'left'} testId={`sort-${c.k}`} />)}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {sorted.map((q, i) => {
                  const b = resolutionBreached(q);
                  return (
                    <tr key={q.queue} onClick={() => openQueue(q.queue)} className={cn('fade-up group cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/40', b && 'bg-[hsl(var(--risk-breached)/0.035)]')} style={{ animationDelay: `${i * 45}ms` }} data-testid={`row-queue-${q.queue}`}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-5 w-[3px] rounded-full', b ? 'bg-[hsl(var(--risk-breached))]' : 'bg-[hsl(var(--risk-on-track)/0.6)]')} />
                          <span className="font-semibold">{q.queue}</span>
                          {b && <span className="rounded bg-[hsl(var(--risk-breached)/0.1)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[hsl(var(--risk-breached))]">{t('q.breachTag')}</span>}
                        </div>
                      </td>
                      <td className="px-3 text-right tabular text-muted-foreground">{hours(q.responseSla, lang)}</td>
                      <td className="px-3 text-right tabular">{hours(q.avgResponse, lang)}</td>
                      <td className="px-3 text-right tabular text-[hsl(var(--risk-on-track))]">{hours(responseHeadroom(q), lang, true)} <span className="text-muted-foreground">({pct(responseHeadroomPct(q), lang)})</span></td>
                      <td className="px-3 text-right tabular text-muted-foreground">{hours(q.resolutionSla, lang)}</td>
                      <td className={cn('px-3 text-right tabular', b && 'font-semibold')}>{hours(q.avgResolution, lang)}</td>
                      <td className={cn('px-3 text-right tabular font-medium', b ? 'text-[hsl(var(--risk-breached))]' : 'text-[hsl(var(--risk-on-track))]')}>{hours(resolutionOverrun(q), lang, true)}</td>
                      <td className={cn('px-3 text-right tabular font-medium', b ? 'text-[hsl(var(--risk-breached))]' : 'text-[hsl(var(--risk-on-track))]')}>{pct(resolutionOverrunPct(q), lang, true)}</td>
                      <td className="px-3 text-right tabular">{openCount(q)}</td>
                      <td className="pr-3"><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="mt-3 text-[11.5px] text-muted-foreground">{t('drawer.octNote')} {t('chart.clickHint')}.</p>
    </div>
  );
}
