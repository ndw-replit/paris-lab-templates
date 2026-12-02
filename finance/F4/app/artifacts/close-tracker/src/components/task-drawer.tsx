import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { FileSpreadsheet, FileText, Mail, Paperclip, Send, Upload, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, BlockedFlag, CommBadge, EmptyState, Guarded, LateFlag, StatusBadge } from '@/components/kit';
import { PEOPLE, type Task, type TaskStatus } from '@/data/seed';
import { fmtDateTime, fmtDayShort } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { formatSize, isLate, personName, STATUSES } from '@/lib/close';
import { can } from '@/lib/permissions';
import { useStore, useUi } from '@/state/store';
import { cn } from '@/lib/utils';

export function TaskDrawer() {
  const { taskId, taskTab, closeTask } = useUi();
  const { state, t, lang } = useStore();
  const task = state.tasks.find((x) => x.id === taskId);
  const [tab, setTab] = useState(taskTab);
  useEffect(() => setTab(taskTab), [taskTab, taskId]);

  return (
    <Sheet open={!!task} onOpenChange={(o) => !o && closeTask()}>
      <SheetContent className="w-full overflow-y-auto bg-background p-0 sm:max-w-[620px]">
        {task && (
          <>
            <SheetHeader className="space-y-2 border-b bg-card px-6 pb-4 pt-6 text-left">
              <div className="flex items-center gap-2">
                <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground">{task.id}</span>
                <StatusBadge status={task.status} />
                {isLate(task) && <LateFlag />}
                {task.status === 'blocked' && <BlockedFlag />}
              </div>
              <SheetTitle className="text-lg text-primary">{task.title}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                <span className="flex items-center gap-1.5">
                  <Avatar name={personName(task.ownerId)} className="h-5 w-5 text-[9px]" />
                  {personName(task.ownerId)}
                </span>
                <span>
                  {t('day.n', { n: task.dueDay })} · {fmtDayShort(task.dueDay, lang)}
                </span>
                <span className="text-muted-foreground/80">{task.source}</span>
              </SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={setTab} className="px-6 py-4">
              <TabsList className="mb-4 h-8 bg-muted">
                <TabsTrigger value="details" className="text-xs" data-testid="tab-details">{t('drawer.details')}</TabsTrigger>
                <TabsTrigger value="evidence" className="text-xs" data-testid="tab-evidence">
                  {t('drawer.evidence')} <span className="ml-1 font-mono text-[10px] opacity-60">{state.evidence.filter((e) => e.taskId === task.id).length}</span>
                </TabsTrigger>
                <TabsTrigger value="reminders" className="text-xs" data-testid="tab-reminders">
                  {t('drawer.reminders')} <span className="ml-1 font-mono text-[10px] opacity-60">{state.comms.filter((c) => c.linkedTaskIds.includes(task.id)).length}</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="details"><Details task={task} /></TabsContent>
              <TabsContent value="evidence"><EvidenceTab task={task} /></TabsContent>
              <TabsContent value="reminders"><RemindersTab task={task} /></TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Details({ task }: { task: Task }) {
  const { t, me, actions } = useStore();
  const { openChase } = useUi();
  const [pending, setPending] = useState<TaskStatus | null>(null);
  const [note, setNote] = useState('');
  const [dueDay, setDueDay] = useState(String(task.dueDay));
  const [dueReason, setDueReason] = useState('');
  const [owner, setOwner] = useState(task.ownerId);
  const [ownerReason, setOwnerReason] = useState('');
  useEffect(() => {
    setPending(null);
    setNote('');
    setDueDay(String(task.dueDay));
    setOwner(task.ownerId);
    setDueReason('');
    setOwnerReason('');
  }, [task.id, task.dueDay, task.ownerId, task.status]);

  const statusCheck = can(me, 'task.status', task);
  const blockerCheck = can(me, 'task.blocker', task);
  const needsNote = pending === 'blocked' || (pending !== null && task.status === 'blocked');

  const pick = (s: TaskStatus) => {
    if (s === task.status) return;
    if (s === 'blocked' || task.status === 'blocked') {
      setPending(s);
      return;
    }
    actions.setStatus(task.id, s);
    toast.success(t('toast.statusUpdated', { id: task.id, status: t(`status.${s}` as TKey) }));
  };
  const confirmBlocker = () => {
    if (!pending || !note.trim()) return;
    actions.setStatus(task.id, pending, note.trim());
    toast.success(pending === 'blocked' ? t('toast.blockerSet', { id: task.id }) : t('toast.blockerCleared', { id: task.id }));
    setPending(null);
  };
  const lbl = 'text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

  return (
    <div className="space-y-5">
      {!statusCheck.allowed && statusCheck.reasonKey && (
        <div className="flex items-center gap-2 rounded-md border bg-muted/60 px-3 py-2 text-[12px] text-muted-foreground">
          <Lock className="h-3.5 w-3.5" /> {t(statusCheck.reasonKey)}
        </div>
      )}
      <div className="space-y-2">
        <p className={lbl}>{t('drawer.status')}</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {STATUSES.map((s) => {
            const check = s === 'blocked' || task.status === 'blocked' ? blockerCheck : statusCheck;
            return (
              <Guarded
                key={s}
                check={check}
                variant="outline"
                size="sm"
                onClick={() => pick(s)}
                data-testid={`button-status-${s}`}
                className={cn('h-8 w-full justify-start text-[12px]', (pending ?? task.status) === s && 'border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground')}
              >
                {t(`status.${s}` as TKey)}
              </Guarded>
            );
          })}
        </div>
        {needsNote && (
          <div className="space-y-2 rounded-md border border-st-blocked/30 bg-st-blocked/5 p-3 rise">
            <p className="text-[12px] font-medium text-st-blocked">{pending === 'blocked' ? t('drawer.blockerNoteSet') : t('drawer.blockerNoteClear')}</p>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[64px] bg-card text-[13px]" data-testid="input-blocker-note" />
            <div className="flex justify-end gap-2">
              <Guarded check={{ allowed: true }} size="sm" variant="ghost" onClick={() => setPending(null)}>{t('action.cancel')}</Guarded>
              <Guarded check={note.trim() ? blockerCheck : { allowed: false, reasonKey: 'reason.noteRequired' }} size="sm" onClick={confirmBlocker} data-testid="button-confirm-blocker">
                {t('action.confirm')}
              </Guarded>
            </div>
          </div>
        )}
      </div>

      {task.blockerNote && (
        <div className={cn('rounded-md border p-3', task.status === 'blocked' ? 'border-st-blocked/30 bg-st-blocked/5' : 'bg-muted/40')}>
          <p className={lbl}>{task.status === 'blocked' ? t('drawer.blocker') : t('drawer.lastBlocker')}</p>
          <p className="mt-1 text-[13px] text-foreground" data-testid="text-blocker-note">{task.blockerNote}</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-md border bg-card p-3">
          <p className={lbl}>{t('drawer.dueDay')}</p>
          <Select value={dueDay} onValueChange={setDueDay} disabled={!can(me, 'task.due', task).allowed}>
            <SelectTrigger className="h-8 text-[13px]" data-testid="select-due-day"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5].map((d) => <SelectItem key={d} value={String(d)}>{t('day.n', { n: d })}</SelectItem>)}
            </SelectContent>
          </Select>
          {dueDay !== String(task.dueDay) && (
            <Textarea placeholder={t('drawer.reasonHint')} value={dueReason} onChange={(e) => setDueReason(e.target.value)} className="min-h-[52px] text-[12px]" data-testid="input-due-reason" />
          )}
          <Guarded
            check={dueDay === String(task.dueDay) ? { allowed: false, reasonKey: 'reason.noChange' } : !dueReason.trim() ? { allowed: false, reasonKey: 'reason.reasonRequired' } : can(me, 'task.due', task)}
            size="sm" variant="outline" className="h-7 w-full text-[12px]"
            onClick={() => { actions.changeDue(task.id, Number(dueDay), dueReason.trim()); toast.success(t('toast.dueChanged', { id: task.id, n: dueDay })); }}
            data-testid="button-save-due"
          >
            {t('drawer.saveDue')}
          </Guarded>
        </div>
        <div className="space-y-2 rounded-md border bg-card p-3">
          <p className={lbl}>{t('drawer.owner')}</p>
          <Select value={owner} onValueChange={setOwner} disabled={!can(me, 'task.owner', task).allowed}>
            <SelectTrigger className="h-8 text-[13px]" data-testid="select-owner"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PEOPLE.filter((p) => p.role !== 'internal_audit').map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {owner !== task.ownerId && (
            <Textarea placeholder={t('drawer.reasonHint')} value={ownerReason} onChange={(e) => setOwnerReason(e.target.value)} className="min-h-[52px] text-[12px]" data-testid="input-owner-reason" />
          )}
          <Guarded
            check={owner === task.ownerId ? { allowed: false, reasonKey: 'reason.noChange' } : !ownerReason.trim() ? { allowed: false, reasonKey: 'reason.reasonRequired' } : can(me, 'task.owner', task)}
            size="sm" variant="outline" className="h-7 w-full text-[12px]"
            onClick={() => { actions.changeOwner(task.id, owner, ownerReason.trim()); toast.success(t('toast.ownerChanged', { id: task.id, name: personName(owner) })); }}
            data-testid="button-save-owner"
          >
            {t('drawer.saveOwner')}
          </Guarded>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-primary/25 bg-primary/[0.03] p-3">
        <div>
          <p className="text-[13px] font-medium text-primary">{t('drawer.chaseTitle')}</p>
          <p className="text-[12px] text-muted-foreground">{t('drawer.chaseSub')}</p>
        </div>
        <Guarded check={can(me, 'task.chase', task)} size="sm" className="gap-1.5" onClick={() => openChase(task.id)} data-testid="button-chase">
          <Send className="h-3.5 w-3.5" /> {t('action.chase')}
        </Guarded>
      </div>
    </div>
  );
}

function EvidenceTab({ task }: { task: Task }) {
  const { state, t, me, actions, lang } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const files = state.evidence.filter((e) => e.taskId === task.id);
  const check = can(me, 'task.evidence', task);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted-foreground">{t('evidence.sourceHint')}</p>
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }));
            if (list.length) {
              actions.addEvidence(task.id, list);
              toast.success(t('toast.evidenceAdded', { n: list.length, id: task.id }));
            }
            e.target.value = '';
          }}
          data-testid="input-evidence-file"
        />
        <Guarded check={check} size="sm" variant="outline" className="gap-1.5" onClick={() => input.current?.click()} data-testid="button-attach-evidence">
          <Upload className="h-3.5 w-3.5" /> {t('evidence.attach')}
        </Guarded>
      </div>
      {files.length === 0 ? (
        <EmptyState icon={Paperclip} title={t('evidence.emptyTitle')} body={t('evidence.emptyBody')} />
      ) : (
        <ul className="divide-y rounded-md border bg-card">
          {files.map((f, i) => (
            <li key={f.id} className="flex items-center gap-3 px-3 py-2.5 rise" style={{ animationDelay: `${i * 40}ms` }} data-testid={`row-evidence-${f.id}`}>
              {/\.(xlsx|csv)$/i.test(f.name) ? <FileSpreadsheet className="h-4 w-4 text-st-done" /> : <FileText className="h-4 w-4 text-st-progress" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{f.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {personName(f.addedBy)} · {fmtDateTime(f.at, lang)} · {formatSize(f.size)}
                </p>
              </div>
              <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{f.source}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RemindersTab({ task }: { task: Task }) {
  const { state, t, lang } = useStore();
  const { closeTask } = useUi();
  const [, navigate] = useLocation();
  const list = state.comms.filter((c) => c.linkedTaskIds.includes(task.id));
  if (!list.length) return <EmptyState icon={Mail} title={t('reminders.emptyTitle')} body={t('reminders.emptyBody')} />;
  return (
    <ul className="space-y-2">
      {list.map((c, i) => (
        <li key={c.id} className="rise" style={{ animationDelay: `${i * 40}ms` }}>
          <button
            type="button"
            onClick={() => { closeTask(); navigate(`/brief?id=${c.id}`); }}
            className="w-full rounded-md border bg-card p-3 text-left transition-colors hover:border-primary/40"
            data-testid={`link-comm-${c.id}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-muted-foreground">{c.id} · {t(`type.${c.type}` as TKey)} · {t('day.n', { n: c.closeDay })}</span>
              <CommBadge status={c.status} />
            </div>
            <p className="mt-1 truncate text-[13px] font-medium">{c.subject}</p>
            <p className="text-[11px] text-muted-foreground">{personName(c.createdBy)} · {fmtDateTime(c.updatedAt, lang)}</p>
          </button>
        </li>
      ))}
    </ul>
  );
}
