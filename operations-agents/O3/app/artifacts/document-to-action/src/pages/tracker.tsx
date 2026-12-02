import { useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { AlarmClock, CalendarDays, ChevronLeft, ChevronRight, ListChecks, Table2, UserCog, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { PEOPLE, TODAY, type ApprovalStatus, type ExecStatus, type Obligation } from '@/data/seed';
import { addDays } from '@/lib/format';
import { defaultReminder, isReminderOverdue, scheduleDate, sortByDate } from '@/lib/obligations';
import { ApprovalDisplay, EmptyState, ExecBadge, PageHeader, PermButton, PersonChip, ReminderCell, ScheduleCell, usePageTitle } from '@/components/common';
import { ExecutionDialog } from '@/components/workflow';
import { cn } from '@/lib/utils';

type Window = 'all' | '30' | '90' | 'overdue';

export default function TrackerPage() {
  usePageTitle('nav.tracker');
  const ws = useWorkspace();
  const { t, date } = useT();
  const search = useSearch();
  const ownerParam = new URLSearchParams(search).get('owner');
  const [view, setView] = useState<'table' | 'calendar'>('table');
  const [contract, setContract] = useState('all');
  const [owner, setOwner] = useState<string>(ownerParam ?? 'all');
  const [win, setWin] = useState<Window>('all');
  const [exec, setExec] = useState<'all' | ExecStatus>('all');
  const [approval, setApproval] = useState<'all' | ApprovalStatus>('all');
  const [assignId, setAssignId] = useState<string | null>(null);
  const [execId, setExecId] = useState<string | null>(null);
  const [lastOwnerParam, setLastOwnerParam] = useState(ownerParam);
  if (ownerParam !== lastOwnerParam) {
    setLastOwnerParam(ownerParam);
    if (ownerParam) setOwner(ownerParam);
  }

  const rows = useMemo(() => {
    return ws.obligations
      .filter((o) => contract === 'all' || o.contractId === contract)
      .filter((o) => owner === 'all' || o.ownerId === owner)
      .filter((o) => exec === 'all' || (o.status === 'approved' && o.execution === exec))
      .filter((o) => approval === 'all' || o.status === approval)
      .filter((o) => {
        if (win === 'all') return true;
        if (win === 'overdue') return isReminderOverdue(o);
        const d = scheduleDate(o);
        return !!d && d >= TODAY && d <= addDays(TODAY, Number(win));
      })
      .sort(sortByDate);
  }, [ws.obligations, contract, owner, exec, approval, win]);

  const queue = ws.obligations.filter(isReminderOverdue).sort((a, b) => (a.reminderDate ?? '').localeCompare(b.reminderDate ?? ''));
  const cname = (id: string) => ws.contracts.find((c) => c.id === id)?.counterparty ?? '';
  const assignOb = ws.obligations.find((o) => o.id === assignId);
  const execOb = ws.obligations.find((o) => o.id === execId);
  const clear = () => { setContract('all'); setOwner('all'); setWin('all'); setExec('all'); setApproval('all'); };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t('nav.tracker')}
        title={t('tracker.heading')}
        actions={
          <div className="flex h-9 items-center rounded-md border bg-card p-0.5">
            {(['table', 'calendar'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cn('flex h-8 items-center gap-1.5 rounded px-3 text-[12.5px] font-medium transition-colors', view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')} data-testid={`button-view-${v}`}>
                {v === 'table' ? <Table2 className="h-3.5 w-3.5" /> : <CalendarDays className="h-3.5 w-3.5" />}
                {t(v === 'table' ? 'tracker.table' : 'tracker.calendar')}
              </button>
            ))}
          </div>
        }
      />

      {/* Immediate queue */}
      <section className="overflow-hidden rounded-xl border border-[hsl(var(--danger)/0.25)] bg-card" data-testid="panel-immediate-queue">
        <div className="flex items-center gap-2 border-b bg-[hsl(var(--danger-soft))]/60 px-4 py-2.5">
          <AlarmClock className="h-4 w-4 text-[hsl(var(--danger))]" />
          <span className="text-[13px] font-semibold">{t('queue.title')}</span>
          <span className="rounded-full bg-[hsl(var(--danger))] px-1.5 text-[11px] font-semibold text-white num">{queue.length}</span>
          <span className="text-[12px] text-muted-foreground">· {t('queue.sub')}</span>
        </div>
        {queue.length === 0 ? (
          <div className="px-4 py-3 text-[12.5px] text-muted-foreground">{t('queue.empty')}</div>
        ) : (
          <div className="grid grid-cols-1 divide-y md:grid-cols-2 md:divide-x md:divide-y-0">
            {queue.map((o) => (
              <button key={o.id} onClick={() => ws.openObligation(o.id)} className="row-hover flex items-center gap-3 px-4 py-2.5 text-left" data-testid={`queue-${o.id}`}>
                <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-primary-foreground">{o.clauseRef}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{o.title}</span>
                  <span className="block truncate text-[11.5px] text-muted-foreground">{cname(o.contractId)} · {t('queue.reminderWas', { date: date(o.reminderDate) })}</span>
                </span>
                <PersonChip id={o.ownerId} />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label={t('field.contract')} value={contract} onChange={setContract} testid="filter-contract" options={[{ v: 'all', l: t('common.all') }, ...ws.contracts.map((c) => ({ v: c.id, l: c.counterparty }))]} />
        <FilterSelect label={t('field.owner')} value={owner} onChange={setOwner} testid="filter-owner" options={[{ v: 'all', l: t('common.all') }, ...PEOPLE.map((p) => ({ v: p.id, l: p.name }))]} />
        <FilterSelect label={t('field.window')} value={win} onChange={(v) => setWin(v as Window)} testid="filter-window" options={[{ v: 'all', l: t('common.all') }, { v: '30', l: t('tracker.w30') }, { v: '90', l: t('tracker.w90') }, { v: 'overdue', l: t('tracker.wOverdue') }]} />
        <FilterSelect label={t('field.execution')} value={exec} onChange={(v) => setExec(v as typeof exec)} testid="filter-execution" options={[{ v: 'all', l: t('common.all') }, ...(['open', 'in_progress', 'done'] as ExecStatus[]).map((s) => ({ v: s, l: t(`exec.${s}`) }))]} />
        <FilterSelect label={t('tracker.approval')} value={approval} onChange={(v) => setApproval(v as typeof approval)} testid="filter-approval" options={[{ v: 'all', l: t('common.all') }, ...(['draft', 'submitted', 'approved', 'rejected'] as ApprovalStatus[]).map((s) => ({ v: s, l: t(`status.${s}`) }))]} />
        <Button variant="ghost" size="sm" onClick={clear} data-testid="button-clear-tracker-filters">{t('common.clear')}</Button>
        <span className="ml-auto text-[12px] text-muted-foreground num">{t('common.showing', { n: rows.length, total: ws.obligations.length })}</span>
      </div>

      {view === 'table' ? (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          <table className="w-full min-w-[900px] text-[12.5px] 2xl:min-w-[1040px]" data-testid="table-tracker">
            <thead className="border-b bg-muted/40 text-[11px] font-semibold text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 text-left">{t('field.clause')}</th>
                <th className="px-3 py-2.5 text-left">{t('field.task')}</th>
                <th className="px-3 py-2.5 text-left">{t('field.dueOrRecurrence')}</th>
                <th className="hidden px-3 py-2.5 text-left 2xl:table-cell">{t('field.reminderDate')}</th>
                <th className="px-3 py-2.5 text-left">{t('field.owner')}</th>
                <th className="px-3 py-2.5 text-left">{t('field.penalty')}</th>
                <th className="px-3 py-2.5 text-left">{t('tracker.approval')} / {t('field.execution')}</th>
                <th className="w-[84px] px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((o, i) => (
                <motion.tr key={o.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.015 }} className="row-hover cursor-pointer align-top" onClick={() => ws.openObligation(o.id)} data-testid={`row-obligation-${o.id}`}>
                  <td className="w-[120px] px-3 py-2.5">
                    <div className="font-mono text-[11.5px] font-semibold text-primary">{o.clauseRef}</div>
                    <div className="max-w-[110px] truncate text-[11px] text-muted-foreground" title={cname(o.contractId)}>{cname(o.contractId)}</div>
                  </td>
                  <td className="min-w-[220px] max-w-[300px] px-3 py-2.5">
                    <div className="font-medium">{o.title}</div>
                    <div className="line-clamp-2 text-[11.5px] text-muted-foreground">{o.task}</div>
                  </td>
                  <td className="min-w-[130px] px-3 py-2.5">
                    <ScheduleCell o={o} />
                    {o.scheduleType !== 'continuous' && o.reminderDate && (
                      <div className="mt-1 text-[11px] 2xl:hidden">
                        <span className="text-muted-foreground">{t('field.reminderDate')}: </span>
                        <ReminderCell o={o} />
                      </div>
                    )}
                  </td>
                  <td className="hidden px-3 py-2.5 2xl:table-cell"><ReminderCell o={o} /></td>
                  <td className="px-3 py-2.5"><PersonChip id={o.ownerId} /></td>
                  <td className="max-w-[180px] px-3 py-2.5 text-[11.5px] text-muted-foreground">{o.penalty ?? '—'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-col items-start gap-1">
                      <ApprovalDisplay o={o} />
                      {o.status === 'approved' && <ExecBadge status={o.execution} />}
                    </div>
                  </td>
                  <td className="px-2 py-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-0.5">
                      <PermButton action="editObligation" record={o} size="icon" variant="ghost" className="h-7 w-auto min-w-7 px-1.5" label={t('tracker.assign')} onClick={() => setAssignId(o.id)} data-testid={`button-assign-${o.id}`}>
                        <UserCog className="h-3.5 w-3.5" />
                      </PermButton>
                      {o.status === 'approved' && (
                        <PermButton action="updateExecution" record={o} size="icon" variant="ghost" className="h-7 w-auto min-w-7 px-1.5" label={t('exec.update')} onClick={() => setExecId(o.id)} data-testid={`button-exec-${o.id}`}>
                          <PlayCircle className="h-3.5 w-3.5" />
                        </PermButton>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState icon={ListChecks} title={t('tracker.empty')} action={<Button variant="outline" size="sm" onClick={clear}>{t('common.clear')}</Button>} />}
        </div>
      ) : (
        <CalendarView rows={rows} />
      )}

      {assignOb && <AssignDialog key={assignOb.id} o={assignOb} onClose={() => setAssignId(null)} />}
      {execOb && <ExecutionDialog key={execOb.id} o={execOb} open={!!execOb} onOpenChange={(v) => !v && setExecId(null)} />}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, testid }: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[]; testid: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 w-auto min-w-[150px] gap-1 bg-card text-[12.5px]', value !== 'all' && 'border-primary/50 bg-secondary')} data-testid={testid}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function AssignDialog({ o, onClose }: { o: Obligation; onClose: () => void }) {
  const ws = useWorkspace();
  const { t, date } = useT();
  const { toast } = useToast();
  const anchor = o.dueDate ?? o.nextOccurrence;
  const [ownerId, setOwnerId] = useState(o.ownerId);
  const [reminder, setReminder] = useState(o.reminderDate ?? defaultReminder(anchor) ?? '');
  const continuous = o.scheduleType === 'continuous';
  const save = () => {
    ws.saveObligation(o.id, { ownerId, reminderDate: continuous ? null : reminder || null });
    toast({ title: t('tracker.assignSaved'), description: `${o.clauseRef} · ${o.title}` });
    onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('tracker.assignTitle')}</DialogTitle>
          <DialogDescription>{o.clauseRef} · {o.title}. {t('tracker.assignDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{t('field.owner')}</Label>
            <Select value={ownerId} onValueChange={setOwnerId}>
              <SelectTrigger data-testid="select-assign-owner"><SelectValue /></SelectTrigger>
              <SelectContent>{PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {continuous ? (
            <p className="rounded-md bg-muted p-2.5 text-[12px] text-muted-foreground">{t('drawer.continuousHint')}</p>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="as-rem">{t('field.reminderDate')}</Label>
                {anchor && <button type="button" onClick={() => setReminder(defaultReminder(anchor) ?? '')} className="text-[11px] font-medium text-primary hover:underline" data-testid="button-assign-default">{t('drawer.set14')}</button>}
              </div>
              <Input id="as-rem" type="date" value={reminder} onChange={(e) => setReminder(e.target.value)} data-testid="input-assign-reminder" />
              {anchor && <p className="text-[11px] text-muted-foreground">{t('field.dueOrRecurrence')}: {date(anchor)}</p>}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button onClick={save} data-testid="button-save-assign">{t('common.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CalendarView({ rows }: { rows: Obligation[] }) {
  const ws = useWorkspace();
  const { t, month, lang } = useT();
  const [cursor, setCursor] = useState({ y: 2026, m: 10 });
  const first = new Date(cursor.y, cursor.m, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const iso = (d: number) => `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const events = new Map<string, { o: Obligation; kind: 'due' | 'reminder' }[]>();
  rows.forEach((o) => {
    const d = scheduleDate(o);
    if (d) events.set(d, [...(events.get(d) ?? []), { o, kind: 'due' }]);
    if (o.reminderDate && o.scheduleType !== 'continuous') events.set(o.reminderDate, [...(events.get(o.reminderDate) ?? []), { o, kind: 'reminder' }]);
  });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short' }).format(new Date(2026, 10, 2 + i)));
  const shift = (n: number) => setCursor((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const termEnds = new Set(ws.contracts.map((c) => c.keyTerms.termEnd));

  return (
    <div className="rounded-xl border bg-card shadow-sm" data-testid="calendar">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => shift(-1)} aria-label={t('tracker.prev')} data-testid="button-cal-prev"><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => shift(1)} aria-label={t('tracker.next')} data-testid="button-cal-next"><ChevronRight className="h-4 w-4" /></Button>
          <span className="ml-2 text-[14px] font-semibold capitalize" data-testid="text-cal-month">{month(iso(1))}</span>
        </div>
        <div className="flex items-center gap-4 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />{t('tracker.legendDue')}</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-dashed border-muted-foreground" />{t('tracker.legendReminder')}</span>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b bg-muted/30 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {weekdays.map((w) => <div key={w} className="px-2 py-1.5">{w}</div>)}
      </div>
      <motion.div key={`${cursor.y}-${cursor.m}`} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }} className="grid grid-cols-7">
        {Array.from({ length: cells }).map((_, i) => {
          const day = i - startOffset + 1;
          const valid = day >= 1 && day <= daysInMonth;
          const d = valid ? iso(day) : '';
          const evs = valid ? events.get(d) ?? [] : [];
          const isToday = d === TODAY;
          return (
            <div key={i} className={cn('min-h-[104px] border-b border-r p-1.5', !valid && 'bg-muted/20', (i + 1) % 7 === 0 && 'border-r-0')} data-testid={valid ? `cal-day-${d}` : undefined}>
              {valid && (
                <>
                  <div className="mb-1 flex items-center justify-between">
                    <span className={cn('flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold num', isToday ? 'bg-accent text-accent-foreground' : 'text-muted-foreground')}>{day}</span>
                    {termEnds.has(d) && <span className="text-[9.5px] font-semibold uppercase text-[hsl(var(--danger))]">{t('timeline.expiry')}</span>}
                  </div>
                  <div className="space-y-0.5">
                    {evs.slice(0, 3).map(({ o, kind }) => (
                      <button
                        key={`${o.id}-${kind}`}
                        onClick={() => ws.openObligation(o.id)}
                        className={cn(
                          'block w-full truncate rounded px-1.5 py-0.5 text-left text-[10.5px] font-medium transition-transform hover:scale-[1.02]',
                          kind === 'due' ? (o.requiresConfirmation ? 'border border-dashed border-[hsl(var(--warn))] bg-[hsl(var(--warn-soft))] text-[hsl(var(--warn))]' : 'bg-primary text-primary-foreground') : cn('border border-dashed', isReminderOverdue(o) ? 'border-[hsl(var(--danger))] text-[hsl(var(--danger))]' : 'border-muted-foreground/50 text-muted-foreground'),
                        )}
                        data-testid={`cal-event-${o.id}-${kind}`}
                      >
                        {o.clauseRef} {o.title}
                      </button>
                    ))}
                    {evs.length > 3 && <div className="px-1 text-[10px] text-muted-foreground">{t('tracker.more', { n: evs.length - 3 })}</div>}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
