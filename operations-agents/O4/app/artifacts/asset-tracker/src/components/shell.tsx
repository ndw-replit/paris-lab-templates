import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell,
  Boxes,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  LayoutDashboard,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  Users,
  type LucideIcon,
} from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { brand } from '@/config/brand';
import { ASSETS, PEOPLE, SITES, TODAY } from '@/data/seed';
import { useI18n } from '@/i18n';
import { isOverdue } from '@/lib/dates';
import { ASSET_BY_ID, markAllNotificationsRead, resetWorkspace, switchPerson, useAppState, useCurrentUser } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Mark, bookingHref, useNotify } from './common';

const NAV: { href: string; key: string; icon: LucideIcon }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/assets', key: 'nav.assets', icon: Boxes },
  { href: '/planner', key: 'nav.planner', icon: CalendarRange },
  { href: '/approvals', key: 'nav.approvals', icon: ClipboardCheck },
  { href: '/audit', key: 'nav.audit', icon: ScrollText },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

const COLLAPSE_KEY = `${brand.storageKeyPrefix}.sidebarCollapsed`;

export function AppShell({ children }: { children: ReactNode }) {
  const i18n = useI18n();
  const [location] = useLocation();
  const { data } = useAppState();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  }, [collapsed]);
  useEffect(() => {
    document.title = `${i18n.productName} · ${brand.companyName}`;
    document.documentElement.lang = i18n.lang;
  }, [i18n.lang, i18n.productName]);

  const submitted = data.bookings.filter((b) => b.status === 'submitted').length;
  const overdue = ASSETS.filter(isOverdue).length;

  return (
    <div className="paper-grain flex min-h-[100dvh] w-full bg-background">
      <aside className={cn('sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out', collapsed ? 'w-[64px]' : 'w-[232px]')}>
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
          <Mark initials={brand.logoInitials} />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold" data-testid="text-company-name">{brand.companyName}</div>
              <div className="truncate text-[10.5px] text-sidebar-foreground/60">{i18n.productName}</div>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-0.5 px-2.5 py-4">
          {!collapsed && <div className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{i18n.t('nav.section')}</div>}
          {NAV.map((item) => {
            const active = item.href === '/' ? location === '/' : location === item.href || location.startsWith(item.href + '/');
            const Icon = item.icon;
            const badge = item.href === '/approvals' ? submitted : item.href === '/planner' ? overdue : 0;
            const link = (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`link-nav-${item.href.replace('/', '') || 'overview'}`}
                className={cn(
                  'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors duration-150',
                  active ? 'bg-sidebar-accent text-sidebar-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                )}
              >
                <span className={cn('absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary transition-opacity', active ? 'opacity-100' : 'opacity-0')} />
                <Icon className={cn('h-[17px] w-[17px] shrink-0', active && 'text-sidebar-primary')} strokeWidth={1.9} />
                {!collapsed && <span className="flex-1 truncate">{i18n.tk(item.key)}</span>}
                {!collapsed && badge > 0 && (
                  <span className={cn('num rounded-full px-1.5 text-[10.5px] font-semibold leading-[18px]', item.href === '/planner' ? 'bg-destructive/90 text-white' : 'bg-sidebar-primary text-sidebar-primary-foreground')}>{badge}</span>
                )}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{i18n.tk(item.key)}</TooltipContent>
              </Tooltip>
            ) : (
              link
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-2.5">
          {!collapsed && (
            <div className="mb-2 rounded-md bg-sidebar-accent/50 px-3 py-2 text-[11px] text-sidebar-foreground/70">
              <div className="font-semibold text-sidebar-foreground">{i18n.t('nav.sitesTitle')}</div>
              <div>{SITES.join(' · ')}</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            data-testid="button-toggle-sidebar"
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && i18n.t('nav.collapse')}
          </button>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-5 py-5 lg:px-7">{children}</main>
      </div>
    </div>
  );
}

function Header() {
  const i18n = useI18n();
  const { data } = useAppState();
  const { person, role } = useCurrentUser();
  const [, setLocation] = useLocation();
  const notify = useNotify();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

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

  const recent = data.notifications.slice(0, 5);
  const unread = data.notifications.filter((n) => !n.read).length;

  const go = (href: string) => {
    setSearchOpen(false);
    setLocation(href);
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur-md lg:px-7">
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="flex h-8 w-full max-w-[340px] items-center gap-2 rounded-md border border-input bg-card px-2.5 text-[12.5px] text-muted-foreground shadow-xs transition-colors hover:border-primary/40"
        data-testid="button-open-search"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 truncate text-left">{i18n.t('search.placeholder')}</span>
        <kbd className="rounded border border-border bg-muted px-1 font-mono text-[10px]">Ctrl K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden items-center gap-1.5 rounded-md px-2 text-[12px] text-muted-foreground xl:flex" data-testid="text-today">
          <CalendarDays className="h-3.5 w-3.5" />
          {i18n.formatWeekday(TODAY)} {TODAY.slice(0, 4)}
        </div>

        <Popover open={notifOpen} onOpenChange={setNotifOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-8 w-8" data-testid="button-notifications" aria-label={i18n.t('notif.title')}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[360px] p-0">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="text-[13px] font-semibold">{i18n.t('notif.title')} {unread > 0 && <span className="ml-1 text-[11px] font-medium text-destructive">{i18n.t('notif.unread', { n: unread })}</span>}</div>
              <button type="button" disabled={unread === 0} onClick={() => { markAllNotificationsRead(); notify.ok(i18n.t('notif.toastRead')); }} className="text-[11.5px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" data-testid="button-mark-all-read">
                {i18n.t('notif.markAll')}
              </button>
            </div>
            {recent.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">{i18n.t('notif.empty')}</div>
            ) : (
              <ul className="max-h-[360px] overflow-y-auto py-1">
                {recent.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); if (n.href) setLocation(n.href); }}
                      className="flex w-full gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-muted"
                      data-testid={`notification-${n.id}`}
                    >
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-destructive')} />
                      <span className="min-w-0">
                        <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{i18n.tk(`notification.${n.kind}`, n.params)}</span>
                        <span className="text-[11px] text-muted-foreground">{i18n.formatDateTime(n.at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        <div className="flex h-8 items-center rounded-md border border-input bg-card p-0.5 shadow-xs" role="group" aria-label={i18n.t('header.language')}>
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => i18n.setLang(l)}
              className={cn('h-full rounded-[5px] px-2 text-[11px] font-semibold uppercase transition-colors', i18n.lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              data-testid={`button-lang-${l}`}
              title={i18n.tk(`lang.${l}`)}
            >
              {l}
            </button>
          ))}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-8 gap-2 px-2 text-[12px]" data-testid="button-role-switcher">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="hidden max-w-[190px] truncate lg:inline">{i18n.roleName(role)}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[300px]">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('header.actAs')}</DropdownMenuLabel>
            {PEOPLE.map((p) => (
              <DropdownMenuItem
                key={p.id}
                onSelect={() => {
                  if (p.id === person.id) return;
                  switchPerson(p.id);
                  notify.ok(i18n.t('header.toastSwitched', { name: p.name }), i18n.roleName(p.role));
                }}
                className="gap-2.5 py-2"
                data-testid={`menu-person-${p.id}`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-[10.5px] font-semibold text-primary">{p.initials}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium">{p.name}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{i18n.roleName(p.role)}</span>
                </span>
                {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground ring-2 ring-accent/70 transition-transform hover:scale-105" data-testid="button-user-menu">
              {person.initials}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[270px]">
            <div className="px-2.5 py-2">
              <div className="text-[13px] font-semibold" data-testid="text-current-user">{person.name}</div>
              <div className="text-[11.5px] text-muted-foreground">{person.email}</div>
              <div className="mt-1.5 inline-flex rounded-full bg-accent/30 px-2 py-0.5 text-[11px] font-medium text-accent-ink">{i18n.roleName(role)}</div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setConfirmReset(true)} className="gap-2 text-destructive focus:text-destructive" data-testid="menu-reset-workspace">
              <RotateCcw className="h-3.5 w-3.5" />{i18n.t('header.reset')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={i18n.t('search.placeholder')} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{i18n.t('search.empty')}</CommandEmpty>
          <CommandGroup heading={i18n.t('search.assets')}>
            {ASSETS.map((a) => (
              <CommandItem key={a.id} value={`${a.id} ${a.type} ${i18n.tk(`assetType.${a.type}`)} ${a.site}`} onSelect={() => go(`/assets/${a.id}`)}>
                <span className="w-16 font-mono text-[12px] font-semibold text-primary">{a.id}</span>
                <span className="flex-1">{i18n.tk(`assetType.${a.type}`)}</span>
                <span className="text-[11.5px] text-muted-foreground">{a.site}</span>
                {isOverdue(a) && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-destructive" />}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={i18n.t('search.bookings')}>
            {data.bookings.map((b) => (
              <CommandItem key={b.id} value={`${b.id} ${b.assetId} ${b.site}`} onSelect={() => go(bookingHref(b))}>
                <span className="w-16 font-mono text-[12px] font-semibold text-primary">{b.id}</span>
                <span className="flex-1">{b.assetId} · {i18n.tk(`assetType.${ASSET_BY_ID[b.assetId]?.type}`)}</span>
                <span className="text-[11.5px] text-muted-foreground">{i18n.tk(`status.${b.status}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{i18n.t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{i18n.t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{i18n.t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const res = resetWorkspace();
                if (!res.ok) { notify.err(res.error); return; }
                notify.ok(i18n.t('reset.toast'));
              }}
              data-testid="button-confirm-reset"
            >
              {i18n.t('reset.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
