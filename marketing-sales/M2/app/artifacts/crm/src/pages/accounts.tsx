import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ChevronsUpDown, FilterX, SearchX, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLang } from '@/i18n';
import { useStore, type DealView } from '@/lib/store';
import { fmtDate, fmtMoney, fmtMonth, fmtMoneyCompact } from '@/lib/format';
import { PEOPLE, STAGES, type StageKey } from '@/data/seed';
import { AsOfChip, EmptyState, InactivityBadge, LockedValue, PageHeader, Panel, PersonAvatar, StageBadge } from '@/components/kit';
import { DealDrawer } from '@/components/deal-drawer';
import { cn } from '@/lib/utils';

type SortKey = 'account' | 'deal' | 'amount' | 'stage' | 'close' | 'owner' | 'last' | 'days' | 'next';

const OWNERS = PEOPLE.filter((p) => p.role === 'salesDirector' || p.role === 'serviceDirector');

const sortVal = (v: DealView, k: SortKey): string | number => {
  switch (k) {
    case 'account':
      return v.account.name;
    case 'deal':
      return v.deal.name;
    case 'amount':
      return v.deal.amount;
    case 'stage':
      return STAGES.indexOf(v.deal.stage);
    case 'close':
      return v.deal.closeDate;
    case 'owner':
      return v.owner.name;
    case 'last':
      return v.lastActivity;
    case 'days':
      return v.daysInactive;
    case 'next':
      return v.deal.nextStep;
  }
};

