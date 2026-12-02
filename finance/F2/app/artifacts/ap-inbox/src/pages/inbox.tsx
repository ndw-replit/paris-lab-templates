import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, Inbox as InboxIcon, Search, X, CalendarX2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader, Panel } from '@/components/page-header';
import { PeriodSelect } from '@/components/period-select';
import { EmptyState } from '@/components/empty-state';
import { ReasonBadge, ReviewStatusBadge } from '@/components/status-badge';
import { InvoiceDrawer } from '@/components/invoice/invoice-drawer';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useQueryParams } from '@/hooks/use-query-params';
import type { InvoiceRow } from '@/domain/selectors';
import type { ExceptionReason, ReviewStatus } from '@/domain/types';

type SortKey = 'invoice' | 'received' | 'supplier' | 'po' | 'amount' | 'poAmount' | 'variance' | 'reason' | 'owner' | 'status';
const REASONS: ExceptionReason[] = ['over_tolerance', 'missing_po', 'duplicate', 'po_not_found'];
const STATUSES: ReviewStatus[] = ['matched', 'open', 'draft', 'submitted', 'approved', 'rejected'];
const ALL = '__all';

const sortVal = (r: InvoiceRow, k: SortKey): string | number => {
  switch (k) {
    case 'invoice': return r.invoice.invoiceNumber;
    case 'received': return r.invoice.receivedDate;
    case 'supplier': return r.invoice.current.supplier;
    case 'po': return r.receivedPo ?? '';
    case 'amount': return r.invoice.current.amount;
    case 'poAmount': return r.purchaseOrder?.amount ?? -1;
    case 'variance': return r.match.variancePct ?? -999;
    case 'reason': return r.match.reason ?? '';
    case 'owner': return r.owner.name;
    case 'status': return STATUSES.indexOf(r.reviewStatus);
  }
};

