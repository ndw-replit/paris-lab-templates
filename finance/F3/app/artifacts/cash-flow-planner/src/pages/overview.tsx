import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { AlertTriangle, ArrowDownRight, ArrowRight, CalendarClock, Gauge, Landmark, Mail, TrendingDown } from 'lucide-react';
import { CashChart, ChartLegend } from '@/components/cash-chart';
import { Kpi, PageHeader, Panel, Pill, ScenarioSelect } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { CASH_FLOOR, EVIDENCE, RHONE_METRO_CONTRACT_WEEK, RHONE_METRO_MOVEMENT_ID } from '@/data/seed';
import { weekStartDate } from '@/domain/engine';
import { formatDate, formatEurK, formatEurM, formatSignedEurK } from '@/domain/format';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { selectScenario, useAnalysis, useScenario, useScenarios, useWorkspace } from '@/state/workspace';

export default function Overview() {
  const { t, lang, cause, scenarioName, scenarioDesc } = useT();
  const ws = useWorkspace();
  const scenarios = useScenarios();
  const scenario = useScenario(ws.selectedScenarioId) ?? scenarios[0];
  const analysis = useAnalysis(scenario.drivers)!;
  const baseSc = scenarios.find((s) => s.compareRole === 'base');
  const downSc = scenarios.find((s) => s.compareRole === 'downside');
  const baseA = useAnalysis(baseSc?.drivers);
  const downA = useAnalysis(downSc?.drivers);
  const [week, setWeek] = useState<number>(analysis.firstBreachWeek ?? analysis.minCashWeek);
  const w = analysis.weeks[week - 1];
  const rd = analysis.requiredDraw;
  const rhone = useMemo(() => analysis.weeks.flatMap((x) => x.movements).find((m) => m.id === RHONE_METRO_MOVEMENT_ID), [analysis]);
  const email = EVIDENCE.find((e) => e.id === 'ev-rhone-email');
  const topMovements = [...w.movements].sort((a, b) => b.amount - a.amount).slice(0, 6);

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader title={t('overview.title')} subtitle={t('overview.subtitle', { floor: formatEurM(CASH_FLOOR, lang, 1) })}>
        <ScenarioSelect scenarios={scenarios} value={scenario.id} onChange={selectScenario} />
      </PageHeader>
      <p className="-mt-2 mb-4 text-[12px] text-muted-foreground">{scenarioDesc(scenario)}</p>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi testId="kpi-min-cash" icon={TrendingDown} label={t('kpi.minCash')} value={formatEurM(analysis.minCash, lang)} sub={t('kpi.minCashSub', { week: analysis.minCashWeek })} tone={analysis.minCash < CASH_FLOOR ? 'bad' : 'good'} />
        <Kpi testId="kpi-first-breach" icon={AlertTriangle} delay={50} label={t('kpi.firstBreach')} value={analysis.firstBreachWeek ? t('common.weekN', { week: analysis.firstBreachWeek }) : t('kpi.noBreach')} sub={analysis.firstBreachWeek ? t('kpi.firstBreachSub', { date: formatDate(weekStartDate(analysis.firstBreachWeek), lang) }) : t('kpi.noBreachSub')} tone={analysis.firstBreachWeek ? 'bad' : 'good'} />
        <Kpi testId="kpi-weeks-below" icon={Gauge} delay={100} label={t('kpi.weeksBelow')} value={String(analysis.weeksBelowFloor)} sub={analysis.weeksBelowFloor ? t('kpi.weeksBelowSub', { amount: formatEurK(analysis.maxShortfall, lang) }) : t('kpi.weeksBelowNone')} tone={analysis.weeksBelowFloor ? 'bad' : 'good'} />
        <Kpi testId="kpi-required-draw" icon={Landmark} delay={150} label={t('kpi.requiredDraw')} value={formatEurK(rd.amount, lang)} sub={rd.amount > 0 && rd.drawWeek ? (rd.repayWeek ? t('kpi.requiredDrawSub', { draw: rd.drawWeek, repay: rd.repayWeek }) : t('kpi.requiredDrawSubOpen', { draw: rd.drawWeek })) : t('kpi.requiredDrawNone')} tone={rd.amount > 0 ? 'warn' : 'good'} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rise flex items-start gap-3 rounded-lg border border-accent/60 bg-accent/15 px-4 py-3" style={{ animationDelay: '200ms' }} data-testid="callout-decision-due">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          {analysis.decisionDueWeek ? (
            <div>
              <div className="text-[13px] font-semibold text-primary">{t('overview.decisionTitle', { week: analysis.decisionDueWeek })}</div>
              <div className="mt-0.5 text-[12px] text-primary/75">{t('overview.decisionBody', { week: analysis.decisionDueWeek, breach: analysis.preMitigation.firstBreachWeek ?? '', date: formatDate(weekStartDate(analysis.decisionDueWeek), lang) })}</div>
            </div>
          ) : (
            <div>
              <div className="text-[13px] font-semibold text-primary">{t('overview.decisionNone')}</div>
              <div className="mt-0.5 text-[12px] text-primary/75">{t('overview.decisionNoneBody')}</div>
            </div>
          )}
        </div>
        <div className="rise flex items-start gap-3 rounded-lg border border-card-border bg-card px-4 py-3" style={{ animationDelay: '250ms' }} data-testid="callout-rhone-evidence">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-primary">{t('overview.evidenceTitle', { week: rhone?.week ?? 9 })}</span>
              {rhone && rhone.week !== RHONE_METRO_CONTRACT_WEEK && <Pill tone="bad">{t('movementStatus.delayed')}</Pill>}
            </div>
            <div className="mt-0.5 text-[12px] text-muted-foreground">{t('overview.evidenceBody', { amount: formatEurK(rhone?.amount ?? 0, lang), contract: RHONE_METRO_CONTRACT_WEEK, week: rhone?.week ?? 9 })}</div>
            {email && <div className="mt-1 truncate text-[11.5px] text-muted-foreground">{email.from} · {formatDate(email.date, lang)} · “{email.subject}”</div>}
          </div>
          <Link href={`/movements?week=${RHONE_METRO_CONTRACT_WEEK}`} className="shrink-0 text-[12px] font-medium text-primary hover:underline" data-testid="link-rhone-evidence">{t('overview.evidenceLink')}</Link>
        </div>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title={t('overview.chartTitle')} action={<span className="text-[11px] text-muted-foreground">{t('overview.chartHint')}</span>}>
          <CashChart analysis={analysis} base={baseSc && baseSc.id !== scenario.id ? baseA : undefined} downside={downSc && downSc.id !== scenario.id ? downA : undefined} selectedWeek={week} onSelect={setWeek} height={300} />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <ChartLegend showBase={!!baseSc && baseSc.id !== scenario.id} showDownside={!!downSc && downSc.id !== scenario.id} />
          </div>
          <div className="mt-3 flex flex-wrap gap-1" data-testid="week-chips">
            {analysis.weeks.map((x) => (
              <button key={x.week} onClick={() => setWeek(x.week)} data-testid={`chip-week-${x.week}`}
                className={cn('num rounded border px-2 py-1 text-[11px] font-medium transition-colors',
                  x.week === week ? 'border-primary bg-primary text-primary-foreground' : x.belowFloor ? 'border-destructive/40 bg-destructive/8 text-destructive hover:bg-destructive/15' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary')}>
                {t('common.wk', { week: x.week })}
              </button>
            ))}
          </div>
        </Panel>

        <Panel
          title={<span className="flex items-center gap-2">{t('overview.inspect', { week })}<Pill tone={w.belowFloor ? 'bad' : 'good'}>{w.belowFloor ? t('overview.breach') : t('overview.clear')}</Pill></span>}
          bodyClass="p-0"
        >
          <div key={`${scenario.id}-${week}`} className="rise">
            <div className="px-4 pt-3 text-[11.5px] text-muted-foreground">{formatDate(w.weekStart, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {scenarioName(scenario)}</div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-[12.5px]">
              {[
                ['week.opening', formatEurM(w.opening, lang)],
                ['week.receipts', `+${formatEurK(w.receipts, lang)}`],
                ['week.payments', `−${formatEurK(w.payments, lang)}`],
                ['week.closing', formatEurM(w.closing, lang)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between border-b border-dashed border-border pb-1">
                  <dt className="text-muted-foreground">{t(k)}</dt>
                  <dd className="num font-semibold text-primary" data-testid={`text-inspect-${k.split('.')[1]}`}>{v}</dd>
                </div>
              ))}
              <div className="col-span-2 flex items-baseline justify-between">
                <dt className="text-muted-foreground">{t('week.headroom')}</dt>
                <dd className={cn('num text-[15px] font-semibold', w.headroom < 0 ? 'text-destructive' : 'text-[hsl(var(--positive))]')} data-testid="text-inspect-headroom">{formatSignedEurK(w.headroom, lang)}</dd>
              </div>
            </dl>
            <div className="border-t border-border px-4 py-3">
              <div className="label-caps mb-1.5">{t('overview.causes')}</div>
              <ul className="space-y-1">
                {w.causes.map((c, i) => (
                  <li key={i} className="flex gap-2 text-[12px] leading-snug"><ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-accent" />{cause(c)}</li>
                ))}
              </ul>
            </div>
            <div className="border-t border-border px-4 py-3">
              <div className="label-caps mb-1.5">{t('overview.topMovements')}</div>
              <ul className="space-y-1">
                {topMovements.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="flex min-w-0 items-center gap-1.5">
                      {m.type === 'receipt' ? <ArrowDownRight className="h-3 w-3 shrink-0 text-[hsl(var(--positive))]" /> : <ArrowDownRight className="h-3 w-3 shrink-0 -scale-x-100 rotate-180 text-destructive" />}
                      <span className="truncate">{m.counterparty ?? t(`category.${m.category}`)}</span>
                    </span>
                    <span className={cn('num shrink-0 font-medium', m.type === 'receipt' ? 'text-[hsl(var(--positive))]' : 'text-foreground')}>{m.type === 'receipt' ? '+' : '−'}{formatEurK(m.amount, lang, m.amount < 10 ? 1 : 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
              {w.belowFloor && (
                <Button asChild size="sm" data-testid="button-open-in-planner">
                  <Link href={`/planner?scenario=${scenario.id}&week=${week}`}>{t('overview.openInPlanner')}</Link>
                </Button>
              )}
              <Button asChild size="sm" variant="outline" data-testid="button-view-movements">
                <Link href={`/movements?week=${week}`}>{t('overview.viewMovements')}</Link>
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
