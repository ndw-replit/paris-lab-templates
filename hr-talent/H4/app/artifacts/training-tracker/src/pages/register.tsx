import { useMemo, useState, type ReactNode } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, FileLock2, Link2Off, SearchX, ShieldQuestion, X } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { planningOwners, technicians, trainingRecords, type CourseName, type TrainingRecord } from '@/data/seed';
import {
  addDays,
  alertStatus,
  coursePolicies,
  daysBetween,
  daysRemaining,
  isAlert,
  lapseDays,
  monthKey,
  planForRecord,
  planIssues,
  policyForCourse,
  recordById,
  skillPolicies,
  technicianCoverage,
  technicianLinkFor,
  toUtc,
} from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { ownerName, useWorkspace } from '@/state/workspace';
import { AlertBadge, EmptyState, IssueMarkers, PageHeader, Pill, PlanStatusBadge, SectionLabel } from '@/components/kit';
import { PlanPanel } from '@/components/plan-editor';
import { cn } from '@/lib/utils';

const COURSES: CourseName[] = ['Working at height', 'F-gas renewal', 'First aid', 'Electrical clearance BR'];
type SortKey = 'employee' | 'course' | 'completed' | 'expires' | 'days' | 'owner' | 'status';

function useParamsState() {
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') p.delete(k);
      else p.set(k, v);
    }
    const qs = p.toString();
    navigate(`/register${qs ? `?${qs}` : ''}`);
  };
  return { params, set };
}

