import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, ArrowUpRight, CalendarClock, CheckCheck, ClipboardList, Inbox, ListChecks, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader, Panel } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { RecBadge } from '@/components/badges';
import { AuditChange, auditRecord } from '@/pages/audit';
import { JOB, LOCATIONS, REQUISITIONS } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { MUST_HAVES, NICE_TO_HAVES, evaluate } from '@/lib/criteria';
import { fmtDate, fmtDateTime, fmtMonthYear } from '@/lib/format';
import { personById } from '@/lib/permissions';
import type { DecisionStatus, Recommendation } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

const STATUSES: DecisionStatus[] = ['draft', 'submitted', 'approved', 'rejected'];
const STATUS_COLOR: Record<DecisionStatus, string> = {
  draft: 'bg-chart-3/50',
  submitted: 'bg-accent',
  approved: 'bg-primary',
  rejected: 'bg-destructive/70',
};

function Kpi({ label, value, sub, onClick, accent, testId }: { label: string; value: number; sub: string; onClick?: () => void; accent?: boolean; testId: string }) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      className={cn(
        'group relative overflow-hidden rounded-lg border border-card-border bg-card px-4 py-3.5 text-left shadow-xs transition-all hover:-translate-y-px hover:border-primary/30 hover:shadow-md',
        accent && 'border-l-[3px] border-l-accent',
      )}
    >
      <div className="flex items-start justify-between">
        <p className="text-[11.5px] font-medium text-muted-foreground">{label}</p>
        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <p className="mt-1 text-[30px] font-semibold leading-none tracking-tight text-foreground tabular" data-testid={`${testId}-value`}>
        {value}
      </p>
      <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{sub}</p>
    </button>
  );
}

