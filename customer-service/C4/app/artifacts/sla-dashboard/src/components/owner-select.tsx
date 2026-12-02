import { UserPlus } from 'lucide-react';
import { Gate } from '@/components/bits';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import { deny } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { ownerOptions, useStore } from '@/store/store';

const NONE = '__none';

/** Proposed action owner on a ticket. A proposal only; nothing is reassigned. */
export function OwnerSelect({ ticketId, value, className }: { ticketId: string; value: string | null; className?: string }) {
  const { t } = useLanguage();
  const { me, assignTicketOwner } = useStore();
  const { toast } = useToast();
  const reason = deny(me.role, 'assign_owner');
  const onChange = (v: string) => {
    if (reason) return;
    const owner = v === NONE ? null : v;
    assignTicketOwner(ticketId, owner);
    toast(owner
      ? { title: t('toast.ownerProposed', { ticket: ticketId }), description: t('toast.ownerProposedBody', { name: owner }) }
      : { title: t('toast.ownerCleared', { ticket: ticketId }) });
  };
  return (
    <Gate reason={reason}>
      <div>
        <Select value={value ?? NONE} onValueChange={onChange} disabled={!!reason}>
          <SelectTrigger className={cn('h-7 w-[150px] bg-card text-xs', !value && 'text-muted-foreground', className)} data-testid={`select-owner-${ticketId}`}>
            <SelectValue>
              {value ? <span className="truncate">{value}</span> : <span className="inline-flex items-center gap-1.5 font-medium text-primary"><UserPlus className="size-3.5" />{t('ov.assign')}</span>}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE} className="text-xs">{t('common.unassigned')}</SelectItem>
            {ownerOptions().map((o) => <SelectItem key={o} value={o} className="text-xs">{o}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </Gate>
  );
}
