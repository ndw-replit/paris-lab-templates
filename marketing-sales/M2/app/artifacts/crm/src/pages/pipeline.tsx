import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarPlus, Lock, UserPlus, Inbox, ListTodo } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { useStore, type DealView } from '@/lib/store';
import { fmtDate, fmtMonth, fmtMoneyCompact } from '@/lib/format';
import { PEOPLE, STAGES } from '@/data/seed';
import { AsOfChip, GateButton, InactivityBadge, LockedValue, PageHeader, PersonAvatar } from '@/components/kit';
import { DealDrawer } from '@/components/deal-drawer';
import { TaskForm } from '@/components/task-form';
import { cn } from '@/lib/utils';
import type { CanResult } from '@/lib/permissions';

const OWNERS = PEOPLE.filter((p) => p.role === 'salesDirector' || p.role === 'serviceDirector');
const ASSIGNABLE = PEOPLE.filter((p) => p.role !== 'audit' && p.role !== 'cfo');

export default function Pipeline() {
  const store = useStore();
  const { lang, t } = useLang();
  const [owner, setOwner] = useState('all');
  const [month, setMonth] = useState('all');
  const [openDeal, setOpenDeal] = useState<string | null>(null);
  const [taskDeal, setTaskDeal] = useState<string | null>(null);

  const months = useMemo(() => Array.from(new Set(store.views.map((v) => v.deal.closeDate.slice(0, 7)))).sort(), [store.views]);
  const views = store.views.filter((v) => (owner === 'all' || v.deal.ownerId === owner) && (month === 'all' || v.deal.closeDate.startsWith(month)));
  const taskView = store.views.find((v) => v.deal.id === taskDeal);

  return (
    <div>
      <PageHeader
        title={t.pipeline.title}
        subtitle={t.pipeline.subtitle}
        actions={
          <>
            <AsOfChip />
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger className="h-9 w-[180px] bg-card" data-testid="select-board-owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.allOwners}</SelectItem>
                {OWNERS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="h-9 w-[190px] bg-card" data-testid="select-board-month">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.common.allMonths}</SelectItem>
                {months.map((m) => (
                  <SelectItem key={m} value={m}>
                    {fmtMonth(m, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <p className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5" /> {t.pipeline.lockedBoard}
      </p>

      <div className="overflow-x-auto pb-2 scroll-thin">
        <div className="grid min-w-[1080px] grid-cols-4 gap-4">
          {STAGES.map((s, ci) => {
            const col = views.filter((v) => v.deal.stage === s);
            const sum = col.reduce((a, v) => a + v.deal.amount, 0);
            return (
              <motion.section
                key={s}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: ci * 0.06 }}
                className="flex min-h-[420px] flex-col rounded-xl border border-border bg-muted/40"
                data-testid={`column-${s}`}
              >
                <header className="border-b border-border px-4 py-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13px] font-semibold">{t.stages[s]}</h2>
                    <span className="tabular rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{col.length}</span>
                  </div>
                  <p className="tabular mt-1 text-lg font-semibold tracking-tight">{fmtMoneyCompact(sum, lang)}</p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-border/70">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.min(100, (sum / 2400000) * 100)}%` }} />
                  </div>
                </header>
                <div className="flex-1 space-y-3 p-3">
                  {col.length === 0 ? (
                    <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                      <Inbox className="mb-2 h-5 w-5 opacity-60" />
                      {t.pipeline.columnEmpty}
                    </div>
                  ) : (
                    col.map((v) => <BoardCard key={v.deal.id} v={v} onOpen={() => setOpenDeal(v.deal.id)} onTask={() => setTaskDeal(v.deal.id)} />)
                  )}
                </div>
              </motion.section>
            );
          })}
        </div>
      </div>

      <DealDrawer dealId={openDeal} onClose={() => setOpenDeal(null)} initialTab="activity" />

      <Dialog open={!!taskView} onOpenChange={(o) => !o && setTaskDeal(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{t.drawer.scheduleTask}</DialogTitle>
            <DialogDescription>
              {taskView?.deal.name} · {taskView?.account.name}
            </DialogDescription>
          </DialogHeader>
          {taskView && <TaskForm dealId={taskView.deal.id} onDone={() => setTaskDeal(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );

}

function BoardCard({ v, onOpen, onTask }: { v: DealView; onOpen: () => void; onTask: () => void }) {
  const store = useStore();
  const { lang, t } = useLang();
  const canAssign = store.can('assignOwner', { deal: v.deal });
  const canTask = store.can('scheduleTask', { deal: v.deal });
  return (
    <motion.article
      layout
      className={cn(
        'group rounded-lg border bg-card p-3.5 shadow-[0_6px_16px_-14px_hsl(var(--primary)/0.5)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_hsl(var(--primary)/0.55)]',
        v.stale ? 'border-l-[3px] border-[hsl(var(--stale)/0.35)] border-l-stale' : 'border-border',
      )}
      data-testid={`card-deal-${v.deal.id}`}
    >
      <button onClick={onOpen} className="block w-full text-left" data-testid={`button-open-card-${v.deal.id}`}>
        <p className="text-[11px] font-medium text-muted-foreground">{v.account.name}</p>
        <p className="mt-0.5 text-sm font-semibold leading-snug group-hover:text-primary">{v.deal.name}</p>
        <div className="mt-3 flex items-center justify-between">
          <LockedValue className="tabular text-[15px] font-semibold">{fmtMoneyCompact(v.deal.amount, lang)}</LockedValue>
          <InactivityBadge days={v.daysInactive} stale={v.stale} />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <PersonAvatar name={v.owner.name} size="xs" /> {v.owner.firstName}
          </span>
          <span className="tabular">{fmtDate(v.deal.closeDate, lang)}</span>
        </div>
        <div className="mt-2.5 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs">
          <span className="font-medium text-muted-foreground">{t.pipeline.nextOwner}: </span>
          {v.deal.nextStep ? <span className="text-foreground/85">{v.deal.nextStep}</span> : <span className="text-accent-strong">{t.accounts.noNextStep}</span>}
          {v.nextOwner && <span className="mt-0.5 block text-muted-foreground">{v.nextOwner.name}</span>}
        </div>
        {v.tasks.length > 0 && (
          <p className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
            <ListTodo className="h-3 w-3" /> {t.pipeline.tasksCount(v.tasks.length)}
          </p>
        )}
      </button>
      <div className="mt-3 flex flex-col gap-0.5 border-t border-border pt-2">
        <AssignOwner v={v} check={canAssign} />
        <GateButton check={canTask} size="sm" variant="ghost" className="h-7 w-full justify-start px-2 text-xs" onClick={onTask} data-testid={`button-task-${v.deal.id}`}>
          <CalendarPlus className="mr-1 h-3.5 w-3.5" /> {t.drawer.scheduleTask}
        </GateButton>
      </div>
    </motion.article>
  );
}

function AssignOwner({ v, check }: { v: DealView; check: CanResult }) {
  const store = useStore();
  const { t } = useLang();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(v.deal.nextStepOwnerId || v.deal.ownerId);
  if (!check.allowed) {
    return (
      <GateButton check={check} size="sm" variant="ghost" className="h-7 w-full justify-start px-2 text-xs">
        <UserPlus className="mr-1 h-3.5 w-3.5" /> {t.pipeline.assignOwner}
      </GateButton>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="inline-flex h-7 w-full items-center justify-start rounded-md px-2 text-xs font-medium transition-colors hover:bg-muted" data-testid={`button-assign-${v.deal.id}`}>
          <UserPlus className="mr-1 h-3.5 w-3.5" /> {t.pipeline.assignOwner}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] space-y-3" align="start">
        <p className="text-sm font-semibold">{t.pipeline.assignTitle}</p>
        <Select value={sel} onValueChange={setSel}>
          <SelectTrigger className="h-8" data-testid={`select-assign-${v.deal.id}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ASSIGNABLE.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{t.common.noCustomerActivity}</p>
        <GateButton
          check={check}
          size="sm"
          className="w-full"
          onClick={() => {
            if (store.assignNextOwner(v.deal.id, sel)) {
              toast({ title: t.toasts.ownerAssigned, description: t.common.noCustomerActivity });
              setOpen(false);
            }
          }}
          data-testid={`button-confirm-assign-${v.deal.id}`}
        >
          {t.pipeline.assignApply}
        </GateButton>
      </PopoverContent>
    </Popover>
  );
}
