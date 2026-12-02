import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, FilterX, SearchX } from 'lucide-react';
import { REQUEST_TYPES, SITES, type OpsRequest, type Route } from '@/data/seed';
import { computeRoute } from '@/domain/rules';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { useQueryParams } from '@/lib/use-query-params';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  ApprovalBadge,
  BookingBadge,
  EmptyState,
  PageHeader,
  PersonChip,
  RouteBadge,
  SafetyMark,
  SourceBadge,
  useDocumentTitle,
} from '@/components/kit';
import { RequestDrawer } from '@/components/request-drawer';

type SortKey = 'id' | 'type' | 'amount' | 'safety' | 'site' | 'source' | 'route' | 'approval' | 'owner' | 'booking';
const ROUTE_ORDER: Record<Route, number> = { safety: 0, value: 1, standard: 2 };

export default function InboxPage() {
  const { state } = useWorkspace();
  const { t, fmt } = useI18n();
  const [params, setParams] = useQueryParams();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'id', dir: 1 });
  useDocumentTitle(t('nav.inbox'));

  const site = params.get('site') ?? 'all';
  const type = params.get('type') ?? 'all';
  const safety = params.get('safety') ?? 'all';
  const route = params.get('route') ?? 'all';
  const selected = params.get('request');
  const anyFilter = site !== 'all' || type !== 'all' || safety !== 'all' || route !== 'all';

  const rows = useMemo(() => {
    const list = state.requests
      .map((r) => ({ r, route: computeRoute(r) }))
      .filter(({ r, route: rt }) =>
        (site === 'all' || r.site === site) &&
        (type === 'all' || r.type === type) &&
        (safety === 'all' || (safety === 'yes' ? r.safetyRelated : !r.safetyRelated)) &&
        (route === 'all' || rt === route),
      );
    const val = (x: { r: OpsRequest; route: Route }): string | number => {
      switch (sort.key) {
        case 'id': return x.r.id;
        case 'type': return t(`type.${x.r.type}`);
        case 'amount': return x.r.amountEur;
        case 'safety': return x.r.safetyRelated ? 0 : 1;
        case 'site': return x.r.site;
        case 'source': return x.r.sourceStatus;
        case 'route': return ROUTE_ORDER[x.route];
        case 'approval': return x.r.approval.status;
        case 'owner': return personById(x.r.owner).name;
        case 'booking': return x.r.booking.state;
      }
    };
    return list.sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      if (va < vb) return -sort.dir;
      if (va > vb) return sort.dir;
      return a.r.id < b.r.id ? -1 : 1;
    });
  }, [state.requests, site, type, safety, route, sort, t]);

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const Th = ({ k, children, className }: { k: SortKey; children: string; className?: string }) => (
    <th className={cn('whitespace-nowrap px-3 py-2 font-medium', className)}>
      <button onClick={() => toggleSort(k)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', sort.key === k && 'text-foreground')} data-testid={`sort-${k}`}>
        {children}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader eyebrow={t('inbox.eyebrow')} title={t('inbox.title')} description={t('inbox.description')} />

      <div className="card-surface rise" style={{ animationDelay: '60ms' }}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-3 py-2.5">
          <FilterSelect label={t('col.site')} value={site} onChange={(v) => setParams({ site: v })} testId="filter-site"
            options={[['all', t('site.all')], ...SITES.map((s) => [s, s] as [string, string])]} />
          <FilterSelect label={t('col.type')} value={type} onChange={(v) => setParams({ type: v })} testId="filter-type"
            options={[['all', t('filter.allTypes')], ...REQUEST_TYPES.map((ty) => [ty, t(`type.${ty}`)] as [string, string])]} />
          <FilterSelect label={t('col.safety')} value={safety} onChange={(v) => setParams({ safety: v })} testId="filter-safety"
            options={[['all', t('filter.any')], ['yes', t('filter.safetyYes')], ['no', t('filter.safetyNo')]]} />
          <FilterSelect label={t('col.route')} value={route} onChange={(v) => setParams({ route: v })} testId="filter-route"
            options={[['all', t('filter.allRoutes')], ['standard', t('route.standard')], ['value', t('route.value')], ['safety', t('route.safety')]]} />
          {anyFilter && (
            <Button variant="ghost" size="sm" className="h-8 text-[12px] fade-in" onClick={() => setParams({ site: null, type: null, safety: null, route: null })} data-testid="button-clear-filters">
              <FilterX />
              {t('filter.clear')}
            </Button>
          )}
          <div className="ml-auto text-[12px] text-muted-foreground" data-testid="text-result-count">
            {t('inbox.count', { shown: rows.length, total: state.requests.length })}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title={t('inbox.empty.title')}
            body={t('inbox.empty.body')}
            action={<Button size="sm" variant="outline" onClick={() => setParams({ site: null, type: null, safety: null, route: null })}><FilterX />{t('filter.clear')}</Button>}
          />
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full min-w-[1080px] text-[12.5px]">
              <thead className="border-b border-border/70 bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <tr>
                  <Th k="id">{t('col.request')}</Th>
                  <Th k="type">{t('col.type')}</Th>
                  <Th k="amount" className="text-right">{t('col.amount')}</Th>
                  <Th k="safety">{t('col.safety')}</Th>
                  <Th k="site">{t('col.site')}</Th>
                  <Th k="source">{t('col.source')}</Th>
                  <Th k="route">{t('col.route')}</Th>
                  <Th k="approval">{t('col.approval')}</Th>
                  <Th k="owner">{t('col.owner')}</Th>
                  <Th k="booking">{t('col.booking')}</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ r, route: rt }, i) => (
                  <tr
                    key={r.id}
                    onClick={() => setParams({ request: r.id })}
                    className={cn(
                      'group cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-accent/[0.09] rise',
                      selected === r.id && 'bg-accent/[0.16] hover:bg-accent/[0.16]',
                    )}
                    style={{ animationDelay: `${Math.min(i, 18) * 16}ms` }}
                    data-testid={`row-request-${r.id}`}
                  >
                    <td className="relative px-3 py-2">
                      <span className={cn('absolute inset-y-1 left-0 w-[3px] rounded-r transition-opacity', rt === 'safety' ? 'bg-safety' : rt === 'value' ? 'bg-accent' : 'bg-transparent')} />
                      <div className="font-mono text-[12px] font-semibold text-primary">{r.id}</div>
                      <div className="max-w-[240px] truncate text-[11.5px] text-muted-foreground" title={r.subject}>{r.subject}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{t(`type.${r.type}`)}</td>
                    <td className={cn('whitespace-nowrap px-3 py-2 text-right tabular', rt === 'value' && 'font-semibold text-gold-ink')}>{fmt.eur(r.amountEur)}</td>
                    <td className="px-3 py-2"><SafetyMark on={r.safetyRelated} /></td>
                    <td className="whitespace-nowrap px-3 py-2">{r.site}</td>
                    <td className="px-3 py-2"><SourceBadge status={r.sourceStatus} /></td>
                    <td className="px-3 py-2"><RouteBadge route={rt} /></td>
                    <td className="px-3 py-2"><ApprovalBadge status={r.approval.status} /></td>
                    <td className="px-3 py-2"><PersonChip person={personById(r.owner)} /></td>
                    <td className="px-3 py-2"><BookingBadge state={r.booking.state} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <RequestDrawer requestId={selected} onClose={() => setParams({ request: null })} />
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, testId }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; testId: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-[130px] gap-2 text-[12px]', value !== 'all' && 'border-primary/40 bg-primary/[0.04]')} data-testid={testId}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => <SelectItem key={v} value={v} className="text-[12.5px]">{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
