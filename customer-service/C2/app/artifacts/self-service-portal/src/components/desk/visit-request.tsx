import { useEffect, useState } from 'react';
import { CalendarCheck2, CalendarX2, Lock, Pencil, Plus, Send } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { ALTERNATIVE_WINDOWS } from '@/data/seed';
import { isEditable, sameWindow } from '@/lib/workflow';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Booking, VisitWindow } from '@/store/types';
import { EmptyState, GatedButton, Note, Ref, useDeny } from '@/components/common';
import { ItemStatusBadge } from '@/components/governance';

export function VisitRequestTab({ booking, editRef, onEditRef }: { booking: Booking; editRef: string | null; onEditRef: (r: string | null) => void }) {
  const { t, window: win, dateTime } = useI18n();
  const { state, createChangeRequest, updateChangeRequest, submitChangeRequest } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const requests = state.changeRequests.filter((c) => c.bookingRef === booking.ref);
  const editing = editRef ? requests.find((c) => c.ref === editRef && isEditable(c.status)) ?? null : null;
  const [choice, setChoice] = useState<VisitWindow | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    setChoice(editing ? editing.requestedWindow : null);
    setNote(editing ? editing.note : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.ref, booking.ref]);

  const roleDeny = deny('manage_change_requests');
  const saveReason = roleDeny ?? (!choice ? t.denied.pickWindow : null);

  const save = () => {
    if (!choice) return;
    if (editing) {
      if (updateChangeRequest(editing.ref, choice, note.trim())) toast({ title: fmt(t.desk.vcrUpdated, { ref: editing.ref }) });
    } else {
      const ref = createChangeRequest(booking.ref, choice, note.trim());
      if (ref) {
        toast({ title: fmt(t.desk.vcrSaved, { ref }), description: `${booking.ref} → ${win(choice)}` });
        onEditRef(ref);
      }
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/40 p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <Lock className="h-3 w-3" />
            {t.desk.currentWindow}
          </div>
          <div className="mt-1 text-base font-semibold tabular text-foreground" data-testid="text-current-window">{win(booking.window)}</div>
          <p className="mt-1 text-xs text-muted-foreground">{t.desk.sourceUnchanged}</p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <Label>{editing ? fmt(t.desk.editing, { ref: editing.ref }) : t.desk.chooseWindow}</Label>
            {editing && (
              <button type="button" className="inline-flex items-center gap-1 text-xs text-primary hover:underline" onClick={() => onEditRef(null)} data-testid="button-new-request">
                <Plus className="h-3 w-3" /> {t.desk.newRequest}
              </button>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {ALTERNATIVE_WINDOWS.map((w) => {
              const active = choice && sameWindow(choice, w);
              return (
                <button
                  key={w.date + w.start}
                  type="button"
                  disabled={!!roleDeny}
                  onClick={() => setChoice(w)}
                  data-testid={`option-window-${w.date}`}
                  className={cn(
                    'group rounded-lg border px-3 py-2.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60',
                    active ? 'border-primary bg-primary text-primary-foreground shadow-md' : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/50',
                  )}
                >
                  <div className="flex items-center gap-2 text-sm font-medium tabular">
                    <CalendarCheck2 className={cn('h-4 w-4', active ? 'text-accent' : 'text-muted-foreground')} />
                    {win(w)}
                  </div>
                  <div className={cn('mt-0.5 text-[11px]', active ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{t.desk.preferenceNote}</div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vcr-note">{t.common.noteOptional}</Label>
          <Textarea id="vcr-note" rows={2} value={note} disabled={!!roleDeny} onChange={(e) => setNote(e.target.value)} data-testid="input-vcr-note" />
        </div>
        <div className="flex flex-wrap gap-2">
          <GatedButton reason={saveReason} onClick={save} data-testid="button-save-vcr">
            {editing ? t.desk.updateDraft : t.desk.saveDraft}
          </GatedButton>
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t.desk.existingRequests}</div>
        {requests.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border">
            <EmptyState compact icon={CalendarX2} title={t.desk.noRequestsTitle} body={t.desk.noRequestsBody} />
          </div>
        ) : (
          <ul className="space-y-2">
            {requests.map((c) => (
              <li
                key={c.ref}
                data-testid={`card-vcr-${c.ref}`}
                className={cn('rounded-lg border bg-card p-3 transition-colors', editing?.ref === c.ref ? 'border-primary ring-1 ring-primary/30' : 'border-border')}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ref>{c.ref}</Ref>
                    <ItemStatusBadge status={c.status} />
                  </div>
                  <span className="text-[11px] tabular text-muted-foreground">{dateTime(c.submittedAt ?? c.createdAt)}</span>
                </div>
                <div className="mt-2 text-sm">
                  <span className="text-muted-foreground">{t.desk.requested}: </span>
                  <span className="font-medium tabular">{win(c.requestedWindow)}</span>
                </div>
                {c.status === 'approved' && <div className="mt-1 text-xs font-medium text-[hsl(158_45%_28%)]">{t.desk.readyForAgent}</div>}
                {c.status === 'rejected' && c.rejectReason && <p className="mt-1 text-xs text-destructive">{c.rejectReason}</p>}
                {isEditable(c.status) && (
                  <div className="mt-2.5 flex gap-2">
                    <GatedButton size="sm" variant="outline" reason={roleDeny} onClick={() => onEditRef(c.ref)} data-testid={`button-edit-${c.ref}`}>
                      <Pencil className="mr-1.5 h-3 w-3" />
                      {t.common.edit}
                    </GatedButton>
                    <GatedButton
                      size="sm"
                      reason={roleDeny ?? (c.status !== 'draft' ? t.denied.onlyDraft : null)}
                      onClick={() => {
                        if (submitChangeRequest(c.ref)) {
                          toast({ title: fmt(t.desk.vcrSubmitted, { ref: c.ref }) });
                          if (editRef === c.ref) onEditRef(null);
                        }
                      }}
                      data-testid={`button-submit-${c.ref}`}
                    >
                      <Send className="mr-1.5 h-3 w-3" />
                      {t.common.submit}
                    </GatedButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <Note icon={Lock} tone="info">{t.denied.readOnly}</Note>
        </div>
      </div>
    </div>
  );
}