export default function RegisterPage() {
  const { t } = useT();
  const { params, set } = useParamsState();
  const view = params.get('view') === 'coverage' ? 'coverage' : 'register';

  return (
    <div>
      <PageHeader eyebrow="Workday · SAP · Microsoft 365" title={t('register.title')} description={t('register.subtitle')}
        actions={
          <div className="flex rounded-lg border bg-card p-0.5">
            {(['register', 'coverage'] as const).map((v) => (
              <button key={v} onClick={() => set({ view: v === 'coverage' ? 'coverage' : null, record: null, tab: null })} data-testid={`button-view-${v}`}
                className={cn('relative h-8 px-3.5 rounded-md text-[12.5px] font-medium transition-colors', view === v ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {view === v && <motion.span layoutId="reg-view" className="absolute inset-0 rounded-md bg-primary" />}
                <span className="relative">{t(v === 'register' ? 'register.tab.register' : 'register.tab.coverage')}</span>
              </button>
            ))}
          </div>
        }
      />
      {view === 'coverage' ? <CoverageView highlight={params.get('tech')} /> : <RegisterTable params={params} set={set} />}
    </div>
  );
}

function RegisterTable({ params, set }: { params: URLSearchParams; set: (p: Record<string, string | null>) => void }) {
  const tr = useT();
  const { t, fmtDate, fmtMonth } = tr;
  const { state } = useWorkspace();
  const asOf = state.asOfDate;
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'expires', dir: 1 });

  const course = params.get('course');
  const month = params.get('month');
  const alertOnly = params.get('alert') === '60';
  const owner = params.get('owner');
  const week = params.get('week');
  const expiry = params.get('expiry');
  const windowDays = params.get('window');
  const recordId = params.get('record');
  const tab = params.get('tab') ?? 'evidence';

  const months = Array.from(new Set(trainingRecords.map((r) => monthKey(r.expires)))).sort();

  const rows = useMemo(() => {
    return trainingRecords.map((r) => {
      const plan = planForRecord(r.id, state.renewalPlans)!;
      return {
        r, plan,
        days: daysRemaining(r, asOf),
        alert: alertStatus(r, asOf),
        link: technicianLinkFor(r),
        owner: ownerName(plan?.ownerId ?? null),
        issues: plan ? planIssues(plan, state.renewalPlans) : [],
        lapse: plan ? lapseDays(plan, r) : 0,
      };
    });
  }, [state.renewalPlans, asOf]);

  const filtered = rows
    .filter((x) => !course || x.r.course === course)
    .filter((x) => !month || monthKey(x.r.expires) === month)
    .filter((x) => !alertOnly || isAlert(x.r, asOf))
    .filter((x) => !owner || (owner === 'unassigned' ? !x.plan?.ownerId : x.plan?.ownerId === owner))
    .filter((x) => !week || (toUtc(x.r.expires) >= toUtc(week) && toUtc(x.r.expires) <= toUtc(addDays(week, 6))))
    .filter((x) => !expiry || x.r.expires === expiry)
    .filter((x) => !windowDays || (x.days >= 0 && x.days <= Number(windowDays)))
    .sort((a, b) => {
      const k = sort.key;
      const va = k === 'employee' ? a.r.employee : k === 'course' ? a.r.course : k === 'completed' ? a.r.completed : k === 'expires' ? a.r.expires : k === 'days' ? a.days : k === 'owner' ? a.owner ?? '~' : a.plan?.status ?? '';
      const vb = k === 'employee' ? b.r.employee : k === 'course' ? b.r.course : k === 'completed' ? b.r.completed : k === 'expires' ? b.r.expires : k === 'days' ? b.days : k === 'owner' ? b.owner ?? '~' : b.plan?.status ?? '';
      const c = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return (c || a.r.employee.localeCompare(b.r.employee)) * sort.dir;
    });

  const anyFilter = course || month || alertOnly || owner || week || expiry || windowDays;
  const clearAll = () => set({ course: null, month: null, alert: null, owner: null, week: null, expiry: null, window: null });

  const Th = ({ k, children, className }: { k: SortKey; children: ReactNode; className?: string }) => (
    <th className={cn('px-3 py-2.5 text-left font-medium', className)}>
      <button onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))} data-testid={`sort-${k}`}
        className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
        {children}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  const record = recordId ? recordById(recordId) : undefined;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select value={course ?? 'all'} onValueChange={(v) => set({ course: v === 'all' ? null : v })}>
          <SelectTrigger className="h-8 w-[190px] bg-card text-[12.5px]" data-testid="filter-course"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('filter.allCourses')}</SelectItem>
            {COURSES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={month ?? 'all'} onValueChange={(v) => set({ month: v === 'all' ? null : v })}>
          <SelectTrigger className="h-8 w-[160px] bg-card text-[12.5px]" data-testid="filter-month"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('filter.allMonths')}</SelectItem>
            {months.map((m) => <SelectItem key={m} value={m}>{fmtMonth(m)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={owner ?? 'all'} onValueChange={(v) => set({ owner: v === 'all' ? null : v })}>
          <SelectTrigger className="h-8 w-[180px] bg-card text-[12.5px]" data-testid="filter-owner"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('filter.allOwners')}</SelectItem>
            <SelectItem value="unassigned">{t('common.unassigned')}</SelectItem>
            {planningOwners.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 h-8 rounded-md border bg-card px-3 text-[12.5px] cursor-pointer">
          <Switch checked={alertOnly} onCheckedChange={(c) => set({ alert: c ? '60' : null })} className="scale-75 -mx-1" data-testid="filter-alert" />
          {t('filter.alertOnly')}
        </label>
        {week && <Pill tone="navy" className="h-7">{t('filter.week', { date: fmtDate(week) })}<button onClick={() => set({ week: null })} data-testid="clear-week"><X className="size-3" /></button></Pill>}
        {expiry && <Pill tone="navy" className="h-7">{t('filter.expiry', { date: fmtDate(expiry) })}<button onClick={() => set({ expiry: null })} data-testid="clear-expiry"><X className="size-3" /></button></Pill>}
        {windowDays && <Pill tone="navy" className="h-7">{t('filter.window', { n: windowDays })}<button onClick={() => set({ window: null })} data-testid="clear-window"><X className="size-3" /></button></Pill>}
        {anyFilter && <Button variant="ghost" size="sm" className="h-8" onClick={clearAll} data-testid="button-clear-filters">{t('common.clearFilters')}</Button>}
        <span className="ml-auto text-xs text-muted-foreground tnum" data-testid="text-row-count">{t('register.count', { shown: filtered.length, total: trainingRecords.length })}</span>
      </div>

      <div className="rounded-xl border border-card-border bg-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[12.5px] min-w-[960px]">
            <thead className="bg-secondary/60 text-[11.5px] text-muted-foreground border-b">
              <tr>
                <Th k="employee">{t('common.employee')}</Th>
                <Th k="course">{t('common.course')}</Th>
                <Th k="completed">{t('common.completed')}</Th>
                <Th k="expires">{t('common.expires')}</Th>
                <Th k="days" className="text-right">{t('common.daysRemaining')}</Th>
                <th className="px-3 py-2.5 text-left font-medium">{t('common.alert')}</th>
                <th className="px-3 py-2.5 text-left font-medium">{t('common.technicianLink')}</th>
                <Th k="owner">{t('common.owner')}</Th>
                <Th k="status">{t('common.renewal')}</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((x, i) => (
                <motion.tr key={x.r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                  onClick={() => set({ record: x.r.id, tab: params.get('tab') ?? 'evidence' })} data-testid={`row-record-${x.r.id}`}
                  className={cn('border-b last:border-0 cursor-pointer transition-colors hover:bg-[hsl(var(--primary-soft)/0.6)]', recordId === x.r.id && 'bg-[hsl(var(--primary-soft))]')}>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{x.r.employee}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{x.r.id}</div>
                  </td>
                  <td className="px-3 py-2.5">{x.r.course}</td>
                  <td className="px-3 py-2.5 tnum whitespace-nowrap text-muted-foreground">{fmtDate(x.r.completed)}</td>
                  <td className="px-3 py-2.5 tnum whitespace-nowrap font-medium">{fmtDate(x.r.expires)}</td>
                  <td className={cn('px-3 py-2.5 tnum text-right font-semibold', x.days < 0 ? 'text-[hsl(var(--danger))]' : x.days <= 14 ? 'text-[hsl(var(--warn))]' : '')}>{x.days}</td>
                  <td className="px-3 py-2.5"><AlertBadge status={x.alert} /></td>
                  <td className="px-3 py-2.5">
                    {x.link.status === 'missing'
                      ? <Pill tone="muted" title={t('evidence.technician_link_missing')} data-testid={`badge-nolink-${x.r.id}`}><Link2Off className="size-3" />{t('register.noTechMatch')}</Pill>
                      : <Pill tone="ok">{t('register.linked', { name: x.link.technician.name })}</Pill>}
                  </td>
                  <td className="px-3 py-2.5">{x.owner ?? <span className="text-muted-foreground italic">{t('common.unassigned')}</span>}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1">
                      {x.plan && <PlanStatusBadge status={x.plan.status} />}
                      <IssueMarkers issues={x.issues} lapse={x.lapse} compact />
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <EmptyState icon={<SearchX className="size-5" />} title={t('register.emptyTitle')} body={t('register.emptyBody')}
            action={<Button size="sm" variant="outline" onClick={clearAll}>{t('common.clearFilters')}</Button>} />
        )}
      </div>

      <Sheet open={!!record} onOpenChange={(o) => !o && set({ record: null, tab: null })}>
        <SheetContent side="right" className="w-full sm:max-w-[640px] p-0 overflow-y-auto scrollbar-thin bg-background">
          {record && <RecordDrawer record={record} tab={tab} onTab={(v) => set({ tab: v })} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

function RecordDrawer({ record, tab, onTab }: { record: TrainingRecord; tab: string; onTab: (v: string) => void }) {
  const { t, fmtDate } = useT();
  const { state } = useWorkspace();
  const plan = planForRecord(record.id, state.renewalPlans);
  const days = daysRemaining(record, state.asOfDate);
  return (
    <>
      <SheetHeader className="px-6 pt-6 pb-4 border-b bg-card text-left">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">{t('drawer.recordId', { id: record.id })}</div>
        <SheetTitle className="text-xl tracking-tight">{record.employee}</SheetTitle>
        <SheetDescription className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-foreground font-medium">{record.course}</span>
          <span>·</span>
          <span className="tnum">{t('common.expires')} {fmtDate(record.expires)}</span>
          <AlertBadge status={alertStatus(record, state.asOfDate)} />
          <span className="tnum text-xs">({t('common.days', { n: days })})</span>
          {plan && <PlanStatusBadge status={plan.status} />}
        </SheetDescription>
      </SheetHeader>
      <Tabs value={tab} onValueChange={onTab} className="px-6 py-4">
        <TabsList className="grid grid-cols-3 w-full mb-4">
          <TabsTrigger value="evidence" data-testid="tab-evidence">{t('drawer.evidence')}</TabsTrigger>
          <TabsTrigger value="requirements" data-testid="tab-requirements">{t('drawer.requirements')}</TabsTrigger>
          <TabsTrigger value="renewal" data-testid="tab-renewal">{t('drawer.renewal')}</TabsTrigger>
        </TabsList>
        <TabsContent value="evidence"><EvidenceTab record={record} /></TabsContent>
        <TabsContent value="requirements"><RequirementsTab record={record} /></TabsContent>
        <TabsContent value="renewal"><PlanPanel recordId={record.id} /></TabsContent>
      </Tabs>
    </>
  );
}

function EvidenceTab({ record }: { record: TrainingRecord }) {
  const { t, fmtDate } = useT();
  const { state } = useWorkspace();
  const months = Math.round(daysBetween(record.completed, record.expires) / 30.44);
  const rows: [string, ReactNode][] = [
    [t('common.employee'), record.employee],
    [t('common.course'), record.course],
    [t('common.completed'), fmtDate(record.completed)],
    [t('common.expires'), fmtDate(record.expires)],
    [t('ev.validity'), t('ev.validityValue', { months })],
    [t('ev.remaining'), daysRemaining(record, state.asOfDate)],
    [t('ev.source'), record.source],
    [t('ev.sourceId'), <span className="font-mono">{record.sourceRecordId}</span>],
    [t('ev.recordId'), <span className="font-mono">{record.id}</span>],
  ];
  return (
    <div className="space-y-4" data-testid="evidence-tab">
      <div className="rounded-lg border border-[hsl(var(--primary)/0.15)] bg-[hsl(var(--primary-soft))] p-3 flex items-start gap-2.5">
        <FileLock2 className="size-4 text-primary mt-0.5 shrink-0" />
        <div>
          <div className="text-[13px] font-semibold text-primary">{t('ev.readOnly')}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{t('ev.readOnlyBody')}</div>
        </div>
      </div>
      <dl className="rounded-xl border bg-card divide-y">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[170px_1fr] px-4 py-2.5 text-[13px]">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium tnum">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function RequirementsTab({ record }: { record: TrainingRecord }) {
  const { t } = useT();
  const policy = policyForCourse(record.course);
  const link = technicianLinkFor(record);
  const basisText = (p: typeof policy) => t(`basis.${p.basis}`, { skill: p.requiredForSkill ? t(`skill.${p.requiredForSkill}`) : '' });
  return (
    <div className="space-y-5" data-testid="requirements-tab">
      <div>
        <SectionLabel>{t('req.linkTitle')}</SectionLabel>
        {link.status === 'missing' ? (
          <div className="rounded-lg border border-[hsl(var(--warn)/0.35)] bg-[hsl(var(--warn)/0.07)] p-3 flex items-start gap-2.5">
            <Link2Off className="size-4 text-[hsl(var(--warn))] mt-0.5 shrink-0" />
            <div>
              <Pill tone="warn" className="mb-1.5">{t('register.noTechMatch')}</Pill>
              <p className="text-xs leading-relaxed">{t('req.linkMissing', { name: record.employee })}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{t('coverage.nameNote')}</p>
            </div>
          </div>
        ) : (
          <p className="text-xs">{t('req.linkFound', { name: link.technician.name, id: link.technician.techId })}</p>
        )}
      </div>
      <div>
        <SectionLabel>{t('req.thisCourse')}</SectionLabel>
        <div className="rounded-lg border bg-card p-3">
          <div className="text-[13px] font-semibold">{record.course}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{basisText(policy)}</div>
        </div>
      </div>
      <div>
        <SectionLabel>{t('req.policy')}</SectionLabel>
        <table className="w-full text-[12.5px] rounded-lg border bg-card overflow-hidden">
          <thead className="bg-secondary/60 text-muted-foreground text-[11px]">
            <tr><th className="text-left px-3 py-2 font-medium">{t('req.skill')}</th><th className="text-left px-3 py-2 font-medium">{t('req.requires')}</th></tr>
          </thead>
          <tbody>
            {skillPolicies.map((s) => (
              <tr key={s.skill} className={cn('border-t', s.requiredCourse === record.course && 'bg-[hsl(var(--accent-soft)/0.6)]')}>
                <td className="px-3 py-2 font-medium">{t(`skill.${s.skill}`)}</td>
                <td className="px-3 py-2">{s.requiredCourse ?? <span className="text-muted-foreground">{t('req.noRequirement')}</span>}</td>
              </tr>
            ))}
            {coursePolicies.filter((c) => c.basis === 'duties_not_provided').map((c) => (
              <tr key={c.course} className={cn('border-t', c.course === record.course && 'bg-[hsl(var(--accent-soft)/0.6)]')}>
                <td className="px-3 py-2 text-muted-foreground">—</td>
                <td className="px-3 py-2">{c.course} <span className="text-muted-foreground">· {basisText(c)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-muted-foreground mt-2">{t('req.dutyCourses')}</p>
      </div>
    </div>
  );
}

function CoverageView({ highlight }: { highlight: string | null }) {
  const { t } = useT();
  const { state } = useWorkspace();
  const rows = technicians.map((tech) => ({ tech, cov: technicianCoverage(tech, state.asOfDate) }));
  const matched = rows.filter((r) => r.cov.matchedRecords.length > 0).length;
  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-[hsl(var(--warn)/0.35)] bg-[hsl(var(--warn)/0.07)] p-4 flex items-start gap-3" data-testid="coverage-statement">
        <ShieldQuestion className="size-5 text-[hsl(var(--warn))] shrink-0 mt-0.5" />
        <div>
          <div className="text-sm font-semibold">{t('coverage.statement', { matched, total: technicians.length })}</div>
          <div className="text-xs text-muted-foreground mt-1">{t('coverage.nameNote')}</div>
        </div>
      </motion.div>
      <div className="rounded-xl border border-card-border bg-card overflow-x-auto scrollbar-thin">
        <table className="w-full text-[12.5px] min-w-[900px]">
          <thead className="bg-secondary/60 text-[11.5px] text-muted-foreground border-b">
            <tr>
              {(['coverage.techId', 'coverage.name', 'coverage.area', 'coverage.skills', 'coverage.required', 'coverage.matched', 'coverage.status'] as const).map((k) => (
                <th key={k} className="px-3 py-2.5 text-left font-medium">{t(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ tech, cov }) => (
              <tr key={tech.techId} className={cn('border-b last:border-0', highlight === tech.techId && 'bg-[hsl(var(--accent-soft))]')} data-testid={`row-tech-${tech.techId}`}>
                <td className="px-3 py-2.5 font-mono text-muted-foreground">{tech.techId}</td>
                <td className="px-3 py-2.5 font-medium">{tech.name}</td>
                <td className="px-3 py-2.5">{tech.area}</td>
                <td className="px-3 py-2.5"><div className="flex gap-1">{tech.skills.map((s) => <Pill key={s} tone="navy">{t(`skill.${s}`)}</Pill>)}</div></td>
                <td className="px-3 py-2.5">{cov.requiredCourses.length ? cov.requiredCourses.join(', ') : <span className="text-muted-foreground">{t('coverage.noneRequired')}</span>}</td>
                <td className="px-3 py-2.5">
                  {cov.matchedRecords.length ? cov.matchedRecords.map((r) => r.id).join(', ') : <Pill tone="muted"><Link2Off className="size-3" />{t('coverage.noMatch')}</Pill>}
                </td>
                <td className="px-3 py-2.5"><Pill tone={cov.status === 'compliant' ? 'ok' : cov.status === 'gap' ? 'danger' : 'warn'} dot>{t(`coverage.${cov.status}`)}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
