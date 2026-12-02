import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  GitBranch,
  Inbox,
  LayoutDashboard,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  UserRound,
  Users,
} from 'lucide-react';
import { brand } from '@/config/brand';
import { PEOPLE, SITES, TODAY, type PersonId } from '@/data/seed';
import { check } from '@/domain/permissions';
import { computeRoute } from '@/domain/rules';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PersonAvatar, ReasonTooltip, RouteBadge } from '@/components/kit';

const SIDEBAR_KEY = `${brand.storageKey}:sidebar-collapsed`;

const NAV = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/inbox', key: 'nav.inbox', icon: Inbox },
  { href: '/queue', key: 'nav.queue', icon: GitBranch },
  { href: '/audit', key: 'nav.audit', icon: ScrollText },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY);
    if (saved !== null) return saved === '1';
    return window.innerWidth < 1280;
  });
  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  }, [collapsed]);
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1100) setCollapsed(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <main className="min-w-0 flex-1 px-5 py-5 lg:px-7" data-testid="main-content">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  const [location] = useLocation();
  const { state } = useWorkspace();
  const counts: Record<string, number> = {
    '/inbox': state.requests.filter((r) => r.sourceStatus === 'open' && r.booking.state === 'unbooked').length,
    '/queue': state.requests.filter((r) => computeRoute(r) !== 'standard' && r.approval.status === 'submitted').length,
  };

  return (
    <aside
      className={cn(
        'sticky top-14 flex h-[calc(100dvh-3.5rem)] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]',
        collapsed ? 'w-[60px]' : 'w-[224px]',
      )}
      data-testid="sidebar"
    >
      <nav className="flex-1 space-y-0.5 px-2 pt-4">
        {!collapsed && (
          <div className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50">{t('nav.section')}</div>
        )}
        {NAV.map((item) => {
          const active = item.href === '/' ? location === '/' : location.startsWith(item.href);
          const Icon = item.icon;
          const count = counts[item.href];
          const link = (
            <Link
              href={item.href}
              className={cn(
                'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
              data-testid={`link-nav-${item.href.replace('/', '') || 'overview'}`}
            >
              <span className={cn('absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary transition-all duration-300', active ? 'opacity-100' : 'opacity-0 -translate-x-1')} />
              <Icon className={cn('h-[17px] w-[17px] shrink-0', active && 'text-sidebar-primary')} />
              {!collapsed && <span className="truncate">{t(item.key)}</span>}
              {count !== undefined && count > 0 && (
                <span
                  className={cn(
                    'tabular ml-auto rounded-full px-1.5 text-[10.5px] font-semibold leading-[18px]',
                    item.href === '/queue' ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-sidebar-foreground/15 text-sidebar-accent-foreground',
                    collapsed && 'absolute -right-0.5 -top-0.5 px-1 text-[9px] leading-[15px]',
                  )}
                  data-testid={`badge-nav-count-${item.href.replace('/', '')}`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{t(item.key)}</TooltipContent>
            </Tooltip>
          ) : (
            <div key={item.href}>{link}</div>
          );
        })}
      </nav>
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border px-3 py-2.5 text-[11px] leading-relaxed text-sidebar-foreground/70 fade-in">
          <div className="font-semibold text-sidebar-accent-foreground">{brand.companyName}</div>
          <div>{t('nav.hq', { city: brand.headquarters })}</div>
          <div className="text-sidebar-foreground/55">{SITES.join(' · ')}</div>
        </div>
      )}
      <button
        onClick={onToggle}
        className="flex h-10 items-center gap-2 border-t border-sidebar-border px-4 text-[12px] text-sidebar-foreground/70 transition-colors hover:text-sidebar-accent-foreground"
        data-testid="button-toggle-sidebar"
      >
        {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        {!collapsed && t('nav.collapse')}
      </button>
    </aside>
  );
}

function Header() {
  const { t, fmt } = useI18n();
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-md">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" data-testid="link-home">
        <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary text-[12px] font-bold tracking-wider text-primary-foreground">
          {brand.logoInitials}
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-sm bg-accent ring-2 ring-card" />
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="block text-[11px] font-medium text-muted-foreground">{brand.companyName}</span>
          <span className="block text-[14px] font-semibold tracking-tight text-primary">{brand.appName}</span>
        </span>
      </Link>
      <div className="mx-2 hidden h-6 w-px bg-border md:block" />
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted-foreground xl:flex" data-testid="text-today">
          <CalendarDays className="h-3.5 w-3.5" />
          <span className="capitalize">{fmt.dateLong(TODAY)}</span>
        </div>
        <LanguageToggle />
        <NotificationsBell />
        <div className="mx-1 h-6 w-px bg-border" />
        <RoleSwitcher />
        <UserMenu />
      </div>
      <span className="sr-only">{t('header.today')}</span>
    </header>
  );
}

function LanguageToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-background p-0.5" role="group" aria-label={t('header.language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn(
            'h-full rounded-[5px] px-2 text-[11px] font-semibold uppercase tracking-wide transition-all',
            lang === l ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
          data-testid={`button-lang-${l}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function GlobalSearch() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const { state } = useWorkspace();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };

  const requests = useMemo(
    () =>
      state.requests.map((r) => ({
        r,
        route: computeRoute(r),
        value: `${r.id} ${r.subject} ${r.type} ${t(`type.${r.type}`)} ${r.site} ${personById(r.owner).name} ${r.requesterName}`,
      })),
    [state.requests, t],
  );

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group flex h-8 min-w-0 max-w-[420px] flex-1 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
        data-testid="button-open-search"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{t('search.trigger')}</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search.input')} data-testid="input-search" />
        <CommandList className="max-h-[420px] thin-scroll">
          <CommandEmpty>{t('search.empty')}</CommandEmpty>
          <CommandGroup heading={t('search.pages')}>
            {NAV.map((n) => {
              const Icon = n.icon;
              return (
                <CommandItem key={n.href} value={`page ${t(n.key)} ${n.href}`} onSelect={() => go(n.href)}>
                  <Icon className="h-4 w-4" />
                  {t(n.key)}
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t('search.people')}>
            {PEOPLE.map((p) => (
              <CommandItem key={p.id} value={`person ${p.name} ${t(`role.${p.roleId}`)} ${p.email}`} onSelect={() => go('/admin?tab=roles')}>
                <PersonAvatar person={p} size="xs" />
                <span>{p.name}</span>
                <span className="ml-auto text-[11px] text-muted-foreground">{t(`role.${p.roleId}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.requests')}>
            {requests.map(({ r, route, value }) => (
              <CommandItem key={r.id} value={value} onSelect={() => go(`/inbox?request=${r.id}`)} data-testid={`search-result-${r.id}`}>
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="font-mono text-[12px] font-semibold">{r.id}</span>
                <span className="min-w-0 flex-1 truncate text-[12.5px]">{r.subject}</span>
                <span className="hidden text-[11px] text-muted-foreground md:inline">{r.site}</span>
                <RouteBadge route={route} />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function NotificationsBell() {
  const { state, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const items = state.notifications.slice(0, 5);
  const unread = items.filter((n) => !n.read).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label={t('header.notifications')} data-testid="button-notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span key={unread} className="pop absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-0.5 text-[9px] font-bold text-accent-foreground ring-2 ring-card">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-3.5 py-2.5">
          <div className="text-[13px] font-semibold">{t('header.notifications')}</div>
          <button
            className="text-[12px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline"
            disabled={unread === 0}
            onClick={actions.markAllRead}
            data-testid="button-mark-all-read"
          >
            {t('header.markAllRead')}
          </button>
        </div>
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">{t('header.noNotifications')}</div>
        ) : (
          <ul className="max-h-[360px] overflow-auto">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => {
                    actions.markRead(n.id);
                    setOpen(false);
                    navigate(n.href);
                  }}
                  className="flex w-full items-start gap-2.5 border-b border-border/60 px-3.5 py-2.5 text-left transition-colors last:border-0 hover:bg-muted/60"
                  data-testid={`notification-${n.id}`}
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent ring-1 ring-border' : 'bg-accent')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{t(n.messageKey, n.params)}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground tabular">{fmt.dateTime(n.timestamp)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function RoleSwitcher() {
  const { person, actions } = useWorkspace();
  const { t } = useI18n();
  const switchTo = (id: PersonId) => {
    if (id === person.id) return;
    const p = personById(id);
    actions.switchPerson(id);
    toast({ title: t('toast.switched.title', { name: p.name }), description: t(`role.${p.roleId}`) });
  };
  const allowed = check(person, 'switch_role');
  return (
    <DropdownMenu>
      <ReasonTooltip result={allowed}>
        <DropdownMenuTrigger asChild disabled={!allowed.allowed}>
          <button className="flex h-9 items-center gap-2 rounded-md px-1.5 text-left transition-colors hover:bg-muted" data-testid="button-role-switcher">
            <PersonAvatar person={person} size="md" />
            <span className="hidden min-w-0 leading-tight lg:block">
              <span className="block truncate text-[12.5px] font-semibold" data-testid="text-current-person">{person.name}</span>
              <span className="block max-w-[190px] truncate text-[11px] text-muted-foreground" data-testid="text-current-role">{t(`role.${person.roleId}`)}</span>
            </span>
            <Users className="ml-0.5 h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
      </ReasonTooltip>
      <DropdownMenuContent align="end" className="w-[300px]">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t('header.switchRole')}</DropdownMenuLabel>
        {PEOPLE.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => switchTo(p.id)} className="gap-2.5 py-2" data-testid={`menu-person-${p.id}`}>
            <PersonAvatar person={p} size="md" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[13px] font-medium">{p.name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t(`role.${p.roleId}`)}</span>
            </span>
            {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { person, actions } = useWorkspace();
  const { t } = useI18n();
  const [confirm, setConfirm] = useState(false);
  const res = check(person, 'reset_workspace');
  const scope = person.actionSites.length === 4 ? t('scope.all') : person.actionSites.length === 0 ? t('scope.readOnly') : person.actionSites.join(', ');

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={t('header.userMenu')} data-testid="button-user-menu">
            <UserRound className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[280px]">
          <div className="flex items-start gap-3 px-2.5 py-2.5">
            <PersonAvatar person={person} size="md" />
            <div className="min-w-0 text-[12.5px] leading-snug">
              <div className="font-semibold">{person.name}</div>
              <div className="text-muted-foreground">{t(`role.${person.roleId}`)}</div>
              <div className="truncate text-muted-foreground">{person.email}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {t('header.actsOn')}: <span className="font-medium text-foreground">{scope}</span>
              </div>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!res.allowed} onSelect={() => setConfirm(true)} className="gap-2 text-destructive focus:text-destructive" data-testid="menu-reset-workspace">
            <RotateCcw className="h-4 w-4" />
            {t('header.resetWorkspace')}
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
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              onClick={() => {
                actions.reset();
                toast({ title: t('toast.reset.title'), description: t('toast.reset.body') });
              }}
              data-testid="button-reset-confirm"
            >
              {t('reset.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
