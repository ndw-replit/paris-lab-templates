import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { useStore } from '@/lib/store';
import { PEOPLE, TODAY } from '@/data/seed';
import { addDays } from '@/lib/format';
import { GateButton } from './kit';

/** Schedules an internal task. A task is never a customer activity. */
export function TaskForm({ dealId, onDone }: { dealId: string; onDone?: () => void }) {
  const store = useStore();
  const { t } = useLang();
  const { toast } = useToast();
  const view = store.views.find((v) => v.deal.id === dealId);
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(addDays(TODAY, 7));
  const [assignee, setAssignee] = useState(view?.deal.ownerId ?? '');
  const [err, setErr] = useState<{ title?: string; due?: string }>({});
  const check = store.can('scheduleTask', { deal: view?.deal });

  const submit = () => {
    const e: typeof err = {};
    if (!title.trim()) e.title = t.drawer.titleRequired;
    if (!due) e.due = t.drawer.dueRequired;
    setErr(e);
    if (Object.keys(e).length) return;
    if (store.scheduleTask(dealId, { title, due, assigneeId: assignee })) {
      toast({ title: t.toasts.taskScheduled, description: t.common.noCustomerActivity });
      setTitle('');
      onDone?.();
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className="text-xs">{t.drawer.taskTitle}</Label>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.drawer.taskTitleHint} disabled={!check.allowed} data-testid="input-task-title" />
        {err.title && <p className="text-xs text-stale">{err.title}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs">{t.drawer.taskDue}</Label>
          <Input type="date" min={TODAY} value={due} onChange={(e) => setDue(e.target.value)} disabled={!check.allowed} data-testid="input-task-due" />
          {err.due && <p className="text-xs text-stale">{err.due}</p>}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">{t.drawer.taskAssignee}</Label>
          <Select value={assignee} onValueChange={setAssignee} disabled={!check.allowed}>
            <SelectTrigger data-testid="select-task-assignee">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PEOPLE.filter((p) => p.role !== 'audit' && p.role !== 'cfo').map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{t.drawer.taskNote}</p>
        <GateButton check={check} size="sm" onClick={submit} data-testid="button-schedule-task">
          {t.drawer.scheduleTask}
        </GateButton>
      </div>
    </div>
  );
}
