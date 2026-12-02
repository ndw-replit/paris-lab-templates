import { useEffect, useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ASSETS, TECHNICIANS, TODAY } from '@/data/seed';
import { useI18n } from '@/i18n';
import { daysOverdue, isOverdue } from '@/lib/dates';
import { ASSET_BY_ID, createBooking, updateBooking } from '@/lib/store';
import type { AssetType, Booking, TechnicianId } from '@/lib/types';
import { CriticalityBadge, DueBadge, dueComparison, useNotify } from './common';

export const TIME_OPTIONS = Array.from({ length: 22 }, (_, i) => {
  const h = 7 + Math.floor(i / 2);
  return `${String(h).padStart(2, '0')}:${i % 2 ? '30' : '00'}`;
});
export const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6, 8];

export function defaultTechnicianFor(type: AssetType): TechnicianId {
  return type === 'Generator' || type === 'Fire panel' ? 'emma' : 'luc';
}

export interface BookingFormInitial {
  assetId?: string;
  date?: string;
  time?: string;
}

export function BookingFormDialog({ open, onOpenChange, booking, initial, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; booking?: Booking; initial?: BookingFormInitial; onSaved?: (b: Booking) => void }) {
  const i18n = useI18n();
  const notify = useNotify();
  const [assetId, setAssetId] = useState('');
  const [technicianId, setTechnicianId] = useState<TechnicianId>('luc');
  const [date, setDate] = useState('2026-11-30');
  const [time, setTime] = useState('08:00');
  const [duration, setDuration] = useState('3');
  const [scope, setScope] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (booking) {
      setAssetId(booking.assetId);
      setTechnicianId(booking.technicianId);
      setDate(booking.slotStart.slice(0, 10));
      setTime(booking.slotStart.slice(11, 16));
      setDuration(String(booking.durationHours));
      setScope(booking.scope);
      setNotes(booking.notes);
    } else {
      const a = initial?.assetId ? ASSET_BY_ID[initial.assetId] : undefined;
      setAssetId(a?.id ?? '');
      setTechnicianId(a ? defaultTechnicianFor(a.type) : 'luc');
      setDate(initial?.date && initial.date >= TODAY ? initial.date : '2026-11-30');
      setTime(initial?.time ?? '08:00');
      setDuration('3');
      setScope('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const asset = assetId ? ASSET_BY_ID[assetId] : undefined;
  const sortedAssets = useMemo(
    () => [...ASSETS].sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || daysOverdue(b) - daysOverdue(a) || a.id.localeCompare(b.id)),
    [],
  );
  const slotStart = `${date}T${time}`;

  const save = () => {
    if (booking) {
      const res = updateBooking(booking.id, { technicianId, slotStart, durationHours: Number(duration), scope, notes });
      if (!res.ok) { notify.err(res.error); return; }
      notify.ok(i18n.t('booking.toastUpdated', { id: booking.id }), booking.status === 'rejected' ? i18n.t('booking.toastBackToDraft') : undefined);
      onSaved?.(res.value);
    } else {
      const res = createBooking({ assetId, technicianId, slotStart, durationHours: Number(duration), scope, notes, origin: 'planner' });
      if (!res.ok) { notify.err(res.error); return; }
      notify.ok(i18n.t('booking.toastCreated', { id: res.value.id }), i18n.t('booking.toastCreatedBody'));
      onSaved?.(res.value);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="text-primary">{booking ? i18n.t('booking.editTitle', { id: booking.id }) : i18n.t('booking.newTitle')}</DialogTitle>
          <DialogDescription>{i18n.t('booking.formIntro')}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label>{i18n.t('booking.asset')}</Label>
            <Select value={assetId} onValueChange={(v) => { setAssetId(v); if (!booking) setTechnicianId(defaultTechnicianFor(ASSET_BY_ID[v].type)); }} disabled={!!booking}>
              <SelectTrigger data-testid="select-booking-asset"><SelectValue placeholder={i18n.t('booking.chooseAsset')} /></SelectTrigger>
              <SelectContent className="max-h-72">
                {sortedAssets.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    <span className="font-mono text-[12px]">{a.id}</span> · {i18n.tk(`assetType.${a.type}`)} · {a.site}
                    {isOverdue(a) ? ` · ${i18n.t('due.overdueDays', { n: daysOverdue(a) })}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {asset && (
            <div className="col-span-2 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-[12px]">
              <span className="text-muted-foreground">{i18n.t('booking.site')}:</span>
              <span className="font-medium">{asset.site}</span>
              <span className="text-muted-foreground">· {i18n.t('assets.col.nextDue')}:</span>
              <span className="font-medium">{i18n.formatDate(asset.nextServiceDue)}</span>
              <DueBadge asset={asset} />
              <CriticalityBadge criticality={asset.criticality} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{i18n.t('booking.technician')}</Label>
            <Select value={technicianId} onValueChange={(v) => setTechnicianId(v as TechnicianId)}>
              <SelectTrigger data-testid="select-booking-technician"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TECHNICIANS.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name} · {i18n.tk(`tech.role.${t.roleKey}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{i18n.t('booking.date')}</Label>
            <Input type="date" min={TODAY} value={date} onChange={(e) => setDate(e.target.value)} data-testid="input-booking-date" />
          </div>
          <div className="space-y-1.5">
            <Label>{i18n.t('booking.startTime')}</Label>
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger data-testid="select-booking-time"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-64">
                {TIME_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{i18n.t('booking.duration')}</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger data-testid="select-booking-duration"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DURATION_OPTIONS.map((d) => <SelectItem key={d} value={String(d)}>{i18n.t('booking.hours', { n: d })}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {asset && /^\d{4}-\d{2}-\d{2}$/.test(date) && (
            <div className="col-span-2 text-[12px] font-medium text-accent-ink" data-testid="text-due-comparison">
              {dueComparison(i18n, slotStart, asset.nextServiceDue)}
            </div>
          )}
          <div className="col-span-2 space-y-1.5">
            <Label>{i18n.t('booking.scope')}</Label>
            <Textarea rows={3} value={scope} onChange={(e) => setScope(e.target.value)} placeholder={i18n.t('booking.scopeHint')} data-testid="input-booking-scope" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>{i18n.t('booking.notes')}</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={i18n.t('booking.notesHint')} data-testid="input-booking-notes" />
          </div>
          <div className="col-span-2 flex gap-2 rounded-md border border-accent/60 bg-accent/15 px-3 py-2 text-[12px] text-accent-ink">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {i18n.t('booking.confirmNote')}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-booking">{i18n.t('common.cancel')}</Button>
          <Button onClick={save} disabled={!assetId} data-testid="button-save-booking">
            {booking ? i18n.t('booking.saveChanges') : i18n.t('booking.createDraft')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
