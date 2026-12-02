import { useMemo } from 'react';
import { useLocation, useSearch } from 'wouter';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, PersonChip, SelectNative, EmptyState } from '@/components/common';
import { ReviewDateControl, StaleNotice } from '@/components/review-date';
import { SupplierDrawer } from '@/components/supplier-drawer';
import { RULES, type Rule } from '@/lib/types';
import { diffDays } from '@/lib/dates';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X, CircleCheck, CircleX, SearchX } from 'lucide-react';

type SortKey = 'id' | 'name' | 'insuranceExpiry' | 'safety' | 'dpa' | 'gaps' | 'owner';

export default function Suppliers() {
  const { t, tk, fmtDate } = useI18n();
  const store = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const rule = (params.get('rule') ?? 'all') as Rule | 'all';
  const status = params.get('status') ?? 'all';
  const horizon = params.get('horizon') ?? 'all';
  const q = params.get('q') ?? '';
  const sort = (params.get('sort') ?? 'id') as SortKey;
  const dir = params.get('dir') === 'desc' ? -1 : 1;
  const supplierParam = params.get('supplier');
  const tab = params.get('tab') ?? 'rules';

  const setParam = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === 'all') p.delete(k);
      else p.set(k, v);
    }
    const s = p.toString();
    navigate('/suppliers' + (s ? '?' + s : ''), { replace: true });
  };

  const reviewDate = store.state.selectedReviewDate;
  const rows = useMemo(() => {
    const { bySupplier } = store.summary;
    let list = store.state.suppliers.map((s) => {
      const res = bySupplier[s.id];
      const fails = res.filter((r) => !r.pass);
      return { s, res, fails, gapCount: fails.length, horizonDays: diffDays(reviewDate, s.insuranceExpiry) };
    });
    const qq = q.trim().toLowerCase();
    if (qq) list = list.filter((r) => r.s.id.toLowerCase().includes(qq) || r.s.name.toLowerCase().includes(qq) || r.s.site.toLowerCase().includes(qq));
    if (rule !== 'all') list = list.filter((r) => r.fails.some((f) => f.rule === rule));
    if (status === 'gap') list = list.filter((r) => r.gapCount > 0);
    if (status === 'compliant') list = list.filter((r) => r.gapCount === 0);
    if (horizon !== 'all') {
      list = list.filter((r) => {
        const d = r.horizonDays;
        if (horizon === 'expired') return d < 0;
        if (horizon === '30') return d >= 0 && d <= 30;
        if (horizon === '90') return d >= 0 && d <= 90;
        if (horizon === '180') return d >= 0 && d <= 180;
        return d > 180;
      });
    }
    const val = (r: (typeof list)[number]): string | number => {
      switch (sort) {
        case 'name': return r.s.name;
        case 'insuranceExpiry': return r.s.insuranceExpiry;
        case 'safety': return r.s.safetyCertificate ? 1 : 0;
        case 'dpa': return r.s.dpaSigned ? 1 : 0;
        case 'gaps': return r.gapCount;
        case 'owner': return r.s.ownerId;
        default: return r.s.id;
      }
    };
    return [...list].sort((a, b) => {
      const x = val(a), y = val(b);
      return (x < y ? -1 : x > y ? 1 : a.s.id.localeCompare(b.s.id)) * dir;
    });
  }, [store, q, rule, status, horizon, sort, dir, reviewDate]);

  const hasFilter = rule !== 'all' || status !== 'all' || horizon !== 'all' || !!q;
  const Th = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cn('px-3 py-2.5 font-medium', className)}>
      <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setParam({ sort: k, dir: sort === k && dir === 1 ? 'desc' : 'asc' })} data-testid={'sort-' + k}>
        {children}
        {sort === k ? dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );
  const YesNo = ({ v, yes, no }: { v: boolean; yes: string; no: string }) => (
    <span className={cn('inline-flex items-center gap-1 text-xs', v ? 'text-foreground/80' : 'font-medium text-bad')}>
      {v ? <CircleCheck className="size-3.5 text-ok" /> : <CircleX className="size-3.5" />}{v ? yes : no}
    </span>
  );

  return (
    <div>
      <PageHeader title={t('suppliers.title')} subtitle={t('suppliers.subtitle', { n: store.state.suppliers.length })} actions={<ReviewDateControl />} />
      <StaleNotice />
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card p-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setParam({ q: e.target.value })} placeholder={t('suppliers.searchHint')} className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-2 text-sm outline-none focus:border-primary/40" data-testid="input-supplier-search" />
        </div>
        <SelectNative value={rule} onChange={(e) => setParam({ rule: e.target.value })} data-testid="select-filter-rule">
          <option value="all">{t('filter.allRules')}</option>
          {RULES.map((r) => <option key={r} value={r}>{t('filter.failing', { rule: tk('rule.' + r) })}</option>)}
        </SelectNative>
        <SelectNative value={status} onChange={(e) => setParam({ status: e.target.value })} data-testid="select-filter-status">
          <option value="all">{t('filter.allStatuses')}</option>
          <option value="gap">{t('filter.withGaps')}</option>
          <option value="compliant">{t('filter.compliant')}</option>
        </SelectNative>
        <SelectNative value={horizon} onChange={(e) => setParam({ horizon: e.target.value })} data-testid="select-filter-horizon">
          <option value="all">{t('filter.anyExpiry')}</option>
          <option value="expired">{t('filter.expired')}</option>
          <option value="30">{t('filter.within', { n: 30 })}</option>
          <option value="90">{t('filter.within', { n: 90 })}</option>
          <option value="180">{t('filter.within', { n: 180 })}</option>
          <option value="later">{t('filter.later')}</option>
        </SelectNative>
        {hasFilter && <Button variant="ghost" size="sm" onClick={() => setParam({ rule: null, status: null, horizon: null, q: null })} data-testid="button-clear-filters"><X className="size-3.5" />{t('common.clearFilters')}</Button>}
        <span className="ml-auto pr-2 text-xs text-muted-foreground tabular" data-testid="text-row-count">{t('suppliers.showing', { n: rows.length, total: store.state.suppliers.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <Th k="id">{t('field.supplierId')}</Th>
                <Th k="name">{t('field.supplier')}</Th>
                <Th k="insuranceExpiry">{t('field.insuranceExpiry')}</Th>
                <Th k="safety">{t('field.safetyCertificate')}</Th>
                <Th k="dpa">{t('field.dpaSigned')}</Th>
                <Th k="gaps" className="text-right">{t('field.gaps')}</Th>
                <Th k="owner">{t('field.owner')}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.s.id}
                  onClick={() => setParam({ supplier: r.s.id, tab: null })}
                  className={cn('row-hover cursor-pointer border-b border-border/60 last:border-0 rise', supplierParam === r.s.id && 'bg-accent/60')}
                  style={{ animationDelay: Math.min(i, 20) * 18 + 'ms' }}
                  data-testid={'row-supplier-' + r.s.id}
                >
                  <td className="px-3 py-2"><span className="id-mono text-muted-foreground">{r.s.id}</span></td>
                  <td className="px-3 py-2"><div className="font-medium">{r.s.name}</div><div className="text-[11px] text-muted-foreground">{tk('category.' + r.s.category)} · {r.s.site}</div></td>
                  <td className="px-3 py-2">
                    <div className={cn('tabular text-xs', r.res[0].pass ? '' : 'font-medium text-bad')}>{fmtDate(r.s.insuranceExpiry)}</div>
                    {!r.res[0].pass && <div className="text-[11px] text-bad">{t('issue.expired')}</div>}
                  </td>
                  <td className="px-3 py-2"><YesNo v={r.s.safetyCertificate} yes={t('common.onFile')} no={t('issue.missing')} /></td>
                  <td className="px-3 py-2"><YesNo v={r.s.dpaSigned} yes={t('common.signed')} no={t('common.notSigned')} /></td>
                  <td className="px-3 py-2 text-right">
                    {r.gapCount > 0 ? <span className="inline-flex min-w-6 justify-center rounded bg-bad/10 px-1.5 py-0.5 text-xs font-semibold text-bad tabular">{r.gapCount}</span> : <span className="text-xs text-muted-foreground">0</span>}
                  </td>
                  <td className="px-3 py-2"><PersonChip id={r.s.ownerId} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <EmptyState icon={<SearchX />} title={t('suppliers.emptyTitle')} body={t('suppliers.emptyBody')} action={<Button size="sm" variant="outline" onClick={() => setParam({ rule: null, status: null, horizon: null, q: null })} data-testid="button-empty-clear">{t('common.clearFilters')}</Button>} />
        )}
      </div>

      <SupplierDrawer supplierId={supplierParam} tab={tab} onTab={(v) => setParam({ tab: v })} onClose={() => setParam({ supplier: null, tab: null })} />
    </div>
  );
}
