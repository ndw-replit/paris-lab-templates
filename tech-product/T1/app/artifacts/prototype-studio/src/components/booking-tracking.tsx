import { Check, ImageOff, MapPin, Phone, Truck } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { BookingBadge, GButton } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { BOOKING_FLOW, useWorkspace } from '@/lib/store';
import type { Booking, Technician } from '@/lib/types';
import { cn } from '@/lib/utils';

export function BookingTimeline({ booking }: { booking: Booking }) {
  const { data } = useWorkspace();
  const { t, date } = useT();
  const idx = BOOKING_FLOW.indexOf(booking.status);
  return (
    <ol className="relative" data-testid={`timeline-${booking.id}`}>
      {BOOKING_FLOW.map((s, i) => {
        const ev = [...booking.statusHistory].reverse().find((h) => h.status === s);
        const done = i <= idx;
        const current = i === idx;
        const by = data.people.find((p) => p.id === ev?.by);
        return (
          <li key={s} className="relative flex gap-3 pb-4 last:pb-0">
            {i < BOOKING_FLOW.length - 1 && (
              <span className={cn('absolute left-[11px] top-6 h-[calc(100%-18px)] w-[2px]', i < idx ? 'bg-primary' : 'bg-border')} />
            )}
            <span
              className={cn(
                'relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                done ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground',
                current && 'ring-4 ring-accent/40',
              )}
            >
              {done ? <Check className="size-3" /> : <span className="text-[10px] font-semibold">{i + 1}</span>}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className={cn('text-[13px] font-medium', !done && 'text-muted-foreground')}>{t.bookingStatus[s]}</div>
              <div className="text-[11.5px] text-muted-foreground tnum">
                {ev ? `${date(ev.at, 'dateTime')} · ${by?.name ?? ''}` : t.booking.pending}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function TechnicianCard({ tech }: { tech?: Technician }) {
  const { t } = useT();
  if (!tech) return null;
  const initials = tech.name.split(' ').map((x) => x[0]).join('');
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-card p-3" data-testid="card-technician">
      <span className="flex size-10 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-accent">{initials}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-muted-foreground">{t.booking.technician}</div>
        <div className="text-[13.5px] font-semibold">{tech.name}</div>
        <div className="flex flex-wrap items-center gap-x-3 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1"><Truck className="size-3" />{t.category[tech.specialty]}</span>
          <span className="flex items-center gap-1"><MapPin className="size-3" />{tech.region}</span>
          <span className="flex items-center gap-1 tnum"><Phone className="size-3" />{tech.phone}</span>
        </div>
      </div>
    </div>
  );
}

export function AdvanceButton({ booking, size = 'sm' }: { booking: Booking; size?: 'sm' | 'default' }) {
  const { actions } = useWorkspace();
  const { t, f } = useT();
  const next = BOOKING_FLOW[BOOKING_FLOW.indexOf(booking.status) + 1];
  if (!next) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[hsl(158_45%_28%)]">
        <Check className="size-3.5" />
        {t.booking.completed}
      </span>
    );
  }
  return (
    <GButton perm="booking.update" size={size} onClick={() => actions.advanceBooking(booking.id)} data-testid={`button-advance-${booking.id}`}>
      {f(t.booking.advance, { status: t.bookingStatus[next] })}
    </GButton>
  );
}

export function BookingDrawer({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const { data } = useWorkspace();
  const { t, date } = useT();
  const b = data.bookings.find((x) => x.id === bookingId);
  const bld = data.buildings.find((x) => x.id === b?.buildingId);
  const tech = data.technicians.find((x) => x.id === b?.technicianId);
  return (
    <Sheet open={!!b} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-[520px]" data-testid="drawer-booking">
        {b && (
          <>
            <SheetHeader className="space-y-1 border-b border-border px-5 pb-4 pt-5 text-left">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[12px] text-primary">{b.id}</span>
                <BookingBadge status={b.status} />
              </div>
              <SheetTitle className="text-lg">{bld?.name}</SheetTitle>
              <SheetDescription className="text-[12.5px]">
                {t.category[b.category]} · {date(b.slotDate, 'day')} · {t.slotPeriod[b.slotPeriod]} ({t.slotHours[b.slotPeriod]})
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-5 py-4">
              <p className="rounded-md bg-muted/50 p-3 text-[13px] leading-snug">{b.description}</p>
              <div className="grid grid-cols-2 gap-3 text-[12px]">
                <div><div className="text-muted-foreground">{t.booking.requester}</div><div className="font-medium">{b.requesterName}</div></div>
                <div><div className="text-muted-foreground">{t.common.region}</div><div className="font-medium">{bld?.region}</div></div>
              </div>
              <TechnicianCard tech={tech} />
              <div>
                <div className="eyebrow mb-2">{t.booking.timeline}</div>
                <BookingTimeline booking={b} />
              </div>
              <div>
                <div className="eyebrow mb-2">{t.booking.photo}</div>
                {b.photo ? (
                  <figure className="overflow-hidden rounded-md border border-border">
                    <img src={b.photo.dataUrl} alt={b.photo.name} className="max-h-[260px] w-full object-cover" />
                    <figcaption className="flex justify-between px-3 py-1.5 text-[11.5px] text-muted-foreground">
                      <span className="truncate">{b.photo.name}</span>
                      <span className="tnum">{b.photo.sizeKb} KB</span>
                    </figcaption>
                  </figure>
                ) : (
                  <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-4 text-[12px] text-muted-foreground">
                    <ImageOff className="size-4" />
                    {t.booking.noPhoto}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-auto flex justify-end border-t border-border px-5 py-3">
              <AdvanceButton booking={b} size="default" />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
