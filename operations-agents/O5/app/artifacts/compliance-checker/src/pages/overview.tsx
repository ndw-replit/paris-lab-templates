import { useMemo } from 'react';
import { Link, useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, Panel, ApprovalBadge, Initials } from '@/components/common';
import { ReviewDateControl, StaleNotice } from '@/components/review-date';
import { RULES, type ApprovalStatus, type Rule } from '@/lib/types';
import { diffDays } from '@/lib/dates';
import { isPassingNow } from '@/lib/rules';
import { personName } from '@/data/seed';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ArrowRight, Building2, ShieldAlert, ShieldCheck, ListChecks } from 'lucide-react';

const NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const NUM_FR = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];

function Kpi({ label, value, sub, icon, tone, delay, testId }: { label: string; value: number; sub: string; icon: React.ReactNode; tone?: 'bad' | 'ok'; delay: number; testId: string }) {
  const { fmtNum } = useI18n();
  return (
    <div className="relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5 rise" style={{ animationDelay: delay + 'ms' }}>
      <span className={cn('absolute inset-x-0 top-0 h-[3px]', tone === 'bad' ? 'bg-brand-accent' : tone === 'ok' ? 'bg-ok/70' : 'bg-primary/80')} />
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
      </div>
      <div className="mt-2 text-[32px] font-semibold leading-none tracking-tight tabular" data-testid={testId}>{fmtNum(value)}</div>
      <div className="mt-1.5 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

export default function Overview() {
  const { t, tk, lang, fmtDate, fmtDateTime, fmtEur, fmtNum } = useI18n();
  const store = useStore();
  const [, navigate] = useLocation();
  const { summary, state } = store;
  const reviewDate = state.lastRun.reviewDate;
  const activeGaps = state.gaps.filter((g) => !g.resolvedAt && !isPassingNow(g, summary));
  const n = summary.fails;
  const word = (lang === 'fr' ? NUM_FR : NUM_EN)[n] ?? fmtNum(n);
  const ctaLabel = n === 0 ? t('overview.reviewNone') : n === 1 ? t('overview.reviewOne') : t('overview.reviewMany', { n: word });

  const chartData = RULES.map((r) => ({ rule: r, label: tk('rule.' + r), value: summary.byRule[r] }));
  const pipeline = (['draft', 'submitted', 'approved', 'rejected'] as ApprovalStatus[]).map((s) => ({ s, n: state.gaps.filter((g) => !g.resolvedAt && g.packet.approvalStatus === s).length }));
  const resolved = state.gaps.filter((g) => g.resolvedAt).length;
  const totalPipe = pipeline.reduce((a, b) => a + b.n, 0) + resolved;

  const upcoming = useMemo(
    () => [...state.suppliers].filter((s) => diffDays(state.selectedReviewDate, s.insuranceExpiry) <= 120).sort((a, b) => a.insuranceExpiry.localeCompare(b.insuranceExpiry)).slice(0, 7),
    [state.suppliers, state.selectedReviewDate],
  );
  const gapSupplierIds = new Set(Object.entries(summary.bySupplier).filter(([, rs]) => rs.some((r) => !r.pass)).map(([id]) => id));
  const totalSpend = state.suppliers.reduce((a, s) => a + s.annualSpend, 0);
  const gapSpend = state.suppliers.filter((s) => gapSupplierIds.has(s.id)).reduce((a, s) => a + s.annualSpend, 0);
  const share = totalSpend ? (gapSpend / totalSpend) * 100 : 0;
  const recent = [...state.audit].reverse().slice(0, 6);

  return (
    <div>
      <PageHeader
        title={t('overview.title')}
        subtitle={t('overview.subtitle', { date: fmtDate(reviewDate) })}
        actions={<ReviewDateControl />}
      />
      <StaleNotice />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi testId="kpi-suppliers" label={t('kpi.suppliers')} value={summary.suppliers} sub={t('kpi.suppliersSub')} icon={<Building2 />} delay={0} />
        <Kpi testId="kpi-gaps" label={t('kpi.withGaps')} value={summary.suppliersWithGaps} sub={t('kpi.withGapsSub', { n: summary.fails })} icon={<ShieldAlert />} tone="bad" delay={60} />
        <Kpi testId="kpi-compliant" label={t('kpi.compliant')} value={summary.compliant} sub={t('kpi.compliantSub', { pct: summary.suppliers ? ((summary.compliant / summary.suppliers) * 100).toFixed(1) : '0' })} icon={<ShieldCheck />} tone="ok" delay={120} />
        <Kpi testId="kpi-checks" label={t('kpi.checks')} value={summary.checks} sub={t('kpi.checksSub', { pass: summary.passes, fail: summary.fails })} icon={<ListChecks />} delay={180} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7 rise" title={t('overview.gapsByRule')} action={
          <Button size="sm" onClick={() => navigate('/remediation')} disabled={n === 0} data-testid="button-review-gaps">{ctaLabel}<ArrowRight className="size-3.5" /></Button>
        }>
          <div className="h-[220px]" data-testid="chart-gaps-by-rule">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -24 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <RTooltip cursor={{ fill: 'hsl(var(--accent))', opacity: 0.6 }} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 6, fontSize: 12 }} formatter={(v: number) => [v, t('overview.gaps')]} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(d: { rule?: Rule }) => d.rule && navigate('/suppliers?rule=' + d.rule + '&status=gap')}>
                  {chartData.map((d, i) => <Cell key={d.rule} fill={i === 0 ? 'hsl(var(--chart-1))' : i === 1 ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-3))'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-border pt-3">
            {chartData.map((d) => (
              <Link key={d.rule} href={'/suppliers?rule=' + d.rule + '&status=gap'} data-testid={'link-rule-' + d.rule} className="group rounded-md px-2 py-1 transition hover:bg-accent">
                <div className="text-xs text-muted-foreground group-hover:text-foreground">{d.label}</div>
                <div className="text-lg font-semibold tabular">{d.value}</div>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-5 rise" title={t('overview.pipeline')} action={<Link href="/review" className="text-xs text-primary hover:underline" data-testid="link-review-queue">{t('nav.review')}</Link>}>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
            {totalPipe > 0 && pipeline.map((p) => p.n > 0 && (
              <div key={p.s} className={cn('h-full transition-all duration-500', { draft: 'bg-primary/30', submitted: 'bg-brand-accent', approved: 'bg-ok/50', rejected: 'bg-bad/70' }[p.s])} style={{ width: (p.n / totalPipe) * 100 + '%' }} />
            ))}
            {resolved > 0 && <div className="h-full bg-ok" style={{ width: (resolved / totalPipe) * 100 + '%' }} />}
          </div>
          <ul className="mt-4 divide-y divide-border/70">
            {pipeline.map((p) => (
              <li key={p.s} className="flex items-center justify-between py-2">
                <ApprovalBadge status={p.s} />
                <span className="text-sm font-semibold tabular" data-testid={'pipeline-' + p.s}>{p.n}</span>
              </li>
            ))}
            <li className="flex items-center justify-between py-2">
              <span className="text-xs font-medium text-ok">{t('column.resolved')}</span>
              <span className="text-sm font-semibold tabular">{resolved}</span>
            </li>
          </ul>
          <div className="mt-2 rounded-md bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">{t('overview.openGaps', { n: activeGaps.length })}</div>
        </Panel>

        <Panel className="lg:col-span-7 rise" title={t('overview.upcoming')} bodyClass="p-0">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2 font-medium">{t('field.supplier')}</th><th className="px-2 py-2 font-medium">{t('field.site')}</th><th className="px-2 py-2 font-medium">{t('field.insuranceExpiry')}</th><th className="px-4 py-2 text-right font-medium">{t('overview.horizon')}</th>
            </tr></thead>
            <tbody>
              {upcoming.map((s) => {
                const d = diffDays(state.selectedReviewDate, s.insuranceExpiry);
                return (
                  <tr key={s.id} className="row-hover cursor-pointer border-b border-border/60 last:border-0" onClick={() => navigate('/suppliers?supplier=' + s.id)} data-testid={'row-upcoming-' + s.id}>
                    <td className="px-4 py-2"><span className="id-mono mr-2 text-muted-foreground">{s.id}</span>{s.name}</td>
                    <td className="px-2 py-2 text-xs text-muted-foreground">{s.site}</td>
                    <td className="px-2 py-2 tabular text-xs">{fmtDate(s.insuranceExpiry)}</td>
                    <td className={cn('px-4 py-2 text-right text-xs font-medium tabular', d < 0 ? 'text-bad' : d <= 30 ? 'text-warn' : 'text-muted-foreground')}>{d < 0 ? t('overview.expiredAgo', { n: -d }) : t('due.inDays', { n: d })}</td>
                  </tr>
                );
              })}
              {upcoming.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-xs text-muted-foreground">{t('overview.noUpcoming')}</td></tr>}
            </tbody>
          </table>
        </Panel>

        <div className="space-y-4 lg:col-span-5">
          <Panel className="rise" title={t('overview.spend')}>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-2xl font-semibold tabular" data-testid="text-gap-spend">{fmtEur(gapSpend)}</div>
                <div className="text-xs text-muted-foreground">{t('overview.spendSub', { pct: share.toFixed(1), total: fmtEur(totalSpend) })}</div>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand-accent transition-all duration-700" style={{ width: share + '%' }} /></div>
          </Panel>
          <Panel className="rise" title={t('overview.recent')} action={<Link href="/audit" className="text-xs text-primary hover:underline" data-testid="link-audit">{t('nav.audit')}</Link>}>
            <ul className="space-y-2.5">
              {recent.map((a) => (
                <li key={a.id} className="flex items-start gap-2.5 text-xs">
                  <Initials id={a.personId} />
                  <div className="min-w-0 flex-1">
                    <span className="font-medium">{personName(a.personId)}</span>{' '}
                    <span className="text-muted-foreground">{tk('auditVerb.' + a.action)}</span>{' '}
                    <span className="truncate">{a.recordType === 'integration' ? tk('integ.' + a.recordId + '.name') : a.recordType === 'workspace' || a.recordType === 'audit' ? '' : a.recordLabel}</span>
                  </div>
                  <span className="shrink-0 tabular text-muted-foreground">{fmtDateTime(a.ts)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
