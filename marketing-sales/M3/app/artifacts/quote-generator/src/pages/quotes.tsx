import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { FilePlus2, FileSearch, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AuthorityBadge, EmptyState, GuardedButton, PageHeader, PersonChip, SortIcon, StatusBadge } from '@/components/kit';
import { QuoteDrawer, type DrawerTab } from '@/components/quote-drawer';
import { customers, personById } from '@/data/seed';
import type { Band, VersionStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { inRange, toRows, type QuoteRow } from '@/lib/derive';
import { canCreate } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

type SortKey = 'number' | 'customer' | 'version' | 'list' | 'discount' | 'net' | 'term' | 'authority' | 'owner' | 'status' | 'updated';
const authOrder = { rep: 0, director: 1, cfo: 2 };
const statusOrder = { draft: 0, submitted: 1, approved: 2, rejected: 3 };

const sorters: Record<SortKey, (r: QuoteRow) => string | number> = {
  number: (r) => r.quote.id,
  customer: (r) => r.customer?.name ?? '',
  version: (r) => r.v.version,
  list: (r) => r.totals.annualList,
  discount: (r) => r.v.discountPercent,
  net: (r) => r.totals.annualNet,
  term: (r) => r.v.termYears,
  authority: (r) => authOrder[r.authority],
  owner: (r) => personById(r.quote.ownerId).name,
  status: (r) => statusOrder[r.v.status],
  updated: (r) => r.updatedAt,
};

export default function QuotesPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const [text, setText] = useState('');
  const [customer, setCustomer] = useState(params.get('customer') ?? 'all');
  const [band, setBand] = useState<Band | 'all'>((params.get('band') as Band) ?? 'all');
  const [status, setStatus] = useState<VersionStatus | 'all'>((params.get('status') as VersionStatus) ?? 'all');
  const [dates, setDates] = useState<{ from: string; to: string } | null>(params.get('from') && params.get('to') ? { from: params.get('from')!, to: params.get('to')! } : null);
  const initialSort = (params.get('sort') as SortKey) ?? 'updated';
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: initialSort, dir: initialSort === 'customer' || initialSort === 'number' ? 'asc' : 'desc' });

  // When arriving with new filter params (global search, overview), apply them.
  useEffect(() => {
    if (params.has('customer')) setCustomer(params.get('customer')!);
    if (params.has('band')) setBand(params.get('band') as Band);
    if (params.has('status')) setStatus(params.get('status') as VersionStatus);
    if (params.has('from') && params.has('to')) setDates({ from: params.get('from')!, to: params.get('to')! });
    if (params.has('sort')) {
      const k = params.get('sort') as SortKey;
      setSort({ key: k, dir: 'desc' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const openId = params.get('open');
  const tab = (params.get('tab') as DrawerTab) ?? 'request';
  const setDrawer = (id: string | null, tb: DrawerTab = 'request') => {
    const p = new URLSearchParams(search);
    if (id) {
      p.set('open', id);
      p.set('tab', tb);
    } else {
      p.delete('open');
      p.delete('tab');
    }
    const s = p.toString();
    navigate(`/quotes${s ? `?${s}` : ''}`, { replace: true });
  };

  const rows = useMemo(() => {
    const q = text.trim().toLowerCase();
    const filtered = toRows(ws.state.quotes).filter(
      (r) =>
        (!q || r.quote.id.toLowerCase().includes(q) || (r.customer?.name ?? '').toLowerCase().includes(q)) &&
        (customer === 'all' || r.quote.customerId === customer) &&
        (band === 'all' || r.band === band) &&
        (status === 'all' || r.v.status === status) &&
        inRange(r.quote.createdAt, dates),
    );
    const fn = sorters[sort.key];
    return filtered.sort((a, b) => {
      const x = fn(a);
      const y = fn(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sort.dir === 'asc' ? c : -c;
    });
  }, [ws.state.quotes, text, customer, band, status, dates, sort]);

  const anyFilter = text || customer !== 'all' || band !== 'all' || status !== 'all' || dates;
  const clearAll = () => {
    setText('');
    setCustomer('all');
    setBand('all');
    setStatus('all');
    setDates(null);
    navigate('/quotes', { replace: true });
  };

  const totalList = rows.reduce((s, r) => s + r.totals.annualList, 0);
  const totalNet = rows.reduce((s, r) => s + r.totals.annualNet, 0);

  const Th = ({ k, label, right }: { k: SortKey; label: TKey; right?: boolean }) => (
    <th className={cn('whitespace-nowrap px-3 py-2 font-semibold', right ? 'text-right' : 'text-left')}>
      <button className="group inline-flex items-center hover:text-primary" onClick={() => setSort((s) => ({ key: k, dir: s.key === k && s.dir === 'desc' ? 'asc' : 'desc' }))} data-testid={`sort-${k}`}>
        {t(label)}
        <SortIcon dir={sort.key === k ? sort.dir : null} />
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        title={t('quotes.title')}
        subtitle={t('quotes.subtitle')}
        actions={
          <GuardedButton check={canCreate(ws.me)} onClick={() => navigate('/builder')} data-testid="button-new-quote">
            <FilePlus2 className="mr-1.5 h-4 w-4" />
            {t('overview.newQuote')}
          </GuardedButton>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative w-[240px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('quotes.filterText')} className="h-9 bg-card pl-8 text-[12.5px]" data-testid="input-filter-text" />
        </div>
        <Select value={customer} onValueChange={setCustomer}>
          <SelectTrigger className="h-9 w-[200px] bg-card text-[12.5px]" data-testid="select-filter-customer"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('overview.allCustomers')}</SelectItem>
            {customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={band} onValueChange={(v) => setBand(v as Band | 'all')}>
          <SelectTrigger className="h-9 w-[160px] bg-card text-[12.5px]" data-testid="select-filter-band"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('band.all')}</SelectItem>
            {(['low', 'mid', 'high'] as const).map((b) => <SelectItem key={b} value={b}>{t(`band.${b}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => setStatus(v as VersionStatus | 'all')}>
          <SelectTrigger className="h-9 w-[150px] bg-card text-[12.5px]" data-testid="select-filter-status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('quotes.allStatuses')}</SelectItem>
            {(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        {dates && (
          <span className="inline-flex h-7 items-center gap-1 rounded-full border border-primary/20 bg-secondary px-2.5 text-[11.5px] font-medium text-primary">
            {t('quotes.dateChip', { from: fmt.date(dates.from), to: fmt.date(dates.to) })}
            <button onClick={() => setDates(null)} aria-label={t('common.clear')} data-testid="button-clear-dates"><X className="h-3 w-3" /></button>
          </span>
        )}
        {anyFilter && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="text-[12px] text-muted-foreground" data-testid="button-clear-filters">
            {t('quotes.clearFilters')}
          </Button>
        )}
        <span className="tnum ml-auto text-[12px] text-muted-foreground" data-testid="text-quote-count">
          {t('quotes.count', { n: rows.length })} · {fmt.money(totalList)} → <span className="font-semibold text-primary">{fmt.money(totalNet)}</span>
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-[12.5px]">
            <thead className="border-b bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <Th k="number" label="quotes.col.number" />
                <Th k="customer" label="quotes.col.customer" />
                <Th k="version" label="quotes.col.version" />
                <Th k="list" label="quotes.col.list" right />
                <Th k="discount" label="quotes.col.discount" right />
                <Th k="net" label="quotes.col.net" right />
                <Th k="term" label="quotes.col.term" />
                <Th k="authority" label="quotes.col.authority" />
                <Th k="owner" label="quotes.col.owner" />
                <Th k="status" label="quotes.col.status" />
                <Th k="updated" label="quotes.col.updated" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <motion.tr
                  key={r.quote.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.025, 0.3) }}
                  onClick={() => setDrawer(r.quote.id, 'request')}
                  className={cn('cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-[hsl(var(--accent-soft))]/60', openId === r.quote.id && 'bg-[hsl(var(--accent-soft))]')}
                  data-testid={`row-quote-${r.quote.id}`}
                >
                  <td className="tnum whitespace-nowrap px-3 py-2.5 font-semibold text-primary">{r.quote.id}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{r.customer?.name}</div>
                    <div className="text-[11px] text-muted-foreground">{r.customer?.site}</div>
                  </td>
                  <td className="tnum px-3 py-2.5 text-muted-foreground">v{r.v.version}</td>
                  <td className="tnum px-3 py-2.5 text-right">{fmt.money(r.totals.annualList)}</td>
                  <td className="tnum px-3 py-2.5 text-right font-medium">{fmt.percent(r.v.discountPercent)}</td>
                  <td className="tnum px-3 py-2.5 text-right font-semibold text-primary">{fmt.money(r.totals.annualNet)}</td>
                  <td className="tnum whitespace-nowrap px-3 py-2.5">{fmt.years(r.v.termYears)}</td>
                  <td className="px-3 py-2.5"><AuthorityBadge authority={r.authority} /></td>
                  <td className="px-3 py-2.5"><PersonChip id={r.quote.ownerId} /></td>
                  <td className="px-3 py-2.5"><StatusBadge status={r.v.status} /></td>
                  <td className="tnum whitespace-nowrap px-3 py-2.5 text-muted-foreground">{fmt.date(r.updatedAt)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <EmptyState
            icon={<FileSearch className="h-5 w-5" />}
            title={t('quotes.emptyTitle')}
            body={t('quotes.emptyBody')}
            action={<Button variant="outline" size="sm" onClick={clearAll}>{t('quotes.clearFilters')}</Button>}
          />
        )}
      </div>

      <QuoteDrawer quoteId={openId} tab={tab} onTab={(tb) => setDrawer(openId, tb)} onClose={() => setDrawer(null)} />
    </div>
  );
}