export default function Inbox() {
  const { t, fmt } = useI18n();
  const { rows, periods, periodId, tolerancePct, data } = useWorkspace();
  const { params, setParams } = useQueryParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'received', dir: 1 });

  const supplier = params.get('supplier');
  const reason = params.get('reason');
  const status = params.get('status');
  const match = params.get('match');
  const openKey = params.get('invoice');
  const periodLabel = t(periods.find((p) => p.id === periodId)?.labelKey ?? 'period.label');

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (supplier && r.invoice.current.supplier !== supplier) return false;
      if (reason && r.match.reason !== reason) return false;
      if (status && r.reviewStatus !== status) return false;
      if (match === 'matched' && r.match.flagged) return false;
      if (match === 'exception' && !r.match.flagged) return false;
      if (needle) {
        const hay = [r.invoice.invoiceNumber, r.invoice.current.supplier, r.receivedPo, r.invoice.linkedPo, r.invoice.current.description, r.owner.name].join(' ').toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const x = sortVal(a, sort.key);
      const y = sortVal(b, sort.key);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return (c || a.invoice.receivedDate.localeCompare(b.invoice.receivedDate)) * sort.dir;
    });
  }, [rows, supplier, reason, status, match, q, sort]);

  const anyFilter = !!(supplier || reason || status || match || q);
  const total = filtered.reduce((s, r) => s + r.invoice.current.amount, 0);

  const Th = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={cn('whitespace-nowrap px-3 py-2 font-medium', right && 'text-right')}>
      <button
        type="button"
        onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))}
        className={cn('inline-flex items-center gap-1 hover:text-foreground', sort.key === k && 'text-foreground')}
        data-testid={`sort-${k}`}
      >
        {label}
        {sort.key === k ? sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  const FilterSelect = ({ value, onChange, label, options, testid }: { value: string | null; onChange: (v: string | null) => void; label: string; options: { value: string; label: string }[]; testid: string }) => (
    <Select value={value ?? ALL} onValueChange={(v) => onChange(v === ALL ? null : v)}>
      <SelectTrigger className={cn('h-8 w-[170px] bg-card text-xs', value && 'border-primary/50 ring-1 ring-primary/20')} data-testid={testid}>
        <span className="mr-1 text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL} className="text-xs">{t('common.all')}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div>
      <PageHeader title={t('nav.inbox')} subtitle={t('inbox.subtitle', { count: rows.length, period: periodLabel })} actions={<PeriodSelect />} />
      <Panel className="rise rise-1">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 p-3">
          <div className="relative w-full max-w-[260px]">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('inbox.searchHint')} className="h-8 bg-card pl-8 text-xs" data-testid="input-filter-text" />
          </div>
          <FilterSelect testid="filter-supplier" value={supplier} onChange={(v) => setParams({ supplier: v })} label={t('field.supplier')} options={data.suppliers.map((s) => ({ value: s.name, label: s.name }))} />
          <FilterSelect testid="filter-reason" value={reason} onChange={(v) => setParams({ reason: v })} label={t('field.exceptionReason')} options={REASONS.map((r) => ({ value: r, label: t(`reason.${r}` as TranslationKey) }))} />
          <FilterSelect testid="filter-status" value={status} onChange={(v) => setParams({ status: v })} label={t('field.reviewStatus')} options={STATUSES.map((s) => ({ value: s, label: t((s === 'matched' || s === 'open' ? `review.${s}` : `status.${s}`) as TranslationKey) }))} />
          <FilterSelect testid="filter-match" value={match} onChange={(v) => setParams({ match: v })} label={t('inbox.matchFilter')} options={[{ value: 'matched', label: t('match.matched') }, { value: 'exception', label: t('match.exception') }]} />
          {anyFilter && (
            <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={() => { setQ(''); setParams({ supplier: null, reason: null, status: null, match: null }); }} data-testid="button-clear-filters">
              <X className="h-3 w-3" /> {t('common.clearFilters')}
            </Button>
          )}
          <span className="tnum ml-auto text-[11.5px] text-muted-foreground">{t('common.results', { count: filtered.length })} · {fmt.money(total)}</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={CalendarX2} title={periodLabel} body={t('period.empty', { period: periodLabel })} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={InboxIcon} title={t('inbox.noResults')} action={<Button size="sm" variant="outline" onClick={() => { setQ(''); setParams({ supplier: null, reason: null, status: null, match: null }); }}>{t('common.clearFilters')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-[12.5px]">
              <thead className="sticky top-0 bg-muted/50 text-left text-[11px] text-muted-foreground">
                <tr>
                  <Th k="invoice" label={t('field.invoiceNumber')} />
                  <Th k="received" label={t('field.receivedDate')} />
                  <Th k="supplier" label={t('field.supplier')} />
                  <Th k="po" label={t('field.poNumber')} />
                  <Th k="amount" label={t('field.amount')} right />
                  <Th k="poAmount" label={t('field.poAmount')} right />
                  <Th k="variance" label={t('field.variancePct')} right />
                  <Th k="reason" label={t('field.exceptionReason')} />
                  <Th k="owner" label={t('field.owner')} />
                  <Th k="status" label={t('field.reviewStatus')} />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const over = (r.match.variancePct ?? 0) > tolerancePct;
                  const active = openKey === r.invoice.key;
                  return (
                    <tr
                      key={r.invoice.key}
                      onClick={() => setParams({ invoice: r.invoice.key })}
                      className={cn('cursor-pointer border-t border-border/60 transition-colors hover:bg-accent/10', active && 'bg-accent/15', r.match.flagged && 'shadow-[inset_3px_0_0_hsl(var(--accent))]')}
                      data-testid={`row-invoice-${r.invoice.key}`}
                    >
                      <td className="whitespace-nowrap px-3 py-2 font-semibold">{r.invoice.invoiceNumber}{r.edited && <span className="ml-1.5 rounded bg-accent/40 px-1 text-[9.5px] font-semibold uppercase">{t('common.edited')}</span>}</td>
                      <td className="tnum whitespace-nowrap px-3 py-2 text-muted-foreground">{fmt.date(r.invoice.receivedDate)}</td>
                      <td className="whitespace-nowrap px-3 py-2">{r.invoice.current.supplier}</td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className={cn(!r.receivedPo && 'text-muted-foreground')}>{r.receivedPo ?? t('common.notAvailable')}</span>
                        {r.invoice.linkedPo && <span className="ml-1.5 rounded border border-primary/20 bg-primary/5 px-1 text-[10.5px] text-primary">{t('inbox.linked', { po: r.invoice.linkedPo })}</span>}
                      </td>
                      <td className="tnum whitespace-nowrap px-3 py-2 text-right font-medium">{fmt.money(r.invoice.current.amount)}</td>
                      <td className="tnum whitespace-nowrap px-3 py-2 text-right text-muted-foreground">{r.purchaseOrder ? fmt.money(r.purchaseOrder.amount) : t('common.notAvailable')}</td>
                      <td className={cn('tnum whitespace-nowrap px-3 py-2 text-right', over ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{r.match.variancePct === null ? t('common.notAvailable') : fmt.pct(r.match.variancePct)}</td>
                      <td className="px-3 py-2"><ReasonBadge reason={r.match.flagged ? r.match.reason : null} /></td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{r.owner.name}</td>
                      <td className="px-3 py-2"><ReviewStatusBadge status={r.reviewStatus} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <InvoiceDrawer invoiceKey={openKey} onClose={() => setParams({ invoice: null })} />
    </div>
  );
}
