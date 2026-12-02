import { useLocation } from 'wouter';
import { Send, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CommEditor } from '@/components/comm-editor';
import { Guarded, StatusBadge, LateFlag, BlockedFlag } from '@/components/kit';
import { emailFor } from '@/config/brand';
import { isLate, personName } from '@/lib/close';
import { can } from '@/lib/permissions';
import { useStore, useUi } from '@/state/store';

export function ChaseDialog() {
  const { chaseTaskId, closeChase } = useUi();
  const { state, t, me, actions } = useStore();
  const [, navigate] = useLocation();
  const task = state.tasks.find((x) => x.id === chaseTaskId);

  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && closeChase()}>
      <DialogContent className="max-w-2xl bg-background">
        {task && (
          <>
            <DialogHeader>
              <DialogTitle className="text-primary">{t('chase.title', { id: task.id })}</DialogTitle>
              <DialogDescription asChild>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="font-mono text-foreground">{task.id}</span>
                  <span>{task.title}</span>
                  <StatusBadge status={task.status} />
                  {isLate(task) && <LateFlag />}
                  {task.status === 'blocked' && <BlockedFlag />}
                </div>
              </DialogDescription>
            </DialogHeader>
            <p className="rounded-md border border-accent/60 bg-accent/10 px-3 py-2 text-[12px] text-primary">{t('chase.notice')}</p>
            <CommEditor
              kind="reminder"
              task={task}
              editable
              initial={{
                recipientName: personName(task.ownerId),
                recipientEmail: emailFor(personName(task.ownerId)),
                subject: `${task.id} ${task.title}`,
                body: '',
              }}
              footer={(v, aiUsed) => {
                const check = can(me, 'comm.create');
                const save = (submit: boolean) => {
                  if (!v.subject.trim() || !v.body.trim()) {
                    toast.error(t('toast.needSubjectBody'));
                    return;
                  }
                  const id = actions.createComm({ type: 'reminder', linkedTaskIds: [task.id], aiAssisted: aiUsed, submit, ...v });
                  toast.success(submit ? t('toast.submitted', { id }) : t('toast.draftSaved', { id }));
                  closeChase();
                  navigate(`/brief?id=${id}`);
                };
                return (
                  <div className="flex justify-end gap-2 border-t pt-3">
                    <Guarded check={check} variant="outline" size="sm" className="gap-1.5" onClick={() => save(false)} data-testid="button-chase-save">
                      <Save className="h-3.5 w-3.5" />
                      {t('action.saveDraft')}
                    </Guarded>
                    <Guarded check={check} size="sm" className="gap-1.5" onClick={() => save(true)} data-testid="button-chase-submit">
                      <Send className="h-3.5 w-3.5" />
                      {t('action.saveSubmit')}
                    </Guarded>
                  </div>
                );
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