export default function Overview() {
  const { t, lang } = useI18n();
  const [, navigate] = useLocation();
  const { applications, ws, openApp } = useStore();
  const [reqId, setReqId] = useState(REQUISITIONS[0].id);
  const req = REQUISITIONS.find((r) => r.id === reqId)!;
  const apps = applications.filter((a) => a.requisitionId === reqId);

  const evals = apps.map((a) => ({ a, ev: evaluate(a) }));
  const received = apps.length;
  const mh = evals.filter((x) => x.ev.mustHavesMet).length;
  const br = evals.filter((x) => x.ev.brMatch).length;
  const decisions = apps.map((a) => ws.decisions[a.id]);
  const approved = decisions.filter((d) => d.status === 'approved').length;
  const submitted = decisions.filter((d) => d.status === 'submitted').length;

  const funnel = [
    { stage: 'received', label: t('funnel.received'), value: received },
    { stage: 'must_have', label: t('funnel.mustHave'), value: mh },
    { stage: 'br', label: t('funnel.br'), value: br },
  ];

  const recs: Recommendation[] = ['include', 'hold', 'exclude'];
  const recent = [...ws.audit].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
  const awaiting = decisions.filter((d) => d.status === 'submitted');

  const header = (
    <PageHeader
      eyebrow={t('overview.eyebrow')}
      title={t('overview.title')}
      description={t('overview.description')}
      actions={
        <>
          <Select value={reqId} onValueChange={setReqId}>
            <SelectTrigger className="h-8 w-[300px] bg-card text-[12.5px]" data-testid="select-requisition">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REQUISITIONS.map((r) => (
                <SelectItem key={r.id} value={r.id} className="text-[12.5px]">
                  {t(`req.${r.id}`)}
                  <span className="ml-2 font-mono text-[10px] text-muted-foreground">{r.id}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" className="h-8 gap-1.5" onClick={() => navigate('/shortlist?status=submitted')} data-testid="button-open-queue">
            <ListChecks className="h-3.5 w-3.5" />
            {t('overview.openQueue')}
            {submitted > 0 && <span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold text-accent-foreground tabular">{submitted}</span>}
          </Button>
        </>
      }
    />
  );

  if (apps.length === 0) {
    return (
      <div>
        {header}
        <Panel>
          <EmptyState
            icon={CalendarClock}
            title={t('overview.emptyReqTitle', { title: t(`req.${req.id}`) })}
            body={t('overview.emptyReqBody', { date: fmtMonthYear(req.openedOn, lang), site: req.site })}
            action={
              <Button size="sm" variant="outline" onClick={() => setReqId(REQUISITIONS[0].id)} data-testid="button-back-to-active-req">
                {t('overview.backToActive', { title: t(`req.${REQUISITIONS[0].id}`) })}
              </Button>
            }
            className="py-20"
          />
        </Panel>
      </div>
    );
  }

  const byLocation = LOCATIONS.map((loc) => {
    const list = evals.filter((x) => x.a.location === loc);
    return { loc, total: list.length, mh: list.filter((x) => x.ev.mustHavesMet).length };
  });
  const maxLoc = Math.max(...byLocation.map((l) => l.total));

  return (
    <div>
      {header}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi testId="kpi-received" label={t('kpi.received')} value={received} sub={t('kpi.receivedSub')} onClick={() => navigate('/applications?stage=received')} />
        <Kpi testId="kpi-musthave" label={t('kpi.mustHave')} value={mh} sub={t('kpi.mustHaveSub', { pct: ((mh / received) * 100).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 1 }) })} onClick={() => navigate('/applications?stage=must_have')} />
        <Kpi testId="kpi-br" label={t('kpi.br')} value={br} sub={t('kpi.brSub', { n: mh })} onClick={() => navigate('/applications?stage=br')} />
        <Kpi testId="kpi-approved" accent label={t('kpi.approved')} value={approved} sub={t('kpi.approvedSub', { n: submitted })} onClick={() => navigate('/shortlist?status=approved')} />
      </div>

      <div className="mt-4 grid grid-cols-12 gap-4">
        <Panel className="col-span-12 xl:col-span-7" title={t('funnel.title')} subtitle={t('funnel.subtitle')}>
          <div className="space-y-2.5 p-4">
            {funnel.map((f, i) => {
              const pct = received ? (f.value / received) * 100 : 0;
              return (
                <button
                  key={f.stage}
                  onClick={() => navigate(`/applications?stage=${f.stage}`)}
                  className="group grid w-full grid-cols-[150px_1fr_64px] items-center gap-3 rounded-md px-1 py-1 text-left transition-colors hover:bg-muted/60"
                  data-testid={`funnel-stage-${f.stage}`}
                >
                  <span className="text-[12.5px] font-medium text-foreground">{f.label}</span>
                  <span className="relative h-8 overflow-hidden rounded-[4px] bg-muted">
                    <span
                      className={cn('bar-grow absolute inset-y-0 left-0 rounded-[4px]', i === 0 ? 'bg-chart-3' : i === 1 ? 'bg-primary' : 'bg-accent')}
                      style={{ width: `${Math.max(pct, 2)}%`, animationDelay: `${i * 120}ms` }}
                    />
                    <span className={cn('absolute inset-y-0 left-2.5 flex items-center text-[12px] font-semibold tabular', i === 1 ? 'text-primary-foreground' : 'text-accent-foreground')}>
                      {f.value}
                    </span>
                  </span>
                  <span className="flex items-center justify-end gap-1 text-[11.5px] text-muted-foreground tabular">
                    {i === 0 ? '100%' : `${pct.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits: 1 })}%`}
                    <ArrowRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </button>
              );
            })}
            <p className="pt-1 text-[11px] text-muted-foreground">{t('funnel.hint')}</p>
          </div>
        </Panel>

        <Panel className="col-span-12 xl:col-span-5" title={t('status.title')} subtitle={t('status.subtitle')}>
          <div className="p-4">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {STATUSES.map((s) => {
                const n = decisions.filter((d) => d.status === s).length;
                return n ? <span key={s} className={cn('bar-grow h-full', STATUS_COLOR[s])} style={{ width: `${(n / decisions.length) * 100}%` }} /> : null;
              })}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => navigate(`/shortlist?status=${s}`)}
                  className="rounded-md border border-border/70 px-2.5 py-2 text-left transition-colors hover:border-primary/40"
                  data-testid={`status-count-${s}`}
                >
                  <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className={cn('h-2 w-2 rounded-sm', STATUS_COLOR[s])} />
                    {t(`status.${s}`)}
                  </span>
                  <span className="mt-0.5 block text-[18px] font-semibold tabular">{decisions.filter((d) => d.status === s).length}</span>
                </button>
              ))}
            </div>
            <table className="mt-4 w-full text-[12px]">
              <thead>
                <tr className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-1.5 text-left font-medium">{t('status.byRec')}</th>
                  {STATUSES.map((s) => (
                    <th key={s} className="pb-1.5 text-right font-medium">{t(`status.${s}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recs.map((r) => (
                  <tr key={r} className="border-t border-border/60">
                    <td className="py-1.5"><RecBadge rec={r} /></td>
                    {STATUSES.map((s) => {
                      const n = decisions.filter((d) => d.recommendation === r && d.status === s).length;
                      return (
                        <td key={s} className={cn('py-1.5 text-right tabular', n === 0 && 'text-muted-foreground/50')}>{n}</td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          className="col-span-12 xl:col-span-5"
          title={t('queue.title')}
          subtitle={t('queue.subtitle', { n: awaiting.length })}
          actions={
            <Link href="/shortlist?status=submitted" className="text-[11.5px] font-medium text-primary hover:underline" data-testid="link-queue-all">
              {t('common.viewAll')}
            </Link>
          }
        >
          {awaiting.length === 0 ? (
            <EmptyState icon={CheckCheck} title={t('queue.emptyTitle')} body={t('queue.emptyBody')} className="py-8" />
          ) : (
            <ul className="divide-y divide-border/60">
              {awaiting.map((d) => {
                const a = apps.find((x) => x.id === d.appId)!;
                return (
                  <li key={d.appId}>
                    <button onClick={() => openApp(d.appId, 'decision')} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/50" data-testid={`queue-item-${d.appId}`}>
                      <span className="font-mono text-[11px] text-muted-foreground">{d.appId}</span>
                      <span className="text-[12.5px] font-medium">{a.candidate}</span>
                      <RecBadge rec={d.recommendation} />
                      <span className="ml-auto text-right text-[11px] text-muted-foreground">
                        {personById(d.submittedBy)?.name}
                        <span className="block">{d.submittedAt && fmtDateTime(d.submittedAt, lang)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel
          className="col-span-12 xl:col-span-7"
          title={t('activity.title')}
          subtitle={t('activity.subtitle')}
          actions={
            <Link href="/audit" className="text-[11.5px] font-medium text-primary hover:underline" data-testid="link-activity-all">
              {t('common.viewAll')}
            </Link>
          }
        >
          <ul className="divide-y divide-border/60">
            {recent.map((e) => (
              <li key={e.id} className="grid grid-cols-[88px_1fr_auto] items-center gap-3 px-4 py-2 text-[12px]">
                <span className="text-[11px] text-muted-foreground tabular">{fmtDateTime(e.at, lang)}</span>
                <span className="min-w-0 truncate">
                  <span className="font-medium">{personById(e.personId)?.name}</span>
                  <span className="text-muted-foreground"> · {t(`action.${e.action}`)} · </span>
                  <span className="font-mono text-[11px]">{auditRecord(e.record, t)}</span>
                </span>
                <AuditChange entry={e} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="col-span-12 xl:col-span-7" title={t('criteria.title')} subtitle={t('criteria.subtitle', { id: JOB.requisitionId })}>
          <div className="grid grid-cols-2 gap-4 p-4">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('kind.must')}
              </p>
              <ul className="space-y-1.5">
                {MUST_HAVES.map((k) => {
                  const n = evals.filter((x) => x.ev.results[k] === 'pass').length;
                  return (
                    <li key={k} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-[12px]">
                      <span>{t(`crit.${k}`)}</span>
                      <span className="text-[11px] text-muted-foreground tabular">{t('criteria.passCount', { n, total: received })}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground">
                <Zap className="h-3.5 w-3.5" />
                {t('kind.nice')}
              </p>
              <ul className="space-y-1.5">
                {NICE_TO_HAVES.map((k) => {
                  const n = evals.filter((x) => x.ev.results[k] === 'pass').length;
                  const np = evals.filter((x) => x.ev.results[k] === 'not_provided').length;
                  return (
                    <li key={k} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-[12px]">
                      <span>{t(`crit.${k}`)}</span>
                      <span className="text-[11px] text-muted-foreground tabular">
                        {np === received ? t('criteria.notProvidedAll') : t('criteria.passCount', { n, total: received })}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{t('criteria.locationContext')}</p>
            </div>
          </div>
          <div className="border-t border-border/70 px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('evidence.jobDescription')}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-foreground/85">{JOB.description}</p>
          </div>
        </Panel>

        <Panel className="col-span-12 xl:col-span-5" title={t('location.title')} subtitle={t('location.subtitle')}>
          <div className="space-y-2.5 p-4">
            {byLocation.map((l) => (
              <button
                key={l.loc}
                onClick={() => navigate(`/applications?location=${encodeURIComponent(l.loc)}`)}
                className="grid w-full grid-cols-[100px_1fr_70px] items-center gap-3 rounded px-1 py-0.5 text-left hover:bg-muted/50"
                data-testid={`location-bar-${l.loc}`}
              >
                <span className="text-[12px]">{l.loc}</span>
                <span className="relative h-4 rounded-sm bg-muted">
                  <span className="bar-grow absolute inset-y-0 left-0 rounded-sm bg-chart-3/60" style={{ width: `${(l.total / maxLoc) * 100}%` }} />
                  <span className="bar-grow absolute inset-y-0 left-0 rounded-sm bg-primary" style={{ width: `${(l.mh / maxLoc) * 100}%`, animationDelay: '150ms' }} />
                </span>
                <span className="text-right text-[11px] text-muted-foreground tabular">{t('location.counts', { mh: l.mh, total: l.total })}</span>
              </button>
            ))}
            <div className="flex items-center gap-4 pt-1 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-chart-3/60" />{t('location.legendTotal')}</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-primary" />{t('location.legendMh')}</span>
            </div>
            <div className="mt-2 flex items-start gap-2 rounded-md bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
              <Inbox className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('location.window', { from: fmtDate('2026-11-12', lang), to: fmtDate('2026-11-26', lang) })}
            </div>
            <div className="flex items-start gap-2 rounded-md bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
              <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('location.note')}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
