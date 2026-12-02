import { addMonths, endOfMonth, format, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Pack, Prospect } from '@/data/types';
import { useI18n } from '@/i18n';
import { TODAY_ISO, toDayIso } from '@/lib/clock';
import { cn } from '@/lib/utils';

const DOT: Record<Pack['status'], string> = {
  draft: 'bg-[hsl(var(--st-draft))]',
  submitted: 'bg-[hsl(var(--st-submitted))]',
  approved: 'bg-[hsl(var(--st-approved))]',
  rejected: 'bg-[hsl(var(--st-rejected))]',
};

export function MeetingCalendar({ cursor, setCursor, prospects, packs, onOpen }: {
  cursor: Date;
  setCursor: (d: Date) => void;
  prospects: Prospect[];
  packs: Pack[];
  onOpen: (id: string) => void;
}) {
  const { t, fmtMonth, locale } = useI18n();
  const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
  const end = endOfMonth(cursor);
  const cells: Date[] = [];
  for (let d = new Date(start); d <= end || cells.length % 7 !== 0; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) cells.push(d);
  const weekdays = cells.slice(0, 7).map((d) => format(d, 'EEE', { locale }));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold capitalize" data-testid="text-calendar-month">{fmtMonth(cursor)}</h3>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCursor(addMonths(cursor, -1))} data-testid="button-calendar-prev" aria-label={t('calendar.prev')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-7 text-[12px]" onClick={() => setCursor(new Date(2026, 10, 1))} data-testid="button-calendar-today">
            {t('calendar.today')}
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setCursor(addMonths(cursor, 1))} data-testid="button-calendar-next" aria-label={t('calendar.next')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-border">
        {weekdays.map((w) => (
          <div key={w} className="border-b border-border bg-muted/50 py-1.5 text-center text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{w}</div>
        ))}
        {cells.map((d, i) => {
          const iso = toDayIso(d);
          const inMonth = d.getMonth() === cursor.getMonth();
          const meetings = prospects.filter((p) => p.meetingDate === iso);
          const isToday = iso === TODAY_ISO;
          return (
            <div key={iso} className={cn('min-h-[78px] border-border p-1.5', i % 7 !== 6 && 'border-r', i < cells.length - 7 && 'border-b', !inMonth && 'bg-muted/25', (i % 7 >= 5) && inMonth && 'bg-muted/15')}>
              <div className={cn('mb-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] tabular-nums', !inMonth ? 'text-muted-foreground/40' : 'text-muted-foreground', isToday && 'bg-primary font-semibold text-primary-foreground')}>
                {d.getDate()}
              </div>
              <div className="space-y-1">
                {meetings.map((m) => {
                  const pack = packs.find((p) => p.prospectId === m.id);
                  return (
                    <button key={m.id} type="button" onClick={() => onOpen(m.id)} data-testid={`calendar-meeting-${m.id}`}
                      className="group flex w-full items-start gap-1.5 rounded-md border border-primary/15 bg-primary/[0.06] px-1.5 py-1 text-left transition-all hover:-translate-y-px hover:border-primary/40 hover:bg-primary/10 hover:shadow-sm"
                    >
                      <span className={cn('mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full', pack ? DOT[pack.status] : 'bg-muted-foreground')} />
                      <span className="line-clamp-3 text-[11px] font-medium leading-tight text-primary" title={m.name}>{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
