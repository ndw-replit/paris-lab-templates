import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, CheckCircle2, Link2, MessageSquareText, PhoneOff, SearchX, TrendingUp } from 'lucide-react';
import { EmptyState, KpiCard, PageHeader, Panel, PersonAvatar, useAuditValue, fieldLabel } from '@/components/kit';
import { ThemeDrawer } from '@/components/theme-drawer';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useT } from '@/i18n/use-t';
import { PILOT_SITE_IDS } from '@/data/seed';
import { BOOKING_FLOW, useWorkspace } from '@/lib/store';
import type { ApprovalStatus, SiteType, ThemeId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { byNewest } from '@/lib/clock';

type SiteFilter = 'all' | SiteType;
const SITE_FILTERS: SiteFilter[] = ['all', 'office', 'station', 'hospital', 'school'];

export default function OverviewPage() {
  const { data } = useWorkspace();
  const { t, f, date } = useT();
  const renderValue = useAuditValue();
  const [site, setSite] = useState<SiteFilter>('all');
  const [openTheme, setOpenTheme] = useState<ThemeId | null>(null);

  const comments = useMemo(() => data.comments.filter((c) => site === 'all' || c.siteType === site), [data.comments, site]);
  const ranked = useMemo(() => {
    const m = new Map<ThemeId, number>();
    comments.forEach((c) => m.set(c.themeId, (m.get(c.themeId) ?? 0) + 1));
    return [...m.entries()]
      .map(([id, count]) => ({ id, name: t.themes[id], count }))
      .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  }, [comments, t]);
  const linked = new Set(comments.map((c) => c.backlogItemId).filter(Boolean)).size;
  const approved = data.briefs.filter((b) => b.status === 'approved').length;
  const pending = data.briefs.filter((b) => b.status === 'submitted').length;

  const baseline = data.buildings.filter((b) => PILOT_SITE_IDS.includes(b.id)).reduce((n, b) => n + b.phoneBookingsPerFortnight, 0);

  const pipeline: ApprovalStatus[] = ['draft', 'submitted', 'approved', 'rejected'];
  const pipeTone: Record<ApprovalStatus, string> = {
    draft: 'bg-[hsl(215_15%_70%)]',
    submitted: 'bg-[hsl(40_75%_55%)]',
    approved: 'bg-[hsl(158_40%_38%)]',
    rejected: 'bg-[hsl(6_55%_52%)]',
  };
  const recent = [...data.audit].sort((a, b) => byNewest(a.at, b.at) || b.id.localeCompare(a.id)).slice(0, 6);
  const maxBookings = Math.max(1, ...BOOKING_FLOW.map((s) => data.bookings.filter((b) => b.status === s).length));

  return (
    <div>
      <PageHeader
        eyebrow={t.app.tagline}
        title={t.overview.title}
        subtitle={t.overview.subtitle}
        actions={
          <ToggleGroup type="single" value={site} onValueChange={(v) => v && setSite(v as SiteFilter)} className="rounded-md border border-border bg-card p-0.5" data-testid="filter-site-type">
            {SITE_FILTERS.map((s) => (
              <ToggleGroupItem key={s} value={s} className="h-7 px-2.5 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid={`filter-site-${s}`}>
                {s === 'all' ? t.common.all : t.siteType[s]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        }
      />

      <div className="stagger grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label={t.overview.kpiComments} value={comments.length} icon={MessageSquareText} hint={t.overview.kpiCommentsHint} testId="kpi-comments" />
        <KpiCard label={t.overview.kpiTopThemes} icon={TrendingUp} testId="kpi-top-themes">
          {ranked.length === 0 ? (
            <div className="mt-2 text-[12px] text-muted-foreground">—</div>
          ) : (
            <ol className="mt-2 space-y-1">
              {ranked.slice(0, 3).map((r, i) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setOpenTheme(r.id)} className="flex w-full items-center gap-2 text-left text-[12.5px] hover:text-primary" data-testid={`kpi-theme-${r.id}`}>
                    <span className="w-3 text-[11px] text-muted-foreground tnum">{i + 1}</span>
                    <span className="flex-1 truncate">{r.name}</span>
                    <span className="font-semibold tnum">{r.count}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </KpiCard>
        <KpiCard label={t.overview.kpiLinked} value={linked} icon={Link2} hint={t.overview.kpiLinkedHint} testId="kpi-linked" />
        <KpiCard label={t.overview.kpiApproved} value={approved} icon={CheckCircle2} hint={f(t.overview.kpiApprovedHint, { count: pending })} testId="kpi-approved" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title={t.overview.chartTitle} hint={t.overview.chartHint} className="rise">
          {ranked.length === 0 ? (
            <EmptyState icon={SearchX} title={f(t.overview.noComments, { siteType: site === 'all' ? '' : t.siteType[site].toLowerCase() })} hint={t.overview.noCommentsHint} />
          ) : (
            <div style={{ height: Math.max(180, ranked.length * 40) }} data-testid="chart-themes">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ranked} layout="vertical" margin={{ left: 8, right: 36, top: 4, bottom: 4 }}>
                  <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="2 4" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                  <RTooltip
                    cursor={{ fill: 'hsl(var(--primary) / 0.05)' }}
                    contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))' }}
                    formatter={(v: number) => [f(t.common.commentsCount, { count: v }), '']}
                    separator=""
                  />
                  <Bar dataKey="count" radius={[0, 3, 3, 0]} barSize={20} cursor="pointer" onClick={(d: { id?: ThemeId }) => d.id && setOpenTheme(d.id)} isAnimationActive animationDuration={700}>
                    {ranked.map((r, i) => (
                      <Cell key={r.id} fill={i < 3 ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.35)'} />
                    ))}
                    <LabelList dataKey="count" position="right" style={{ fontSize: 12, fontWeight: 600, fill: 'hsl(var(--foreground))' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title={t.overview.phoneBaseline} className="rise">
            <div className="flex items-center gap-4">
              <div className="flex size-11 items-center justify-center rounded-full bg-accent/30">
                <PhoneOff className="size-5 text-primary" />
              </div>
              <div>
                <div className="flex items-baseline gap-2 tnum">
                  <span className="text-[26px] font-semibold leading-none">{baseline}</span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                  <span className="text-[26px] font-semibold leading-none text-[hsl(158_40%_32%)]">{Math.floor(baseline / 2)}</span>
                </div>
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  {f(t.overview.phoneBaselineHint, { count: PILOT_SITE_IDS.length, target: Math.floor(baseline / 2) })}
                </p>
              </div>
            </div>
          </Panel>
          <Panel title={t.overview.pipeline} actions={<Link href="/brief" className="text-[11.5px] text-primary hover:underline" data-testid="link-pipeline">{t.nav.brief}</Link>} className="rise">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {pipeline.map((s) => {
                const n = data.briefs.filter((b) => b.status === s).length;
                return n ? <div key={s} className={cn(pipeTone[s], 'transition-all')} style={{ width: `${(n / data.briefs.length) * 100}%` }} /> : null;
              })}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {pipeline.map((s) => (
                <div key={s}>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className={cn('size-2 rounded-full', pipeTone[s])} />
                    {t.approval[s]}
                  </div>
                  <div className="text-lg font-semibold tnum">{data.briefs.filter((b) => b.status === s).length}</div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title={t.overview.bookings} actions={<Link href="/booking" className="text-[11.5px] text-primary hover:underline">{t.nav.booking}</Link>} className="rise">
            <div className="space-y-1.5">
              {BOOKING_FLOW.map((s) => {
                const n = data.bookings.filter((b) => b.status === s).length;
                return (
                  <div key={s} className="grid grid-cols-[96px_1fr_24px] items-center gap-2 text-[12px]">
                    <span className="text-muted-foreground">{t.bookingStatus[s]}</span>
                    <div className="h-2 rounded-full bg-muted">
                      <div className="h-2 rounded-full bg-chart-2 transition-all" style={{ width: `${(n / maxBookings) * 100}%` }} />
                    </div>
                    <span className="text-right font-semibold tnum">{n}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        title={t.overview.activity}
        actions={<Link href="/audit" className="flex items-center gap-1 text-[11.5px] text-primary hover:underline" data-testid="link-audit">{t.overview.viewAudit}<ArrowRight className="size-3" /></Link>}
        className="mt-4 rise"
        bodyClassName="p-0"
      >
        <ul className="divide-y divide-border/70">
          {recent.map((a) => {
            const p = data.people.find((x) => x.id === a.personId);
            const c = a.changes[0];
            return (
              <li key={a.id} className="row-hover flex items-center gap-3 px-4 py-2 text-[12.5px]">
                <PersonAvatar person={p} size="xs" />
                <span className="w-[110px] shrink-0 truncate font-medium">{p?.name}</span>
                <span className="w-[130px] shrink-0 text-muted-foreground">{t.actions[a.action]}</span>
                <span className="min-w-0 flex-1 truncate">
                  {a.recordType === 'theme' ? t.themes[a.recordId as ThemeId] ?? a.recordLabel : a.recordLabel}
                  {c && (
                    <span className="text-muted-foreground">
                      {' '}· {fieldLabel(t, c.field)}: {renderValue(c, c.before)} → {renderValue(c, c.after)}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground tnum">{date(a.at, 'dateTime')}</span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <ThemeDrawer themeId={openTheme} onClose={() => setOpenTheme(null)} />
    </div>
  );
}
