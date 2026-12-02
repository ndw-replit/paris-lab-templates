import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ChevronRight, SearchX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { SKILLS } from '@/data/seed';
import type { ProposalStatus } from '@/domain/types';
import { CapacityBadge, EmptyState, FilterSelectLabel, Mono, PageHeader, SortTh, StatusBadge, type SortDir } from '@/components/app/common';
import { useLabels, useVisits, type VisitRow } from '@/components/app/model';
import { RequestDrawer, type DrawerTab } from '@/components/app/request-drawer';

type SortKey = 'id' | 'site' | 'area' | 'skill' | 'slot' | 'tech' | 'status';
const DAY_ORDER = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4 };

export function FilterSelect({ label, value, onChange, options, testId }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; testId: string }) {
  return (
    <label className="flex items-center gap-2">
      <FilterSelectLabel>{label}</FilterSelectLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className={cn('h-8 min-w-[120px] bg-card text-[13px]', value !== 'all' && 'border-primary/40 bg-primary-soft/40')} data-testid={testId}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export default function RequestsPage() {
  const { t, skillCap, slot, reasonText } = useLabels();
  const rows = useVisits();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const area = params.get('area') ?? 'all';
  const skill = params.get('skill') ?? 'all';
  const gap = params.get('gap') ?? 'all';
  const status = params.get('status') ?? 'all';
  const openId = params.get('id');
  const tab = (params.get('tab') as DrawerTab) || 'request';
  const [text, setText] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'id', dir: 'asc' });

  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(search);
    if (v === null || v === 'all') next.delete(k);
    else next.set(k, v);
    if (k === 'id' && v === null) next.delete('tab');
    const qs = next.toString();
    navigate(`/requests${qs ? `?${qs}` : ''}`, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = text.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (area === 'all' || r.req.area === area) &&
        (skill === 'all' || r.req.skill === skill) &&
        (gap === 'all' || (gap === 'gap' ? r.gap : !r.gap)) &&
        (status === 'all' || r.proposal.status === status) &&
        (!q || r.req.id.toLowerCase().includes(q) || r.req.site.toLowerCase().includes(q)),
    );
    const val = (r: VisitRow): string | number => {
      switch (sort.key) {
        case 'site':
          return r.req.site;
        case 'area':
          return r.req.area;
        case 'skill':
          return r.req.skill;
        case 'slot':
          return DAY_ORDER[r.req.day] * 2 + (r.req.window === 'AM' ? 0 : 1);
        case 'tech':
          return r.tech?.name ?? '~';
        case 'status':
          return r.proposal.status;
        default:
          return r.req.id;
      }
    };
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sort.dir === 'asc' ? c : -c;
    });
  }, [rows, area, skill, gap, status, text, sort]);

  const toggleSort = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
  const anyFilter = area !== 'all' || skill !== 'all' || gap !== 'all' || status !== 'all' || !!text;
  const statuses: ProposalStatus[] = ['Draft', 'Submitted', 'Approved', 'Rejected'];
  const areas = Array.from(new Set(rows.map((r) => r.req.area)));

  return (
    <div>
      <PageHeader title={t('rq_title')} sub={t('rq_sub')} />
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-card-border bg-card px-3 py-2.5 shadow-xs rise">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('filter_text')} className="h-8 w-[190px] bg-background text-[13px]" data-testid="input-filter-text" />
        <FilterSelect label={t('filter_area')} value={area} onChange={(v) => setParam('area', v)} testId="select-filter-area" options={[{ value: 'all', label: t('all') }, ...areas.map((a) => ({ value: a, label: a }))]} />
        <FilterSelect label={t('filter_skill')} value={skill} onChange={(v) => setParam('skill', v)} testId="select-filter-skill" options={[{ value: 'all', label: t('all') }, ...SKILLS.map((s) => ({ value: s, label: skillCap(s) }))]} />
        <FilterSelect
          label={t('filter_gap')}
          value={gap}
          onChange={(v) => setParam('gap', v)}
          testId="select-filter-gap"
          options={[
            { value: 'all', label: t('all') },
            { value: 'gap', label: t('only_gaps') },
            { value: 'matched', label: t('only_matched') },
          ]}
        />
        <FilterSelect label={t('filter_status')} value={status} onChange={(v) => setParam('status', v)} testId="select-filter-status" options={[{ value: 'all', label: t('all') }, ...statuses.map((s) => ({ value: s, label: t(`status_${s}`) }))]} />
        <div className="ml-auto flex items-center gap-3">
          <span className="num text-xs text-muted-foreground" data-testid="text-result-count">
            {t('results', { n: filtered.length, total: rows.length })}
          </span>
          {anyFilter && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7"
              data-testid="button-clear-filters"
              onClick={() => {
                setText('');
                navigate('/requests', { replace: true });
              }}
            >
              <X /> {t('clear_filters')}
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[13px]" data-testid="table-requests">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <SortTh label={t('col_id')} active={sort.key === 'id'} dir={sort.dir} onClick={() => toggleSort('id')} testId="sort-id" />
                <SortTh label={t('col_site')} active={sort.key === 'site'} dir={sort.dir} onClick={() => toggleSort('site')} testId="sort-site" />
                <SortTh label={t('col_area')} active={sort.key === 'area'} dir={sort.dir} onClick={() => toggleSort('area')} testId="sort-area" />
                <SortTh label={t('col_skill')} active={sort.key === 'skill'} dir={sort.dir} onClick={() => toggleSort('skill')} testId="sort-skill" />
                <SortTh label={t('col_slot')} active={sort.key === 'slot'} dir={sort.dir} onClick={() => toggleSort('slot')} testId="sort-slot" />
                <SortTh label={t('col_tech')} active={sort.key === 'tech'} dir={sort.dir} onClick={() => toggleSort('tech')} testId="sort-tech" />
                <th className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('col_reason')}</th>
                <th className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('col_capacity')}</th>
                <SortTh label={t('col_status')} active={sort.key === 'status'} dir={sort.dir} onClick={() => toggleSort('status')} testId="sort-status" />
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="stagger" key={`${area}${skill}${gap}${status}`}>
              {filtered.map((r) => (
                <tr
                  key={r.req.id}
                  onClick={() => setParam('id', r.req.id)}
                  data-testid={`row-request-${r.req.id}`}
                  className={cn('group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-primary-soft/40', openId === r.req.id && 'bg-primary-soft/60', r.gap && 'bg-accent-soft/30')}
                >
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className={cn('h-4 w-[3px] rounded-full', r.gap ? 'bg-accent-strong' : 'bg-transparent')} />
                      <Mono className="font-medium">{r.req.id}</Mono>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-medium">{r.req.site}</td>
                  <td className="px-3 py-2.5">{r.req.area}</td>
                  <td className="px-3 py-2.5">{skillCap(r.req.skill)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{slot(r.req)}</td>
                  <td className="px-3 py-2.5">{r.tech ? r.tech.name : <span className="text-muted-foreground">{t('no_tech')}</span>}</td>
                  <td className={cn('max-w-[220px] px-3 py-2.5 text-xs', r.gap ? 'font-medium text-destructive' : 'text-muted-foreground')}>{reasonText(r)}</td>
                  <td className="px-3 py-2.5">
                    <CapacityBadge row={r} short />
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={r.proposal.status} />
                  </td>
                  <td className="pr-3">
                    <ChevronRight className="size-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <EmptyState
            icon={SearchX}
            title={t('empty_filtered_title')}
            body={t('empty_filtered_body')}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setText('');
                  navigate('/requests', { replace: true });
                }}
              >
                {t('clear_filters')}
              </Button>
            }
          />
        )}
      </div>

      <RequestDrawer requestId={openId} tab={tab} onTab={(v) => setParam('tab', v)} onClose={() => setParam('id', null)} />
    </div>
  );
}
