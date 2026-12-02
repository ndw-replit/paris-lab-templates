import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { PersonChip } from '@/components/common/person-chip';
import { SortHeader, useSortToggle, type SortDir } from '@/components/common/sort-header';
import { StatusBadge } from '@/components/common/status-badge';
import { ProspectSheet } from '@/components/pipeline/prospect-sheet';
import { MODULE_IDS } from '@/data/modules';
import type { ModuleId, PackStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import { personName } from '@/store/selectors';
import { useAppState } from '@/store/store';

type Col = 'name' | 'region' | 'priority' | 'meetingDate' | 'prepDue' | 'owner' | 'module' | 'status';
const STATUSES: PackStatus[] = ['draft', 'submitted', 'approved', 'rejected'];

export default function PipelinePage() {
  const s = useAppState();
  const { t, fmtDate } = useI18n();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [month, setMonth] = useState('all');
  const [mod, setMod] = useState<'all' | ModuleId>('all');
  const [status, setStatus] = useState<'all' | PackStatus>('all');
  const [sort, setSort] = useState<{ key: Col; dir: SortDir }>({ key: 'meetingDate', dir: 'asc' });
  const onSort = useSortToggle(sort, setSort);
  const openId = new URLSearchParams(search).get('prospect');
  const [selected, setSelected] = useState<string | null>(openId);
  useEffect(() => setSelected(openId), [openId]);

  const rows = useMemo(() => {
    const list = s.prospects
      .map((p) => ({ p, pack: s.packs.find((k) => k.prospectId === p.id) }))
      .filter(({ p, pack }) => (month === 'all' || p.meetingDate.startsWith(month)) && (mod === 'all' || p.moduleId === mod) && (status === 'all' || pack?.status === status));
    const val = ({ p, pack }: (typeof list)[number]): string => {
      switch (sort.key) {
        case 'owner': return personName(p.owner);
        case 'module': return t(`module.${p.moduleId}.name`);
        case 'status': return pack ? t(`status.${pack.status}`) : '';
        default: return String(p[sort.key]);
      }
    };
    return list.sort((a, b) => val(a).localeCompare(val(b)) * (sort.dir === 'asc' ? 1 : -1));
  }, [s.prospects, s.packs, month, mod, status, sort, t]);

  const reset = () => { setMonth('all'); setMod('all'); setStatus('all'); };
  const close = () => { setSelected(null); if (openId) navigate('/pipeline', { replace: true }); };

  const cols: [Col, string][] = [
    ['name', t('field.prospect')], ['region', t('field.region')], ['priority', t('field.priority')], ['meetingDate', t('field.meetingDate')],
    ['prepDue', t('field.prepDue')], ['owner', t('field.owner')], ['module', t('field.module')], ['status', t('field.status')],
  ];

  return (
    <div>
      <PageHeader eyebrow={t('pipeline.eyebrow')} title={t('nav.pipeline')} description={t('pipeline.description')} />
      <Panel
        title={t('pipeline.tableTitle', { n: rows.length, total: s.prospects.length })}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="h-8 w-[200px] bg-card text-[12px]" data-testid="filter-month"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allMonths')}</SelectItem>
                <SelectItem value="2026-12">{t('filter.dec2026')}</SelectItem>
                <SelectItem value="2027-01">{t('filter.jan2027')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={mod} onValueChange={(v) => setMod(v as 'all' | ModuleId)}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12px]" data-testid="filter-module"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allModules')}</SelectItem>
                {MODULE_IDS.map((m) => <SelectItem key={m} value={m}>{t(`module.${m}.name`)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => setStatus(v as 'all' | PackStatus)}>
              <SelectTrigger className="h-8 w-[150px] bg-card text-[12px]" data-testid="filter-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allStatuses')}</SelectItem>
                {STATUSES.map((x) => <SelectItem key={x} value={x}>{t(`status.${x}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
        bodyClassName="p-0"
      >
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t('pipeline.emptyTitle')} body={t('pipeline.emptyBody')} action={<Button size="sm" variant="outline" onClick={reset} data-testid="button-clear-filters">{t('filter.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {cols.map(([k, l]) => (
                    <th key={k} className="px-3 py-2 text-left first:pl-4"><SortHeader label={l} column={k} sort={sort} onSort={onSort} /></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, pack }) => (
                  <tr key={p.id} onClick={() => setSelected(p.id)} data-testid={`row-prospect-${p.id}`} className="cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-[hsl(var(--accent-soft))]/60">
                    <td className="px-3 py-2.5 pl-4 font-semibold text-foreground">{p.name}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{p.region}</td>
                    <td className="max-w-[240px] truncate px-3 py-2.5" title={p.priority}>{p.priority}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{fmtDate(p.meetingDate)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{fmtDate(p.prepDue)}</td>
                    <td className="px-3 py-2.5"><PersonChip id={p.owner} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5">{t(`module.${p.moduleId}.name`)}</td>
                    <td className="px-3 py-2.5">{pack && <StatusBadge status={pack.status} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <ProspectSheet prospectId={selected} onClose={close} />
    </div>
  );
}
