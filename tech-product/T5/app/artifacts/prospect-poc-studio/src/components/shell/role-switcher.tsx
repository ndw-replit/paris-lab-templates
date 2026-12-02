import { Check, ChevronsUpDown } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PersonAvatar } from '@/components/common/person-chip';
import { PEOPLE } from '@/data/seed';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { switchPerson } from '@/store/actions';
import { personById, personName } from '@/store/selectors';
import { useAppState } from '@/store/store';

export function RoleSwitcher() {
  const { currentPerson } = useAppState();
  const { t } = useI18n();
  const { toast } = useToast();
  const me = personById(currentPerson);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-2 text-left transition-colors hover:border-primary/30">
          <PersonAvatar id={currentPerson} />
          <span className="hidden min-w-0 leading-tight lg:block">
            <span className="block max-w-[150px] truncate text-[12px] font-semibold">{personName(currentPerson)}</span>
            <span className="block max-w-[150px] truncate text-[10.5px] text-muted-foreground">{t(`role.${me.role}`)}</span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[280px]">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{t('header.actAs')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PEOPLE.map((p) => (
          <DropdownMenuItem
            key={p.id}
            data-testid={`menu-person-${p.id}`}
            onClick={() => {
              if (p.id === currentPerson) return;
              switchPerson(p.id);
              toast({ title: t('toast.roleSwitched', { name: `${p.firstName} ${p.lastName}` }), description: t(`role.${p.role}`) });
            }}
            className="gap-2.5 py-2"
          >
            <PersonAvatar id={p.id} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-medium">{p.firstName} {p.lastName}</span>
              <span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span>
            </span>
            {p.id === currentPerson && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