export default function Accounts() {
  const store = useStore();
  const { lang, t } = useLang();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);
  const openDeal = params.get('deal');

  const [q, setQ] = useState('');
  const [owner, setOwner] = useState(params.get('owner') ?? 'all');
  const [stage, setStage] = useState<'all' | StageKey>('all');
  const [month, setMonth] = useState('all');
  const [staleF, setStaleF] = useState<'all' | 'stale' | 'active'>(params.get('stale') === '1' ? 'stale' : 'all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'amount', dir: -1 });

  const months = useMemo(() => Array.from(new Set(store.views.map((v) => v.deal.closeDate.slice(0, 7)))).sort(), [store.views]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return store.views
      .filter((v) => owner === 'all' || v.deal.ownerId === owner)
      .filter((v) => stage === 'all' || v.deal.stage === stage)
      .filter((v) => month === 'all' || v.deal.closeDate.startsWith(month))
      .filter((v) => staleF === 'all' || (staleF === 'stale' ? v.stale : !v.stale))
      .filter((v) => !needle || v.deal.name.toLowerCase().includes(needle) || v.account.name.toLowerCase().includes(needle))
      .sort((a, b) => {
        const x = sortVal(a, sort.key);
        const y = sortVal(b, sort.key);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
      });
  }, [store.views, owner, stage, month, staleF, q, sort]);

  const filtered = owner !== 'all' || stage !== 'all' || month !== 'all' || staleF !== 'all' || q !== '';
  const clear = () => {
    setOwner('all');
    setStage('all');
    setMonth('all');
    setStaleF('all');
    setQ('');
  };

  const total = rows.reduce((a, v) => a + v.deal.amount, 0);

  const cols: { key: SortKey; label: string; align?: 'right'; w?: string }[] = [
    { key: 'account', label: t.table.account, w: 'min-w-[180px]' },
    { key: 'deal', label: t.table.deal, w: 'min-w-[200px]' },
    { key: 'amount', label: t.table.amount, align: 'right' },
    { key: 'stage', label: t.table.stage },
    { key: 'close', label: t.table.closeDate },
    { key: 'owner', label: t.table.owner },
    { key: 'last', label: t.table.lastActivity },
    { key: 'days', label: t.table.daysInactive, align: 'right' },
    { key: 'next', label: t.table.nextStep, w: 'min-w-[200px]' },
  ];

  return (
    <div>
      <PageHeader title={t.accounts.title} subtitle={t.accounts.subtitle} actions={<AsOfChip />} />

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.accounts.searchHint} className="h-8 w-[220px] bg-background pl-8 text-sm" data-testid="input-filter-text" />
          </div>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="h-8 w-[170px] bg-background text-sm" data-testid="select-filter-owner">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.allOwners}</SelectItem>
              {OWNERS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={stage} onValueChange={(v) => setStage(v as 'all' | StageKey)}>
            <SelectTrigger className="h-8 w-[170px] bg-background text-sm" data-testid="select-filter-stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.allStages}</SelectItem>
              {STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t.stages[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="h-8 w-[180px] bg-background text-sm" data-testid="select-filter-month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.allMonths}</SelectItem>
              {months.map((m) => (
                <SelectItem key={m} value={m}>
                  {fmtMonth(m, lang)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={staleF} onValueChange={(v) => setStaleF(v as 'all' | 'stale' | 'active')}>
            <SelectTrigger className="h-8 w-[170px] bg-background text-sm" data-testid="select-filter-stale">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.anyStatus}</SelectItem>
              <SelectItem value="stale">{t.common.staleOnly}</SelectItem>
              <SelectItem value="active">{t.common.activeOnly}</SelectItem>
            </SelectContent>
          </Select>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clear} className="h-8 text-xs" data-testid="button-clear-filters">
              <FilterX className="mr-1.5 h-3.5 w-3.5" /> {t.common.clearFilters}
            </Button>
          )}
          <span className="tabular ml-auto text-xs text-muted-foreground">
            {t.common.deals(rows.length)} · {fmtMoneyCompact(total, lang)}
          </span>
        </div>

        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[1180px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                {cols.map((c) => {
                  const active = sort.key === c.key;
                  return (
                    <th key={c.key} className={cn('px-4 py-2.5 font-medium', c.align === 'right' ? 'text-right' : 'text-left', c.w)}>
                      <button
                        onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? ((s.dir * -1) as 1 | -1) : c.align === 'right' ? -1 : 1 }))}
                        className={cn('inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.06em] transition-colors hover:text-foreground', active ? 'text-foreground' : 'text-muted-foreground')}
                        aria-label={t.accounts.sortBy(c.label)}
                        data-testid={`sort-${c.key}`}
                      >
                        {c.label}
                        {active ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((v, i) => (
                <motion.tr
                  key={v.deal.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  onClick={() => setLocation(`/accounts?deal=${v.deal.id}`)}
                  className={cn('group cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-primary-soft/50', openDeal === v.deal.id && 'bg-primary-soft/60')}
                  data-testid={`row-deal-${v.deal.id}`}
                >
                  <td className="px-4 py-3">
                    <span className="font-semibold text-foreground">{v.account.name}</span>
                    <span className="block text-xs text-muted-foreground">{v.account.site}</span>
                  </td>
                  <td className="px-4 py-3 text-foreground/90 group-hover:text-primary">{v.deal.name}</td>
                  <td className="px-4 py-3 text-right">
                    <LockedValue className="tabular font-semibold">{fmtMoney(v.deal.amount, lang)}</LockedValue>
                  </td>
                  <td className="px-4 py-3">
                    <StageBadge stage={v.deal.stage} />
                  </td>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-foreground/80">{fmtDate(v.deal.closeDate, lang)}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <PersonAvatar name={v.owner.name} size="xs" />
                      {v.owner.name}
                    </span>
                  </td>
                  <td className="tabular whitespace-nowrap px-4 py-3 text-foreground/80">{fmtDate(v.lastActivity, lang)}</td>
                  <td className="px-4 py-3 text-right">
                    <InactivityBadge days={v.daysInactive} stale={v.stale} />
                  </td>
                  <td className="max-w-[260px] px-4 py-3">
                    {v.deal.nextStep ? (
                      <span className="line-clamp-2 text-foreground/85">{v.deal.nextStep}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-strong">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {t.accounts.noNextStep}
                      </span>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t border-border bg-muted/30 text-xs font-semibold">
                  <td className="px-4 py-2.5" colSpan={2}>
                    {t.common.total}
                  </td>
                  <td className="tabular px-4 py-2.5 text-right">{fmtMoney(total, lang)}</td>
                  <td colSpan={6} />
                </tr>
              </tfoot>
            )}
          </table>
          {rows.length === 0 && (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title={t.accounts.emptyTitle}
              body={t.accounts.emptyBody}
              action={
                <Button size="sm" variant="outline" onClick={clear}>
                  {t.common.clearFilters}
                </Button>
              }
            />
          )}
        </div>
      </Panel>

      <DealDrawer dealId={openDeal} onClose={() => setLocation('/accounts')} />
    </div>
  );
}
