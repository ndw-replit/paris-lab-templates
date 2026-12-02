import { useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowDown, ArrowUp, ArrowUpDown, ShieldCheck } from 'lucide-react';
import { EmptyState, PageHeader, Pill, ScenarioSelect } from '@/components/shared';
import { WeekDrawer } from '@/components/week-drawer';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatEurK, formatEurM, formatShortDate, formatSignedEurK } from '@/domain/format';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { selectScenario, useAnalysis, useScenario, useScenarios, useWorkspace } from '@/state/workspace';
import type { WeekResult } from '@/domain/types';

type SortKey = 'week' | 'opening' | 'receipts' | 'payments' | 'closing' | 'headroom';

export default function Movements() {
  const { t, lang, cause, scenarioDesc } = useT();
  const search = useSearch();
  const ws = useWorkspace();
  const scenarios = useScenarios();
  const scenario = useScenario(ws.selectedScenarioId) ?? scenarios[0];
  const analysis = useAnalysis(scenario.drivers)!;
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [breachOnly, setBreachOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'week', dir: 1 });
  const [openWeek, setOpenWeek] = useState<number | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const w = Number(p.get('week'));
    if (w >= 1 && w <= 13) {
      setWeekFilter(String(w));
      setOpenWeek(w);
    }
  }, [search]);

  const rows = useMemo(() => {
    let r = analysis.weeks;
    if (weekFilter !== 'all') r = r.filter((w) => w.week === Number(weekFilter));
    if (breachOnly) r = r.filter((w) => w.belowFloor);
    return [...r].sort((a, b) => (a[sort.key] - b[sort.key]) * sort.dir);
  }, [analysis, weekFilter, breachOnly, sort]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const Th = ({ k, label, right = true }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={cn('px-3 py-2 font-semibold', right ? 'text-right' : 'text-left')}>
      <button onClick={() => toggleSort(k)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-primary', sort.key === k && 'text-primary')} data-testid={`sort-${k}`}>
        {label}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );
  const drawerWeek: WeekResult | null = openWeek ? analysis.weeks[openWeek - 1] : null;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader title={t('movements.title')} subtitle={t('movements.subtitle')}>
        <ScenarioSelect scenarios={scenarios} value={scenario.id} onChange={selectScenario} />
      </PageHeader>
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-card-border bg-card px-3 py-2">
        <span className="label-caps">{t('movements.filterWeek')}</span>
        <Select value={weekFilter} onValueChange={setWeekFilter}>
          <SelectTrigger className="h-8 w-[160px] text-[12.5px]" data-testid="select-week-filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">{t('movements.allWeeks')}</SelectItem>
            {analysis.weeks.map((w) => <SelectItem key={w.week} value={String(w.week)} className="text-[12.5px]">{t('common.weekN', { week: w.week })}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-[12.5px]">
          <Switch checked={breachOnly} onCheckedChange={setBreachOnly} data-testid="switch-breach-only" />
          {t('movements.breachOnly')}
        </label>
        <span className="ml-auto truncate text-[11.5px] text-muted-foreground">{scenarioDesc(scenario)}</span>
        <Pill tone="navy">{t('movements.rows', { count: rows.length })}</Pill>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        {rows.length === 0 ? (
          <EmptyState icon={ShieldCheck} title={t('movements.empty')} body={t('movements.emptyBody')} action={<Button size="sm" variant="outline" onClick={() => { setWeekFilter('all'); setBreachOnly(false); }} data-testid="button-clear-filters">{t('movements.clearFilters')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]" data-testid="table-movements">
              <thead className="border-b border-border bg-secondary/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <Th k="week" label={t('common.week')} right={false} />
                  <Th k="opening" label={t('week.opening')} />
                  <Th k="receipts" label={t('week.receipts')} />
                  <Th k="payments" label={t('week.payments')} />
                  <Th k="closing" label={t('week.closing')} />
                  <Th k="headroom" label={t('week.headroom')} />
                  <th className="px-3 py-2 text-left font-semibold">{t('week.cause')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w, i) => (
                  <tr key={w.week} onClick={() => setOpenWeek(w.week)} style={{ animationDelay: `${i * 25}ms` }}
                    className={cn('rise cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-accent/10', w.belowFloor && 'bg-destructive/[0.04]', openWeek === w.week && 'bg-accent/15')}
                    data-testid={`row-week-${w.week}`}>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className={cn('mr-2 inline-block h-2 w-2 rounded-full', w.belowFloor ? 'bg-destructive' : 'bg-[hsl(var(--positive))]/60')} />
                      <span className="font-semibold text-primary">{t('common.wk', { week: w.week })}</span>
                      <span className="ml-2 text-[11px] text-muted-foreground">{formatShortDate(w.weekStart, lang)}</span>
                    </td>
                    <td className="num px-3 py-2 text-right">{formatEurM(w.opening, lang)}</td>
                    <td className="num px-3 py-2 text-right text-[hsl(var(--positive))]">+{formatEurK(w.receipts, lang)}</td>
                    <td className="num px-3 py-2 text-right">−{formatEurK(w.payments, lang)}</td>
                    <td className={cn('num px-3 py-2 text-right font-semibold', w.belowFloor ? 'text-destructive' : 'text-primary')}>{formatEurM(w.closing, lang)}</td>
                    <td className={cn('num px-3 py-2 text-right font-medium', w.headroom < 0 ? 'text-destructive' : 'text-muted-foreground')}>{formatSignedEurK(w.headroom, lang)}</td>
                    <td className="max-w-[420px] px-3 py-2">
                      <div className="truncate text-[12px] text-foreground/80" title={w.causes.map(cause).join(' · ')}>{cause(w.causes[0])}{w.causes.length > 1 && <span className="ml-1.5 text-muted-foreground">+{w.causes.length - 1}</span>}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <WeekDrawer week={drawerWeek} scenario={scenario} onClose={() => setOpenWeek(null)} />
    </div>
  );
}
