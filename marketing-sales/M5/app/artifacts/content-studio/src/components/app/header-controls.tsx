import { useState } from 'react';
import { Check, ChevronDown, LogOut, RotateCcw, Users } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/use-i18n';
import { people } from '@/data/seed';
import { can } from '@/lib/permissions';
import { emailOf, fullName } from '@/lib/people';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';
import { PersonAvatar } from './person-avatar';

export function RoleSwitcher() {
  const { person, switchPerson } = useWorkspace();
  const { t } = useI18n();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="button-role-switcher"
          className="flex h-8 items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] pl-1.5 pr-2 text-left transition hover:bg-white/10">
          <Users className="h-3.5 w-3.5 text-accent" />
          <span className="hidden text-[11px] leading-tight xl:block">
            <span className="block text-sidebar-foreground/60">{t('role.switch')}</span>
            <span className="block max-w-[170px] truncate font-medium text-white">{t(`role.${person.role}`)}</span>
          </span>
          <span className="text-[11px] font-medium text-white xl:hidden">{person.firstName}</span>
          <ChevronDown className="h-3 w-3 text-sidebar-foreground/60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">{t('role.switchHint')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {people.map((p) => (
          <DropdownMenuItem key={p.id} data-testid={`option-person-${p.id}`} className="gap-2.5 py-2"
            onSelect={() => { if (p.id !== person.id) { switchPerson(p.id); toast({ title: t('toast.roleSwitch', { name: fullName(p) }), description: t(`role.${p.role}`) }); } }}>
            <PersonAvatar id={p.id} size="md" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium">{fullName(p)}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span>
            </span>
            {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LanguageToggle() {
  const { lang, setLang } = useWorkspace();
  const { toast } = useToast();
  return (
    <div className="flex h-8 items-center rounded-md border border-white/10 bg-white/[0.06] p-0.5" role="group" aria-label="Language">
      {(['en', 'fr'] as const).map((l) => (
        <button key={l} type="button" data-testid={`button-lang-${l}`}
          onClick={() => { if (l !== lang) { setLang(l); toast({ title: l === 'en' ? 'Language set to English' : 'Langue : français' }); } }}
          className={cn('h-full rounded px-2 text-[11px] font-semibold uppercase tracking-wide transition', l === lang ? 'bg-accent text-accent-foreground' : 'text-sidebar-foreground/70 hover:text-white')}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function UserMenu() {
  const { person, reset } = useWorkspace();
  const { t } = useI18n();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const check = can(person, 'reset');
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="button-user-menu" className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:ring-2 hover:ring-white/20">
            <PersonAvatar id={person.id} size="md" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-2 py-2">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t('user.signedAs')}</p>
            <p className="mt-1 text-sm font-semibold" data-testid="text-current-person">{fullName(person)}</p>
            <p className="text-xs text-muted-foreground">{t(`role.${person.role}`)}</p>
            <p className="mt-0.5 text-xs text-primary" data-testid="text-current-email">{emailOf(person)}</p>
          </div>
          <DropdownMenuSeparator />
          {check.allowed ? (
            <DropdownMenuItem data-testid="button-reset-workspace" onSelect={() => setConfirm(true)} className="gap-2">
              <RotateCcw className="h-4 w-4" />{t('user.reset')}
            </DropdownMenuItem>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex cursor-not-allowed items-center gap-2 rounded-sm px-2 py-1.5 text-sm opacity-50" data-testid="button-reset-workspace">
                  <LogOut className="h-4 w-4 rotate-180" />{t('user.reset')}
                </div>
              </TooltipTrigger>
              <TooltipContent side="left" className="text-xs">{check.reason && t(check.reason)}</TooltipContent>
            </Tooltip>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reset-cancel">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-reset-confirm" className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { reset(); toast({ title: t('toast.reset') }); }}>{t('reset.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
