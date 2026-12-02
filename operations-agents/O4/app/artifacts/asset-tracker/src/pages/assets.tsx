import { useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { ArrowDown, ArrowUp, ArrowUpDown, Boxes, CalendarPlus, FileWarning, FilterX, History, LogIn, LogOut, PackageOpen, Printer, QrCode, Search, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BookingFormDialog } from '@/components/booking-form';
import { BookedChip, CriticalityBadge, DueBadge, EmptyState, Field, Gated, PageHeader, Pill, StatusBadge, activeBookingFor, bookingHref, dueComparison, dueStatus, useNotify } from '@/components/common';
import { LabelPrintDialog, QrLabel } from '@/components/labels';
import { ASSETS, ASSET_TYPES, CUSTODY_HOLDER_SUGGESTIONS, SERVICE_HISTORY, SITES, TODAY } from '@/data/seed';
import { useI18n } from '@/i18n';
import { daysOverdue, isOverdue } from '@/lib/dates';
import { ASSET_BY_ID, PERSON_BY_ID, TECHNICIAN_BY_ID, checkInAsset, checkOutAsset, useAppState, useCurrentUser } from '@/lib/store';
import type { Asset, Criticality } from '@/lib/types';
import { cn } from '@/lib/utils';

type SortKey = 'id' | 'type' | 'site' | 'last' | 'next' | 'overdue' | 'crit' | 'custody';
const CRIT_RANK: Record<Criticality, number> = { safety_critical: 0, high: 1, standard: 2 };
const OVERDUE_IDS = ASSETS.filter(isOverdue).map((a) => a.id);

export default function AssetsPage() {
  const i18n = useI18n();
  const { data } = useAppState();
  const params = useParams<{ assetId?: string }>();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [labelsOpen, setLabelsOpen] = useState(false);

  const qs = useMemo(() => new URLSearchParams(search), [search]);
  const site = qs.get('site') ?? 'all';
  const type = qs.get('type') ?? 'all';
  const status = qs.get('status') ?? 'all';
  const custody = qs.get('custody') ?? 'all';
  const horizon = Number(qs.get('horizon')) || 90;
  const q = qs.get('q') ?? '';
  const sort = (qs.get('sort') ?? 'next') as SortKey;
  const dir = qs.get('dir') === 'desc' ? 'desc' : 'asc';

  const basePath = params.assetId ? `/assets/${params.assetId}` : '/assets';
  const setParams = (patch: Record<string, string | null>) => {
    const n = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) {
      if (!v || v === 'all') n.delete(k);
      else n.set(k, v);
    }
    const s = n.toString();
    setLocation(`${basePath}${s ? `?${s}` : ''}`, { replace: true });
  };
  const toggleSort = (k: SortKey) => setParams({ sort: k, dir: sort === k && dir === 'asc' ? 'desc' : 'asc' });

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = ASSETS.filter((a) => {
      if (site !== 'all' && a.site !== site) return false;
      if (type !== 'all' && a.type !== type) return false;
      if (status !== 'all' && dueStatus(a, horizon) !== status) return false;
      if (custody !== 'all' && data.custody[a.id]?.status !== custody) return false;
      if (needle && !`${a.id} ${a.type} ${i18n.tk(`assetType.${a.type}`)} ${a.site} ${a.manufacturer} ${a.model}`.toLowerCase().includes(needle)) return false;
      return true;
    });
    const key = (a: Asset): string | number => {
      switch (sort) {
        case 'id': return a.id;
        case 'type': return i18n.tk(`assetType.${a.type}`);
        case 'site': return a.site;
        case 'last': return a.lastService;
        case 'overdue': return daysOverdue(a);
        case 'crit': return CRIT_RANK[a.criticality];
        case 'custody': return data.custody[a.id]?.status ?? '';
        default: return a.nextServiceDue;
      }
    };
    return list.sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      const c = ka < kb ? -1 : ka > kb ? 1 : a.id.localeCompare(b.id);
      return dir === 'asc' ? c : -c;
    });
  }, [site, type, status, custody, horizon, q, sort, dir, data.custody, i18n]);

  const filtersActive = site !== 'all' || type !== 'all' || status !== 'all' || custody !== 'all' || q !== '';
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const openAsset = (id: string) => setLocation(`/assets/${id}${search ? `?${search}` : ''}`);
  const closeAsset = () => setLocation(`/assets${search ? `?${search}` : ''}`);

  const SortHead = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <th className={cn('px-3 py-2 font-medium', className)}>
      <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-foreground" data-testid={`sort-${k}`}>
        {label}
        {sort === k ? (dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div className="rise-in">
      <PageHeader
        eyebrow={i18n.t('assets.eyebrow')}
        title={i18n.t('assets.title')}
        subtitle={i18n.t('assets.subtitle')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setSelected(new Set(OVERDUE_IDS))} data-testid="button-select-overdue">
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5 text-destructive" />{i18n.t('assets.selectOverdue', { n: OVERDUE_IDS.length })}
            </Button>
            <Button size="sm" disabled={selected.size === 0} onClick={() => setLabelsOpen(true)} data-testid="button-labels-selected">
              <QrCode className="mr-1.5 h-3.5 w-3.5" />{i18n.t('assets.printSelected', { n: selected.size })}
            </Button>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card px-3 py-2.5 shadow-xs">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input value={q} onChange={(e) => setParams({ q: e.target.value })} placeholder={i18n.t('assets.searchHint')} className="h-8 w-[220px] pl-8 text-[12.5px]" data-testid="input-asset-search" />
        </div>
        <FilterSelect value={site} onChange={(v) => setParams({ site: v })} testId="filter-site" options={[['all', i18n.t('common.allSites')], ...SITES.map((s) => [s, s] as [string, string])]} />
        <FilterSelect value={type} onChange={(v) => setParams({ type: v })} testId="filter-type" options={[['all', i18n.t('assets.allTypes')], ...ASSET_TYPES.map((tp) => [tp, i18n.tk(`assetType.${tp}`)] as [string, string])]} />
        <FilterSelect value={status} onChange={(v) => setParams({ status: v })} testId="filter-status" options={[['all', i18n.t('assets.allStatuses')], ['overdue', i18n.t('dueStatus.overdue')], ['due', i18n.t('assets.dueWithin', { n: horizon })], ['current', i18n.t('dueStatus.current')]]} />
        {status === 'due' && (
          <FilterSelect value={String(horizon)} onChange={(v) => setParams({ horizon: v })} testId="filter-horizon" options={[30, 60, 90, 180].map((h) => [String(h), i18n.t('overview.horizonOption', { n: h })] as [string, string])} />
        )}
        <FilterSelect value={custody} onChange={(v) => setParams({ custody: v })} testId="filter-custody" options={[['all', i18n.t('assets.allCustody')], ['checked_out', i18n.tk('custody.checked_out')], ['checked_in', i18n.tk('custody.checked_in')]]} />
        {filtersActive && (
          <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => setLocation(basePath, { replace: true })} data-testid="button-clear-filters">
            <FilterX className="mr-1 h-3.5 w-3.5" />{i18n.t('common.clearFilters')}
          </Button>
        )}
        <div className="ml-auto text-[12px] text-muted-foreground" data-testid="text-asset-count">
          {i18n.t('assets.count', { n: rows.length, total: ASSETS.length })}
          {selected.size > 0 && (
            <> · <button type="button" onClick={() => setSelected(new Set())} className="font-medium text-primary hover:underline">{i18n.t('assets.clearSelection', { n: selected.size })}</button></>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="max-h-[calc(100dvh-260px)] overflow-auto">
          <table className="w-full min-w-[920px] text-[12.5px]">
            <thead className="sticky top-0 z-10 bg-muted/95 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground backdrop-blur">
              <tr>
                <th className="w-9 px-3 py-2">
                  <Checkbox checked={allSelected} onCheckedChange={(c) => setSelected(c ? new Set(rows.map((r) => r.id)) : new Set())} aria-label={i18n.t('common.selectAll')} data-testid="checkbox-select-all" />
                </th>
                <SortHead k="id" label={i18n.t('assets.col.id')} />
                <SortHead k="type" label={i18n.t('assets.col.type')} />
                <SortHead k="site" label={i18n.t('assets.col.site')} />
                <SortHead k="last" label={i18n.t('assets.col.lastService')} />
                <SortHead k="next" label={i18n.t('assets.col.nextDue')} />
                <SortHead k="overdue" label={i18n.t('assets.col.daysOverdue')} className="text-right" />
                <SortHead k="crit" label={i18n.t('assets.col.criticality')} />
                <SortHead k="custody" label={i18n.t('assets.col.custody')} />
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((a) => {
                const c = data.custody[a.id];
                const b = activeBookingFor(a.id, data.bookings);
                const od = daysOverdue(a);
                return (
                  <tr
                    key={a.id}
                    onClick={() => openAsset(a.id)}
                    className={cn('group cursor-pointer transition-colors hover:bg-secondary/50', params.assetId === a.id && 'bg-secondary/70', selected.has(a.id) && 'bg-accent/10')}
                    data-testid={`row-asset-${a.id}`}
                  >
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.has(a.id)} onCheckedChange={() => toggle(a.id)} aria-label={a.id} data-testid={`checkbox-asset-${a.id}`} />
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-primary">{a.id}</td>
                    <td className="px-3 py-2">{i18n.tk(`assetType.${a.type}`)}</td>
                    <td className="px-3 py-2">{a.site}</td>
                    <td className="num px-3 py-2 text-muted-foreground">{i18n.formatDate(a.lastService)}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="num">{i18n.formatDate(a.nextServiceDue)}</span>
                        {dueStatus(a, horizon) === 'due' && <DueBadge asset={a} horizon={horizon} />}
                        {b && isOverdue(a) && <BookedChip booking={b} />}
                      </div>
                    </td>
                    <td className="num px-3 py-2 text-right">
                      {od > 0 ? <span className="inline-flex rounded bg-destructive/10 px-1.5 font-semibold text-destructive">{od}</span> : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-3 py-2"><CriticalityBadge criticality={a.criticality} /></td>
                    <td className="px-3 py-2">
                      {c?.status === 'checked_out' ? <Pill tone="accent" icon={LogOut}>{c.holder}</Pill> : <Pill tone="neutral">{i18n.tk('custody.checked_in')}</Pill>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState
              icon={Boxes}
              title={i18n.t('assets.emptyTitle')}
              body={i18n.t('assets.emptyBody')}
              action={<Button variant="outline" size="sm" onClick={() => setLocation(basePath, { replace: true })}>{i18n.t('common.clearFilters')}</Button>}
            />
          )}
        </div>
      </div>

      <LabelPrintDialog open={labelsOpen} onOpenChange={setLabelsOpen} assetIds={Array.from(selected).sort()} />
      <AssetDrawer assetId={params.assetId ?? null} onClose={closeAsset} />
    </div>
  );
}

function FilterSelect({ value, onChange, options, testId }: { value: string; onChange: (v: string) => void; options: [string, string][]; testId: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-[130px] gap-2 text-[12.5px]', value !== 'all' && 'border-primary/50 bg-secondary/60 font-medium text-primary')} data-testid={testId}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function AssetDrawer({ assetId, onClose }: { assetId: string | null; onClose: () => void }) {
  const i18n = useI18n();
  const { data } = useAppState();
  const { can, role } = useCurrentUser();
  const notify = useNotify();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState('history');
  const [holder, setHolder] = useState('');
  const [expected, setExpected] = useState('2026-12-04');
  const [labelsOpen, setLabelsOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  const asset = assetId ? ASSET_BY_ID[assetId] : undefined;
  const history = asset ? SERVICE_HISTORY.filter((r) => r.assetId === asset.id) : [];
  const custody = asset ? data.custody[asset.id] : undefined;
  const events = asset ? data.custodyEvents.filter((e) => e.assetId === asset.id) : [];
  const bookings = asset ? data.bookings.filter((b) => b.assetId === asset.id).sort((a, b) => (a.slotStart < b.slotStart ? -1 : 1)) : [];
  const active = asset ? activeBookingFor(asset.id, data.bookings) : undefined;
  const custodyReason = !can('custody.manage') ? i18n.denyPermission('custody.manage', role) : null;
  const createReason = !can('bookings.create') ? i18n.denyPermission('bookings.create', role) : null;

  const doCheckOut = () => {
    if (!asset) return;
    const res = checkOutAsset(asset.id, holder, expected);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('custody.toastOut', { id: asset.id, holder: holder.trim() }));
    setHolder('');
  };
  const doCheckIn = () => {
    if (!asset) return;
    const res = checkInAsset(asset.id);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('custody.toastIn', { id: asset.id, site: asset.site }));
  };

  return (
    <>
      <Sheet open={!!assetId} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[680px]">
          {!asset ? (
            <div className="p-6">
              <SheetHeader><SheetTitle>{i18n.t('assets.notFound')}</SheetTitle><SheetDescription>{assetId}</SheetDescription></SheetHeader>
              <EmptyState icon={Boxes} title={i18n.t('assets.notFound')} body={i18n.t('assets.notFoundBody')} />
            </div>
          ) : (
            <>
              <div className="border-b border-border bg-primary px-6 pb-5 pt-5 text-primary-foreground">
                <SheetHeader className="space-y-1 text-left">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-accent">{asset.site} · {i18n.t('asset.location', { building: asset.building, zone: i18n.tk(`zone.${asset.zone}`) })}</div>
                  <SheetTitle className="flex items-baseline gap-3 text-primary-foreground">
                    <span className="font-mono text-2xl" data-testid="text-asset-id">{asset.id}</span>
                    <span className="text-[15px] font-medium text-primary-foreground/85">{i18n.tk(`assetType.${asset.type}`)}</span>
                  </SheetTitle>
                  <SheetDescription className="text-primary-foreground/70">{asset.manufacturer} {asset.model} · {asset.serialNumber}</SheetDescription>
                </SheetHeader>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 [&>span]:bg-card">
                  <DueBadge asset={asset} />
                  {active && <BookedChip booking={active} />}
                  <CriticalityBadge criticality={asset.criticality} />
                  {custody?.status === 'checked_out' && <Pill tone="accent" icon={LogOut}>{i18n.tk('custody.checked_out')}</Pill>}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 border-b border-border px-6 py-4">
                <Field label={i18n.t('assets.col.lastService')}>{i18n.formatDate(asset.lastService)}</Field>
                <Field label={i18n.t('assets.col.nextDue')}>{i18n.formatDate(asset.nextServiceDue)}</Field>
                <Field label={i18n.t('assets.col.daysOverdue')}><span className={cn(isOverdue(asset) && 'font-semibold text-destructive')}>{daysOverdue(asset)}</span></Field>
                <Field label={i18n.t('assets.installed')}>{asset.installedYear}</Field>
              </div>
              {isOverdue(asset) && active && (
                <div className="mx-6 mt-4 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-[12px] text-destructive" data-testid="notice-stays-overdue">
                  {i18n.t('assets.staysOverdue', { date: i18n.formatDate(active.slotStart.slice(0, 10)), cmp: dueComparison(i18n, active.slotStart, asset.nextServiceDue) })}
                </div>
              )}

              <Tabs value={tab} onValueChange={setTab} className="px-6 pb-6 pt-4">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="history" data-testid="tab-history">{i18n.t('assets.tab.history')}</TabsTrigger>
                  <TabsTrigger value="custody" data-testid="tab-custody">{i18n.t('assets.tab.custody')}</TabsTrigger>
                  <TabsTrigger value="labels" data-testid="tab-labels">{i18n.t('assets.tab.labels')}</TabsTrigger>
                  <TabsTrigger value="bookings" data-testid="tab-bookings">{i18n.t('assets.tab.bookings')} ({bookings.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="history" className="mt-4">
                  <ol className="space-y-2">
                    {history.map((r) => (
                      <li key={r.id} className="rounded-md border border-border bg-card px-3.5 py-2.5" data-testid={`history-${r.id}`}>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num text-[13px] font-semibold">{i18n.formatDate(r.date)}</span>
                          <span className="text-[12.5px]">{i18n.tk(`service.kind.${r.kind}`)}</span>
                          <span className="text-[12px] text-muted-foreground">· {r.performedBy}</span>
                          <Pill tone="neutral" className="ml-auto">{i18n.tk(`service.source.${r.source}`)}</Pill>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px]">
                          {r.evidence ? (
                            <span className="text-ok">{i18n.tk(`evidence.kind.${r.evidence.kind}`)} · <span className="font-mono">{r.evidence.reference}</span></span>
                          ) : (
                            <Pill tone="danger" icon={FileWarning}>{i18n.t('evidence.missing')}</Pill>
                          )}
                          {r.isRegisterLastService && <Pill tone="accent" icon={History}>{i18n.t('evidence.registerDateNote')}</Pill>}
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-3 text-[11.5px] text-muted-foreground">{i18n.t('assets.noMarkDone')}</p>
                </TabsContent>

                <TabsContent value="custody" className="mt-4 space-y-4">
                  <div className="rounded-md border border-border bg-muted/40 p-3.5">
                    <div className="flex items-center gap-2">
                      {custody?.status === 'checked_out' ? <Pill tone="accent" icon={LogOut}>{i18n.tk('custody.checked_out')}</Pill> : <Pill tone="ok" icon={LogIn}>{i18n.tk('custody.checked_in')}</Pill>}
                      <span className="text-[12px] text-muted-foreground">{i18n.t('custody.since', { date: i18n.formatDateTime(custody?.since) })}</span>
                    </div>
                    {custody?.status === 'checked_out' ? (
                      <div className="mt-3 flex flex-wrap items-end gap-4">
                        <Field label={i18n.t('custody.holder')}>{custody.holder}</Field>
                        <Field label={i18n.t('custody.expectedReturn')}>{i18n.formatDate(custody.expectedReturn)}</Field>
                        <Gated reason={custodyReason} className="ml-auto">
                          <Button size="sm" disabled={!!custodyReason} onClick={doCheckIn} data-testid="button-check-in"><LogIn className="mr-1.5 h-3.5 w-3.5" />{i18n.t('custody.checkIn')}</Button>
                        </Gated>
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-[1fr_160px_auto] items-end gap-2">
                        <div className="space-y-1">
                          <Label className="text-[11.5px]">{i18n.t('custody.holder')}</Label>
                          <Input list="holder-suggestions" value={holder} onChange={(e) => setHolder(e.target.value)} placeholder={i18n.t('custody.holderHint')} disabled={!!custodyReason} className="h-8 text-[12.5px]" data-testid="input-holder" />
                          <datalist id="holder-suggestions">{CUSTODY_HOLDER_SUGGESTIONS.map((h) => <option key={h} value={h} />)}</datalist>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11.5px]">{i18n.t('custody.expectedReturn')}</Label>
                          <Input type="date" min={TODAY} value={expected} onChange={(e) => setExpected(e.target.value)} disabled={!!custodyReason} className="h-8 text-[12.5px]" data-testid="input-expected-return" />
                        </div>
                        <Gated reason={custodyReason}>
                          <Button size="sm" className="h-8" disabled={!!custodyReason} onClick={doCheckOut} data-testid="button-check-out"><LogOut className="mr-1.5 h-3.5 w-3.5" />{i18n.t('custody.checkOut')}</Button>
                        </Gated>
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('custody.history')}</div>
                    {events.length === 0 ? (
                      <EmptyState icon={PackageOpen} title={i18n.t('custody.noEvents')} body={i18n.t('custody.noEventsBody')} compact />
                    ) : (
                      <ul className="divide-y divide-border rounded-md border border-border">
                        {events.map((e) => (
                          <li key={e.id} className="flex items-center gap-3 px-3 py-2 text-[12.5px]">
                            {e.type === 'check_out' ? <LogOut className="h-3.5 w-3.5 text-accent-ink" /> : <LogIn className="h-3.5 w-3.5 text-ok" />}
                            <span className="font-medium">{i18n.tk(`action.${e.type}`)}</span>
                            <span className="text-muted-foreground">{e.holder ? `${e.holder} · ${i18n.t('custody.returnBy', { date: i18n.formatDate(e.expectedReturn) })}` : asset.site}</span>
                            <span className="ml-auto text-[11.5px] text-muted-foreground">{PERSON_BY_ID[e.by].name} · {i18n.formatDateTime(e.at)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="labels" className="mt-4">
                  <div className="flex flex-col items-center gap-4 rounded-md border border-border bg-muted/40 p-6">
                    <QrLabel asset={asset} />
                    <Button size="sm" onClick={() => setLabelsOpen(true)} data-testid="button-preview-label"><Printer className="mr-1.5 h-3.5 w-3.5" />{i18n.t('labels.previewAndPrint')}</Button>
                    <p className="text-center text-[11.5px] text-muted-foreground">{i18n.t('labels.deepLinkNote')}</p>
                  </div>
                </TabsContent>

                <TabsContent value="bookings" className="mt-4 space-y-3">
                  <div className="flex justify-end">
                    <Gated reason={createReason}>
                      <Button size="sm" variant="outline" disabled={!!createReason} onClick={() => setBookingOpen(true)} data-testid="button-book-asset"><CalendarPlus className="mr-1.5 h-3.5 w-3.5" />{i18n.t('planner.newBooking')}</Button>
                    </Gated>
                  </div>
                  {bookings.length === 0 ? (
                    <EmptyState icon={CalendarPlus} title={i18n.t('assets.noBookings')} body={i18n.t('assets.noBookingsBody')} compact />
                  ) : (
                    <ul className="space-y-2">
                      {bookings.map((b) => (
                        <li key={b.id}>
                          <button type="button" onClick={() => setLocation(bookingHref(b))} className="flex w-full items-center gap-3 rounded-md border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/40" data-testid={`asset-booking-${b.id}`}>
                            <span className="font-mono text-[12.5px] font-semibold text-primary">{b.id}</span>
                            <StatusBadge status={b.status} />
                            <span className="min-w-0 flex-1 truncate text-[12.5px]">{i18n.formatDateTime(b.slotStart)} · {TECHNICIAN_BY_ID[b.technicianId].name}</span>
                            <span className="text-[11.5px] text-accent-ink">{dueComparison(i18n, b.slotStart, asset.nextServiceDue)}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href="/planner" className="inline-block text-[12px] font-medium text-primary hover:underline">{i18n.t('assets.openPlanner')}</Link>
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>
      {asset && <LabelPrintDialog open={labelsOpen} onOpenChange={setLabelsOpen} assetIds={[asset.id]} />}
      {asset && <BookingFormDialog open={bookingOpen} onOpenChange={setBookingOpen} initial={{ assetId: asset.id }} />}
    </>
  );
}
