import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { ChevronRight, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState } from '@/components/common/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { PersonChip } from '@/components/common/person-chip';
import { SortHeader, useSortToggle, type SortDir } from '@/components/common/sort-header';
import { StatusBadge } from '@/components/common/status-badge';
import type { PackStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import { personName, versionById } from '@/store/selectors';
import { useAppState } from '@/store/store';

type Col = 'prospect' | 'version' | 'owner' | 'meetingDate' | 'status';
const STATUSES: PackStatus[] = ['draft', 'submitted', 'approved', 'rejected'];

export default function PacksPage() {
  const s = useAppState();
  const { t, fmtDate, versionLabel } = useI18n();
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<'all' | PackStatus>('all');
  const [month, setMonth] = useState('all');
  const [sort, setSort] = useState<{ key: Col; dir: SortDir }>({ key: 'meetingDate', dir: 'asc' });
  const onSort = useSortToggle(sort, setSort);

  const rows = useMemo(() => {
    const list = s.packs.map((pk) => {
      const p = s.prospects.find((x) => x.id === pk.prospectId)!;
      const v = versionById(s, pk.versionId);
      return { pk, p, v };
    }).filter(({ pk, p }) => (status === 'all' || pk.status === status) && (month === 'all' || p.meetingDate.startsWith(month)));
    const val = (r: (typeof list)[number]) => {
      switch (sort.key) {
        case 'prospect': return r.p.name;
        case 'version': return r.v ? versionLabel(r.v) : '';
        case 'owner': return personName(r.pk.owner);
        case 'meetingDate': return r.p.meetingDate;
        case 'status': return t(`status.${r.pk.status}`);
      }
    };
    return list.sort((a, b) => val(a).localeCompare(val(b)) * (sort.dir === 'asc' ? 1 : -1));
  }, [s, status, month, sort, t, versionLabel]);

  const counts = STATUSES.map((x) => ({ x, n: s.packs.filter((p) => p.status === x).length }));

  return (
    <div>
      <PageHeader eyebrow={t('packs.eyebrow')} title={t('nav.packs')} description={t('packs.description')} />
      <div className="mb-4 flex flex-wrap gap-2">
        {counts.map(({ x, n }) => (
          <button key={x} type="button" onClick={() => setStatus(status === x ? 'all' : x)} data-testid={`chip-status-${x}`}
            className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 transition-all ${status === x ? 'border-primary bg-card shadow-sm' : 'border-border bg-card/60 hover:border-primary/30'}`}
          >
            <StatusBadge status={x} />
            <span className="text-[14px] font-semibold tabular-nums">{n}</span>
          </button>
        ))}
      </div>
      <Panel
        title={t('packs.tableTitle', { n: rows.length })}
        bodyClassName="p-0"
        actions={
          <div className="flex gap-2">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="h-8 w-[200px] bg-card text-[12px]" data-testid="filter-pack-month"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allMonths')}</SelectItem>
                <SelectItem value="2026-12">{t('filter.dec2026')}</SelectItem>
                <SelectItem value="2027-01">{t('filter.jan2027')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => setStatus(v as 'all' | PackStatus)}>
              <SelectTrigger className="h-8 w-[150px] bg-card text-[12px]" data-testid="filter-pack-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allStatuses')}</SelectItem>
                {STATUSES.map((x) => <SelectItem key={x} value={x}>{t(`status.${x}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t('packs.emptyTitle')} body={t('packs.emptyBody')} action={<Button size="sm" variant="outline" onClick={() => { setStatus('all'); setMonth('all'); }}>{t('filter.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  {([['prospect', t('field.prospect')], ['version', t('field.version')], ['owner', t('field.talkTrackOwner')], ['meetingDate', t('field.meetingDate')], ['status', t('field.status')]] as [Col, string][]).map(([k, l]) => (
                    <th key={k} className="px-3 py-2 text-left first:pl-4"><SortHeader label={l} column={k} sort={sort} onSort={onSort} /></th>
                  ))}
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {rows.map(({ pk, p, v }) => (
                  <tr key={pk.id} onClick={() => navigate(`/packs/${pk.id}`)} data-testid={`row-pack-${pk.id}`} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-[hsl(var(--accent-soft))]/60">
                    <td className="px-3 py-2.5 pl-4">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-[11px] text-muted-foreground">{t(`module.${p.moduleId}.name`)} · {p.region}</div>
                    </td>
                    <td className="px-3 py-2.5">{v ? versionLabel(v) : <span className="text-muted-foreground">{t('pack.noVersion')}</span>}</td>
                    <td className="px-3 py-2.5"><PersonChip id={pk.owner} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{fmtDate(p.meetingDate)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={pk.status} /></td>
                    <td className="pr-3"><ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
