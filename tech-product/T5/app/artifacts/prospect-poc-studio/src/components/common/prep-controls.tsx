import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/common/date-picker';
import { Guard } from '@/components/common/guard';
import type { PersonId, Prospect } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { updatePreparation } from '@/store/actions';
import { personName } from '@/store/selectors';

const OWNERS: PersonId[] = ['antoine', 'camille'];

export function PrepControls({ prospect }: { prospect: Prospect }) {
  const { t, fmtDate } = useI18n();
  const { can, reason } = usePermissions();
  const { toast } = useToast();
  const allowed = can('editPreparation');
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label className="text-[11.5px] text-muted-foreground">{t('field.owner')}</Label>
        <Guard blocked={!allowed} reason={reason('editPreparation')}>
          <div className="w-full">
            <Select
              value={prospect.owner}
              disabled={!allowed}
              onValueChange={(v) => {
                updatePreparation(prospect.id, { owner: v as PersonId });
                toast({ title: t('toast.ownerChanged'), description: `${prospect.name} · ${personName(v as PersonId)}` });
              }}
            >
              <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid="select-owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OWNERS.map((o) => (
                  <SelectItem key={o} value={o}>{personName(o)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Guard>
      </div>
      <div className="space-y-1.5">
        <Label className="text-[11.5px] text-muted-foreground">{t('field.prepDue')}</Label>
        <Guard blocked={!allowed} reason={reason('editPreparation')}>
          <div className="w-full">
            <DatePicker
              value={prospect.prepDue}
              disabled={!allowed}
              testId="button-prep-due"
              onChange={(iso) => {
                updatePreparation(prospect.id, { prepDue: iso });
                toast({ title: t('toast.deadlineMoved'), description: `${prospect.name} · ${fmtDate(iso)}` });
              }}
            />
          </div>
        </Guard>
      </div>
    </div>
  );
}
