import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell,
  BookOpenCheck,
  CalendarClock,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  Wrench,
  Check,
  ChevronDown,
  CalendarDays,
} from 'lucide-react';
import { brand } from '@/config/brand';
import { Button } from '@/components/ui/button';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PersonAvatar } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { BUSINESS_DATE, byNewest } from '@/lib/clock';
import { useCan, useWorkspace } from '@/lib/store';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', key: 'overview', icon: LayoutDashboard, section: 'sectionDiscover' },
  { href: '/feedback', key: 'feedback', icon: MessageSquareText, section: 'sectionDiscover' },
  { href: '/booking', key: 'booking', icon: CalendarClock, section: 'sectionShape' },
  { href: '/brief', key: 'brief', icon: FileText, section: 'sectionShape' },
  { href: '/audit', key: 'audit', icon: ScrollText, section: 'sectionGovern' },
  { href: '/admin', key: 'admin', icon: Settings2, section: 'sectionGovern' },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { sidebarCollapsed: collapsed, actions } = useWorkspace();
  const { t, f } = useT();
  const [location] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sections = ['sectionDiscover', 'sectionShape', 'sectionGovern'] as const;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="sticky top-0 z-40 flex h-[52px] shrink-0 items-stretch border-b border-border bg-card/90 backdrop-blur">
        <div
          className={cn(
            'flex shrink-0 items-center gap-2.5 bg-sidebar px-3.5 text-sidebar-foreground transition-[width] duration-300',
            collapsed ? 'w-[60px]' : 'w-[232px]',
          )}
        >
          <Link href="/" className="flex min-w-0 items-center gap-2.5" data-testid="link-home">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wider text-sidebar-primary-foreground">
              {brand.logoInitials}
            </span>
            {!collapsed && (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[13px] font-semibold text-white/95">{brand.companyName}</span>
                <span className="block truncate text-[11px] text-sidebar-foreground/70">{brand.appName}</span>
              </span>
            )}
          </Link>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-4">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            data-testid="button-search"
            className="group flex h-8 w-full max-w-[420px] items-center gap-2 rounded-md border border-border bg-background/70 px-2.5 text-left text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30 hover:bg-background"
          >
            <Search className="size-3.5" />
            <span className="flex-1 truncate">{t.search.placeholder}</span>
            <kbd className="hidden rounded border border-border bg-card px-1.5 font-mono text-[10px] text-muted-foreground lg:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="mr-2 hidden items-center gap-1.5 text-[11.5px] text-muted-foreground xl:flex" data-testid="text-business-date">
              <CalendarDays className="size-3.5" />
              {t.app.businessDate}: <BusinessDate />
            </span>
            <NotificationsBell />
            <RoleSwitcher />
            <LangToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            'sticky top-[52px] flex h-[calc(100dvh-52px)] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300',
            collapsed ? 'w-[60px]' : 'w-[232px]',
          )}
        >
          <nav className="flex-1 overflow-y-auto px-2.5 py-3">
            {sections.map((sec) => (
              <div key={sec} className="mb-3">
                {!collapsed ? (
                  <div className="px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/45">{t.nav[sec]}</div>
                ) : (
                  <div className="mx-2 my-2 h-px bg-sidebar-border" />
                )}
                {NAV.filter((n) => n.section === sec).map((n) => {
                  const active = n.href === '/' ? location === '/' : location.startsWith(n.href);
                  const Icon = n.icon;
                  const link = (
                    <Link
                      href={n.href}
                      data-testid={`link-nav-${n.key}`}
                      className={cn(
                        'group relative mb-0.5 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                        active
                          ? 'bg-sidebar-accent text-white'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-white',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r bg-sidebar-primary transition-opacity',
                          active ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <Icon className={cn('size-4 shrink-0', active ? 'text-sidebar-primary' : '')} />
                      {!collapsed && <span className="truncate">{t.nav[n.key]}</span>}
                    </Link>
                  );
                  return collapsed ? (
                    <Tooltip key={n.href}>
                      <TooltipTrigger asChild>{link}</TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">{t.nav[n.key]}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <div key={n.href}>{link}</div>
                  );
                })}
              </div>
            ))}
          </nav>
          {!collapsed && (
            <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5">
              <div className="flex items-center gap-2 text-[11px] font-medium text-sidebar-primary">
                <Wrench className="size-3.5" />
                {brand.pilotProductName}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-sidebar-foreground/70">{f(t.nav.pilotFor, {})}</p>
            </div>
          )}
          <button
            type="button"
            onClick={actions.toggleSidebar}
            data-testid="button-toggle-sidebar"
            className={cn(
              'flex h-10 items-center gap-2 border-t border-sidebar-border px-4 text-[12px] text-sidebar-foreground/60 transition-colors hover:text-white',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {!collapsed && t.nav.collapse}
          </button>
        </aside>
        <main className="min-w-0 flex-1 px-6 py-5 xl:px-8" key={location}>
          {children}
        </main>
      </div>
      <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function BusinessDate() {
  const { date } = useT();
  return <span className="font-medium text-foreground/80">{date(BUSINESS_DATE, 'weekday')}</span>;
}

function NotificationsBell() {
  const { data, actions } = useWorkspace();
  const { t, f, date } = useT();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const recent = useMemo(() => [...data.notifications].sort((a, b) => byNewest(a.at, b.at)).slice(0, 5), [data.notifications]);
  const unread = data.notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" data-testid="button-notifications" aria-label={t.header.notifications}>
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-[hsl(36_80%_48%)] ring-2 ring-card" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <span className="text-[13px] font-semibold">{t.header.notifications}</span>
          <Button variant="ghost" size="sm" className="h-7 text-xs" disabled={unread === 0} onClick={actions.markAllRead} data-testid="button-mark-all-read">
            <Check className="size-3.5" />
            {t.header.markAllRead}
          </Button>
        </div>
        {recent.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-[13px] font-medium">{t.header.noNotifications}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t.header.noNotificationsHint}</p>
          </div>
        ) : (
          <ul className="max-h-[360px] overflow-y-auto py-1">
            {recent.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  data-testid={`notification-${n.id}`}
                  onClick={() => {
                    actions.markRead(n.id);
                    setOpen(false);
                    navigate(n.href);
                  }}
                  className="row-hover flex w-full gap-2.5 px-3.5 py-2.5 text-left"
                >
                  <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-[hsl(36_80%_48%)]')} />
                  <span className="min-w-0">
                    <span className={cn('block text-[12.5px] leading-snug', n.read ? 'text-muted-foreground' : 'text-foreground')}>
                      {f(t.notifications[n.kind], n.params)}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground tnum">{date(n.at, 'dateTime')}</span>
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
  const { data, person, actions } = useWorkspace();
  const { t } = useT();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid="button-role-switcher"
          className="flex h-8 items-center gap-2 rounded-md border border-border bg-background/70 pl-1 pr-2 text-left transition-colors hover:border-primary/30"
        >
          <PersonAvatar person={person} size="xs" />
          <span className="hidden leading-tight lg:block">
            <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">{t.header.actAs}</span>
            <span className="block max-w-[180px] truncate text-[12px] font-medium" data-testid="text-current-role">{t.roles[person.role]}</span>
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[280px]">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">{t.header.actAs}</DropdownMenuLabel>
        {data.people.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => actions.switchPerson(p.id)} data-testid={`menu-role-${p.id}`} className="gap-2.5 py-2">
            <PersonAvatar person={p} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium">{p.name}</span>
              <span className="block text-[11.5px] text-muted-foreground">{t.roles[p.role]}</span>
            </span>
            {p.id === person.id && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LangToggle() {
  const { lang, actions } = useWorkspace();
  const { t } = useT();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-background/70 p-0.5" role="group" aria-label={t.header.language}>
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          type="button"
          data-testid={`button-lang-${l}`}
          onClick={() => l !== lang && actions.setLang(l)}
          className={cn(
            'h-full rounded px-2 text-[11px] font-semibold uppercase tracking-wide transition-colors',
            lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { person, actions } = useWorkspace();
  const { t } = useT();
  const can = useCan('workspace.reset');
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="ml-1 rounded-full ring-offset-2 transition hover:ring-2 hover:ring-accent" data-testid="button-user-menu">
            <PersonAvatar person={person} size="sm" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[260px]">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <PersonAvatar person={person} size="md" />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold" data-testid="text-user-name">{person.name}</div>
              <div className="truncate text-[11.5px] text-muted-foreground">{person.email}</div>
              <div className="mt-0.5 text-[11.5px] text-primary">{t.roles[person.role]}</div>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!can.allowed}
            onSelect={() => setConfirm(true)}
            data-testid="menu-reset-workspace"
            className="flex-col items-start gap-0.5"
          >
            <span className="flex items-center gap-2 text-[13px]">
              <RotateCcw className="size-3.5" />
              {t.header.resetWorkspace}
            </span>
            {!can.allowed && <span className="pl-5 text-[11px] text-muted-foreground">{can.reason}</span>}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.header.resetTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.header.resetBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reset-cancel">{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-reset-confirm" onClick={() => actions.resetWorkspace()}>
              {t.header.resetConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data } = useWorkspace();
  const { t } = useT();
  const [, navigate] = useLocation();
  const go = (href: string) => {
    onOpenChange(false);
    navigate(href);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t.search.placeholder} data-testid="input-search" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{t.search.empty}</CommandEmpty>
        <CommandGroup heading={t.search.pages}>
          {NAV.map((n) => (
            <CommandItem key={n.href} value={`page ${t.nav[n.key]}`} onSelect={() => go(n.href)}>
              <n.icon className="text-muted-foreground" />
              {t.nav[n.key]}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.briefs}>
          {data.briefs.map((b) => (
            <CommandItem key={b.id} value={`${b.id} ${b.title} ${b.goal}`} onSelect={() => go(`/brief?id=${b.id}`)}>
              <FileText className="text-muted-foreground" />
              <span className="font-mono text-[11px] text-muted-foreground">{b.id}</span>
              <span className="truncate">{b.title} v{b.version}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.stories}>
          {data.stories.map((s) => (
            <CommandItem key={s.id} value={`${s.id} ${s.title} ${s.story}`} onSelect={() => go(`/feedback?story=${s.id}`)}>
              <BookOpenCheck className="text-muted-foreground" />
              <span className="font-mono text-[11px] text-muted-foreground">{s.id}</span>
              <span className="truncate">{s.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.backlog}>
          {data.backlog.map((b) => (
            <CommandItem key={b.id} value={`${b.id} ${b.title}`} onSelect={() => go(`/feedback?theme=${b.themeId}`)}>
              <ListChecks className="text-muted-foreground" />
              <span className="font-mono text-[11px] text-muted-foreground">{b.id}</span>
              <span className="truncate">{b.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.bookings}>
          {data.bookings.map((b) => {
            const bld = data.buildings.find((x) => x.id === b.buildingId);
            return (
              <CommandItem key={b.id} value={`${b.id} ${bld?.name ?? ''} ${b.description}`} onSelect={() => go(`/booking?id=${b.id}`)}>
                <CalendarClock className="text-muted-foreground" />
                <span className="font-mono text-[11px] text-muted-foreground">{b.id}</span>
                <span className="truncate">{bld?.name} · {b.description}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading={t.search.comments}>
          {data.comments.map((c) => (
            <CommandItem key={c.id} value={`${c.id} ${c.comment}`} onSelect={() => go(`/feedback?comment=${c.id}`)}>
              <MessageSquareText className="text-muted-foreground" />
              <span className="font-mono text-[11px] text-muted-foreground">{c.id}</span>
              <span className="truncate">{c.comment}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
