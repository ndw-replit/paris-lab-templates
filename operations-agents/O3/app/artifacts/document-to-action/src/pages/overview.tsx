import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlarmClock, CalendarDays, FileStack, Timer, ShieldAlert, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { TODAY, personName, type ApprovalStatus, type Obligation } from '@/data/seed';
import { daysBetween, daysFromToday, addDays } from '@/lib/format';
import { isReminderOverdue, scheduleDate, sortByDate } from '@/lib/obligations';
import { ApprovalDisplay, PageHeader, PersonChip, usePageTitle, EmptyState, overdueLabel } from '@/components/common';
import { cn } from '@/lib/utils';

type Horizon = '30' | '90' | '180' | 'all';

export default function OverviewPage() {
  usePageTitle('nav.overview');
  const ws = useWorkspace();
  const { t, date, money, short, tv } = useT();
  const [contractId, setContractId] = useState('c-rhone');
  const [horizon, setHorizon] = useState<Horizon>('180');
  const contract = ws.contracts.find((c) => c.id === contractId) ?? ws.contracts[0];
  const obs = ws.obligations.filter((o) => o.contractId === contract.id);
  const kt = contract.keyTerms;

  const trackedClauses = new Set(obs.map((o) => o.clauseRef)).size;
  const approved = obs.filter((o) => o.status === 'approved').length;
  const renewalDue = kt.renewalNoticeDue ?? (kt.noticeDays ? addDays(kt.termEnd, -kt.noticeDays + 1) : undefined);
  const renewalOb = obs.find((o) => o.dueDate && o.dueDate === renewalDue);
  const renewalDays = renewalDue ? daysFromToday(renewalDue) : null;

  const queue = ws.obligations.filter(isReminderOverdue).sort((a, b) => (a.reminderDate ?? '').localeCompare(b.reminderDate ?? ''));

  const horizonEnd = horizon === 'all' ? null : addDays(TODAY, Number(horizon));
  const dated = obs
    .filter((o) => o.scheduleType !== 'continuous' && scheduleDate(o))
    .filter((o) => !horizonEnd || (scheduleDate(o) as string) <= horizonEnd)
    .sort(sortByDate);
  const continuousCount = obs.filter((o) => o.scheduleType === 'continuous' || !scheduleDate(o)).length;

  const byOwner = useMemo(() => {
    const m = new Map<string, number>();
    obs.forEach((o) => m.set(o.ownerId, (m.get(o.ownerId) ?? 0) + 1));
    return Array.from(m.entries())
      .map(([id, n]) => ({ id, name: personName(id), n }))
      .sort((a, b) => b.n - a.n);
  }, [obs]);

  const pipeline: ApprovalStatus[] = ['draft', 'submitted', 'approved', 'rejected'];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('overview.eyebrow')}
        title={t('overview.heading')}
        actions={
          <>
            <div className="flex flex-col gap-1">
              <span className="eyebrow">{t('overview.contract')}</span>
              <Select value={contract.id} onValueChange={setContractId}>
                <SelectTrigger className="h-9 w-[280px] bg-card" data-testid="select-contract"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ws.contracts.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.counterparty}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="eyebrow">{t('overview.horizon')}</span>
              <div className="flex h-9 items-center rounded-md border bg-card p-0.5">
                {(['30', '90', '180', 'all'] as Horizon[]).map((h) => (
                  <button key={h} onClick={() => setHorizon(h)} className={cn('h-8 rounded px-2.5 text-[12px] font-medium transition-colors', horizon === h ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')} data-testid={`button-horizon-${h}`}>
                    {t(h === 'all' ? 'overview.hall' : (`overview.h${h}` as 'overview.h30'))}
                  </button>
                ))}
              </div>
            </div>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi i={0} icon={FileStack} label={t('kpi.tracked')} value={String(trackedClauses)} sub={t('kpi.trackedSub', { n: obs.length, a: approved })} testid="kpi-tracked" />
        <Kpi
          i={1}
          icon={CalendarDays}
          label={t('kpi.renewal')}
          value={renewalDue ? date(renewalDue) : '—'}
          sub={renewalDays !== null ? (renewalDays === 1 ? t('common.dayLeft') : renewalDays < 0 ? overdueLabel(t, -renewalDays) : t('common.daysLeft', { n: renewalDays })) : t('kpi.renewalNone')}
          alert={renewalOb && isReminderOverdue(renewalOb) ? t('kpi.reminderOverdue', { date: short(renewalOb.reminderDate!) }) : undefined}
          emphasis={renewalDays !== null && renewalDays <= 14 && renewalDays >= 0}
          onClick={renewalOb ? () => ws.openObligation(renewalOb.id) : undefined}
          testid="kpi-renewal"
        />
        <Kpi i={2} icon={Timer} label={t('kpi.response')} value={kt.responseHours ? t('kpi.responseValue', { n: kt.responseHours }) : '—'} sub={kt.coverage ?? t('common.notStated')} testid="kpi-response" />
        <Kpi i={3} icon={ShieldAlert} label={t('kpi.penaltyCap')} value={kt.annualPenaltyCap ? money(kt.annualPenaltyCap) : '—'} sub={kt.penaltyPerMiss ? t('kpi.perMiss', { amount: money(kt.penaltyPerMiss) }) : t('common.notStated')} testid="kpi-penalty" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Timeline */}
        <section className="rounded-xl border bg-card shadow-sm" data-testid="section-timeline">
          <div className="flex items-start justify-between gap-3 border-b px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-semibold">{t('timeline.title')}</h2>
              <p className="text-[12px] text-muted-foreground">{t('timeline.sub')}</p>
            </div>
            {continuousCount > 0 && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{t('timeline.continuousExcluded', { n: continuousCount })}</span>}
          </div>
          <Timeline items={dated} termEnd={kt.termEnd} horizonEnd={horizonEnd} />
        </section>

        {/* Immediate queue */}
        <section className="rounded-xl border border-[hsl(var(--danger)/0.25)] bg-card shadow-sm" data-testid="section-immediate-queue">
          <div className="flex items-center justify-between border-b px-5 py-3.5">
            <div>
              <h2 className="flex items-center gap-2 text-[14px] font-semibold">
                <AlarmClock className="h-4 w-4 text-[hsl(var(--danger))]" />
                {t('queue.title')}
                <span className="rounded-full bg-[hsl(var(--danger))] px-1.5 text-[11px] font-semibold text-white num">{queue.length}</span>
              </h2>
              <p className="text-[12px] text-muted-foreground">{t('queue.sub')}</p>
            </div>
          </div>
          {queue.length === 0 ? (
            <EmptyState icon={CheckCircle2} title={t('queue.empty')} />
          ) : (
            <ul className="divide-y">
              {queue.map((o, i) => (
                <QueueItem key={o.id} o={o} i={i} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5 shadow-sm" data-testid="section-owner-chart">
          <h2 className="text-[14px] font-semibold">{t('chart.byOwner')}</h2>
          <p className="mb-3 text-[12px] text-muted-foreground">{contract.counterparty}</p>
          <div style={{ height: Math.max(140, byOwner.length * 46) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byOwner} layout="vertical" margin={{ left: 8, right: 28, top: 4, bottom: 4 }}>
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} />
                <RTooltip cursor={{ fill: 'hsl(var(--accent) / 0.12)' }} contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }} formatter={(v: number) => [v, t('chart.count')]} />
                <Bar dataKey="n" radius={[0, 4, 4, 0]} barSize={18} label={{ position: 'right', fontSize: 12, fill: 'hsl(var(--foreground))', fontWeight: 600 }}>
                  {byOwner.map((b, i) => (
                    <Cell key={b.id} fill={i === 0 ? 'hsl(var(--chart-1))' : i === 1 ? 'hsl(var(--chart-2))' : 'hsl(var(--chart-3))'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-xl border bg-card p-5 shadow-sm" data-testid="section-pipeline">
          <h2 className="text-[14px] font-semibold">{t('pipeline.title')}</h2>
          <p className="mb-4 text-[12px] text-muted-foreground">{contract.counterparty}</p>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted">
            {pipeline.map((s) => {
              const n = obs.filter((o) => o.status === s).length;
              if (!n) return null;
              const color = { draft: 'bg-muted-foreground/40', submitted: 'bg-[hsl(var(--info))]', approved: 'bg-[hsl(var(--ok))]', rejected: 'bg-[hsl(var(--danger))]' }[s];
              return <motion.div key={s} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ width: `${(n / obs.length) * 100}%`, transformOrigin: 'left' }} className={color} />;
            })}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {pipeline.map((s) => (
              <div key={s} className="rounded-md border bg-background/60 p-2.5">
                <div className="text-[20px] font-semibold num" data-testid={`pipeline-${s}`}>{obs.filter((o) => o.status === s).length}</div>
                <div className="text-[11.5px] text-muted-foreground">{t(`status.${s}`)}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5">
            {obs.filter((o) => o.scheduleType === 'continuous').map((o) => (
              <button key={o.id} onClick={() => ws.openObligation(o.id)} className="row-hover flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12.5px]" data-testid={`continuous-${o.id}`}>
                <span className="flex items-center gap-2"><span className="font-mono text-[11px] text-muted-foreground">{o.clauseRef}</span>{o.title}</span>
                <span className="text-[11.5px] text-muted-foreground">{tv(o.recurrence)}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Kpi({ i, icon: Icon, label, value, sub, alert, emphasis, onClick, testid }: { i: number; icon: typeof FileStack; label: string; value: string; sub: string; alert?: string; emphasis?: boolean; onClick?: () => void; testid: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05, duration: 0.3 }}
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-card p-4 text-left shadow-sm transition-all',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md',
        emphasis && 'border-accent',
      )}
      data-testid={testid}
    >
      {emphasis && <span className="absolute inset-x-0 top-0 h-[3px] bg-accent" />}
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <Icon className="h-4 w-4 text-primary/60" />
      </div>
      <div className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.02em] text-primary num" data-testid={`${testid}-value`}>{value}</div>
      <div className="mt-1.5 text-[12.5px] text-muted-foreground">{sub}</div>
      {alert && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-[hsl(var(--danger-soft))] px-2 py-1 text-[11.5px] font-semibold text-[hsl(var(--danger))]" data-testid={`${testid}-alert`}>
          <AlarmClock className="h-3 w-3" />
          {alert}
        </div>
      )}
    </motion.button>
  );
}

function QueueItem({ o, i }: { o: Obligation; i: number }) {
  const ws = useWorkspace();
  const { t, date } = useT();
  const c = ws.contracts.find((x) => x.id === o.contractId);
  const late = -daysFromToday(o.reminderDate!);
  return (
    <motion.li initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
      <button onClick={() => ws.openObligation(o.id)} className="row-hover group flex w-full items-start gap-3 px-5 py-3 text-left" data-testid={`queue-item-${o.id}`}>
        <span className="mt-0.5 rounded bg-primary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary-foreground">{o.clauseRef}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">{o.title}</span>
          <span className="block truncate text-[11.5px] text-muted-foreground">{c?.counterparty}</span>
          <span className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="font-semibold text-[hsl(var(--danger))]">{overdueLabel(t, late)}</span>
            <span className="text-muted-foreground">{t('queue.reminderWas', { date: date(o.reminderDate) })}</span>
            <PersonChip id={o.ownerId} />
          </span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <ApprovalDisplay o={o} />
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </span>
      </button>
    </motion.li>
  );
}

function Timeline({ items, termEnd, horizonEnd }: { items: Obligation[]; termEnd: string; horizonEnd: string | null }) {
  const ws = useWorkspace();
  const { t, short, date } = useT();
  const start = '2026-11-01';
  const lastItem = items.reduce((m, o) => ((scheduleDate(o) as string) > m ? (scheduleDate(o) as string) : m), TODAY);
  const end = horizonEnd ?? addDays(lastItem > termEnd ? lastItem : termEnd, 20);
  const span = Math.max(1, daysBetween(start, end));
  const pct = (d: string) => Math.min(100, Math.max(0, (daysBetween(start, d) / span) * 100));
  const showExpiry = termEnd <= end && termEnd >= start;

  // month ticks
  const ticks: string[] = [];
  const d = new Date(2026, 10, 1);
  for (;;) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    if (iso > end) break;
    if (iso >= start) ticks.push(iso);
    d.setMonth(d.getMonth() + 1);
  }

  if (items.length === 0) return <EmptyState icon={CalendarDays} title={t('timeline.empty')} />;

  return (
    <div className="px-5 pb-4 pt-3">
      <div className="grid grid-cols-[210px_minmax(0,1fr)] gap-x-4">
        <div />
        <div className="relative h-6 border-b">
          {ticks.map((tk) => (
            <span key={tk} className="absolute top-0 -translate-x-1/2 text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground" style={{ left: `${pct(tk)}%` }}>
              {new Intl.DateTimeFormat(ws.lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short' }).format(new Date(`${tk}T00:00:00`))}
            </span>
          ))}
        </div>
        {items.map((o, i) => {
          const sd = scheduleDate(o) as string;
          const overdueRem = isReminderOverdue(o);
          return (
            <div key={o.id} className="contents">
              <button onClick={() => ws.openObligation(o.id)} className="row-hover flex min-w-0 items-center gap-2 rounded-md py-2 pr-2 text-left" data-testid={`timeline-label-${o.id}`}>
                <span className="font-mono text-[11px] text-muted-foreground">{o.clauseRef}</span>
                <span className="truncate text-[12.5px] font-medium">{o.title}</span>
              </button>
              <div className="relative h-10">
                {ticks.map((tk) => <span key={tk} className="absolute inset-y-0 w-px bg-border/60" style={{ left: `${pct(tk)}%` }} />)}
                <span className="absolute inset-y-0 w-px bg-primary/70" style={{ left: `${pct(TODAY)}%` }} />
                {showExpiry && <span className="absolute inset-y-0 w-[2px] bg-[hsl(var(--danger)/0.5)]" style={{ left: `${pct(termEnd)}%` }} />}
                {o.reminderDate && o.reminderDate >= start && (
                  <span className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,hsl(var(--muted-foreground)/0.5)_0_4px,transparent_4px_7px)]" style={{ left: `${pct(o.reminderDate)}%`, width: `${Math.max(0, pct(sd) - pct(o.reminderDate))}%` }} />
                )}
                {o.reminderDate && o.reminderDate >= start && o.reminderDate <= end && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className={cn('absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2', overdueRem ? 'border-[hsl(var(--danger))] bg-[hsl(var(--danger-soft))]' : 'border-muted-foreground bg-card')} style={{ left: `${pct(o.reminderDate)}%` }} />
                    </TooltipTrigger>
                    <TooltipContent className="text-xs">{t('timeline.reminder')}: {date(o.reminderDate)}</TooltipContent>
                  </Tooltip>
                )}
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15 + i * 0.05, type: 'spring', stiffness: 380, damping: 20 }}
                  onClick={() => ws.openObligation(o.id)}
                  className={cn(
                    'absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold shadow-sm transition-transform hover:scale-105',
                    o.requiresConfirmation ? 'border-dashed border-[hsl(var(--warn))] bg-[hsl(var(--warn-soft))] text-[hsl(var(--warn))]' : o.risk === 'high' ? 'border-primary bg-primary text-primary-foreground' : 'border-primary/30 bg-card text-primary',
                  )}
                  style={{ left: `${pct(sd)}%` }}
                  data-testid={`timeline-marker-${o.id}`}
                >
                  {o.nextMonthOnly ? date(sd, true) : short(sd)}
                  {o.requiresConfirmation && <span>?</span>}
                </motion.button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t pt-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-px bg-primary" />{t('timeline.today')} · {short(TODAY)}</span>
        {showExpiry && <span className="flex items-center gap-1.5" data-testid="timeline-expiry"><span className="h-3 w-[2px] bg-[hsl(var(--danger)/0.6)]" />{t('timeline.expiry')} · {date(termEnd)}</span>}
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rotate-45 border-2 border-muted-foreground" />{t('timeline.reminder')}</span>
        <span className="flex items-center gap-1.5"><span className="rounded-full border border-dashed border-[hsl(var(--warn))] bg-[hsl(var(--warn-soft))] px-1.5 text-[10px] font-semibold text-[hsl(var(--warn))]">?</span>{t('common.requiresConfirmation')}</span>
      </div>
    </div>
  );
}
