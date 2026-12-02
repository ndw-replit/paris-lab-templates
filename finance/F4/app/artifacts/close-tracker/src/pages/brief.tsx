import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Check, FilePlus2, Inbox, Lock, Mail, Paperclip, Save, Send, ShieldAlert, Sparkles, X, Archive } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Avatar, CommBadge, EmptyState, Guarded, PageHeader, Panel } from '@/components/kit';
import { CommEditor } from '@/components/comm-editor';
import { emailFor } from '@/config/brand';
import type { Communication } from '@/data/seed';
import { fmtDateTime } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { personName } from '@/lib/close';
import { buildStatusNote } from '@/lib/draft';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore, useUi } from '@/state/store';

export default function BriefPage() {
  const { state, t, lang, me, actions } = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const urlId = new URLSearchParams(search).get('id');
  const [tab, setTab] = useState<'queue' | 'outbox'>('queue');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<string | null>(urlId);

  useEffect(() => {
    if (urlId) {
      setSelected(urlId);
      const c = state.comms.find((x) => x.id === urlId);
      if (c?.status === 'approved') setTab('outbox');
      else setTab('queue');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlId]);

  const queue = useMemo(
    () =>
      [...state.comms]
        .filter((c) => c.status !== 'approved')
        .filter((c) => (type === 'all' || c.type === type) && (status === 'all' || c.status === status))
        .sort((a, b) => b.id.localeCompare(a.id)),
    [state.comms, type, status],
  );
  const outbox = useMemo(() => state.comms.filter((c) => c.status === 'approved').sort((a, b) => b.id.localeCompare(a.id)), [state.comms]);
  const list = tab === 'queue' ? queue : outbox;
  const current = state.comms.find((c) => c.id === selected) ?? list[0];

  const select = (id: string) => {
    setSelected(id);
    navigate(`/brief?id=${id}`, { replace: true });
  };

  const newNote = () => {
    const note = buildStatusNote(state.tasks, t('ov.allOwners'), me, t);
    const id = actions.createComm({ type: 'status_note', linkedTaskIds: note.linked, aiAssisted: false, recipientName: 'Thomas Petit', recipientEmail: emailFor('Thomas Petit'), subject: note.subject, body: note.body });
    toast.success(t('toast.noteCreated', { id }));
    setTab('queue');
    select(id);
  };

  const awaiting = state.comms.filter((c) => c.status === 'submitted').length;

  return (
    <div>
      <PageHeader
        eyebrow={t('brief.eyebrow')}
        title={t('brief.title')}
        sub={t('brief.sub', { n: awaiting })}
        actions={
          <Guarded check={can(me, 'statusnote.create')} size="sm" className="h-8 gap-1.5" onClick={newNote} data-testid="button-new-status-note">
            <FilePlus2 className="h-3.5 w-3.5" /> {t('ov.createNote')}
          </Guarded>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <Panel className="rise self-start" bodyClass="">
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'queue' | 'outbox')}>
            <div className="border-b p-2">
              <TabsList className="grid h-8 w-full grid-cols-2 bg-muted">
                <TabsTrigger value="queue" className="text-xs" data-testid="tab-queue">{t('brief.queue')} <span className="ml-1 font-mono opacity-60">{state.comms.length - outbox.length}</span></TabsTrigger>
                <TabsTrigger value="outbox" className="text-xs" data-testid="tab-outbox">{t('brief.outbox')} <span className="ml-1 font-mono opacity-60">{outbox.length}</span></TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="queue" className="m-0">
              <div className="flex gap-2 border-b p-2">
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="h-7 text-[12px]" data-testid="select-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('brief.allTypes')}</SelectItem>
                    <SelectItem value="reminder">{t('type.reminder')}</SelectItem>
                    <SelectItem value="status_note">{t('type.status_note')}</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="h-7 text-[12px]" data-testid="select-status"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('brief.allStatuses')}</SelectItem>
                    {(['draft', 'submitted', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t(`comm.${s}` as TKey)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <CommList items={queue} current={current?.id} onSelect={select} empty={<EmptyState icon={Inbox} title={t('brief.emptyQueue')} body={t('brief.emptyQueueBody')} />} />
            </TabsContent>
            <TabsContent value="outbox" className="m-0">
              <p className="flex items-center gap-2 border-b bg-accent/10 px-3 py-2 text-[11px] text-primary"><Archive className="h-3.5 w-3.5" />{t('brief.outboxNotice')}</p>
              <CommList items={outbox} current={current?.id} onSelect={select} empty={<EmptyState icon={Mail} title={t('brief.emptyOutbox')} body={t('brief.emptyOutboxBody')} />} />
            </TabsContent>
          </Tabs>
        </Panel>
        {current ? <Detail key={`${current.id}-${current.updatedAt}-${current.status}`} comm={current} /> : (
          <Panel><EmptyState icon={Mail} title={t('brief.noSelection')} body={t('brief.noSelectionBody')} /></Panel>
        )}
      </div>
      <span className="hidden">{lang}</span>
    </div>
  );
}

function CommList({ items, current, onSelect, empty }: { items: Communication[]; current?: string; onSelect: (id: string) => void; empty: React.ReactNode }) {
  const { t, lang } = useStore();
  if (!items.length) return <>{empty}</>;
  return (
    <ul className="max-h-[calc(100dvh-280px)] divide-y overflow-auto">
      {items.map((c, i) => (
        <li key={c.id}>
          <button
            type="button"
            onClick={() => onSelect(c.id)}
            className={cn('rise relative w-full px-3 py-2.5 text-left transition-colors hover:bg-muted/40', current === c.id && 'bg-primary/[0.05]')}
            style={{ animationDelay: `${i * 30}ms` }}
            data-testid={`row-comm-${c.id}`}
          >
            {current === c.id && <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r bg-primary" />}
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-primary">{c.id}</span>
              <CommBadge status={c.status} />
            </div>
            <p className="mt-1 truncate text-[13px] font-medium">{c.subject}</p>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span>{t(`type.${c.type}` as TKey)}</span>·<span>{t('day.n', { n: c.closeDay })}</span>·<span className="truncate">{personName(c.createdBy)}</span>
              {c.aiAssisted && <Sparkles className="h-3 w-3 text-[hsl(38_60%_45%)]" />}
              <span className="ml-auto whitespace-nowrap">{fmtDateTime(c.updatedAt, lang)}</span>
            </div>
            {c.linkedTaskIds.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {c.linkedTaskIds.map((id) => <span key={id} className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">{id}</span>)}
              </div>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Detail({ comm }: { comm: Communication }) {
  const { state, t, lang, me, actions } = useStore();
  const { openTask } = useUi();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const editCheck = can(me, 'comm.edit', comm);
  const submitCheck = can(me, 'comm.submit', comm);
  const approveCheck = can(me, 'comm.approve', comm);
  const rejectCheck = can(me, 'comm.reject', comm);
  const sod = approveCheck.reasonKey === 'reason.sod';
  const linked = state.tasks.filter((x) => comm.linkedTaskIds.includes(x.id));
  const firstTask = linked.find((x) => x.status !== 'done') ?? linked[0];

  return (
    <div className="space-y-4 rise">
      <Panel bodyClass="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground">{comm.id}</span>
              <CommBadge status={comm.status} />
              <span className="text-[12px] text-muted-foreground">{t(`type.${comm.type}` as TKey)} · {t('day.n', { n: comm.closeDay })}</span>
              {comm.aiAssisted && (
                <span className="flex items-center gap-1 rounded-full bg-accent/25 px-2 py-0.5 text-[10px] font-medium text-primary"><Sparkles className="h-3 w-3" />{t('brief.aiAssisted')}</span>
              )}
            </div>
            <h2 className="mt-2 text-[17px] font-semibold text-primary" data-testid="text-comm-subject">{comm.subject}</h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {t('brief.createdBy', { name: personName(comm.createdBy), at: fmtDateTime(comm.createdAt, lang) })} · {t('brief.lastEdited', { name: personName(comm.lastEditedBy) })}
            </p>
          </div>
          <div className="flex gap-2">
            <Guarded check={rejectCheck} size="sm" variant="outline" className="gap-1.5 border-st-late/40 text-st-late hover:bg-st-late/5" onClick={() => setRejectOpen(true)} data-testid="button-reject">
              <X className="h-3.5 w-3.5" /> {t('action.reject')}
            </Guarded>
            <Guarded check={approveCheck} size="sm" className="gap-1.5 bg-st-done hover:bg-st-done/90" onClick={() => { actions.approveComm(comm.id); toast.success(t('toast.approved', { id: comm.id }), { description: t('toast.approvedSub') }); }} data-testid="button-approve">
              <Check className="h-3.5 w-3.5" /> {t('action.approve')}
            </Guarded>
          </div>
        </div>

        {sod && (
          <div className="mt-4 flex gap-3 rounded-md border border-accent bg-accent/15 p-3 text-[12px] text-primary" data-testid="notice-sod">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">{t('sod.title')}</p>
              <p className="mt-0.5">{t('sod.body', { name: me.name })}</p>
            </div>
          </div>
        )}
        {comm.status === 'rejected' && comm.rejectReason && (
          <div className="mt-4 rounded-md border border-st-late/30 bg-st-late/5 p-3 text-[12px]">
            <p className="font-semibold text-st-late">{t('brief.rejectedBy', { name: personName(comm.decidedBy ?? '') })}</p>
            <p className="mt-0.5 text-foreground">{comm.rejectReason}</p>
            <p className="mt-1 text-muted-foreground">{t('brief.rejectedHint')}</p>
          </div>
        )}
        {comm.status === 'approved' && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-st-done/30 bg-st-done/5 p-3 text-[12px] text-st-done">
            <Lock className="h-3.5 w-3.5" />
            {t('brief.heldNotice', { name: personName(comm.decidedBy ?? ''), at: fmtDateTime(comm.decidedAt ?? comm.updatedAt, lang) })}
          </div>
        )}
        {comm.status === 'submitted' && !sod && (
          <p className="mt-4 rounded-md border bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground">{t('brief.awaiting')}</p>
        )}

        <div className="mt-5">
          <CommEditor
            kind={comm.type}
            task={firstTask}
            commId={comm.id}
            editable={editCheck.allowed}
            initial={{ recipientName: comm.recipientName, recipientEmail: comm.recipientEmail, subject: comm.subject, body: comm.body }}
            footer={(v, aiUsed) => (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <p className="text-[11px] text-muted-foreground">{!editCheck.allowed && editCheck.reasonKey ? t(editCheck.reasonKey) : t('brief.editHint')}</p>
                <div className="flex gap-2">
                  <Guarded check={editCheck} size="sm" variant="outline" className="gap-1.5" onClick={() => { actions.updateComm(comm.id, v, aiUsed); toast.success(t('toast.draftSaved', { id: comm.id })); }} data-testid="button-save">
                    <Save className="h-3.5 w-3.5" /> {t('action.save')}
                  </Guarded>
                  <Guarded
                    check={comm.status === 'rejected' ? editCheck : submitCheck}
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      if (!v.subject.trim() || !v.body.trim()) { toast.error(t('toast.needSubjectBody')); return; }
                      actions.updateComm(comm.id, v, aiUsed, true);
                      toast.success(t('toast.submitted', { id: comm.id }), { description: t('toast.submittedSub') });
                    }}
                    data-testid="button-submit"
                  >
                    <Send className="h-3.5 w-3.5" /> {t('action.submit')}
                  </Guarded>
                </div>
              </div>
            )}
          />
        </div>
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t('brief.linked')}>
          {linked.length === 0 ? (
            <EmptyState icon={Paperclip} title={t('brief.noLinked')} />
          ) : (
            <ul className="divide-y">
              {linked.map((x) => (
                <li key={x.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-12 font-mono text-[11px] font-semibold text-primary">{x.id}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]">{x.title}</p>
                    <p className="text-[11px] text-muted-foreground">{personName(x.ownerId)} · {t(`status.${x.status}` as TKey)}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 gap-1 text-[12px]" onClick={() => openTask(x.id, 'evidence')} data-testid={`button-evidence-${x.id}`}>
                    <Paperclip className="h-3 w-3" /> {t('brief.openEvidence')} <span className="font-mono opacity-60">{state.evidence.filter((e) => e.taskId === x.id).length}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t('brief.history')}>
          <ol className="relative space-y-3 px-5 py-4">
            {[...comm.history].reverse().map((h, i) => (
              <li key={i} className="flex gap-3">
                <Avatar name={personName(h.by)} className="h-6 w-6" />
                <div className="text-[12px]">
                  <p><b className="font-medium">{personName(h.by)}</b> <span className="text-muted-foreground">{t(`hist.${h.action}` as TKey)}</span></p>
                  {h.note && <p className="mt-0.5 text-muted-foreground">"{h.note}"</p>}
                  <p className="text-[11px] text-muted-foreground">{fmtDateTime(h.at, lang)}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('reject.title', { id: comm.id })}</DialogTitle>
            <DialogDescription>{t('reject.body')}</DialogDescription>
          </DialogHeader>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-[96px]" data-testid="input-reject-reason" />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>{t('action.cancel')}</Button>
            <Guarded
              check={reason.trim() ? rejectCheck : { allowed: false, reasonKey: 'reason.reasonRequired' }}
              className="bg-st-late hover:bg-st-late/90"
              onClick={() => { actions.rejectComm(comm.id, reason.trim()); setRejectOpen(false); toast.success(t('toast.rejected', { id: comm.id })); }}
              data-testid="button-confirm-reject"
            >
              {t('action.reject')}
            </Guarded>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
