import { useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, CalendarClock, GitBranch, Inbox, ShieldAlert, Workflow } from 'lucide-react';
import { SITES, type Route, type Site } from '@/data/seed';
import { computeRoute, isBookingEligible, slaState, type SlaState } from '@/domain/rules';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { cn } from '@/lib/utils';
import { ApprovalBadge, EmptyState, PageHeader, PersonAvatar, SectionTitle, useDocumentTitle } from '@/components/kit';
import { recordLabel } from '@/components/audit-format';

type SiteFilter = Site | 'all';
const ROUTES: Route[] = ['standard', 'value', 'safety'];
const ROUTE_FILL: Record<Route, string> = {
  standard: 'hsl(var(--chart-1))',
  value: 'hsl(var(--chart-2))',
  safety: 'hsl(var(--chart-3))',
};

export default function Overview() {
  const { state } = useWorkspace();
  const { t, fmt } = useI18n();
  const [, navigate] = useLocation();
  const [site, setSite] = useState<SiteFilter>('all');
  useDocumentTitle(t('nav.overview'));

  const reqs = useMemo(() => state.requests.filter((r) => site === 'all' || r.site === site), [state.requests, site]);
  const withRoute = useMemo(() => reqs.map((r) => ({ r, route: computeRoute(r) })), [reqs]);

  const open = reqs.filter((r) => r.sourceStatus === 'open').length;
  const exceptions = withRoute.filter((x) => x.route !== 'standard');
  const byStatus = (s: string) => exceptions.filter((x) => x.r.approval.status === s).length;
  const standard = withRoute.filter((x) => x.route === 'standard');
  const standardBooked = standard.filter((x) => x.r.booking.state === 'booked').length;
  const safety = reqs.filter((r) => r.safetyRelated);

  const chartData = (site === 'all' ? SITES : [site]).map((s) => {
    const rows = state.requests.filter((r) => r.site === s);
    const row: Record<string, string | number> = { site: s };
    for (const rt of ROUTES) row[rt] = rows.filter((r) => computeRoute(r) === rt).length;
    return row;
  });

  const slaRows = reqs.filter((r) => isBookingEligible(r));
  const sla: Record<SlaState, number> = { overdue: 0, due_today: 0, on_track: 0 };
  for (const r of slaRows) sla[slaState(r)]++;
  const slaTotal = slaRows.length || 1;

  const recent = [...state.audit].sort((a, b) => b.seq - a.seq).slice(0, 7);
  const siteQs = site === 'all' ? '' : `site=${encodeURIComponent(site)}&`;

  return (
    <div>
      <PageHeader
        eyebrow={t('overview.eyebrow')}
        title={t('overview.title')}
        description={t('overview.description')}
        actions={
          <div className="flex rounded-md border border-border bg-card p-0.5 shadow-[var(--shadow-card)]" role="group" data-testid="filter-site-overview">
            {(['all', ...SITES] as SiteFilter[]).map((s) => (
              <button
                key={s}
                onClick={() => setSite(s)}
                className={cn(
                  'h-7 rounded-[5px] px-2.5 text-[12px] font-medium transition-all',
                  site === s ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
                data-testid={`button-site-${s}`}
              >
                {s === 'all' ? t('site.all') : s}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi i={0} icon={<Inbox className="h-4 w-4" />} label={t('kpi.open')} value={open} href={`/inbox${siteQs ? `?${siteQs.slice(0, -1)}` : ''}`} foot={t('kpi.open.foot', { total: reqs.length })} />
        <Kpi
          i={1}
          accent
          icon={<GitBranch className="h-4 w-4" />}
          label={t('kpi.approval')}
          value={exceptions.length}
          href="/queue?tab=manager"
          foot={
            <span className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span><b className="tabular text-foreground">{byStatus('submitted')}</b> {t('approval.submitted').toLowerCase()}</span>
              <span><b className="tabular text-foreground">{byStatus('draft')}</b> {t('approval.draft').toLowerCase()}</span>
              <span><b className="tabular text-foreground">{byStatus('approved')}</b> {t('approval.approved').toLowerCase()}</span>
              {byStatus('rejected') > 0 && <span><b className="tabular text-foreground">{byStatus('rejected')}</b> {t('approval.rejected').toLowerCase()}</span>}
            </span>
          }
        />
        <Kpi
          i={2}
          icon={<Workflow className="h-4 w-4" />}
          label={t('kpi.standard')}
          value={standard.length}
          href="/queue?tab=booking"
          foot={
            <span className="flex items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${standard.length ? (standardBooked / standard.length) * 100 : 0}%` }} />
              </span>
              <span className="tabular">{t('kpi.standard.foot', { booked: standardBooked })}</span>
            </span>
          }
        />
        <Kpi i={3} danger icon={<ShieldAlert className="h-4 w-4" />} label={t('kpi.safety')} value={safety.length} href={`/inbox?${siteQs}safety=yes`} foot={safety.map((r) => r.id).join(' · ') || t('kpi.safety.none')} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card-surface rise" style={{ animationDelay: '160ms' }}>
          <SectionTitle
            right={
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                {ROUTES.map((rt) => (
                  <span key={rt} className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ROUTE_FILL[rt] }} />
                    {t(`route.${rt}`)}
                  </span>
                ))}
              </div>
            }
          >
            {t('overview.chart.title')}
          </SectionTitle>
          <div className="px-2 pb-2 pt-3">
            <div className="h-[230px]" data-testid="chart-routes-by-site">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barSize={26}>
                  <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="site" width={92} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                  <RTooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.6)' }}
                    content={({ active, payload, label }) =>
                      active && payload ? (
                        <div className="rounded-md border bg-popover px-3 py-2 text-[12px] shadow-[var(--shadow-float)]">
                          <div className="mb-1 font-semibold">{label}</div>
                          {payload.map((p) => (
                            <div key={String(p.dataKey)} className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-sm" style={{ background: ROUTE_FILL[p.dataKey as Route] }} />
                              <span className="text-muted-foreground">{t(`route.${String(p.dataKey)}`)}</span>
                              <span className="ml-auto pl-4 font-semibold tabular">{String(p.value)}</span>
                            </div>
                          ))}
                          <div className="mt-1 text-[11px] text-muted-foreground">{t('overview.chart.hint')}</div>
                        </div>
                      ) : null
                    }
                  />
                  {ROUTES.map((rt, idx) => (
                    <Bar
                      key={rt}
                      dataKey={rt}
                      stackId="a"
                      fill={ROUTE_FILL[rt]}
                      radius={idx === ROUTES.length - 1 ? [0, 4, 4, 0] : 0}
                      className="cursor-pointer transition-opacity hover:opacity-80"
                      animationDuration={700}
                      onClick={(d) => {
                        const s = (d as unknown as { payload?: { site?: string } }).payload?.site;
                        if (s) navigate(`/inbox?site=${encodeURIComponent(s)}&route=${rt}`);
                      }}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="relative overflow-hidden rounded-[10px] bg-primary p-4 text-primary-foreground shadow-[var(--shadow-float)] rise" style={{ animationDelay: '220ms' }}>
            <div className="absolute inset-y-0 left-0 w-1 bg-safety" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {t('overview.safety.eyebrow')}
                </div>
                <div className="mt-1 text-[15px] font-semibold">{t('overview.safety.title', { count: safety.length })}</div>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {safety.length === 0 && <li className="text-[12.5px] text-primary-foreground/70">{t('kpi.safety.none')}</li>}
              {safety.map((r) => (
                <li key={r.id}>
                  <Link href={`/inbox?request=${r.id}`} className="flex items-center gap-2 rounded-md bg-primary-foreground/[0.06] px-2.5 py-1.5 text-[12.5px] transition-colors hover:bg-primary-foreground/[0.12]" data-testid={`link-safety-${r.id}`}>
                    <span className="font-mono font-semibold">{r.id}</span>
                    <span className="min-w-0 flex-1 truncate text-primary-foreground/80">{r.subject}</span>
                    <ApprovalBadge status={r.approval.status} className="bg-card" />
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/inbox?route=safety"
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-accent px-3.5 text-[13px] font-semibold text-accent-foreground transition-transform hover:translate-x-0.5"
              data-testid="link-review-safety"
            >
              {t('overview.safety.cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

          <section className="card-surface rise" style={{ animationDelay: '280ms' }}>
            <SectionTitle right={<Link href="/queue?tab=booking" className="text-[12px] font-medium text-primary hover:underline">{t('common.open')}</Link>}>
              {t('overview.sla.title')}
            </SectionTitle>
            <div className="p-4">
              <div className="mb-3 flex h-2 overflow-hidden rounded-full bg-muted">
                <span className="bg-destructive transition-all duration-700" style={{ width: `${(sla.overdue / slaTotal) * 100}%` }} />
                <span className="bg-accent transition-all duration-700" style={{ width: `${(sla.due_today / slaTotal) * 100}%` }} />
                <span className="bg-success transition-all duration-700" style={{ width: `${(sla.on_track / slaTotal) * 100}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['overdue', 'due_today', 'on_track'] as SlaState[]).map((k) => (
                  <div key={k} className="rounded-md border border-border/70 px-2.5 py-2" data-testid={`sla-${k}`}>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className={cn('h-2 w-2 rounded-full', k === 'overdue' ? 'bg-destructive' : k === 'due_today' ? 'bg-accent' : 'bg-success')} />
                      {t(`sla.${k}`)}
                    </div>
                    <div className="mt-0.5 text-[20px] font-semibold tabular text-primary">{sla[k]}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" />
                {t('overview.sla.note', { count: slaRows.length })}
              </p>
            </div>
          </section>
        </div>
      </div>

      <section className="card-surface mt-4 rise" style={{ animationDelay: '340ms' }}>
        <SectionTitle right={<Link href="/audit" className="text-[12px] font-medium text-primary hover:underline">{t('overview.activity.all')}</Link>}>
          {t('overview.activity.title')}
        </SectionTitle>
        {recent.length === 0 ? (
          <EmptyState icon={<Workflow className="h-5 w-5" />} title={t('overview.activity.empty')} />
        ) : (
          <ul className="divide-y divide-border/70">
            {recent.map((e) => {
              const p = personById(e.actorId);
              return (
                <li key={e.id} className="flex items-center gap-3 px-4 py-2 text-[12.5px]" data-testid={`activity-${e.id}`}>
                  <PersonAvatar person={p} size="sm" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{p.name}</span>{' '}
                    <span className="text-muted-foreground">{t(`audit.verb.${e.action}`)}</span>{' '}
                    {e.recordId.startsWith('RQ-') ? (
                      <Link href={`/inbox?request=${e.recordId}`} className="font-mono font-semibold text-primary hover:underline">{e.recordId}</Link>
                    ) : (
                      <span className="font-medium">{recordLabel(e.recordId, t)}</span>
                    )}
                  </span>
                  <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">{t(`audit.action.${e.action}`)}</span>
                  <span className="w-24 shrink-0 text-right text-[11.5px] text-muted-foreground tabular">{fmt.dateTime(e.timestamp)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Kpi({ i, icon, label, value, foot, href, accent, danger }: { i: number; icon: ReactNode; label: string; value: number; foot: ReactNode; href: string; accent?: boolean; danger?: boolean }) {
  return (
    <Link
      href={href}
      className="card-surface group relative block overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)] rise"
      style={{ animationDelay: `${i * 60}ms` }}
      data-testid={`kpi-${i}`}
    >
      <span className={cn('absolute inset-x-0 top-0 h-[3px]', accent ? 'bg-accent' : danger ? 'bg-safety' : 'bg-primary/80')} />
      <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
        {label}
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-md', accent ? 'bg-accent/25 text-gold-ink' : danger ? 'bg-safety/10 text-safety' : 'bg-primary/[0.07] text-primary')}>{icon}</span>
      </div>
      <div className="mt-1 text-[32px] font-semibold leading-none tracking-tight text-primary tabular" data-testid={`kpi-value-${i}`}>{value}</div>
      <div className="mt-3 min-h-[18px] text-[11.5px] text-muted-foreground">{foot}</div>
      <ArrowRight className="absolute bottom-3.5 right-3.5 h-3.5 w-3.5 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  );
}
