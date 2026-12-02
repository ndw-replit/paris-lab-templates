import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, SearchX, Search } from 'lucide-react';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { useStore } from '@/lib/store';
import { commentaryFor, isMonth, rowsFor, totalsFor, type Row } from '@/lib/finance';
import { brand } from '@/config/brand';
import { PageHeader } from '@/components/page-header';
import { MonthSelect } from '@/components/month-select';
import { FlagMark, StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { PersonChip } from '@/components/person-chip';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

type SortKey = 'name' | 'budget' | 'actual' | 'varianceK' | 'variancePct' | 'owner' | 'status';
const STATUS_ORDER = { not_required: 0, approved: 1, submitted: 2, draft: 3, rejected: 4, not_started: 5 } as const;

export default function CostCentres() {
  const { t, f } = useI18n();
  const { state, setMonth } = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [site, setSite] = useState('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'variancePct', dir: 'desc' });

  useEffect(() => {
    const m = new URLSearchParams(search).get('month');
    if (isMonth(m) && m !== state.month) setMonth(m);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const month = state.month;
  const totals = totalsFor(month);

  const rows = useMemo(() => {
    const statusOf = (r: Row): keyof typeof STATUS_ORDER => (r.flagged ? commentaryFor(state.commentaries, r.cc.id, month)?.status ?? 'not_started' : 'not_required');
    const list = rowsFor(month)
      .filter((r) => !flaggedOnly || r.flagged)
      .filter((r) => site === 'all' || r.cc.site === site)
      .filter((r) => {
        const s = q.trim().toLowerCase();
        return !s || [r.cc.name, r.cc.code, r.owner.name, r.cc.site].some((v) => v.toLowerCase().includes(s));
      })
      .map((r) => ({ r, status: statusOf(r) }));
    const val = (x: { r: Row; status: keyof typeof STATUS_ORDER }): number | string => {
      switch (sort.key) {
        case 'name': return x.r.cc.name;
        case 'owner': return x.r.owner.name;
        case 'status': return STATUS_ORDER[x.status];
        default: return x.r[sort.key];
      }
    };
    return list.sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      const cmp = typeof va === 'string' ? va.localeCompare(String(vb)) : va - (vb as number);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [month, q, flaggedOnly, site, sort, state.commentaries]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' || key === 'owner' ? 'asc' : 'desc' }));

  const clear = () => {
    setQ('');
    setFlaggedOnly(false);
    setSite('all');
  };

  const Th = ({ k, label, align = 'left', className }: { k: SortKey; label: TKey; align?: 'left' | 'right'; className?: string }) => (
    <th className={cn('px-3 py-2.5 font-medium', align === 'right' ? 'text-right' : 'text-left', className)}>
      <button onClick={() => toggleSort(k)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', sort.key === k && 'text-foreground')} data-testid={`sort-${k}`}>
        {t(label)}
        {sort.key === k ? sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t('cc.eyebrow')}
        title={t('nav.costCentres')}
        description={t('cc.subtitle', { n: totals.flagged.length, month: f.monthLong(month) })}
        actions={<MonthSelect value={month} onChange={(m) => { setMonth(m); navigate(`/cost-centres?month=${m}`, { replace: true }); }} id="cc" />}
      />

      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
        <div className="relative min-w-[220px] flex-1 md:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cc.searchHint')} className="h-8 pl-8 text-[13px]" data-testid="input-cc-search" />
        </div>
        <Select value={site} onValueChange={setSite}>
          <SelectTrigger className="h-8 w-[160px] text-[13px]" data-testid="select-site"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('cc.allSites')}</SelectItem>
            {brand.sites.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch id="flagged-only" checked={flaggedOnly} onCheckedChange={setFlaggedOnly} data-testid="switch-flagged" />
          <Label htmlFor="flagged-only" className="text-[13px]">{t('cc.flaggedOnly')}</Label>
        </div>
        <div className="ml-auto text-[12px] text-muted-foreground tabular-nums">{t('cc.showing', { n: rows.length, total: rowsFor(month).length })}</div>
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13px]" data-testid="table-cost-centres">
            <thead className="border-b bg-muted/40 text-[11.5px] uppercase tracking-[0.06em] text-muted-foreground">
              <tr>
                <th className="w-8 px-3" />
                <Th k="name" label="cc.colName" />
                <Th k="budget" label="common.budget" align="right" />
                <Th k="actual" label="common.actual" align="right" />
                <Th k="varianceK" label="cc.colVarK" align="right" />
                <Th k="variancePct" label="cc.colVarPct" align="right" />
                <Th k="owner" label="cc.colOwner" className="pl-6" />
                <Th k="status" label="cc.colStatus" />
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, status }, i) => (
                <motion.tr
                  key={r.cc.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.025 }}
                  onClick={() => navigate(`/cost-centres/${r.cc.id}?month=${month}`)}
                  className={cn('group cursor-pointer border-b transition-colors last:border-0 hover:bg-secondary/60', r.flagged && 'bg-[hsl(var(--destructive)/0.035)]')}
                  data-testid={`row-cc-${r.cc.id}`}
                >
                  <td className="px-3 py-2.5"><FlagMark flagged={r.flagged} /></td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-foreground">{r.cc.name}</div>
                    <div className="text-[11px] text-muted-foreground"><span className="font-mono">{r.cc.code}</span> · {r.cc.site}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{f.num(r.budget)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-medium">{f.num(r.actual)}</td>
                  <td className={cn('px-3 py-2.5 text-right tabular-nums', r.varianceK > 0 ? 'text-foreground' : 'text-[hsl(var(--ok))]')}>{f.signedK(r.varianceK)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <VarianceBar pct={r.variancePct} flagged={r.flagged} label={f.pct(r.variancePct)} />
                  </td>
                  <td className="py-2.5 pl-6 pr-3"><PersonChip person={r.owner} /></td>
                  <td className="px-3 py-2.5">
                    {status === 'not_required' ? <span className="text-[12px] text-muted-foreground">{t('status.not_required')}</span> : <StatusBadge status={status} />}
                  </td>
                  <td className="pr-3"><ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" /></td>
                </motion.tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="border-t-2 border-[hsl(var(--primary)/0.15)] bg-muted/30 text-[13px] font-semibold">
                <tr>
                  <td />
                  <td className="px-3 py-2.5">{t('cc.total', { n: rowsFor(month).length })}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.num(totals.budget)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.num(totals.actual)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.signedK(totals.variance)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{f.pct(totals.pct)}</td>
                  <td colSpan={3} className="px-3 py-2.5 pl-6 text-[11.5px] font-normal text-muted-foreground">{t('cc.unit')}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {rows.length === 0 && (
          <div className="p-4">
            <EmptyState icon={SearchX} title={t('cc.noMatchTitle')} description={t('cc.noMatchDesc')} action={<Button size="sm" variant="outline" onClick={clear} data-testid="button-clear-filters">{t('common.clearFilters')}</Button>} />
          </div>
        )}
      </div>
    </div>
  );
}

function VarianceBar({ pct, flagged, label }: { pct: number; flagged: boolean; label: string }) {
  const width = Math.min(Math.abs(pct) / 15, 1) * 44;
  return (
    <div className="inline-flex items-center justify-end gap-2">
      <div className="relative h-1.5 w-[90px] rounded-full bg-muted">
        <div className="absolute left-1/2 top-[-2px] h-[10px] w-px bg-muted-foreground/40" />
        <div className={cn('absolute top-0 h-1.5 rounded-full', pct >= 0 ? 'left-1/2' : 'right-1/2', flagged ? 'bg-[hsl(var(--destructive))]' : pct > 0 ? 'bg-primary/60' : 'bg-[hsl(var(--ok))]')} style={{ width }} />
      </div>
      <span className={cn('w-[52px] text-right tabular-nums font-medium', flagged ? 'text-[hsl(var(--destructive))]' : 'text-foreground')}>{label}</span>
    </div>
  );
}
