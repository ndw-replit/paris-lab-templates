import { CalendarDays } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';

export function PeriodSelect() {
  const { t } = useI18n();
  const { periods, periodId, setPeriodId } = useWorkspace();
  return (
    <Select value={periodId} onValueChange={setPeriodId}>
      <SelectTrigger data-testid="select-period" className="h-8 w-[170px] bg-card text-xs" aria-label={t('period.label')}>
        <CalendarDays className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {periods.map((p) => (
          <SelectItem key={p.id} value={p.id} className="text-xs">
            {t(p.labelKey)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
