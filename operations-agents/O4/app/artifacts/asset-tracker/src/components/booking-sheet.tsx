import { useState } from 'react';
import { Link } from 'wouter';
import { Check, Pencil, Scale, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n';
import { decisionBlock, editBlock, submitBlock } from '@/lib/permissions';
import { ASSET_BY_ID, PERSON_BY_ID, TECHNICIAN_BY_ID, approveBooking, rejectBooking, submitBooking, useAppState, useCurrentUser } from '@/lib/store';
import { BookingFormDialog } from './booking-form';
import { CriticalityBadge, DueBadge, EmptyState, Field, Gated, Pill, StatusBadge, dueComparison, useNotify } from './common';

export function BookingSheet({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const i18n = useI18n();
  const { data } = useAppState();
  const { person, role } = useCurrentUser();
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const booking = bookingId ? data.bookings.find((b) => b.id === bookingId) : undefined;
  const asset = booking ? ASSET_BY_ID[booking.assetId] : undefined;

  const eBlock = booking ? editBlock(booking, role) : null;
  const sBlock = booking ? submitBlock(booking, role) : null;
  const aBlock = booking ? decisionBlock(booking, person.id, role, 'bookings.approve') : null;
  const rBlock = booking ? decisionBlock(booking, person.id, role, 'bookings.reject') : null;
  const sod = aBlock && (aBlock.reason === 'sod_creator' || aBlock.reason === 'sod_editor') ? aBlock : null;
  const history = booking ? data.audit.filter((e) => e.recordType === 'booking' && e.recordId === booking.id).slice().reverse() : [];

  const submit = () => {
    if (!booking) return;
    const res = submitBooking(booking.id);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('booking.toastSubmitted', { id: booking.id }), i18n.t('booking.toastSubmittedBody'));
  };
  const approve = () => {
    if (!booking) return;
    const res = approveBooking(booking.id);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('booking.toastApproved', { id: booking.id }), i18n.t('booking.toastApprovedBody'));
  };
  const reject = () => {
    if (!booking) return;
    const res = rejectBooking(booking.id, reason);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('booking.toastRejected', { id: booking.id }));
    setRejecting(false);
    setReason('');
  };

  return (
    <>
      <Sheet open={!!bookingId} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[600px]">
          {!booking || !asset ? (
            <div className="p-6">
              <SheetHeader><SheetTitle>{i18n.t('booking.notFound')}</SheetTitle><SheetDescription>{bookingId}</SheetDescription></SheetHeader>
              <EmptyState icon={X} title={i18n.t('booking.notFound')} body={i18n.t('booking.notFoundBody')} />
            </div>
          ) : (
            <>
              <div className="border-b border-border bg-primary px-6 pb-4 pt-5 text-primary-foreground">
                <SheetHeader className="space-y-1 text-left">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-accent">{i18n.t('booking.eyebrow')} · {i18n.tk(`origin.${booking.origin}`)}</div>
                  <SheetTitle className="flex items-center gap-3 font-mono text-xl text-primary-foreground" data-testid="text-booking-id">
                    {booking.id}
                    <span className="rounded-full bg-card px-0.5 font-sans"><StatusBadge status={booking.status} /></span>
                  </SheetTitle>
                  <SheetDescription className="text-primary-foreground/75">
                    {i18n.formatWeekday(booking.slotStart)} · {i18n.formatTime(booking.slotStart)} · {i18n.t('booking.hours', { n: booking.durationHours })} · {booking.site}
                  </SheetDescription>
                </SheetHeader>
              </div>

              <div className="space-y-5 px-6 py-5">
                {sod && (
                  <div className="flex gap-3 rounded-md border border-accent bg-accent/20 px-3.5 py-3 text-[12.5px] text-accent-ink" data-testid="notice-sod">
                    <Scale className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="font-semibold">{i18n.t('booking.sodTitle')}</div>
                      <div>{i18n.describeBlock(sod, role)}</div>
                    </div>
                  </div>
                )}
                {booking.status === 'rejected' && booking.rejectionReason && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-[12.5px]">
                    <div className="font-semibold text-destructive">{i18n.t('booking.rejectedBy', { person: booking.decidedBy ? PERSON_BY_ID[booking.decidedBy].name : '—' })}</div>
                    <div className="mt-0.5 text-foreground">{booking.rejectionReason}</div>
                    <div className="mt-1 text-muted-foreground">{i18n.t('booking.rejectedHint')}</div>
                  </div>
                )}

                <div className="rounded-md border border-border bg-muted/40 p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/assets/${asset.id}`} className="font-mono text-[14px] font-semibold text-primary underline-offset-2 hover:underline" data-testid="link-booking-asset">{asset.id}</Link>
                    <span className="text-[13px]">{i18n.tk(`assetType.${asset.type}`)}</span>
                    <DueBadge asset={asset} />
                    <CriticalityBadge criticality={asset.criticality} />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-3">
                    <Field label={i18n.t('assets.col.lastService')}>{i18n.formatDate(asset.lastService)}</Field>
                    <Field label={i18n.t('assets.col.nextDue')}>{i18n.formatDate(asset.nextServiceDue)}</Field>
                    <Field label={i18n.t('booking.vsDue')}><span className="font-medium text-accent-ink">{dueComparison(i18n, booking.slotStart, asset.nextServiceDue)}</span></Field>
                  </div>
                  <p className="mt-2 text-[11.5px] text-muted-foreground">{i18n.t('booking.neverClears')}</p>
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <Field label={i18n.t('booking.slot')}>{i18n.formatDateTime(booking.slotStart)}</Field>
                  <Field label={i18n.t('booking.technician')}>{TECHNICIAN_BY_ID[booking.technicianId].name}</Field>
                  <Field label={i18n.t('booking.createdBy')}>{PERSON_BY_ID[booking.createdBy].name} · {i18n.formatDateTime(booking.createdAt)}</Field>
                  <Field label={i18n.t('booking.lastEditedBy')}>{PERSON_BY_ID[booking.lastEditedBy].name} · {i18n.formatDateTime(booking.lastEditedAt)}</Field>
                  {booking.submittedBy && <Field label={i18n.t('booking.submittedBy')}>{PERSON_BY_ID[booking.submittedBy].name} · {i18n.formatDateTime(booking.submittedAt)}</Field>}
                  {booking.decidedBy && <Field label={i18n.t('booking.decidedBy')}>{PERSON_BY_ID[booking.decidedBy].name} · {i18n.formatDateTime(booking.decidedAt)}</Field>}
                </div>

                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('booking.scope')}</div>
                  <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed" data-testid="text-booking-scope">{booking.scope}</p>
                </div>
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('booking.notes')}</div>
                  <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90">{booking.notes || <span className="text-muted-foreground">{i18n.t('booking.noNotes')}</span>}</p>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Gated reason={eBlock ? i18n.describeBlock(eBlock, role) : null}>
                    <Button variant="outline" size="sm" disabled={!!eBlock} onClick={() => setEditing(true)} data-testid="button-edit-booking"><Pencil className="mr-1.5 h-3.5 w-3.5" />{i18n.t('common.edit')}</Button>
                  </Gated>
                  <Gated reason={sBlock ? i18n.describeBlock(sBlock, role) : null}>
                    <Button variant="outline" size="sm" disabled={!!sBlock} onClick={submit} data-testid="button-submit-booking"><Send className="mr-1.5 h-3.5 w-3.5" />{i18n.t('booking.submit')}</Button>
                  </Gated>
                  <div className="ml-auto flex gap-2">
                    <Gated reason={rBlock ? i18n.describeBlock(rBlock, role) : null}>
                      <Button variant="outline" size="sm" className="text-destructive" disabled={!!rBlock} onClick={() => setRejecting(true)} data-testid="button-reject-booking"><X className="mr-1.5 h-3.5 w-3.5" />{i18n.t('booking.reject')}</Button>
                    </Gated>
                    <Gated reason={aBlock ? i18n.describeBlock(aBlock, role) : null}>
                      <Button size="sm" disabled={!!aBlock} onClick={approve} data-testid="button-approve-booking"><Check className="mr-1.5 h-3.5 w-3.5" />{i18n.t('booking.approve')}</Button>
                    </Gated>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('booking.history')}</div>
                  <ol className="relative space-y-2.5 border-l border-border pl-4">
                    {history.map((e) => (
                      <li key={e.id} className="relative text-[12px]">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold">{i18n.tk(`action.${e.action}`)}</span>
                          <span className="text-muted-foreground">· {PERSON_BY_ID[e.personId].name} · {i18n.formatDateTime(e.timestamp)}</span>
                        </div>
                        {e.changes.filter((c) => c.field === 'status' || c.field === 'slot' || c.field === 'technician').map((c, i) => (
                          <div key={i} className="text-muted-foreground">
                            {i18n.tk(`audit.field.${c.field}`)}: {i18n.auditValue(c, 'before')} → <span className="text-foreground">{i18n.auditValue(c, 'after')}</span>
                          </div>
                        ))}
                        {e.noteKey && <Pill tone="neutral" className="mt-1">{i18n.tk(`audit.note.${e.noteKey}`)}</Pill>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {booking && <BookingFormDialog open={editing} onOpenChange={setEditing} booking={booking} />}

      <Dialog open={rejecting} onOpenChange={setRejecting}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-primary">{i18n.t('booking.rejectTitle', { id: booking?.id ?? '' })}</DialogTitle>
            <DialogDescription>{i18n.t('booking.rejectBody')}</DialogDescription>
          </DialogHeader>
          <Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={i18n.t('booking.rejectReasonHint')} data-testid="input-reject-reason" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(false)}>{i18n.t('common.cancel')}</Button>
            <Button variant="destructive" disabled={reason.trim().length === 0} onClick={reject} data-testid="button-confirm-reject">{i18n.t('booking.confirmReject')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
