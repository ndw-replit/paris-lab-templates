import { useMemo, useState } from 'react';
import { CheckCircle2, Filter, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EmptyState, FilterSelect, Gate, PageHeader, Panel, SortHead, StatusBadge, useSort } from '@/components/bits';
import { PlanForm } from '@/components/plan-form';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { shortDateTime } from '@/lib/format';
import { denyCreate } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { ActionPlan } from '@/types';

type K = 'id' | 'queue' | 'title' | 'author' | 'owner' | 'due' | 'status';
const STATUS_ORDER = { submitted: 0, draft: 1, rejected: 2, approved: 3 };

export default function Approvals() {
  const { t, lang } = useLanguage();
  const { state, me, queues } = useStore();
  const { openPlan } = useUi();
  const [queue, setQueue] = useState('all');
  const [status, setStatus] = useState('all');
  const [newOpen, setNewOpen] = useState(false);
  const rows = useMemo(() => state.plans.filter((p) => (queue === 'all' || p.queue === queue) && (status === 'all' || p.status === status)), [state.plans, queue, status]);
  const { sorted, key, dir, toggle } = useSort<ActionPlan, K>(rows, {
    id: (p) => p.id, queue: (p) => p.queue, title: (p) => p.title, author: (p) => p.createdBy, owner: (p) => p.owner,
    due: (p) => p.due, status: (p) => STATUS_ORDER[p.status],
  }, 'status');
  const createDeny = denyCreate(me.role);
  const counts = (['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => ({ s, n: state.plans.filter((p) => p.status === s).length }));

  const cols: { k: K; label: string }[] = [
    { k: 'id', label: t('ap.col.id') }, { k: 'queue', label: t('common.queue') }, { k: 'title', label: t('ap.col.title') },
    { k: 'author', label: t('ap.col.author') }, { k: 'owner', label: t('common.owner') }, { k: 'due', label: t('ap.col.due') }, { k: 'status', label: t('common.status') },
  ];

  return (
    <div>
      <PageHeader eyebrow={t('nav.section2')} title={t('ap.title')} subtitle={t('ap.subtitle')}
        actions={<Gate reason={createDeny}><Button size="sm" onClick={() => setNewOpen(true)} disabled={!!createDeny} data-testid="button-new-plan"><Plus />{t('ap.new')}</Button></Gate>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {counts.map(({ s, n }, i) => (
          <button key={s} type="button" onClick={() => setStatus(status === s ? 'all' : s)} className={cn('fade-up flex items-center justify-between rounded-lg border bg-card px-4 py-3 text-left transition-all hover:border-primary/30', status === s && 'border-primary ring-1 ring-primary')} style={{ animationDelay: `${i * 40}ms` }} data-testid={`card-status-${s}`}>
            <StatusBadge status={s} />
            <span className="tabular text-2xl font-semibold">{n}</span>
          </button>
        ))}
      </div>
      <Panel
        title={t('ap.title')}
        sub={t('common.results', { n: sorted.length })}
        right={
          <div className="flex gap-2">
            <FilterSelect value={queue} onChange={setQueue} testId="filter-plan-queue" options={[{ value: 'all', label: `${t('common.queue')}: ${t('common.all')}` }, ...queues.map((q) => ({ value: q.queue, label: q.queue }))]} />
            <FilterSelect value={status} onChange={setStatus} testId="filter-plan-status" options={[{ value: 'all', label: `${t('common.status')}: ${t('common.all')}` }, ...(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => ({ value: s, label: t(`status.${s}` as TKey) }))]} />
          </div>
        }
      >
        {state.plans.length === 0 ? (
          <EmptyState icon={Filter} title={t('ap.emptyAll')} />
        ) : sorted.length === 0 ? (
          <EmptyState icon={Filter} title={t('ap.empty')} action={<Button size="sm" variant="outline" onClick={() => { setQueue('all'); setStatus('all'); }} data-testid="button-clear-filters">{t('common.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12.5px]" data-testid="table-plans">
              <thead className="border-b bg-muted/40"><tr>{cols.map((c) => <SortHead key={c.k} label={c.label} active={key === c.k} dir={dir} onClick={() => toggle(c.k)} testId={`sort-plan-${c.k}`} />)}</tr></thead>
              <tbody>
                {sorted.map((p, i) => (
                  <tr key={p.id} onClick={() => openPlan(p.id)} className="fade-up cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/40" style={{ animationDelay: `${i * 40}ms` }} data-testid={`row-plan-${p.id}`}>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold tabular">{p.id}</td>
                    <td className="whitespace-nowrap px-3">{p.queue}</td>
                    <td className="max-w-[340px] px-3 py-2">
                      <div className="truncate font-medium">{p.title}</div>
                      <div className="text-[11px] text-muted-foreground">{t(`planType.${p.planType}` as TKey)}</div>
                    </td>
                    <td className="whitespace-nowrap px-3">{p.createdBy}</td>
                    <td className="whitespace-nowrap px-3">{p.owner}</td>
                    <td className="whitespace-nowrap px-3 tabular">{shortDateTime(p.due, lang)}</td>
                    <td className="px-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={p.status} />
                        {p.status === 'approved' && <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[hsl(var(--risk-on-track))]"><CheckCircle2 className="size-3" />{t('plan.ready')}</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('form.newPlan')}</DialogTitle>
            <DialogDescription>{t('app.snapshot')}</DialogDescription>
          </DialogHeader>
          {newOpen && <PlanForm onDone={() => setNewOpen(false)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
