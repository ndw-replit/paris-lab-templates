import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Briefcase, FolderOpen, Plus, Search } from 'lucide-react';
import { useStore, useJobRows } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canCreateJob } from '@/lib/permissions';
import { periodsOf, sumTotals, jobRow, packJobs, type JobRow } from '@/lib/costing';
import type { PackStatus } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DiffPct, EmptyState, GuardedButton, Mono, PageHeader, SortHead, StatusBadge, Th } from '@/components/common';
import { JobDrawer } from '@/components/job-drawer';
import { PackDrawer } from '@/components/pack-drawer';
import { cn } from '@/lib/utils';

type SortKey = 'id' | 'site' | 'hours' | 'rate' | 'labour' | 'parts' | 'travel' | 'total' | 'workbook' | 'diffPct' | 'status';

export default function Jobs() {
  const { state, me } = useStore();
  const { t, eur, num, period: fmtP, signedEur, dateTime } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const jobParam = params.get('job');
  const packParam = params.get('pack');
  const tabParam = params.get('tab') ?? (packParam ? 'packs' : 'jobs');

  const allRows = useJobRows();
  const months = useMemo(() => periodsOf(state.jobs), [state.jobs]);
  const [month, setMonth] = useState(state.today.slice(0, 7));
  const [site, setSite] = useState('all');
  const [onlyExc, setOnlyExc] = useState(false);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'id', dir: 'asc' });
  const [packMonth, setPackMonth] = useState('all');
  const [packStatus, setPackStatus] = useState<'all' | PackStatus>('all');

  useEffect(() => {
    const j = jobParam ? state.jobs.find((x) => x.id === jobParam) : null;
    if (j) setMonth((m) => (m === 'all' || m === j.period ? m : j.period));
  }, [jobParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const setParams = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(search);
    Object.entries(next).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    const s = p.toString();
    navigate(`/jobs${s ? `?${s}` : ''}`);
  };

  const onSort = (k: SortKey) => setSort((s) => ({ key: k, dir: s.key === k && s.dir === 'asc' ? 'desc' : 'asc' }));
  const rows = useMemo(() => {
    const STATUS_ORDER: Record<PackStatus, number> = { draft: 0, rejected: 1, submitted: 2, approved: 3 };
    const filtered = allRows.filter(
      (r) => (month === 'all' || r.period === month) && (site === 'all' || r.site === site) && (!onlyExc || r.exception) && (!q || `${r.id} ${r.site}`.toLowerCase().includes(q.toLowerCase())),
    );
    const val = (r: JobRow) => (sort.key === 'status' ? STATUS_ORDER[r.status] : r[sort.key]);
    return filtered.sort((a, b) => {
      const x = val(a), y = val(b);
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
      return sort.dir === 'asc' ? c : -c;
    });
  }, [allRows, month, site, onlyExc, q, sort]);
  const totals = sumTotals(rows);

  const packs = useMemo(
    () => state.packs
      .filter((p) => (packMonth === 'all' || p.period === packMonth) && (packStatus === 'all' || p.status === packStatus))
      .sort((a, b) => (a.period === b.period ? a.site.localeCompare(b.site) : a.period < b.period ? 1 : -1)),
    [state.packs, packMonth, packStatus],
  );
  const create = canCreateJob(me);
  const awaiting = state.packs.filter((p) => p.status === 'submitted').length;

  return (
    <div>
      <PageHeader
        title={t('jobs.title')}
        subtitle={t('jobs.subtitle')}
        actions={
          <GuardedButton check={create} onClick={() => setParams({ job: 'new', pack: null })} data-testid="button-new-job">
            <Plus />{t('jobs.new')}
          </GuardedButton>
        }
      />

      <Tabs value={tabParam} onValueChange={(v) => setParams({ tab: v })}>
        <TabsList className="mb-3">
          <TabsTrigger value="jobs" data-testid="tab-jobs">{t('tab.jobs')}</TabsTrigger>
          <TabsTrigger value="packs" data-testid="tab-packs">
            {t('tab.costPacks')}
            {awaiting > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-foreground">{awaiting}</span>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="mt-0">
          <div className="rounded-lg border border-card-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('jobs.filterHint')} className="h-8 w-[200px] bg-background pl-8 text-xs" data-testid="input-filter-jobs" />
              </div>
              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="h-8 w-[170px] bg-background text-xs" data-testid="select-jobs-month"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.allMonths')}</SelectItem>
                  {months.map((m) => <SelectItem key={m} value={m}>{fmtP(m)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={site} onValueChange={setSite}>
                <SelectTrigger className="h-8 w-[150px] bg-background text-xs" data-testid="select-jobs-site"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.allSites')}</SelectItem>
                  {state.sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch checked={onlyExc} onCheckedChange={setOnlyExc} data-testid="switch-exceptions-only" />
                {t('jobs.exceptionsOnly')}
              </label>
              <span className="ml-auto text-[11px] text-muted-foreground">{t('jobs.count', { n: rows.length })}</span>
            </div>
            <div className="max-h-[calc(100dvh-280px)] overflow-auto scroll-thin">
              {rows.length === 0 ? (
                <EmptyState
                  icon={<Briefcase />}
                  title={onlyExc ? t('jobs.emptyExceptions') : t('jobs.empty')}
                  body={onlyExc ? t('jobs.emptyExceptionsBody') : t('jobs.emptyBody')}
                  action={create.ok && !onlyExc ? <Button size="sm" onClick={() => setParams({ job: 'new' })}><Plus />{t('jobs.new')}</Button> : undefined}
                />
              ) : (
                <table className="w-full text-[13px]">
                  <thead>
                    <tr>
                      <SortHead label={t('col.job')} k="id" sort={sort} onSort={onSort} />
                      <SortHead label={t('col.site')} k="site" sort={sort} onSort={onSort} />
                      <SortHead label={t('col.hours')} k="hours" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.rate')} k="rate" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.labour')} k="labour" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.parts')} k="parts" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.travel')} k="travel" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.total')} k="total" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.workbook')} k="workbook" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.diffPct')} k="diffPct" sort={sort} onSort={onSort} align="right" />
                      <SortHead label={t('col.status')} k="status" sort={sort} onSort={onSort} />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} onClick={() => setParams({ job: r.id })} className={cn('row-hover cursor-pointer border-t border-border/70', jobParam === r.id && 'bg-[hsl(var(--accent-soft)/0.6)]')} data-testid={`row-job-${r.id}`}>
                        <td className="px-3 py-2">
                          <Mono className="font-medium text-primary">{r.id}</Mono>
                          {month === 'all' && <div className="text-[10px] text-muted-foreground">{fmtP(r.period)}</div>}
                        </td>
                        <td className="px-3 py-2">{r.site}</td>
                        <td className="num px-3 py-2 text-right">{num(r.hours)}</td>
                        <td className="num px-3 py-2 text-right">{eur(r.rate)}</td>
                        <td className="num px-3 py-2 text-right text-muted-foreground">{eur(r.labour)}</td>
                        <td className="num px-3 py-2 text-right text-muted-foreground">{eur(r.parts)}</td>
                        <td className="num px-3 py-2 text-right text-muted-foreground">{eur(r.travel)}</td>
                        <td className="num px-3 py-2 text-right font-semibold">{eur(r.total)}</td>
                        <td className="num px-3 py-2 text-right text-muted-foreground">{eur(r.workbook)}</td>
                        <td className="px-3 py-2 text-right"><DiffPct pct={r.diffPct} exception={r.exception} /></td>
                        <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="sticky bottom-0 border-t-2 border-primary/20 bg-[hsl(38_35%_95%)] text-[13px] font-semibold">
                      <td className="px-3 py-2" colSpan={4}>{t('common.total')}</td>
                      <td className="num px-3 py-2 text-right">{eur(totals.labour)}</td>
                      <td className="num px-3 py-2 text-right">{eur(totals.parts)}</td>
                      <td className="num px-3 py-2 text-right">{eur(totals.travel)}</td>
                      <td className="num px-3 py-2 text-right text-primary" data-testid="text-jobs-total">{eur(totals.total)}</td>
                      <td className="num px-3 py-2 text-right">{eur(totals.workbook)}</td>
                      <td className="num px-3 py-2 text-right text-xs">{signedEur(totals.total - totals.workbook)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="packs" className="mt-0">
          <div className="rounded-lg border border-card-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
              <Select value={packMonth} onValueChange={setPackMonth}>
                <SelectTrigger className="h-8 w-[170px] bg-background text-xs" data-testid="select-packs-month"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.allMonths')}</SelectItem>
                  {months.map((m) => <SelectItem key={m} value={m}>{fmtP(m)}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={packStatus} onValueChange={(v) => setPackStatus(v as 'all' | PackStatus)}>
                <SelectTrigger className="h-8 w-[160px] bg-background text-xs" data-testid="select-packs-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('common.allStatuses')}</SelectItem>
                  {(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="ml-auto text-[11px] text-muted-foreground">{t('packs.queueHint')}</span>
            </div>
            <div className="max-h-[calc(100dvh-280px)] overflow-auto scroll-thin">
              {packs.length === 0 ? (
                <EmptyState icon={<FolderOpen />} title={t('packs.empty')} body={t('packs.emptyBody')} />
              ) : (
                <table className="w-full text-[13px]">
                  <thead>
                    <tr><Th>{t('col.pack')}</Th><Th>{t('col.site')}</Th><Th>{t('col.period')}</Th><Th>{t('col.status')}</Th><Th align="right">{t('col.jobs')}</Th><Th align="right">{t('col.total')}</Th><Th align="right">{t('col.workbook')}</Th><Th align="right">{t('col.diffPct')}</Th><Th>{t('col.version')}</Th><Th>{t('col.lastActivity')}</Th></tr>
                  </thead>
                  <tbody>
                    {packs.map((p) => {
                      const jr = packJobs(state.jobs, p).map((j) => jobRow(j, state.packs, state.tolerance));
                      const tt = sumTotals(jr);
                      const snap = p.snapshots[p.snapshots.length - 1];
                      const last = p.history[p.history.length - 1];
                      return (
                        <tr key={p.id} onClick={() => setParams({ pack: p.id, tab: 'packs' })} className={cn('row-hover cursor-pointer border-t border-border/70', packParam === p.id && 'bg-[hsl(var(--accent-soft)/0.6)]')} data-testid={`row-pack-${p.id}`}>
                          <td className="px-3 py-2"><Mono className="font-medium text-primary">{p.id}</Mono></td>
                          <td className="px-3 py-2">{p.site}</td>
                          <td className="px-3 py-2 text-muted-foreground">{fmtP(p.period)}</td>
                          <td className="px-3 py-2"><StatusBadge status={p.status} /></td>
                          <td className="num px-3 py-2 text-right">{jr.length}</td>
                          <td className="num px-3 py-2 text-right font-semibold">{eur(tt.total)}</td>
                          <td className="num px-3 py-2 text-right text-muted-foreground">{eur(tt.workbook)}</td>
                          <td className="px-3 py-2 text-right"><DiffPct pct={tt.workbook ? ((tt.total - tt.workbook) / tt.workbook) * 100 : 0} exception={jr.some((r) => r.exception)} /></td>
                          <td className="px-3 py-2 font-mono text-xs">{snap ? `v${snap.version}` : '—'}</td>
                          <td className="px-3 py-2 text-xs text-muted-foreground">{last ? `${last.by} · ${dateTime(last.at)}` : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <JobDrawer
        target={jobParam}
        onClose={() => setParams({ job: null })}
        onOpenPack={(id) => setParams({ job: null, pack: id, tab: 'packs' })}
        onCreated={(id) => setParams({ job: id })}
      />
      <PackDrawer
        packId={jobParam ? null : packParam}
        onClose={() => setParams({ pack: null })}
        onOpenJob={(id) => setParams({ pack: null, job: id, tab: 'jobs' })}
      />
    </div>
  );
}
