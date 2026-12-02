import { useState } from 'react';
import { Check, ChevronDown, RotateCcw, Users } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import type { Person } from '@/domain/types';

function Initials({ p, size = 'h-7 w-7' }: { p: Person; size?: string }) {
  return <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground`}>{p.initials}</span>;
}

export function PersonSwitcher() {
  const { t } = useI18n();
  const { person, people, switchPerson } = useWorkspace();
  const roleOf = (p: Person) => t(`role.${p.role}` as TranslationKey);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="button-switch-person" className="flex h-8 items-center gap-2 rounded-md border border-border bg-card pl-1 pr-2 text-left transition-colors hover:border-primary/30">
          <Initials p={person} size="h-6 w-6" />
          <span className="hidden leading-none xl:block">
            <span className="block text-[12px] font-medium">{person.name}</span>
            <span className="block text-[10.5px] text-muted-foreground">{roleOf(person)}</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground xl:hidden">{roleOf(person)}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> {t('header.switchRole')}
        </DropdownMenuLabel>
        {people.map((p) => (
          <DropdownMenuItem
            key={p.id}
            data-testid={`menu-person-${p.id}`}
            onSelect={() => {
              if (p.id === person.id) return;
              switchPerson(p.id);
              toast({ title: t('header.roleSwitched', { name: p.name, role: roleOf(p) }) });
            }}
            className="gap-2.5 py-2"
          >
            <Initials p={p} />
            <span className="flex-1 leading-tight">
              <span className="block text-[13px] font-medium">{p.name}</span>
              <span className="block text-[11px] text-muted-foreground">{roleOf(p)}</span>
            </span>
            {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenu() {
  const { t } = useI18n();
  const { person, can, resetWorkspace } = useWorkspace();
  const feedback = useActionFeedback();
  const [confirm, setConfirm] = useState(false);
  const resetCheck = can.resetWorkspace();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="button-user-menu" aria-label={t('header.userMenu')} className="rounded-full ring-offset-2 ring-offset-background transition hover:ring-2 hover:ring-accent">
            <Initials p={person} size="h-8 w-8" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <div className="px-2 py-2">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t('header.actingAs')}</p>
            <p className="mt-1 text-[13px] font-semibold">{person.name}</p>
            <p className="text-[12px] text-muted-foreground">{t(`role.${person.role}` as TranslationKey)}</p>
            <p className="text-[11px] text-muted-foreground">{person.email}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!resetCheck.allowed} onSelect={() => setConfirm(true)} data-testid="menu-reset-workspace" className="gap-2 text-destructive focus:text-destructive">
            <RotateCcw className="h-3.5 w-3.5" />
            {t('header.resetWorkspace')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('header.resetConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('header.resetConfirmBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              className="bg-destructive text-destructive-foreground"
              onClick={() => {
                const r = resetWorkspace();
                if (r.ok) toast({ title: t('header.resetDone') });
                else feedback(r);
              }}
            >
              {t('header.resetConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
