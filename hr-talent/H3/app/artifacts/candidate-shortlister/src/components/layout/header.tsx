import { useState } from 'react';
import { Bell, Check, ChevronDown, CloudCog, FilePen, Gavel, LogOut, RotateCcw, TriangleAlert, UserRound } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { CommandSearch } from '@/components/layout/command-search';
import { brand } from '@/config/brand';
import { PEOPLE } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { fmtDateTime, fmtLongDate } from '@/lib/format';
import { can, personById } from '@/lib/permissions';
import type { AppNotification } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

function NotifIcon({ kind }: { kind: AppNotification['kind'] }) {
  const cls = 'h-3.5 w-3.5';
  if (kind === 'warning') return <TriangleAlert className={cn(cls, 'text-warning')} />;
  if (kind === 'sync') return <CloudCog className={cls} />;
  if (kind === 'note') return <FilePen className={cls} />;
  if (kind === 'approved') return <Check className={cn(cls, 'text-success')} />;
  return <Gavel className={cls} />;
}

function Notifications() {
  const { t, lang } = useI18n();
  const { ws, markAllRead, markRead, openApp } = useStore();
  const items = [...ws.notifications].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
  const unread = ws.notifications.filter((n) => !n.read).length;
  const text = (n: AppNotification) =>
    t(`notif.${n.kind}`, {
      app: n.appId ?? '',
      person: personById(n.personId)?.name ?? '',
      name: n.integration ?? '',
      count: n.count ?? 0,
    });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={t('notif.title')}
          data-testid="button-notifications"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-background" data-testid="status-unread-dot" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <p className="text-[13px] font-semibold">{t('notif.title')}</p>
          <button
            onClick={markAllRead}
            disabled={unread === 0}
            className="text-[11.5px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
            data-testid="button-mark-all-read"
          >
            {t('notif.markAll')}
          </button>
        </div>
        <ul className="max-h-[360px] overflow-y-auto">
          {items.map((n) => (
            <li key={n.id}>
              <button
                onClick={() => {
                  markRead(n.id);
                  if (n.appId) openApp(n.appId, n.kind === 'note' ? 'evidence' : 'decision');
                }}
                className={cn(
                  'flex w-full gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors hover:bg-muted/60',
                  !n.read && 'bg-accent-soft/50',
                )}
                data-testid={`notification-${n.id}`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <NotifIcon kind={n.kind} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] leading-snug text-foreground">{text(n)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmtDateTime(n.at, lang)}</span>
                </span>
                {!n.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex h-8 items-center rounded-md border border-input bg-card p-0.5" role="group" aria-label={t('header.language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          data-testid={`button-lang-${l}`}
          className={cn(
            'h-full rounded-[4px] px-2 text-[11px] font-semibold uppercase tracking-wide transition-colors',
            lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function RoleSwitcher() {
  const { t } = useI18n();
  const { person, switchPerson } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex h-8 items-center gap-2 rounded-md border border-input bg-card pl-1 pr-2 text-left transition-colors hover:border-primary/40"
          data-testid="button-role-switcher"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[10px] font-semibold text-primary-foreground">{person.initials}</span>
          <span className="hidden leading-tight xl:block">
            <span className="block text-[12px] font-medium">{person.name}</span>
            <span className="block text-[10.5px] text-muted-foreground">{t(`role.${person.role}`)}</span>
          </span>
          <span className="text-[11px] font-medium text-muted-foreground xl:hidden">{t(`role.${person.role}`)}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[290px]">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('header.actAs')}</DropdownMenuLabel>
        {PEOPLE.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => switchPerson(p.id)} className="gap-2.5 py-2" data-testid={`menu-person-${p.id}`}>
            <span className={cn('flex h-7 w-7 items-center justify-center rounded text-[10.5px] font-semibold', p.id === person.id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary')}>
              {p.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-medium">{p.name}</span>
              <span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span>
            </span>
            {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-[11px] leading-snug text-muted-foreground">{t('header.actAsHint')}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { t } = useI18n();
  const { person, reset } = useStore();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
            aria-label={t('header.userMenu')}
            data-testid="button-user-menu"
          >
            <UserRound className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[260px]">
          <div className="px-2 py-2">
            <p className="text-[13px] font-semibold" data-testid="text-user-name">{person.name}</p>
            <p className="text-[11.5px] text-muted-foreground" data-testid="text-user-email">{person.email}</p>
            <p className="mt-1 text-[11px] font-medium text-primary">{t(`role.${person.role}`)}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!can(person, 'reset_workspace')}
            onSelect={() => setConfirm(true)}
            className="gap-2"
            data-testid="menu-reset-workspace"
          >
            <RotateCcw className="h-4 w-4" />
            {t('reset.menu')}
          </DropdownMenuItem>
          <DropdownMenuItem disabled className="gap-2">
            <LogOut className="h-4 w-4" />
            {t('header.ssoManaged')}
          </DropdownMenuItem>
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
            <AlertDialogAction onClick={reset} data-testid="button-reset-confirm">
              {t('reset.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Header() {
  const { t, lang } = useI18n();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b border-border bg-background/85 px-5 backdrop-blur-md">
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-[12px] font-bold tracking-wide text-accent shadow-sm" data-testid="img-logo">
          {brand.logoInitials}
        </span>
        <div className="hidden leading-tight lg:block">
          <p className="text-[13px] font-semibold text-foreground" data-testid="text-company-name">{brand.companyName}</p>
          <p className="text-[10.5px] text-muted-foreground">{t('header.tagline', { app: brand.appName })}</p>
        </div>
      </div>
      <div className="flex flex-1 justify-center">
        <CommandSearch />
      </div>
      <div className="flex items-center gap-2">
        <span className="hidden text-[11.5px] capitalize text-muted-foreground 2xl:block" data-testid="text-today">
          {fmtLongDate(brand.today, lang)}
        </span>
        <Notifications />
        <LangToggle />
        <RoleSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
