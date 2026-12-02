import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell, CalendarRange, ChevronsLeft, ChevronsRight, FileClock, LayoutDashboard, Mails, RotateCcw, Search, Settings2, ChevronDown, Check, AlertTriangle, Ban, XCircle, Clock, Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { brand } from '@/config/brand';
import { CLOSE, PEOPLE, type NotificationItem } from '@/data/seed';
import { fmtDateTime, fmtLong } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { personName } from '@/lib/close';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore, useUi } from '@/state/store';
import { Avatar, Guarded } from '@/components/kit';
import { TaskDrawer } from '@/components/task-drawer';
import { ChaseDialog } from '@/components/chase-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/calendar', key: 'nav.calendar', icon: CalendarRange },
  { href: '/brief', key: 'nav.brief', icon: Mails },
  { href: '/audit', key: 'nav.audit', icon: FileClock },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('close-tracker:sidebar') === '1');
  const [location] = useLocation();
  const { t, state, lang } = useStore();
  useEffect(() => localStorage.setItem('close-tracker:sidebar', collapsed ? '1' : '0'), [collapsed]);
  const pending = state.comms.filter((c) => c.status === 'submitted').length;

  return (
    <div className="paper flex min-h-[100dvh] w-full bg-background">
      <aside className={cn('sticky top-0 z-20 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300', collapsed ? 'w-[60px]' : 'w-[228px]')}>
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">
            {brand.logoInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.appName}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/60">{brand.companyName}</p>
            </div>
          )}
        </div>
        {!collapsed && (
          <div className="mx-3 mt-4 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-primary">{t('shell.period')}</p>
            <p className="mt-0.5 text-[13px] font-medium text-sidebar-accent-foreground">{t('shell.today', { n: CLOSE.currentDay })}</p>
            <p className="text-[11px] text-sidebar-foreground/60">{fmtLong(CLOSE.currentDay, lang)}</p>
            <div className="mt-2 flex gap-1">
              {CLOSE.days.map((d) => (
                <span key={d.day} className={cn('h-1 flex-1 rounded-full', d.day < CLOSE.currentDay ? 'bg-sidebar-primary/70' : d.day === CLOSE.currentDay ? 'bg-sidebar-primary' : 'bg-sidebar-border')} />
              ))}
            </div>
          </div>
        )}
        <nav className="mt-4 flex-1 space-y-0.5 px-2">
          {NAV.map((n) => {
            const active = n.href === '/' ? location === '/' : location.startsWith(n.href);
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
                className={cn(
                  'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors',
                  active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground',
                )}
                title={collapsed ? t(n.key) : undefined}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-sidebar-primary" />}
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{t(n.key)}</span>}
                {!collapsed && n.href === '/brief' && pending > 0 && (
                  <span className="rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold text-sidebar-primary-foreground">{pending}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="m-2 flex h-8 items-center justify-center gap-2 rounded-md text-[12px] text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
          data-testid="button-toggle-sidebar"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> {t('shell.collapse')}</>}
        </button>
      </aside>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-5 py-6 lg:px-7">{children}</main>
      </div>
      <TaskDrawer />
      <ChaseDialog />
    </div>
  );
}

function Header() {
  const { t, me, lang, setLang, actions } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-5 backdrop-blur lg:px-7">
      <div className="hidden items-center gap-2 xl:flex">
        <span className="text-[13px] font-semibold text-primary">{brand.companyName}</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="text-[13px] text-muted-foreground">{t('shell.closeName')}</span>
      </div>
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="flex h-8 w-full max-w-[340px] items-center gap-2 rounded-md border bg-card px-2.5 text-[12px] text-muted-foreground transition-colors hover:border-primary/30 xl:ml-4"
        data-testid="button-search"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 truncate text-left">{t('search.hint')}</span>
        <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-2">
        <Notifications />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-8 items-center gap-2 rounded-md border bg-card pl-1 pr-2 text-left hover:border-primary/30" data-testid="button-role-switcher">
              <Avatar name={me.name} />
              <span className="hidden leading-tight lg:block">
                <span className="block text-[12px] font-medium">{me.name}</span>
                <span className="block text-[10px] text-muted-foreground">{t(`role.${me.role}` as TKey)}</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">{t('shell.actAs')}</DropdownMenuLabel>
            {PEOPLE.filter((p) => p.selectable).map((p) => (
              <DropdownMenuItem
                key={p.id}
                onSelect={() => {
                  if (p.id === me.id) return;
                  actions.switchPerson(p.id);
                  toast.success(t('toast.switched', { name: p.name, role: t(`role.${p.role}` as TKey) }));
                }}
                className="gap-2.5"
                data-testid={`menu-person-${p.id}`}
              >
                <Avatar name={p.name} />
                <div className="flex-1 leading-tight">
                  <p className="text-[13px]">{p.name}</p>
                  <p className="text-[11px] text-muted-foreground">{t(`role.${p.role}` as TKey)} · {p.site}</p>
                </div>
                {p.id === me.id && <Check className="h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex rounded-md border bg-card p-0.5" data-testid="toggle-language">
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={cn('rounded px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              data-testid={`button-lang-${l}`}
            >
              {l}
            </button>
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-8 w-8 items-center justify-center rounded-md border bg-primary text-[11px] font-semibold text-primary-foreground" data-testid="button-user-menu">
              {me.name.split(' ').map((s) => s[0]).join('')}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <p className="text-[13px]">{me.name}</p>
              <p className="font-mono text-[11px] font-normal text-muted-foreground">{me.name.toLowerCase().replace(' ', '.')}@{brand.emailDomain}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={!can(me, 'workspace.reset').allowed}
              onSelect={() => setResetOpen(true)}
              className="gap-2 text-st-late"
              data-testid="menu-reset-workspace"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t('shell.reset')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('action.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-st-late text-white hover:bg-st-late/90"
              onClick={() => {
                actions.reset();
                toast.success(t('toast.reset'));
              }}
              data-testid="button-confirm-reset"
            >
              {t('shell.reset')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

const NOTIF_ICON: Record<NotificationItem['kind'], typeof Bell> = {
  submitted: Send,
  blocked: Ban,
  rejected: XCircle,
  warning: AlertTriangle,
  late: Clock,
};

function Notifications() {
  const { t, state, actions, lang } = useStore();
  const { openTask } = useUi();
  const [, navigate] = useLocation();
  const unread = state.notifications.filter((n) => !state.readNotifications.includes(n.id)).length;
  const open = (n: NotificationItem) => {
    if (n.recordId.startsWith('COM-')) navigate(`/brief?id=${n.recordId}`);
    else if (n.recordId.startsWith('CL-')) openTask(n.recordId);
    else navigate('/admin');
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="relative flex h-8 w-8 items-center justify-center rounded-md border bg-card hover:border-primary/30" data-testid="button-notifications">
          <Bell className="h-4 w-4 text-primary" />
          {unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground ring-2 ring-background">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-[13px] font-semibold text-primary">{t('notif.title')}</p>
          <button type="button" className="text-[11px] text-muted-foreground hover:text-primary" onClick={actions.markAllRead} data-testid="button-mark-read">{t('notif.markRead')}</button>
        </div>
        <ul className="max-h-[360px] divide-y overflow-auto">
          {state.notifications.map((n) => {
            const Icon = NOTIF_ICON[n.kind];
            const isUnread = !state.readNotifications.includes(n.id);
            return (
              <li key={n.id}>
                <button type="button" onClick={() => open(n)} className="flex w-full gap-3 px-3 py-2.5 text-left hover:bg-muted/50" data-testid={`notification-${n.id}`}>
                  <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', n.kind === 'warning' || n.kind === 'blocked' ? 'text-st-blocked' : n.kind === 'rejected' || n.kind === 'late' ? 'text-st-late' : 'text-st-progress')} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] leading-snug">{t(`notif.${n.kind}` as TKey, n.vars)}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{fmtDateTime(n.at, lang)}</p>
                  </div>
                  {isUnread && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t, state } = useStore();
  const { openTask } = useUi();
  const [, navigate] = useLocation();
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t('search.hint')} data-testid="input-search" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{t('search.empty')}</CommandEmpty>
        <CommandGroup heading={t('search.tasks')}>
          {state.tasks.map((x) => (
            <CommandItem
              key={x.id}
              value={`${x.id} ${x.title} ${personName(x.ownerId)}`}
              onSelect={() => { onOpenChange(false); openTask(x.id); }}
              className="gap-2"
            >
              <span className="w-12 font-mono text-[11px] text-muted-foreground">{x.id}</span>
              <span className="flex-1 truncate text-[13px]">{x.title}</span>
              <span className="text-[11px] text-muted-foreground">{personName(x.ownerId)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t('search.comms')}>
          {state.comms.map((c) => (
            <CommandItem
              key={c.id}
              value={`${c.id} ${c.subject} ${c.recipientName} ${c.recipientEmail}`}
              onSelect={() => { onOpenChange(false); navigate(`/brief?id=${c.id}`); }}
              className="gap-2"
            >
              <span className="w-16 font-mono text-[11px] text-muted-foreground">{c.id}</span>
              <span className="flex-1 truncate text-[13px]">{c.subject}</span>
              <span className="text-[11px] text-muted-foreground">{c.recipientName}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export { Guarded };
