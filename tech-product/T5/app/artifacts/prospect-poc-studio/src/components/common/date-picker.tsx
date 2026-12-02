import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { parseDay, toDayIso, TODAY_ISO } from '@/lib/clock';
import { useI18n } from '@/i18n';

type Props = {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  testId: string;
  /** Shown when `value` is empty (optional filters). */
  emptyLabel?: string;
  /** When set, a button in the popover clears the value. */
  clearLabel?: string;
};

export function DatePicker({ value, onChange, disabled, testId, emptyLabel, clearLabel }: Props) {
  const { fmtDate, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const selected = value ? parseDay(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled} data-testid={testId} className="h-8 w-full justify-start gap-2 bg-card font-normal">
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className={value ? 'truncate' : 'truncate text-muted-foreground'}>{value ? fmtDate(value) : emptyLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={locale}
          selected={selected}
          defaultMonth={selected ?? parseDay(TODAY_ISO)}
          onSelect={(d) => {
            if (d) {
              onChange(toDayIso(d));
              setOpen(false);
            }
          }}
        />
        {clearLabel && value && (
          <div className="border-t border-border p-2">
            <Button variant="ghost" size="sm" className="h-7 w-full text-[12px]" data-testid={`${testId}-clear`}
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              {clearLabel}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
