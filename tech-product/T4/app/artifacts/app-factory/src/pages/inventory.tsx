import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { Download, FilePlus2, FileSpreadsheet, History, Link2, ListPlus, MapPin, SearchX, ShieldAlert, Sparkles } from 'lucide-react';
import { useApp } from '@/store/store';
import { ERRORS_WINDOW_START, STAFF, TODAY } from '@/data/seed';
import { BRAND } from '@/config/brand';
import {
  CRITICALITIES,
  DEPARTMENTS,
  RISK_BANDS,
  RISK_FACTORS,
  SHEET_STATUSES,
  type Criticality,
} from '@/data/types';
import {
  BAND_COLOR,
  Banner,
  EmptyState,
  Field,
  GuardTip,
  GuardedButton,
  PageHeader,
  Panel,
  RiskScore,
  SortHead,
  StatusBadge,
  bandTone,
  downloadCsv,
  sheetStatusTone,
} from '@/components/common';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { FACTOR_POINTS, factorHits, riskBand, riskScore } from '@/lib/risk';
import { sheetRows, type SheetRow } from '@/lib/metrics';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { entrySummary } from '@/lib/audit-format';
import { personName } from '@/store/store';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type SortKey = 'id' | 'name' | 'department' | 'owner' | 'backupOwner' | 'users' | 'macroKind' | 'errors90d' | 'hours' | 'score' | 'status';
const NONE = '__none';

