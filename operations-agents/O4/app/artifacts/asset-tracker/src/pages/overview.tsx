import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowRight, Boxes, Building2, CalendarClock, CalendarRange, ClipboardCheck, History, PackageOpen, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookedChip, CriticalityBadge, EmptyState, KpiCard, PageHeader, Panel, Pill, StatusBadge, activeBookingFor } from '@/components/common';
import { ASSETS, SITES } from '@/data/seed';
import { useI18n } from '@/i18n';
import { daysOverdue, isDueWithin, isOverdue } from '@/lib/dates';
import { ASSET_BY_ID, PERSON_BY_ID, useAppState } from '@/lib/store';
import type { Site } from '@/lib/types';

const HORIZONS = [30, 60, 90, 180];

export default function OverviewPage() {
  const i18n = useI18n();
  const { data } = useAppState();
  const [, setLocation] = useLocation();
  const [site, setSite] = useState<'all' | Site>('all');
  const [horizon, setHorizon] = useState(90);

  const scoped = useMemo(() => (site === 'all' ? ASSETS : ASSETS.filter((a) => a.site === site)), [site]);
  const overdue = scoped.filter(isOverdue).sort((a, b) => daysOverdue(b) - daysOverdue(a));
  const overdueSc = overdue.filter((a) => a.criticality === 'safety_critical');
  const dueSoon = scoped.filter((a) => isDueWithin(a, horizon));
  const checkedOut = scoped.filter((a) => data.custody[a.id]?.status === 'checked_out');
  const pending = data.bookings.filter((b) => b.status === 'submitted' && (site === 'all' || b.site === site));

  const chartData = (site === 'all' ? SITES : [site]).map((s) => {
    const xs = ASSETS.filter((a) => a.site === s);
    const o = xs.filter(isOverdue).length;
    const d = xs.filter((a) => isDueWithin(a, horizon)).length;
    return { site: s, overdue: o, due: d, current: xs.length - o - d };
  });

  const goRegister = (s: string, status: 'overdue' | 'due' | 'current') =>
    setLocation(`/assets?site=${encodeURIComponent(s)}&status=${status}&horizon=${horizon}`);
  const siteParam = site === 'all' ? '' : `site=${encodeURIComponent(site)}&`;

  return (
    <div className="rise-in">
      <PageHeader
        eyebrow={i18n.t('overview.eyebrow')}
        title={i18n.t('overview.title')}
        subtitle={i18n.t('overview.subtitle')}
        actions={
          <>
            <Select value={site} onValueChange={(v) => setSite(v as 'all' | Site)}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12.5px]" data-testid="select-overview-site"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{i18n.t('common.allSites')}</SelectItem>
                {SITES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={String(horizon)} onValueChange={(v) => setHorizon(Number(v))}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12.5px]" data-testid="select-overview-horizon"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HORIZONS.map((h) => <SelectItem key={h} value={String(h)}>{i18n.t('overview.horizonOption', { n: h })}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" className="h-8" onClick={() => setLocation('/planner')} data-testid="button-plan-overdue">
              <CalendarRange className="mr-1.5 h-3.5 w-3.5" />{i18n.t('overview.planOverdue')}
            </Button>
          </>
        }
      />

      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard label={i18n.t('kpi.total')} value={scoped.length} hint={i18n.t('kpi.totalHint')} icon={Boxes} onClick={() => setLocation(`/assets${site === 'all' ? '' : `?site=${encodeURIComponent(site)}`}`)} testId="kpi-total" />
        <KpiCard label={i18n.t('kpi.overdue')} value={overdue.length} hint={i18n.t('kpi.overdueHint')} tone="danger" icon={AlertTriangle} onClick={() => setLocation(`/assets?${siteParam}status=overdue`)} testId="kpi-overdue" />
        <KpiCard label={i18n.t('kpi.overdueSc')} value={overdueSc.length} hint={i18n.t('kpi.overdueScHint')} tone="danger" icon={ShieldAlert} onClick={() => setLocation(`/assets?${siteParam}status=overdue&sort=overdue&dir=desc`)} testId="kpi-overdue-sc" />
        <KpiCard label={i18n.t('kpi.dueWithin', { n: horizon })} value={dueSoon.length} hint={i18n.t('kpi.dueWithinHint')} tone="accent" icon={CalendarClock} onClick={() => setLocation(`/assets?${siteParam}status=due&horizon=${horizon}`)} testId="kpi-due" />
        <KpiCard label={i18n.t('kpi.sites')} value={site === 'all' ? SITES.length : 1} hint={site === 'all' ? i18n.t('kpi.sitesHint') : site} tone="ok" icon={Building2} testId="kpi-sites" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <Panel title={i18n.t('overview.chartTitle')} subtitle={i18n.t('overview.chartSubtitle', { n: horizon })}>
          <div className="h-[280px]" data-testid="chart-by-site">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="site" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <RTooltip
                  cursor={{ fill: 'hsl(var(--muted))', opacity: 0.6 }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={(value: string) => <span className="text-foreground">{value}</span>} />
                <Bar dataKey="overdue" name={i18n.t('dueStatus.overdue')} stackId="s" fill="hsl(var(--destructive))" cursor="pointer" onClick={(_: unknown, idx: number) => goRegister(chartData[idx].site, 'overdue')} />
                <Bar dataKey="due" name={i18n.t('overview.legendDue', { n: horizon })} stackId="s" fill="var(--brand-accent)" cursor="pointer" onClick={(_: unknown, idx: number) => goRegister(chartData[idx].site, 'due')} />
                <Bar dataKey="current" name={i18n.t('dueStatus.current')} stackId="s" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_: unknown, idx: number) => goRegister(chartData[idx].site, 'current')} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{i18n.t('overview.chartHint')}</p>
        </Panel>

        <Panel
          title={i18n.t('overview.scTitle')}
          subtitle={i18n.t('overview.scSubtitle')}
          actions={<Link href="/assets?status=overdue" className="text-[12px] font-medium text-primary hover:underline">{i18n.t('common.viewAll')}</Link>}
          bodyClassName="p-0"
        >
          {overdueSc.length === 0 ? (
            <EmptyState icon={ShieldAlert} title={i18n.t('overview.scEmpty')} body={i18n.t('overview.scEmptyBody')} compact />
          ) : (
            <ul className="divide-y divide-border/70">
              {overdueSc.map((a) => {
                const b = activeBookingFor(a.id, data.bookings);
                return (
                  <li key={a.id}>
                    <Link href={`/assets/${a.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60" data-testid={`row-sc-${a.id}`}>
                      <span className="num w-10 text-right text-[18px] font-semibold text-destructive">{daysOverdue(a)}</span>
                      <span className="text-[10px] uppercase leading-tight text-muted-foreground">{i18n.t('overview.daysLate')}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[12.5px] font-semibold text-primary">{a.id}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">{i18n.tk(`assetType.${a.type}`)} · {a.site}</span>
                      </span>
                      {b ? <BookedChip booking={b} /> : <Pill tone="danger">{i18n.t('overview.notBooked')}</Pill>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title={i18n.t('overview.pendingTitle')} actions={<Link href="/approvals" className="text-[12px] font-medium text-primary hover:underline">{i18n.t('nav.approvals')}</Link>} bodyClassName="p-0">
          {pending.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title={i18n.t('overview.pendingEmpty')} body={i18n.t('overview.pendingEmptyBody')} compact />
          ) : (
            <ul className="divide-y divide-border/70">
              {pending.map((b) => (
                <li key={b.id}>
                  <Link href={`/approvals?booking=${b.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/60" data-testid={`row-pending-${b.id}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-semibold"><span className="font-mono text-primary">{b.id}</span> · {b.assetId}</span>
                      <span className="block text-[11.5px] text-muted-foreground">{i18n.formatDateTime(b.slotStart)} · {b.site}</span>
                    </span>
                    <CriticalityBadge criticality={ASSET_BY_ID[b.assetId].criticality} />
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={i18n.t('overview.custodyTitle')} subtitle={i18n.t('overview.custodySubtitle', { n: checkedOut.length })} bodyClassName="p-0">
          {checkedOut.length === 0 ? (
            <EmptyState icon={PackageOpen} title={i18n.t('overview.custodyEmpty')} body={i18n.t('overview.custodyEmptyBody')} compact />
          ) : (
            <ul className="divide-y divide-border/70">
              {checkedOut.map((a) => {
                const c = data.custody[a.id];
                return (
                  <li key={a.id}>
                    <Link href={`/assets/${a.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/60">
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[12.5px] font-semibold text-primary">{a.id}</span>
                        <span className="block text-[11.5px] text-muted-foreground">{c.holder} · {i18n.t('custody.returnBy', { date: i18n.formatDate(c.expectedReturn) })}</span>
                      </span>
                      <Pill tone="accent">{i18n.tk('custody.checked_out')}</Pill>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title={i18n.t('overview.activityTitle')} actions={<Link href="/audit" className="text-[12px] font-medium text-primary hover:underline">{i18n.t('nav.audit')}</Link>} bodyClassName="p-0">
          <ul className="divide-y divide-border/70">
            {data.audit.slice(-6).reverse().map((e) => (
              <li key={e.id} className="flex items-start gap-3 px-4 py-2.5">
                <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px]"><span className="font-semibold">{i18n.tk(`action.${e.action}`)}</span> · {i18n.auditRecord(e, data.integrations)}</span>
                  <span className="block truncate text-[11.5px] text-muted-foreground">{PERSON_BY_ID[e.personId].name} · {i18n.formatDateTime(e.timestamp)}</span>
                </span>
                {e.changes.find((c) => c.type === 'status' && c.after) && (
                  <StatusBadge status={e.changes.find((c) => c.type === 'status')!.after as 'draft'} />
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
