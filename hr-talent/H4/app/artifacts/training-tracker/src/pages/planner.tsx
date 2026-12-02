import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CalendarCheck2, ChevronLeft, ChevronRight, MousePointerClick, Send, Check, X, Users } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { courseSessions, planningOwners, publicHolidays, trainingRecords } from '@/data/seed';
import { addDays, checkPermission, CLASH_CODES, lapseDays, monthKey, planIssues, recordById, sessionSeatsUsed, startOfWeek, toUtc, weekday } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { ownerName, useWorkspace } from '@/state/workspace';
import { EmptyState, GuardedButton, IssueMarkers, PageHeader, Panel, Pill, PlanStatusBadge } from '@/components/kit';
import { PlanPanel, type ExternalDate } from '@/components/plan-editor';
import { RejectDialog } from '@/components/reject-dialog';
import { cn } from '@/lib/utils';

function shiftMonth(m: string, delta: number): string {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export default function PlannerPage() {
  const tr = useT();
  const { t, fmtDate, fmtMonth, fmtWeekday } = tr;
  const ws = useWorkspace();
  const { state, person } = ws;
  const { toast } = useToast();
  const [month, setMonth] = useState('2026-12');
  const [team, setTeam] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [externalDate, setExternalDate] = useState<ExternalDate | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);

  const plans = state.renewalPlans;
  const selectedPlan = plans.find((p) => p.id === selected) ?? null;
  const selectedRecord = selectedPlan ? recordById(selectedPlan.recordId) : undefined;

  const queue = useMemo(
    () =>
      plans
        .map((p) => ({ p, r: recordById(p.recordId)! }))
        .filter(({ p }) => team === 'all' || (team === 'unassigned' ? !p.ownerId : p.ownerId === team))
        .sort((a, b) => a.r.expires.localeCompare(b.r.expires) || a.r.employee.localeCompare(b.r.employee)),
    [plans, team],
  );

  const attention = plans
    .map((p) => ({ p, r: recordById(p.recordId)!, issues: planIssues(p, plans) }))
    .filter((x) => x.issues.some((i) => i === 'after_expiry' || CLASH_CODES.includes(i)));

  // calendar grid
  const first = `${month}-01`;
  const gridStart = startOfWeek(first);
  const nextMonthFirst = `${shiftMonth(month, 1)}-01`;
  const days: string[] = [];
  for (let d = gridStart; toUtc(d) < toUtc(nextMonthFirst) || weekday(d) !== 1; d = addDays(d, 1)) days.push(d);

  const pickDate = (date: string) => {
    if (!selectedPlan || !selectedRecord) return;
    const can = checkPermission(person, 'edit_plan', selectedPlan, selectedRecord);
    if (!can.allowed) {
      toast({ title: t('planner.cantEdit'), description: can.reasons.map((r) => t(`reason.${r}`)).join(' · ') });
      return;
    }
    setExternalDate({ date, nonce: Date.now() });
    toast({ title: t('planner.dateSet', { date: fmtDate(date) }), description: t('planner.dateSetBody') });
  };

  const select = (id: string) => {
    setSelected(id);
    setExternalDate(null);
  };

  return (
    <div>
      <PageHeader eyebrow="Microsoft 365 · Workday" title={t('planner.title')} description={t('planner.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Users className="size-4 text-muted-foreground" />
            <Select value={team} onValueChange={setTeam}>
              <SelectTrigger className="h-9 w-[220px] bg-card" data-testid="filter-team"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('planner.allTeams')}</SelectItem>
                <SelectItem value="unassigned">{t('common.unassigned')}</SelectItem>
                {planningOwners.map((o) => <SelectItem key={o.id} value={o.id}>{o.name} · {t(`owner.title.${o.titleKey}`)}{o.site ? `, ${o.site}` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <div className={cn('rounded-xl border p-3.5 mb-4 flex items-start gap-3', attention.length ? 'border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger)/0.05)]' : 'bg-card')} data-testid="planner-attention">
        <AlertTriangle className={cn('size-4 mt-0.5 shrink-0', attention.length ? 'text-[hsl(var(--danger))]' : 'text-muted-foreground')} />
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold">{attention.length ? t('planner.attention', { n: attention.length }) : t('planner.attentionNone')}</div>
          {attention.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {attention.map(({ p, r, issues }) => (
                <button key={p.id} onClick={() => select(p.id)} className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs hover:border-primary/40 transition-colors" data-testid={`attention-${p.id}`}>
                  <span className="font-medium">{r.employee}</span>
                  <span className="text-muted-foreground tnum">{fmtDate(p.proposedDate)}</span>
                  <IssueMarkers issues={issues} lapse={lapseDays(p, r)} compact />
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="hidden lg:flex max-w-[360px] text-[11.5px] text-muted-foreground items-start gap-1.5"><CalendarCheck2 className="size-3.5 mt-px shrink-0 text-primary" />{t('approval.meaning')}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-4 mb-4">
        <Panel
          title={<span className="text-base capitalize">{fmtMonth(month)}</span>}
          actions={
            <div className="flex items-center gap-1">
              <button onClick={() => setMonth((m) => shiftMonth(m, -1))} className="grid place-items-center size-8 rounded-md border hover:bg-secondary" aria-label={t('planner.prev')} data-testid="button-prev-month"><ChevronLeft className="size-4" /></button>
              <button onClick={() => setMonth((m) => shiftMonth(m, 1))} className="grid place-items-center size-8 rounded-md border hover:bg-secondary" aria-label={t('planner.next')} data-testid="button-next-month"><ChevronRight className="size-4" /></button>
            </div>
          }
          hint={
            <span className="flex flex-wrap gap-3 mt-1">
              <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[hsl(var(--danger))]" />{t('planner.legendExpiry')}</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-primary" />{t('planner.legendBooking')}</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[hsl(var(--accent))]" />{t('planner.legendSession')}</span>
              <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[repeating-linear-gradient(45deg,hsl(var(--border)),hsl(var(--border))_2px,transparent_2px,transparent_4px)] border" />{t('planner.legendNonWorking')}</span>
            </span>
          }
        >
          <div className="grid grid-cols-7 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            {days.slice(0, 7).map((d) => <div key={d} className="px-1.5">{fmtWeekday(d)}</div>)}
          </div>
          <motion.div key={month} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="grid grid-cols-7 gap-1" data-testid="planner-calendar">
            {days.map((d) => {
              const inMonth = monthKey(d) === month;
              const wd = weekday(d);
              const nonWorking = wd === 0 || wd === 6 || publicHolidays.includes(d);
              const expiries = trainingRecords.filter((r) => r.expires === d);
              const bookings = plans.filter((p) => p.proposedDate === d);
              const sessions = courseSessions.filter((s) => s.date === d);
              const isToday = d === state.asOfDate;
              const pending = externalDate?.date === d && selectedPlan;
              const items = [
                ...expiries.map((r) => ({ k: `e-${r.id}`, kind: 'expiry' as const, label: r.employee, sub: r.course, onClick: undefined as undefined | (() => void), hl: selectedRecord?.id === r.id })),
                ...bookings.map((p) => {
                  const r = recordById(p.recordId)!;
                  const bad = planIssues(p, plans).some((i) => i === 'after_expiry' || CLASH_CODES.includes(i));
                  return { k: `b-${p.id}`, kind: bad ? ('bad' as const) : ('booking' as const), label: r.employee, sub: r.course, onClick: () => select(p.id), hl: selected === p.id };
                }),
                ...sessions.map((s) => {
                  const used = sessionSeatsUsed(s, plans);
                  return { k: `s-${s.id}`, kind: 'session' as const, label: s.course, sub: `${s.site} · ${used}/${s.capacity}`, onClick: () => pickDate(s.date), hl: selectedRecord?.course === s.course };
                }),
              ];
              const shown = items.slice(0, 4);
              return (
                <div key={d} role="button" tabIndex={0} onClick={() => pickDate(d)} onKeyDown={(e) => e.key === 'Enter' && pickDate(d)} data-testid={`day-${d}`}
                  className={cn('group relative min-h-[104px] rounded-lg border p-1.5 text-left transition-all',
                    inMonth ? 'bg-card' : 'bg-transparent opacity-45',
                    nonWorking && 'bg-[repeating-linear-gradient(135deg,hsl(var(--secondary)),hsl(var(--secondary))_6px,hsl(var(--card))_6px,hsl(var(--card))_12px)]',
                    selectedPlan ? 'cursor-pointer hover:border-primary hover:shadow-[0_0_0_1px_hsl(var(--primary))]' : '',
                    pending && 'border-primary shadow-[0_0_0_2px_hsl(var(--primary))]')}>
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className={cn('shrink-0 text-[11.5px] tnum font-semibold grid place-items-center size-5 rounded-full', isToday && 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]')}>{Number(d.slice(8))}</span>
                    {publicHolidays.includes(d) && <span className="mt-0.5 rounded bg-card/90 px-1 text-[9.5px] leading-tight text-right text-muted-foreground">{t('planner.publicHoliday')}</span>}
                  </div>
                  <div className="space-y-0.5">
                    {shown.map((it) => (
                      <div key={it.k} title={`${it.label} · ${it.sub}`}
                        onClick={it.onClick ? (e) => { e.stopPropagation(); it.onClick!(); } : undefined}
                        className={cn('truncate rounded px-1 py-[1px] text-[10.5px] leading-[14px] border-l-2',
                          it.kind === 'expiry' && 'bg-[hsl(var(--danger)/0.08)] border-[hsl(var(--danger))] text-[hsl(var(--danger))]',
                          it.kind === 'booking' && 'bg-[hsl(var(--primary-soft))] border-primary text-primary font-medium cursor-pointer',
                          it.kind === 'bad' && 'bg-[hsl(var(--danger)/0.12)] border-[hsl(var(--danger))] text-[hsl(var(--danger))] font-semibold cursor-pointer',
                          it.kind === 'session' && 'bg-[hsl(var(--accent-soft))] border-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] cursor-pointer hover:brightness-95',
                          it.hl && 'ring-1 ring-primary')}>
                        {it.label}
                      </div>
                    ))}
                    {items.length > 4 && <div className="text-[10px] text-muted-foreground px-1">{t('planner.more', { n: items.length - 4 })}</div>}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </Panel>

        <Panel title={selectedRecord ? `${selectedRecord.employee} · ${selectedRecord.course}` : t('planner.select')}
          hint={selectedRecord ? t('planner.clickHint', { name: selectedRecord.employee }) : undefined} className="xl:max-h-[calc(100dvh-8rem)] xl:overflow-y-auto scrollbar-thin xl:sticky xl:top-20 self-start">
          {selectedRecord ? (
            <PlanPanel recordId={selectedRecord.id} externalDate={externalDate} />
          ) : (
            <EmptyState icon={<MousePointerClick className="size-5" />} title={t('planner.select')} body={t('planner.selectHint')} />
          )}
        </Panel>
      </div>

      <Panel title={t('planner.queue')} hint={t('planner.queueCount', { n: queue.length })} bodyClassName="px-0 pb-0">
        {queue.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title={t('planner.empty')} body={t('planner.emptyBody')} />
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-[12.5px] min-w-[1000px]">
              <thead className="bg-secondary/60 text-[11.5px] text-muted-foreground border-y">
                <tr>
                  {(['common.employee', 'common.course', 'common.expires', 'common.proposedDate', 'common.owner', 'common.status', 'common.actions'] as const).map((k) => (
                    <th key={k} className={cn('px-3 py-2.5 text-left font-medium', k === 'common.actions' && 'text-right pr-5')}>{t(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queue.map(({ p, r }) => {
                  const issues = planIssues(p, plans);
                  const submitC = checkPermission(person, 'submit_plan', p, r);
                  const approveC = checkPermission(person, 'approve_plan', p, r);
                  const rejectC = checkPermission(person, 'reject_plan', p, r);
                  return (
                    <tr key={p.id} onClick={() => select(p.id)} data-testid={`row-plan-${p.id}`}
                      className={cn('border-b last:border-0 cursor-pointer transition-colors hover:bg-[hsl(var(--primary-soft)/0.6)]', selected === p.id && 'bg-[hsl(var(--primary-soft))]')}>
                      <td className="px-3 py-2.5"><div className="font-medium">{r.employee}</div><div className="text-[11px] font-mono text-muted-foreground">{p.id}</div></td>
                      <td className="px-3 py-2.5">{r.course}</td>
                      <td className="px-3 py-2.5 tnum">{fmtDate(r.expires)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={cn('tnum', !p.proposedDate && 'text-muted-foreground italic')}>{p.proposedDate ? fmtDate(p.proposedDate) : t('common.notSet')}</span>
                          <IssueMarkers issues={issues} lapse={lapseDays(p, r)} compact />
                        </div>
                      </td>
                      <td className="px-3 py-2.5">{ownerName(p.ownerId) ?? <span className="text-muted-foreground italic">{t('common.unassigned')}</span>}</td>
                      <td className="px-3 py-2.5"><PlanStatusBadge status={p.status} /></td>
                      <td className="px-3 py-2 pr-5" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1.5">
                          <GuardedButton check={submitC} size="sm" variant="outline" className="h-7 px-2.5" data-testid={`button-submit-${p.id}`}
                            onClick={() => { ws.submitPlan(p.id, null); toast({ title: t('plan.submitted'), description: t('plan.submittedBody', { id: p.id }) }); }}>
                            <Send />{t('plan.submit')}
                          </GuardedButton>
                          <GuardedButton check={approveC} size="sm" variant="outline" className="h-7 px-2.5 text-[hsl(var(--ok))]" data-testid={`button-approve-${p.id}`}
                            onClick={() => { ws.approvePlan(p.id); toast({ title: t('plan.approved'), description: t('plan.approvedBody', { id: p.id }) }); }}>
                            <Check />{t('plan.approve')}
                          </GuardedButton>
                          <GuardedButton check={rejectC} size="sm" variant="outline" className="h-7 px-2.5 text-[hsl(var(--danger))]" data-testid={`button-reject-${p.id}`}
                            onClick={() => setRejectId(p.id)}>
                            <X />{t('plan.reject')}
                          </GuardedButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted-foreground">
        <Pill tone="gold">{t('approval.title')}</Pill>{t('approval.meaning')}
      </div>

      <RejectDialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)} planId={rejectId} />
    </div>
  );
}