export default function InventoryPage() {
  const { state, t, gate } = useApp();
  const { toast } = useToast();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);
  const openId = params.get('sheet');

  const [dept, setDept] = useState(params.get('dept') ?? 'all');
  const [band, setBand] = useState(params.get('band') ?? 'all');
  const [status, setStatus] = useState(params.get('status') ?? 'all');
  const [single, setSingle] = useState(params.get('single') === '1');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'score', dir: 'desc' });

  useEffect(() => {
    const p = new URLSearchParams(search);
    if (p.get('dept')) setDept(p.get('dept')!);
    if (p.get('band')) setBand(p.get('band')!);
    if (p.get('status')) setStatus(p.get('status')!);
    if (p.get('single') === '1') setSingle(true);
  }, [search]);

  const all = useMemo(() => sheetRows(state), [state]);
  const rows = useMemo(() => {
    const val = (s: SheetRow): string | number => {
      switch (sort.key) {
        case 'department':
          return t.dept[s.department];
        case 'macroKind':
          return t.macroKind[s.macroKind];
        case 'status':
          return SHEET_STATUSES.indexOf(s.status);
        case 'backupOwner':
          return s.backupOwner ?? '';
        default:
          return s[sort.key];
      }
    };
    return all
      .filter(
        (s) =>
          (dept === 'all' || s.department === dept) &&
          (band === 'all' || (s.status !== 'live' && s.band === band)) &&
          (status === 'all' || s.status === status) &&
          (!single || (!s.backupOwner && s.status !== 'live')),
      )
      .sort((a, b) => {
        const x = val(a);
        const y = val(b);
        if (sort.key === 'score' && (a.status === 'live') !== (b.status === 'live')) return a.status === 'live' ? 1 : -1;
        let c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
        if (c === 0) c = a.hours - b.hours;
        return sort.dir === 'asc' ? c : -c;
      });
  }, [all, dept, band, status, single, sort, t]);

  const toggleSort = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }));
  const head = (key: SortKey, label: string, className?: string) => <SortHead label={label} active={sort.key === key} dir={sort.dir} onClick={() => toggleSort(key)} className={className} />;
  const filtered = dept !== 'all' || band !== 'all' || status !== 'all' || single;
  const current = openId ? all.find((s) => s.id === openId) : undefined;
  const gExport = gate('exportInventory');

  const keepParams = () => {
    const p = new URLSearchParams();
    if (dept !== 'all') p.set('dept', dept);
    if (band !== 'all') p.set('band', band);
    if (status !== 'all') p.set('status', status);
    if (single) p.set('single', '1');
    return p;
  };
  const openSheet = (id: string) => {
    const p = keepParams();
    p.set('sheet', id);
    setLocation(`/inventory?${p.toString()}`);
  };
  const closeSheet = () => {
    const p = keepParams().toString();
    setLocation(p ? `/inventory?${p}` : '/inventory');
  };

  const exportCsv = () => {
    downloadCsv(
      `${BRAND.storageKeyPrefix}-inventory-${TODAY}.csv`,
      t.inventory.csvHeader,
      rows.map((s) => [
        s.id,
        s.name,
        t.dept[s.department],
        s.owner,
        s.backupOwner ?? t.common.notNamed,
        s.users,
        t.macroKind[s.macroKind],
        s.errors90d,
        s.criticality ? t.criticality[s.criticality] : t.notCritical,
        s.hours,
        s.score,
        s.status === 'live' ? '—' : t.band[s.band],
        t.sheetStatus[s.status],
      ]),
    );
    toast({ title: t.inventory.exported(rows.length) });
  };

  return (
    <div>
      <PageHeader
        title={t.inventory.title}
        subtitle={t.inventory.subtitle}
        actions={
          <GuardedButton gate={gExport} size="sm" variant="outline" onClick={exportCsv} data-testid="button-export-inventory">
            <Download /> {t.common.exportCsv}
          </GuardedButton>
        }
      />
      <Panel
        bodyClassName="p-0"
        title={t.inventory.shown(rows.length, all.length)}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <FilterSelect value={dept} onChange={setDept} testId="filter-dept" options={[['all', t.inventory.allDepts], ...DEPARTMENTS.map((d) => [d, t.dept[d]] as [string, string])]} />
            <FilterSelect value={band} onChange={setBand} testId="filter-band" options={[['all', t.inventory.allBands], ...RISK_BANDS.map((b) => [b, t.band[b]] as [string, string])]} />
            <FilterSelect value={status} onChange={setStatus} testId="filter-status" options={[['all', t.inventory.allStatuses], ...SHEET_STATUSES.map((s) => [s, t.sheetStatus[s]] as [string, string])]} />
            <label className={cn('flex h-8 items-center gap-2 rounded-md border bg-card px-2.5 text-[12px]', single && 'border-primary/40 text-primary')}>
              <Switch checked={single} onCheckedChange={setSingle} data-testid="filter-single" className="scale-75" />
              {t.inventory.singleOwner}
            </label>
            {filtered && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDept('all');
                  setBand('all');
                  setStatus('all');
                  setSingle(false);
                  setLocation('/inventory');
                }}
                data-testid="button-clear-filters"
              >
                {t.common.clearFilters}
              </Button>
            )}
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t.inventory.emptyTitle} body={t.inventory.emptyBody} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">{head('id', t.inventory.colId)}</th>
                  <th className="px-2 py-2">{head('name', t.inventory.colName)}</th>
                  <th className="px-2 py-2">{head('department', t.inventory.colDept)}</th>
                  <th className="px-2 py-2">{head('owner', t.inventory.colOwner)}</th>
                  <th className="px-2 py-2">{head('backupOwner', t.inventory.colBackup)}</th>
                  <th className="px-2 py-2 text-right">{head('users', t.inventory.colUsers)}</th>
                  <th className="px-2 py-2">{head('macroKind', t.inventory.colMacros)}</th>
                  <th className="px-2 py-2 text-right">{head('errors90d', t.inventory.colErrors)}</th>
                  <th className="px-2 py-2 text-right">{head('hours', t.inventory.colHours)}</th>
                  <th className="px-2 py-2">{head('score', t.inventory.colScore)}</th>
                  <th className="px-2 py-2">{t.inventory.colBand}</th>
                  <th className="px-3 py-2">{head('status', t.inventory.colStatus)}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((s) => {
                  const live = s.status === 'live';
                  return (
                    <tr
                      key={s.id}
                      data-testid={`row-sheet-${s.id}`}
                      onClick={() => openSheet(s.id)}
                      className={cn('cursor-pointer transition-colors hover:bg-secondary/60', openId === s.id && 'bg-secondary', live && 'text-muted-foreground')}
                    >
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] text-muted-foreground">{s.id}</td>
                      <td className="max-w-[230px] px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <FileSpreadsheet className={cn('h-3.5 w-3.5 shrink-0', live ? 'text-muted-foreground' : 'text-[hsl(150_40%_32%)]')} />
                          <span className={cn('truncate font-medium', !live && 'text-foreground')}>{s.name}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2">{t.dept[s.department]}</td>
                      <td className="whitespace-nowrap px-2 py-2">{s.owner}</td>
                      <td className="whitespace-nowrap px-2 py-2">
                        {s.backupOwner ?? <span className="font-medium text-[hsl(4_55%_42%)]">{t.common.notNamed}</span>}
                      </td>
                      <td className="px-2 py-2 text-right num">{s.users}</td>
                      <td className="whitespace-nowrap px-2 py-2">{t.macroKind[s.macroKind]}</td>
                      <td className="px-2 py-2 text-right num">{s.errors90d}</td>
                      <td className="px-2 py-2 text-right num">{s.hours}</td>
                      <td className="px-2 py-2">{live ? <span className="text-muted-foreground">—</span> : <RiskScore score={s.score} band={s.band} />}</td>
                      <td className="px-2 py-2">{live ? <span className="text-muted-foreground">—</span> : <StatusBadge tone={bandTone[s.band]}>{t.band[s.band]}</StatusBadge>}</td>
                      <td className="px-3 py-2">
                        <StatusBadge tone={sheetStatusTone[s.status]}>{t.sheetStatus[s.status]}</StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Sheet open={!!openId} onOpenChange={(o) => !o && closeSheet()}>
        <SheetContent className="w-full overflow-y-auto bg-card p-0 sm:max-w-[780px]">
          {current ? (
            <SheetDrawer row={current} initialTab={params.get('tab') ?? 'risk'} />
          ) : (
            <p className="p-6 text-[13px] text-muted-foreground">{t.errors.recordMissing}</p>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FilterSelect({ value, onChange, options, testId }: { value: string; onChange: (v: string) => void; options: [string, string][]; testId: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-[130px] bg-card text-[12px]', value !== 'all' && 'border-primary/40 text-primary')} data-testid={testId}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([v, l]) => (
          <SelectItem key={v} value={v}>
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SheetDrawer({ row, initialTab }: { row: SheetRow; initialTab: string }) {
  const { t, lang, state, gate, createRequest } = useApp();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setTab(initialTab), [initialTab, row.id]);
  const live = row.status === 'live';
  const gCreate = gate('createRequest');
  const activity = [...state.audit].filter((a) => a.recordId === row.id || (row.request && a.recordId === row.request.id)).reverse();

  const start = () => {
    const id = createRequest(row.id);
    toast({ title: t.inventory.requestCreated(id) });
    setLocation(`/queue?request=${id}`);
  };

  return (
    <div>
      <SheetHeader className="border-b bg-background/70 px-6 pb-4 pt-6 text-left">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
          <span className="font-mono">{row.id}</span>· {t.dept[row.department]}
          <StatusBadge tone={sheetStatusTone[row.status]}>{t.sheetStatus[row.status]}</StatusBadge>
          {!live && <StatusBadge tone={bandTone[row.band]}>{t.band[row.band]}</StatusBadge>}
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <SheetTitle className="text-[20px] text-primary">{row.name}</SheetTitle>
            <SheetDescription className="mt-0.5 flex items-center gap-1 text-[12px]">
              <MapPin className="h-3 w-3" /> {row.location} · {row.owner}
            </SheetDescription>
          </div>
          {!live && (
            <div className="shrink-0 text-right">
              <div className="text-[34px] font-semibold leading-none tracking-tight num" style={{ color: row.band === 'medium' ? 'hsl(35 70% 34%)' : BAND_COLOR[row.band] }} data-testid="text-drawer-score">
                {row.score}
              </div>
              <div className="text-[11px] text-muted-foreground">{t.inventory.scoreTitle} / 100</div>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {row.request ? (
            <Button size="sm" variant="outline" onClick={() => setLocation(`/queue?request=${row.request!.id}`)} data-testid="button-open-request">
              <ListPlus /> {t.inventory.openRequest(row.request.id)}
            </Button>
          ) : (
            !live && (
              <GuardedButton gate={gCreate} size="sm" onClick={start} data-testid="button-start-request">
                <FilePlus2 /> {t.inventory.startRequest}
              </GuardedButton>
            )
          )}
        </div>
        {live && row.liveApp && (
          <div className="mt-3">
            <Banner tone="success" icon={Sparkles}>
              {t.inventory.liveBanner(row.liveApp.appName, fmtDate(row.liveApp.liveDate, lang))}
            </Banner>
          </div>
        )}
      </SheetHeader>
      <Tabs value={tab} onValueChange={setTab} className="px-6 py-4">
        <TabsList className="mb-4">
          <TabsTrigger value="risk" data-testid="tab-risk">{t.inventory.tabRisk}</TabsTrigger>
          <TabsTrigger value="structure" data-testid="tab-structure">{t.inventory.tabStructure}</TabsTrigger>
          <TabsTrigger value="issues" data-testid="tab-issues">
            {t.inventory.tabIssues} <span className="ml-1 text-muted-foreground num">{row.issues.length}</span>
          </TabsTrigger>
          <TabsTrigger value="usage" data-testid="tab-usage">{t.inventory.tabUsage}</TabsTrigger>
          <TabsTrigger value="activity" data-testid="tab-activity">{t.inventory.tabActivity}</TabsTrigger>
        </TabsList>
        <TabsContent value="risk" className="space-y-4">
          <RiskBreakdown row={row} />
          <EditForm row={row} />
        </TabsContent>
        <TabsContent value="structure">
          <StructureTab row={row} />
        </TabsContent>
        <TabsContent value="issues">
          <IssuesTab row={row} />
        </TabsContent>
        <TabsContent value="usage">
          <Panel title={t.inventory.usageTitle} bodyClassName="p-0">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.inventory.team}</th>
                  <th className="px-3 py-2 font-medium">{t.inventory.frequency}</th>
                  <th className="px-4 py-2 text-right font-medium">{t.inventory.usersCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {row.usage.map((u) => (
                  <tr key={u.team}>
                    <td className="px-4 py-2 font-medium">{t.teams[u.team] ?? u.team}</td>
                    <td className="px-3 py-2">
                      <span className="tone tone-info">{t.frequency[u.frequency]}</span>
                    </td>
                    <td className="px-4 py-2 text-right num">{u.users}</td>
                  </tr>
                ))}
                <tr className="bg-muted/40 font-semibold">
                  <td className="px-4 py-2" colSpan={2}>
                    {t.fields.users}
                  </td>
                  <td className="px-4 py-2 text-right num">{row.users}</td>
                </tr>
              </tbody>
            </table>
          </Panel>
        </TabsContent>
        <TabsContent value="activity">
          {activity.length === 0 ? (
            <EmptyState compact icon={History} title={t.inventory.noActivity} />
          ) : (
            <ul className="divide-y rounded-md border">
              {activity.map((e) => (
                <li key={e.id} className="px-3 py-2 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <span>
                      <span className="font-medium">{personName(e.personId)}</span> <span className="tone tone-info ml-1">{t.auditAction[e.action]}</span>
                      <span className="ml-2 font-mono text-[11px] text-muted-foreground">{e.recordId}</span>
                    </span>
                    <span className="text-muted-foreground num">{fmtDateTime(e.at, lang)}</span>
                  </div>
                  {e.changes.length > 0 && <div className="mt-0.5 text-muted-foreground">{entrySummary(t, lang, e)}</div>}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RiskBreakdown({ row }: { row: SheetRow }) {
  const { t } = useApp();
  const hits = factorHits(row);
  return (
    <Panel title={t.inventory.scoreTitle} hint={t.inventory.scoreHint} bodyClassName="p-0">
      <ul className="divide-y" data-testid="list-factors">
        {RISK_FACTORS.map((f, i) => {
          const pts = hits[f] ? FACTOR_POINTS[f] : 0;
          return (
            <li key={f} className="grid grid-cols-[1fr_170px_56px] items-center gap-3 px-4 py-2.5" data-testid={`factor-${f}`}>
              <div className="min-w-0">
                <div className={cn('text-[12.5px]', hits[f] ? 'font-medium text-foreground' : 'text-muted-foreground')}>{t.factor[f]}</div>
                <div className="text-[11px] text-muted-foreground">{hits[f] ? t.inventory.factorOn : t.inventory.factorOff}</div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: pts / 30 }}
                  transition={{ delay: i * 0.05 }}
                  style={{ originX: 0 }}
                  className={cn('h-full rounded-full', hits[f] ? 'bg-primary' : 'bg-transparent')}
                />
              </div>
              <div className="text-right text-[12.5px] num">
                <span className={cn('font-semibold', hits[f] ? 'text-primary' : 'text-muted-foreground')}>{pts}</span>
                <span className="text-muted-foreground"> / {FACTOR_POINTS[f]}</span>
              </div>
            </li>
          );
        })}
        <li className="grid grid-cols-[1fr_56px] items-center bg-muted/40 px-4 py-2.5 text-[13px] font-semibold">
          <span>{t.inventory.scoreTitle}</span>
          <span className="text-right text-primary num">{row.score}</span>
        </li>
      </ul>
    </Panel>
  );
}

function EditForm({ row }: { row: SheetRow }) {
  const { t, state, gate, updateSheet } = useApp();
  const { toast } = useToast();
  const gOwn = gate('editOwnership');
  const gUse = gate('editUsage');
  const init = () => ({
    backupOwner: row.backupOwner ?? NONE,
    users: String(row.users),
    errors90d: String(row.errors90d),
    hours: String(row.hours),
    criticality: row.criticality ?? NONE,
  });
  const [f, setF] = useState(init);
  const [err, setErr] = useState(false);
  useEffect(() => {
    setF(init());
    setErr(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.id, row.backupOwner, row.users, row.errors90d, row.hours, row.criticality]);

  const num = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);
  const patch = {
    backupOwner: f.backupOwner === NONE ? null : f.backupOwner,
    users: num(f.users),
    errors90d: num(f.errors90d),
    hours: num(f.hours),
    criticality: f.criticality === NONE ? null : (f.criticality as Criticality),
  };
  const valid = [patch.users, patch.errors90d, patch.hours].every((n) => Number.isFinite(n));
  const dirty = JSON.stringify(f) !== JSON.stringify(init());
  const preview = valid ? riskScore({ ...row, ...patch }) : row.score;
  const canAny = gOwn.ok || gUse.ok;

  const save = () => {
    if (!valid) {
      setErr(true);
      return;
    }
    updateSheet(row.id, patch);
    toast({ title: t.inventory.saved(row.id, row.score, preview) });
  };

  return (
    <Panel
      title={t.inventory.editTitle}
      hint={t.inventory.editHint}
      actions={
        dirty && valid && preview !== row.score ? (
          <span className="text-[12px] text-muted-foreground num" data-testid="text-score-preview">
            {t.fields.riskScore}: {row.score} → <b className="text-primary">{preview}</b>{' '}
            <StatusBadge tone={bandTone[riskBand(preview, state.threshold)]}>{t.band[riskBand(preview, state.threshold)]}</StatusBadge>
          </span>
        ) : undefined
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.fields.backupOwner}>
          <GuardTip gate={gOwn}>
            <Select value={f.backupOwner} disabled={!gOwn.ok} onValueChange={(v) => setF({ ...f, backupOwner: v })}>
              <SelectTrigger className="h-8 w-full bg-card text-[12px]" data-testid="select-backup-owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t.common.notNamed}</SelectItem>
                {STAFF.filter((n) => n !== row.owner).map((n) => (
                  <SelectItem key={n} value={n}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </GuardTip>
        </Field>
        <Field label={t.inventory.criticalityLabel}>
          <GuardTip gate={gOwn}>
            <Select value={f.criticality} disabled={!gOwn.ok} onValueChange={(v) => setF({ ...f, criticality: v })}>
              <SelectTrigger className="h-8 w-full bg-card text-[12px]" data-testid="select-criticality">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t.notCritical}</SelectItem>
                {CRITICALITIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {t.criticality[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </GuardTip>
        </Field>
        <div className="col-span-2 grid grid-cols-3 gap-3">
          {(['users', 'errors90d', 'hours'] as const).map((k) => (
            <Field key={k} label={t.fields[k]}>
              <GuardTip gate={gUse}>
                <Input
                  type="number"
                  min={0}
                  value={f[k]}
                  disabled={!gUse.ok}
                  onChange={(e) => {
                    setF({ ...f, [k]: e.target.value });
                    setErr(false);
                  }}
                  className={cn('h-8 bg-card text-[12.5px] num', err && !Number.isFinite(num(f[k])) && 'border-destructive')}
                  data-testid={`input-${k}`}
                />
              </GuardTip>
            </Field>
          ))}
        </div>
      </div>
      {err && <p className="mt-2 text-[12px] text-destructive">{t.inventory.invalidNumber}</p>}
      <div className="mt-3 flex justify-end gap-2 border-t pt-3">
        {dirty && (
          <Button size="sm" variant="ghost" onClick={() => setF(init())}>
            {t.common.cancel}
          </Button>
        )}
        <GuardedButton gate={canAny ? { ok: true } : gUse} size="sm" onClick={save} disabled={!dirty} data-testid="button-save-sheet">
          {t.common.saveChanges}
        </GuardedButton>
      </div>
    </Panel>
  );
}

function StructureTab({ row }: { row: SheetRow }) {
  const { t, lang } = useApp();
  return (
    <div className="space-y-4">
      <Panel title={t.inventory.tabs}>
        <div className="flex flex-wrap gap-1.5">
          {row.tabs.map((x) => (
            <span key={x} className="rounded border bg-background px-2 py-0.5 text-[12px] font-medium">
              {x}
            </span>
          ))}
        </div>
        <div className="mt-4 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{t.inventory.columns}</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {row.columns.map((c) => (
            <code key={c} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11.5px] text-primary">
              {c}
            </code>
          ))}
        </div>
      </Panel>
      <Panel title={t.inventory.macros}>
        {row.macros.length === 0 ? (
          <p className="text-[12.5px] text-muted-foreground">{row.macroKind === 'linked' ? t.inventory.linkedNote : t.inventory.noMacros}</p>
        ) : (
          <ul className="space-y-2">
            {row.macros.map((m) => (
              <li key={m.name} className="flex items-start gap-3 text-[12.5px]">
                <code className="shrink-0 rounded bg-accent/30 px-1.5 py-0.5 font-mono text-[11.5px] font-semibold">{m.name}</code>
                <span>{m.purpose[lang]}</span>
              </li>
            ))}
          </ul>
        )}
        {row.macroKind === 'linked' && row.macros.length > 0 && (
          <p className="mt-2 flex items-center gap-1 text-[12px] text-muted-foreground">
            <Link2 className="h-3.5 w-3.5" /> {t.inventory.linkedNote}
          </p>
        )}
      </Panel>
      {row.notes && (
        <Panel title={t.inventory.notes}>
          <p className="text-[12.5px]">{row.notes[lang]}</p>
        </Panel>
      )}
    </div>
  );
}

function IssuesTab({ row }: { row: SheetRow }) {
  const { t, lang, gate, addIssue } = useApp();
  const { toast } = useToast();
  const g = gate('addIssue');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ date: '2026-11-27', description: '', impact: '' });
  const [err, setErr] = useState(false);
  const issues = [...row.issues].sort((a, b) => b.date.localeCompare(a.date));
  const inWindow = row.issues.filter((i) => i.date >= ERRORS_WINDOW_START).length;

  const submit = () => {
    if (!f.date || !f.description.trim() || !f.impact.trim()) {
      setErr(true);
      return;
    }
    addIssue(row.id, { date: f.date, description: f.description.trim(), impact: f.impact.trim() });
    toast({ title: t.inventory.issueAdded });
    setF({ date: '2026-11-27', description: '', impact: '' });
    setOpen(false);
  };

  return (
    <Panel
      title={t.inventory.issuesTitle(row.issues.length, inWindow)}
      actions={
        !open && (
          <GuardedButton gate={g} size="sm" variant="outline" onClick={() => setOpen(true)} data-testid="button-add-issue">
            <ShieldAlert /> {t.inventory.addIssue}
          </GuardedButton>
        )
      }
      bodyClassName="p-0"
    >
      {open && (
        <div className="space-y-2 border-b bg-background/60 p-4">
          <div className="grid grid-cols-[150px_1fr] gap-3">
            <Field label={t.inventory.issueDate}>
              <Input type="date" value={f.date} max="2026-11-27" onChange={(e) => setF({ ...f, date: e.target.value })} className="h-8 bg-card text-[12px]" data-testid="input-issue-date" />
            </Field>
            <Field label={t.inventory.issueDesc}>
              <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="h-8 bg-card text-[12.5px]" data-testid="input-issue-desc" />
            </Field>
          </div>
          <Field label={t.inventory.issueImpact}>
            <Textarea rows={2} value={f.impact} onChange={(e) => setF({ ...f, impact: e.target.value })} className="bg-card text-[12.5px]" data-testid="input-issue-impact" />
          </Field>
          {err && <p className="text-[12px] text-destructive">{t.inventory.issueRequired}</p>}
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button size="sm" onClick={submit} data-testid="button-save-issue">
              {t.inventory.addIssue}
            </Button>
          </div>
        </div>
      )}
      {issues.length === 0 ? (
        <EmptyState compact icon={ShieldAlert} title={t.inventory.noIssues} body={t.inventory.noIssuesBody} />
      ) : (
        <ol className="divide-y">
          {issues.map((i) => (
            <li key={i.id} className="grid grid-cols-[96px_1fr] gap-3 px-4 py-3 text-[12.5px]" data-testid={`issue-${i.id}`}>
              <div>
                <div className="font-medium num">{fmtDate(i.date, lang)}</div>
                {i.date >= ERRORS_WINDOW_START && <span className="tone tone-warn mt-1">{t.inventory.inWindow}</span>}
              </div>
              <div>
                <div className="font-medium text-foreground">{i.description[lang]}</div>
                <div className="mt-0.5 text-muted-foreground">
                  {t.inventory.issueImpact}: {i.impact[lang]}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

