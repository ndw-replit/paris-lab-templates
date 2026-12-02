import { useMemo, useState } from 'react';
import { CalendarCheck2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { addDaysIso, parseDay } from '@/lib/clock';
import { cn } from '@/lib/utils';
import { WidgetFrame, type ScreenProps } from './widget-frame';

const WEEKS = [
  { start: '2026-12-07', term: true },
  { start: '2026-12-14', term: true },
  { start: '2026-12-21', term: false },
  { start: '2026-12-28', term: false },
  { start: '2027-01-04', term: true },
  { start: '2027-01-11', term: true },
];
type Slot = 'morning' | 'afternoon';

export function MaintenanceScreen({ accent, visible, active }: ScreenProps) {
  const { t, fmtShortDate, fmtWeekday } = useI18n();
  const [termOnly, setTermOnly] = useState(true);
  const weeks = useMemo(() => WEEKS.filter((w) => !termOnly || w.term), [termOnly]);
  const [week, setWeek] = useState('2026-12-07');
  const [slot, setSlot] = useState<{ day: string; slot: Slot } | null>(null);
  const [booked, setBooked] = useState<{ day: string; slot: Slot } | null>(null);
  const currentWeek = weeks.find((w) => w.start === week) ?? weeks[0];
  const days = Array.from({ length: 5 }, (_, i) => addDaysIso(currentWeek.start, i));

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[0.9fr_1.4fr]">
      {visible.termFilter && (
        <WidgetFrame id="termFilter" title={t('widget.maintenance.termFilter')} accent={accent} active={active}>
          <label className="mb-2 flex cursor-pointer items-center justify-between rounded-md bg-slate-50 px-2.5 py-2">
            <span className="text-[12px] font-medium text-slate-700">{t('preview.maint.termOnly')}</span>
            <button type="button" role="switch" aria-checked={termOnly} data-testid="toggle-term-only" onClick={() => setTermOnly((v) => !v)}
              className="relative h-5 w-9 rounded-full transition-colors" style={{ background: termOnly ? accent : '#cbd5e1' }}>
              <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', termOnly ? 'translate-x-4' : 'translate-x-0.5')} />
            </button>
          </label>
          <div className="space-y-1">
            {WEEKS.map((w) => {
              const hidden = termOnly && !w.term;
              return (
                <button key={w.start} type="button" disabled={hidden} onClick={() => setWeek(w.start)} data-testid={`button-week-${w.start}`}
                  className={cn('flex w-full items-center justify-between rounded px-2 py-1 text-left text-[11.5px] transition-all', hidden ? 'cursor-not-allowed text-slate-300 line-through' : 'text-slate-700 hover:bg-slate-50', currentWeek.start === w.start && !hidden && 'font-semibold')}
                  style={currentWeek.start === w.start && !hidden ? { background: `${accent}14` } : undefined}
                >
                  <span>{t('preview.maint.weekOf', { date: fmtShortDate(w.start) })}</span>
                  <span className={cn('rounded px-1.5 text-[10px]', w.term ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                    {t(w.term ? 'preview.maint.term' : 'preview.maint.holiday')}
                  </span>
                </button>
              );
            })}
          </div>
        </WidgetFrame>
      )}
      {visible.weekdayWindows && (
        <WidgetFrame id="weekdayWindows" title={t('widget.maintenance.weekdayWindows')} accent={accent} active={active}
          aside={<span className="text-[11px] text-slate-500">{t('preview.maint.weekOf', { date: fmtShortDate(currentWeek.start) })}</span>}
        >
          <div className="grid grid-cols-[70px_repeat(5,minmax(0,1fr))] gap-1 text-[11px]">
            <div />
            {days.map((d) => (
              <div key={d} className="text-center font-semibold capitalize text-slate-600">{fmtWeekday(parseDay(d))} <span className="font-normal text-slate-400">{parseDay(d).getDate()}</span></div>
            ))}
            {(['morning', 'afternoon'] as Slot[]).map((s) => (
              <div key={s} className="contents">
                <div className="flex flex-col justify-center text-slate-600">
                  <span className="font-medium">{t(`preview.maint.${s}`)}</span>
                  <span className="text-[10px] text-slate-400">{s === 'morning' ? '08:00–12:00' : '13:30–17:00'}</span>
                </div>
                {days.map((d) => {
                  const sel = slot?.day === d && slot.slot === s;
                  const isBooked = booked?.day === d && booked.slot === s;
                  return (
                    <button key={d + s} type="button" data-testid={`slot-${d}-${s}`} onClick={() => setSlot({ day: d, slot: s })}
                      className={cn('h-10 rounded border text-[10.5px] font-medium transition-all hover:-translate-y-px', sel ? 'text-white' : 'border-slate-200 bg-white text-slate-500')}
                      style={sel ? { background: accent, borderColor: accent } : isBooked ? { borderColor: accent, color: accent } : undefined}
                    >
                      {isBooked ? t('preview.maint.booked') : t('preview.maint.free')}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </WidgetFrame>
      )}
      {visible.bookWindow && (
        <WidgetFrame id="bookWindow" title={t('widget.maintenance.bookWindow')} accent={accent} active={active} className="md:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <CalendarCheck2 className="h-5 w-5" style={{ color: accent }} />
            <div className="min-w-[200px] flex-1 text-[12.5px] text-slate-700">
              {slot
                ? t('preview.maint.selected', { day: fmtWeekday(parseDay(slot.day), 'EEEE d MMM'), slot: t(`preview.maint.${slot.slot}`) })
                : t('preview.maint.pick')}
              {booked && <div className="text-[11px] text-emerald-700">{t('preview.maint.confirmed', { day: fmtWeekday(parseDay(booked.day), 'EEEE d MMM'), slot: t(`preview.maint.${booked.slot}`) })}</div>}
            </div>
            <button type="button" disabled={!slot} data-testid="button-book-window" onClick={() => slot && setBooked(slot)}
              className="rounded px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-40" style={{ background: accent }}>
              {t('preview.maint.book')}
            </button>
          </div>
        </WidgetFrame>
      )}
    </div>
  );
}
