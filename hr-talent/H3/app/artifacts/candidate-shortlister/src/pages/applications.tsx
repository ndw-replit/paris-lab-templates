import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ArrowDown, ArrowUp, ChevronsUpDown, FilterX, SearchX, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { BoolValue, MustHaveBadge, RecBadge, StatusBadge } from '@/components/badges';
import { LOCATIONS } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { evaluate, inStage } from '@/lib/criteria';
import type { Stage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

type SortKey = 'id' | 'candidate' | 'years' | 'fgas' | 'licence' | 'br' | 'location' | 'musthave' | 'status' | 'rec';
type Filters = {
  q: string;
  stage: string;
  fgas: string;
  licence: string;
  br: string;
  years: string;
  location: string;
  status: string;
  rec: string;
  musthave: string;
};
const EMPTY: Filters = { q: '', stage: 'all', fgas: 'all', licence: 'all', br: 'all', years: 'all', location: 'all', status: 'all', rec: 'all', musthave: 'all' };

function fromSearch(search: string): Filters {
  const p = new URLSearchParams(search);
  const f = { ...EMPTY };
  (Object.keys(EMPTY) as (keyof Filters)[]).forEach((k) => {
    const v = p.get(k);
    if (v) f[k] = v;
  });
  return f;
}

function FilterSelect({ value, onChange, label, options, testId }: { value: string; onChange: (v: string) => void; label: string; options: { value: string; label: string }[]; testId: string }) {
  const active = value !== 'all';
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-[118px] gap-1.5 bg-card text-[12px]', active && 'border-primary/50 bg-primary/[0.04] text-primary')} data-testid={testId}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="text-[12.5px]">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const STATUS_ORDER = { draft: 0, submitted: 1, approved: 2, rejected: 3 };
const REC_ORDER = { include: 0, hold: 1, exclude: 2 };

export default function Applications() {
  const { t } = useI18n();
  const search = useSearch();
  const [, navigate] = useLocation();
  const { applications, ws, openApp, drawer } = useStore();
  const [f, setF] = useState<Filters>(() => fromSearch(search));
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'id', dir: 1 });

  useEffect(() => {
    setF(fromSearch(search));
  }, [search]);

  const set = (k: keyof Filters) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const activeCount = (Object.keys(EMPTY) as (keyof Filters)[]).filter((k) => f[k] !== EMPTY[k]).length;
  const clear = () => {
    setF(EMPTY);
    if (search) navigate('/applications');
  };

  const all = t('filter.all');
  const yn = [
    { value: 'all', label: all },
    { value: 'yes', label: t('val.yes') },
    { value: 'no', label: t('val.no') },
  ];

  const rows = useMemo(() => {
    const list = applications
      .map((a) => ({ a, ev: evaluate(a), d: ws.decisions[a.id] }))
      .filter(({ a, ev, d }) => {
        const q = f.q.trim().toLowerCase();
        if (q && !`${a.id} ${a.candidate} ${a.location}`.toLowerCase().includes(q)) return false;
        if (f.stage !== 'all' && !inStage(a, f.stage as Stage)) return false;
        if (f.fgas !== 'all' && a.fGasCat1 !== (f.fgas === 'yes')) return false;
        if (f.licence !== 'all' && a.licenceB !== (f.licence === 'yes')) return false;
        if (f.br !== 'all' && a.brClearance !== (f.br === 'yes')) return false;
        if (f.years === 'ge3' && a.yearsHvac < 3) return false;
        if (f.years === 'lt3' && a.yearsHvac >= 3) return false;
        if (f.location !== 'all' && a.location !== f.location) return false;
        if (f.status !== 'all' && d.status !== f.status) return false;
        if (f.rec !== 'all' && d.recommendation !== f.rec) return false;
        if (f.musthave === 'met' && !ev.mustHavesMet) return false;
        if (f.musthave === 'missed' && ev.mustHavesMet) return false;
        return true;
      });
    const val = (r: (typeof list)[number]): string | number => {
      switch (sort.key) {
        case 'id': return r.a.id;
        case 'candidate': return r.a.candidate;
        case 'years': return r.a.yearsHvac;
        case 'fgas': return Number(r.a.fGasCat1);
        case 'licence': return Number(r.a.licenceB);
        case 'br': return Number(r.a.brClearance);
        case 'location': return r.a.location;
        case 'musthave': return r.ev.missedMustHaves.length;
        case 'status': return STATUS_ORDER[r.d.status];
        case 'rec': return REC_ORDER[r.d.recommendation];
      }
    };
    return list.sort((x, y) => {
      const a = val(x);
      const b = val(y);
      const c = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));
      return (c || x.a.id.localeCompare(y.a.id)) * sort.dir;
    });
  }, [applications, ws.decisions, f, sort]);

  const Th = ({ k, label, className = '' }: { k: SortKey; label: string; className?: string }) => {
    const active = sort.key === k;
    return (
      <th className={cn('sticky top-0 z-[1] whitespace-nowrap bg-muted/95 px-2 py-2 text-left font-medium backdrop-blur', className)}>
        <button
          onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? ((s.dir * -1) as 1 | -1) : 1 }))}
          className={cn('inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground', active && 'text-foreground')}
          data-testid={`sort-${k}`}
        >
          {label}
          {active ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
        </button>
      </th>
    );
  };

  return (
    <div>
      <PageHeader eyebrow={t('apps.eyebrow')} title={t('apps.title')} description={t('apps.description')} />

      <div className="mb-3 flex flex-wrap items-center gap-2 rise-in">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={f.q} onChange={(e) => set('q')(e.target.value)} placeholder={t('apps.searchPlaceholder')} className="h-8 w-[220px] bg-card pl-8 text-[12.5px]" data-testid="input-filter-search" />
        </div>
        <FilterSelect testId="filter-stage" label={t('filter.stage')} value={f.stage} onChange={set('stage')} options={[{ value: 'all', label: all }, { value: 'received', label: t('funnel.received') }, { value: 'must_have', label: t('funnel.mustHave') }, { value: 'br', label: t('funnel.br') }]} />
        <FilterSelect testId="filter-musthave" label={t('filter.mustHave')} value={f.musthave} onChange={set('musthave')} options={[{ value: 'all', label: all }, { value: 'met', label: t('mh.met') }, { value: 'missed', label: t('filter.missedAny') }]} />
        <FilterSelect testId="filter-years" label={t('filter.years')} value={f.years} onChange={set('years')} options={[{ value: 'all', label: all }, { value: 'ge3', label: t('filter.ge3') }, { value: 'lt3', label: t('filter.lt3') }]} />
        <FilterSelect testId="filter-fgas" label={t('col.fgas')} value={f.fgas} onChange={set('fgas')} options={yn} />
        <FilterSelect testId="filter-licence" label={t('col.licence')} value={f.licence} onChange={set('licence')} options={yn} />
        <FilterSelect testId="filter-br" label={t('col.br')} value={f.br} onChange={set('br')} options={yn} />
        <FilterSelect testId="filter-location" label={t('col.location')} value={f.location} onChange={set('location')} options={[{ value: 'all', label: all }, ...LOCATIONS.map((l) => ({ value: l, label: l }))]} />
        <FilterSelect testId="filter-status" label={t('col.status')} value={f.status} onChange={set('status')} options={[{ value: 'all', label: all }, ...(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => ({ value: s, label: t(`status.${s}`) }))]} />
        <FilterSelect testId="filter-rec" label={t('col.rec')} value={f.rec} onChange={set('rec')} options={[{ value: 'all', label: all }, ...(['include', 'hold', 'exclude'] as const).map((s) => ({ value: s, label: t(`rec.${s}`) }))]} />
        {activeCount > 0 && (
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-[12px]" onClick={clear} data-testid="button-clear-filters">
            <FilterX className="h-3.5 w-3.5" />
            {t('filter.clear', { n: activeCount })}
          </Button>
        )}
        <span className="ml-auto text-[12px] text-muted-foreground tabular" data-testid="text-result-count">
          {t('apps.count', { n: rows.length, total: applications.length })}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="max-h-[calc(100dvh-235px)] overflow-auto">
          <table className="w-full text-[12.5px]">
            <thead className="text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <Th k="id" label={t('col.id')} />
                <Th k="candidate" label={t('col.candidate')} />
                <Th k="years" label={t('col.years')} className="text-right" />
                <Th k="fgas" label={t('col.fgas')} />
                <Th k="licence" label={t('col.licence')} />
                <Th k="br" label={t('col.br')} />
                <th className="sticky top-0 z-[1] whitespace-nowrap bg-muted/95 px-2 py-2 text-left font-medium normal-case backdrop-blur">{t('crit.english')}</th>
                {/* Location is context only; it drops out on narrow laptops and stays in the drawer, board and filters. */}
                <Th k="location" label={t('col.location')} className="hidden min-[1360px]:table-cell" />
                <Th k="musthave" label={t('col.mustHave')} />
                <Th k="rec" label={t('col.rec')} />
                <Th k="status" label={t('col.status')} />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ a, ev, d }) => (
                <tr
                  key={a.id}
                  onClick={() => openApp(a.id)}
                  className={cn(
                    'group cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-accent-soft/40',
                    drawer.appId === a.id && 'bg-accent-soft/60',
                  )}
                  data-testid={`row-application-${a.id}`}
                >
                  <td className="whitespace-nowrap px-2 py-[7px] font-mono text-[11.5px] text-muted-foreground group-hover:text-primary">{a.id}</td>
                  <td className="whitespace-nowrap px-2 py-[7px] font-medium">{a.candidate}</td>
                  <td className={cn('px-3 py-[7px] text-right tabular', a.yearsHvac < 3 && 'text-muted-foreground')}>{a.yearsHvac}</td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><BoolValue value={a.fGasCat1} /></td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><BoolValue value={a.licenceB} /></td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><BoolValue value={a.brClearance} /></td>
                  <td className="whitespace-nowrap px-2 py-[7px] text-xs italic text-muted-foreground" data-testid={`text-english-${a.id}`}>{a.english ?? t('val.notProvided')}</td>
                  <td className="hidden whitespace-nowrap px-2 py-[7px] text-muted-foreground min-[1360px]:table-cell">{a.location}</td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><MustHaveBadge met={ev.mustHavesMet} missed={ev.missedMustHaves.length} /></td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><RecBadge rec={d.recommendation} /></td>
                  <td className="whitespace-nowrap px-2 py-[7px]"><StatusBadge status={d.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState
              icon={SearchX}
              title={t('apps.emptyTitle')}
              body={t('apps.emptyBody')}
              action={
                <Button size="sm" variant="outline" onClick={clear} data-testid="button-empty-clear">
                  {t('filter.clearAll')}
                </Button>
              }
              className="py-16"
            />
          )}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{t('apps.footnote')}</p>
    </div>
  );
}
