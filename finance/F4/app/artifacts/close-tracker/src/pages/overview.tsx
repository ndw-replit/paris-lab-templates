import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle2, Gauge, Clock, Ban, FilePlus2, ArrowUpRight, ListChecks } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Avatar, BlockedFlag, EmptyState, Guarded, LateFlag, PageHeader, Panel, StatusBadge } from '@/components/kit';
import { emailFor } from '@/config/brand';
import { CLOSE, PEOPLE, type Task } from '@/data/seed';
import { fmtDayShort, fmtLong } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { CATEGORIES, categoryOf, isLate, personName, stats, type Category } from '@/lib/close';
import { buildStatusNote } from '@/lib/draft';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore, useUi } from '@/state/store';

const CAT_BG: Record<Category, string> = {
  done: 'bg-st-done',
  in_progress: 'bg-st-progress',
  not_started: 'bg-st-idle',
  late: 'hatch',
  blocked: 'bg-st-blocked',
};

type Drill = { kind: Category | 'all' | 'open'; day?: number } | null;

export default function Overview() {
  const { state, t, me, lang, actions } = useStore();
  const { openTask } = useUi();
  const [, navigate] = useLocation();
  const [owner, setOwner] = useState('all');
  const [day, setDay] = useState('all');
  const [drill, setDrill] = useState<Drill>(null);

  const tasks = useMemo(
    () => state.tasks.filter((x) => (owner === 'all' || x.ownerId === owner) && (day === 'all' || x.dueDay === Number(day))),
    [state.tasks, owner, day],
  );
  const s = stats(tasks);
  const owners = PEOPLE.filter((p) => state.tasks.some((x) => x.ownerId === p.id));

  const scope = [owner !== 'all' ? personName(owner) : t('ov.allOwners'), day !== 'all' ? t('day.n', { n: day }) : t('ov.allDays')].join(', ');

  const createNote = () => {
    const note = buildStatusNote(tasks, scope, me, t);
    const id = actions.createComm({
      type: 'status_note',
      linkedTaskIds: note.linked,
      aiAssisted: false,
      recipientName: 'Thomas Petit',
      recipientEmail: emailFor('Thomas Petit'),
      subject: note.subject,
      body: note.body,
    });
    toast.success(t('toast.noteCreated', { id }), { description: t('toast.noteCreatedSub') });
    navigate(`/brief?id=${id}`);
  };

  const drillTasks = drill
    ? tasks.filter((x) => {
        if (drill.day && x.dueDay !== drill.day) return false;
        if (drill.kind === 'all') return true;
        if (drill.kind === 'open') return x.status !== 'done';
        if (drill.kind === 'late') return isLate(x);
        if (drill.kind === 'blocked') return x.status === 'blocked';
        if (drill.kind === 'done') return x.status === 'done';
        return categoryOf(x) === drill.kind;
      })
    : [];

  const kpis = [
    { key: 'done' as const, label: t('kpi.done'), value: `${s.done}`, suffix: `/ ${s.total}`, icon: CheckCircle2, tone: 'text-st-done', sub: t('kpi.doneSub', { n: s.total - s.done }) },
    { key: 'all' as const, label: t('kpi.pct'), value: `${s.pct}%`, suffix: '', icon: Gauge, tone: 'text-primary', sub: t('kpi.pctSub', { n: CLOSE.currentDay }) },
    { key: 'late' as const, label: t('kpi.late'), value: `${s.late.length}`, suffix: '', icon: Clock, tone: 'text-st-late', sub: s.late.map((x) => x.id).join(' · ') || t('kpi.none') },
    { key: 'blocked' as const, label: t('kpi.blocked'), value: `${s.blocked.length}`, suffix: '', icon: Ban, tone: 'text-st-blocked', sub: s.blocked.map((x) => x.id).join(' · ') || t('kpi.none') },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={t('ov.eyebrow')}
        title={t('ov.title')}
        sub={<span>{t('ov.sub', { n: CLOSE.currentDay, date: fmtLong(CLOSE.currentDay, lang) })}</span>}
        actions={
          <>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12px]" data-testid="select-owner-filter"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('ov.allOwners')}</SelectItem>
                {owners.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={day} onValueChange={setDay}>
              <SelectTrigger className="h-8 w-[130px] bg-card text-[12px]" data-testid="select-day-filter"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('ov.allDays')}</SelectItem>
                {CLOSE.days.map((d) => <SelectItem key={d.day} value={String(d.day)}>{t('day.n', { n: d.day })}</SelectItem>)}
              </SelectContent>
            </Select>
            <Guarded check={can(me, 'statusnote.create')} size="sm" className="h-8 gap-1.5" onClick={createNote} data-testid="button-create-status-note">
              <FilePlus2 className="h-3.5 w-3.5" /> {t('ov.createNote')}
            </Guarded>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k, i) => {
          const Icon = k.icon;
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => setDrill({ kind: k.key })}
              className="group rise rounded-lg border border-card-border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              style={{ animationDelay: `${i * 60}ms` }}
              data-testid={`card-kpi-${k.key}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{k.label}</span>
                <Icon className={cn('h-4 w-4', k.tone)} />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className={cn('text-[32px] font-semibold leading-none tracking-tight tabular-nums', k.tone)} data-testid={`text-kpi-${k.key}`}>{k.value}</span>
                {k.suffix && <span className="text-[14px] text-muted-foreground tabular-nums">{k.suffix}</span>}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="truncate font-mono text-[11px] text-muted-foreground">{k.sub}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </button>
          );
        })}
      </div>

      <Panel className="mt-4 rise" title={t('ov.progress')} right={<span className="font-mono text-[12px] text-muted-foreground">{s.done}/{s.total} · {s.pct}%</span>} bodyClass="px-4 py-4">
        <div className="relative h-3 overflow-hidden rounded-full bg-muted">
          <div key={`${owner}-${day}`} className="grow-x h-full rounded-full bg-primary" style={{ width: `${s.pct}%` }} />
          {CLOSE.days.slice(0, -1).map((d) => (
            <span key={d.day} className="absolute top-0 h-full w-px bg-background/80" style={{ left: `${(d.day / 5) * 100}%` }} />
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-5 text-[10px] text-muted-foreground">
          {CLOSE.days.map((d) => (
            <span key={d.day} className={cn(d.day === CLOSE.currentDay && 'font-semibold text-primary')}>{t('day.n', { n: d.day })}</span>
          ))}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          className="rise"
          title={t('ov.byDay')}
          right={
            <div className="flex flex-wrap gap-3">
              {CATEGORIES.map((c) => (
                <span key={c} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className={cn('h-2 w-2 rounded-sm', CAT_BG[c])} /> {t(`cat.${c}` as TKey)}
                </span>
              ))}
            </div>
          }
          bodyClass="p-4"
        >
          <div className="grid grid-cols-5 gap-3">
            {CLOSE.days.map((d) => {
              const dayTasks = tasks.filter((x) => x.dueDay === d.day);
              const max = Math.max(1, ...CLOSE.days.map((dd) => tasks.filter((x) => x.dueDay === dd.day).length));
              return (
                <div key={d.day} className="flex flex-col items-center">
                  <span className="mb-1 font-mono text-[11px] text-muted-foreground tabular-nums">{dayTasks.length}</span>
                  <div className="flex h-[180px] w-full max-w-[64px] flex-col-reverse overflow-hidden rounded-md bg-muted/60">
                    <div className="grow-y flex w-full flex-col-reverse" style={{ height: `${(dayTasks.length / max) * 100}%`, animationDelay: `${d.day * 70}ms` }}>
                      {CATEGORIES.map((c) => {
                        const n = dayTasks.filter((x) => categoryOf(x) === c).length;
                        if (!n) return null;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setDrill({ kind: c, day: d.day })}
                            className={cn('w-full border-t border-card/70 transition-opacity hover:opacity-80', CAT_BG[c])}
                            style={{ height: `${(n / dayTasks.length) * 100}%` }}
                            title={`${t(`cat.${c}` as TKey)}: ${n}`}
                            data-testid={`bar-day-${d.day}-${c}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                  <span className={cn('mt-2 text-[12px] font-medium', d.day === CLOSE.currentDay ? 'text-primary' : 'text-foreground')}>{t('day.n', { n: d.day })}</span>
                  <span className="text-[10px] text-muted-foreground">{fmtDayShort(d.day, lang)}</span>
                  {d.day === CLOSE.currentDay && <span className="mt-1 rounded-full bg-accent px-1.5 text-[9px] font-semibold uppercase tracking-wide text-accent-foreground">{t('ov.todayTag')}</span>}
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="rise" title={t('ov.byOwner')} bodyClass="divide-y">
          {owners.filter((p) => owner === 'all' || p.id === owner).map((p) => {
            const mine = tasks.filter((x) => x.ownerId === p.id);
            const ms = stats(mine);
            return (
              <button key={p.id} type="button" onClick={() => { setOwner(p.id); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/40" data-testid={`row-owner-${p.id}`}>
                <Avatar name={p.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-[13px] font-medium">{p.name}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{ms.done}/{ms.total}</span>
                  </div>
                  <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-muted">
                    {CATEGORIES.map((c) => {
                      const n = mine.filter((x) => categoryOf(x) === c).length;
                      return n ? <span key={c} className={CAT_BG[c]} style={{ width: `${(n / Math.max(1, mine.length)) * 100}%` }} /> : null;
                    })}
                  </div>
                  <span className="text-[10px] text-muted-foreground">{t(`role.${p.role}` as TKey)} · {p.site}{ms.late.length ? ` · ${t('ov.lateN', { n: ms.late.length })}` : ''}</span>
                </div>
              </button>
            );
          })}
          {tasks.length === 0 && <EmptyState icon={ListChecks} title={t('ov.emptyTitle')} body={t('ov.emptyBody')} />}
        </Panel>
      </div>

      <Panel className="mt-4 rise" title={t('ov.attention')} bodyClass="divide-y">
        {[...s.late, ...s.blocked.filter((x) => !isLate(x))].length === 0 ? (
          <EmptyState icon={CheckCircle2} title={t('ov.clearTitle')} body={t('ov.clearBody')} />
        ) : (
          [...s.late, ...s.blocked.filter((x) => !isLate(x))].map((x, i) => <TaskRow key={x.id} task={x} i={i} onOpen={() => openTask(x.id)} />)
        )}
      </Panel>

      <Sheet open={!!drill} onOpenChange={(o) => !o && setDrill(null)}>
        <SheetContent className="w-full overflow-y-auto bg-background p-0 sm:max-w-[520px]">
          <SheetHeader className="border-b bg-card px-5 py-5 text-left">
            <SheetTitle className="text-primary">
              {drill ? (drill.kind === 'all' ? t('drill.all') : drill.kind === 'open' ? t('drill.open') : t(`cat.${drill.kind}` as TKey)) : ''}
              {drill?.day ? ` · ${t('day.n', { n: drill.day })}` : ''}
            </SheetTitle>
            <SheetDescription className="text-[12px]">{t('drill.sub', { n: drillTasks.length, scope })}</SheetDescription>
          </SheetHeader>
          <div className="divide-y">
            {drillTasks.length === 0 ? (
              <EmptyState icon={ListChecks} title={t('drill.emptyTitle')} body={t('drill.emptyBody')} />
            ) : (
              drillTasks.map((x, i) => <TaskRow key={x.id} task={x} i={i} onOpen={() => openTask(x.id)} />)
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function TaskRow({ task, i, onOpen }: { task: Task; i: number; onOpen: () => void }) {
  const { t } = useStore();
  return (
    <button type="button" onClick={onOpen} className="rise flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/40" style={{ animationDelay: `${i * 35}ms` }} data-testid={`row-task-${task.id}`}>
      <span className="w-12 font-mono text-[11px] font-semibold text-primary">{task.id}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{task.title}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {personName(task.ownerId)} · {t('day.n', { n: task.dueDay })}
          {task.status === 'blocked' && task.blockerNote ? ` · ${task.blockerNote}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {isLate(task) && <LateFlag />}
        {task.status === 'blocked' && <BlockedFlag />}
        <StatusBadge status={task.status} />
      </div>
    </button>
  );
}
