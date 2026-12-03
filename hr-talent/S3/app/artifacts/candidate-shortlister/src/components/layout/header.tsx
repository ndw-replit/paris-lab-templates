import { useState } from 'react';
import { Check, ChevronDown, RotateCcw, UserRound } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CommandSearch } from './command-search';
import { brand } from '@/config/brand';
import { PEOPLE } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { fmtLongDate } from '@/lib/format';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

export function Header() {
  const { t, lang, setLang } = useI18n();
  const { person, switchPerson, reset } = useStore();
  const [confirm, setConfirm] = useState(false);
  return <header className="sticky top-0 z-20 flex min-h-16 items-center gap-3 border-b border-border bg-background/95 px-5 py-2 backdrop-blur-md">
    <div className="flex shrink-0 items-center gap-3">
      <span className="flex h-9 w-12 items-center justify-center bg-primary text-[14px] font-bold tracking-wide text-primary-foreground" data-testid="img-logo">{brand.logoInitials}</span>
      <div className="hidden items-center gap-2.5 leading-tight lg:flex">
        <p className="text-[13px] font-semibold" data-testid="text-app-name">{t('app.name')}</p>
        <span className="max-w-[95px] border-l border-border pl-2.5 text-[9px] font-medium uppercase leading-relaxed tracking-[0.08em] text-muted-foreground">{t('app.illustrative')}</span>
      </div>
    </div>
    <div className="flex flex-1 justify-center"><CommandSearch /></div>
    <span className="hidden max-w-[125px] text-[10.5px] capitalize text-muted-foreground 2xl:block">{fmtLongDate(brand.today, lang)}</span>
    <div className="flex h-8 shrink-0 items-center border border-input p-0.5" role="group" aria-label={t('header.language')}>
      {(['en', 'fr'] as const).map((l) => <button key={l} onClick={() => setLang(l)} data-testid={`button-lang-${l}`} className={cn('h-full px-2 text-[11px] font-semibold uppercase', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{l}</button>)}
    </div>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><button className="flex min-h-9 items-center gap-2 border border-input bg-card p-1 pr-2 text-left" data-testid="button-role-switcher">
        <span className="flex h-7 w-7 items-center justify-center bg-primary text-[10px] font-semibold text-primary-foreground">{person.initials}</span>
        <span className="hidden leading-tight xl:block"><span className="block text-xs font-medium">{person.name}</span><span className="block text-[10px] text-muted-foreground">{t(`role.${person.role}`)}</span></span>
        <ChevronDown className="h-3 w-3" />
      </button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[310px]">
        <DropdownMenuLabel>{t('header.actAs')}</DropdownMenuLabel>
        {PEOPLE.map((p) => <DropdownMenuItem key={p.id} onSelect={() => switchPerson(p.id)} className="gap-2 py-2" data-testid={`menu-person-${p.id}`}>
          <span className="flex h-7 w-7 items-center justify-center bg-secondary text-[10px] font-semibold text-primary">{p.initials}</span>
          <span className="flex-1"><span className="block text-xs font-medium">{p.name}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span></span>
          {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
        </DropdownMenuItem>)}
        <DropdownMenuSeparator /><p className="px-2 py-1 text-[11px] text-muted-foreground">{t('header.actAsHint')}</p>
      </DropdownMenuContent>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenuTrigger asChild><button className="flex h-8 w-8 items-center justify-center bg-secondary text-primary" aria-label={t('header.userMenu')} data-testid="button-user-menu"><UserRound className="h-4 w-4" /></button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[270px]">
        <div className="px-2 py-2"><p className="text-sm font-semibold">{person.name}</p><p className="text-xs text-muted-foreground">{person.email}</p><p className="mt-2 text-[10px] text-muted-foreground">{t('header.local')}</p></div>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!can(person, 'reset_workspace')} onSelect={() => setConfirm(true)} data-testid="menu-reset-workspace"><RotateCcw className="mr-2 h-4 w-4" />{t('reset.menu')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{t('reset.title')}</AlertDialogTitle><AlertDialogDescription>{t('reset.body')}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction onClick={reset} data-testid="button-reset-confirm">{t('reset.confirm')}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </header>;
}
