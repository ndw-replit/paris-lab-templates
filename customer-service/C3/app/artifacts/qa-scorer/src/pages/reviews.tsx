import { useEffect, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { SearchX } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { AGENTS, type ReviewStatus } from '@/data/seed';
import { fullyScored } from '@/lib/review-utils';
import { EmptyState, PageHeader, Panel } from '@/components/common';
import { ReviewTable } from '@/components/review-table';
import { ReviewDrawer } from '@/components/review-drawer';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';

export default function Reviews() {
  const { t, state } = useWorkspace();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const open = params.get('open');
  const [agent, setAgent] = useState(params.get('agent') ?? 'all');
  const [status, setStatus] = useState<'all' | ReviewStatus>('all');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const a = new URLSearchParams(search).get('agent');
    if (a) setAgent(a);
  }, [search]);

  const rows = state.reviews.filter((r) => (agent === 'all' || r.agent === agent) && (status === 'all' || r.status === status) && (!missing || !fullyScored(r.scores)));
  const setOpen = (id: string | null) => {
    const p = new URLSearchParams(search);
    if (id) p.set('open', id);
    else p.delete('open');
    const q = p.toString();
    navigate(`/reviews${q ? `?${q}` : ''}`, { replace: !id });
  };
  const clear = () => { setAgent('all'); setStatus('all'); setMissing(false); };

  return (
    <div>
      <PageHeader title={t('rv_title')} sub={t('rv_sub')} />
      <Panel
        bodyClass="p-0"
        title={
          <div className="flex flex-wrap items-center gap-3 font-normal">
            <Select value={agent} onValueChange={setAgent}>
              <SelectTrigger className="h-8 w-[170px] text-[12.5px]" data-testid="filter-agent"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all_agents')}</SelectItem>
                {AGENTS.map((a) => <SelectItem key={a.name} value={a.name}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => setStatus(v as 'all' | ReviewStatus)}>
              <SelectTrigger className="h-8 w-[150px] text-[12.5px]" data-testid="filter-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all_statuses')}</SelectItem>
                {(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t(`status_${s}`)}</SelectItem>)}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <Switch checked={missing} onCheckedChange={setMissing} data-testid="toggle-missing-scores" />
              {t('missing_scores')}
            </label>
          </div>
        }
        actions={<span className="pt-1.5 text-[11.5px] text-muted-foreground tnum">{t('rows_count', { n: rows.length, total: state.reviews.length })}</span>}
      >
        {rows.length === 0 ? (
          <EmptyState icon={<SearchX className="h-5 w-5" />} title={t('rv_empty')} body={t('rv_empty_body')} action={<Button size="sm" variant="outline" onClick={clear} data-testid="button-clear-filters">{t('clear_filters')}</Button>} />
        ) : (
          <ReviewTable reviews={rows} onOpen={(id) => setOpen(id)} compactFlags />
        )}
      </Panel>
      <ReviewDrawer reviewId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
