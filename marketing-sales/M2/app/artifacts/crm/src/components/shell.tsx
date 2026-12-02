import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Bell,
  Building2,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  Check,
  ChevronDown,
  Briefcase,
  User,
} from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useToast } from '@/hooks/use-toast';
import { brand } from '@/config/brand';
import { useLang } from '@/i18n';
import { useStore, personById, personName } from '@/lib/store';
import { fmtDate, fmtDateTime, fmtMoneyCompact } from '@/lib/format';
import { ACCOUNTS, PEOPLE, ROLE_PEOPLE, type AppNotification } from '@/data/seed';
import { PersonAvatar, PlanBadge } from './kit';
import { cn } from '@/lib/utils';
import type { Dict } from '@/i18n/translations';

const NAV = [
  { href: '/', key: 'overview', icon: LayoutDashboard, group: 'workspace' },
  { href: '/accounts', key: 'accounts', icon: Building2, group: 'workspace' },
  { href: '/pipeline', key: 'pipeline', icon: Columns3, group: 'workspace' },
  { href: '/recovery', key: 'recovery', icon: LifeBuoy, group: 'workspace' },
  { href: '/audit', key: 'audit', icon: ScrollText, group: 'governance' },
  { href: '/admin', key: 'admin', icon: Settings2, group: 'governance' },
] as const;

const COLLAPSE_KEY = 'crm.sidebar.collapsed';

function notificationText(n: AppNotification, t: Dict): string {
  switch (n.kind) {
    case 'staleDeal':
      return t.notifications.staleDeal(n.deal ?? '', n.days ?? 0);
    case 'gmailWarning':
      return t.notifications.gmailWarning;
    case 'digestReminder':
      return t.notifications.digestReminder;
    case 'syncComplete':
      return t.notifications.syncComplete;
    case 'planSubmitted':
      return t.notifications.planSubmitted(n.person ?? '', n.deal ?? '');
    case 'planApproved':
      return t.notifications.planApproved(n.person ?? '', n.deal ?? '');
    case 'planRejected':
      return t.notifications.planRejected(n.person ?? '', n.deal ?? '');
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(COLLAPSE_KEY);
      if (v !== null) return v === '1';
    } catch {
      /* ignore */
    }
    return typeof window !== 'undefined' && window.innerWidth < 1360;
  });
  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-6 xl:px-8">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [location] = useLocation();
  const { t } = useLang();
  const { views } = useStore();
  const pending = views.filter((v) => v.stale && v.plan?.status !== 'approved').length;

  const groups: { id: 'workspace' | 'governance'; label: string }[] = [
    { id: 'workspace', label: t.nav.workspace },
    { id: 'governance', label: t.nav.governance },
  ];

  return (
    <aside
      className={cn(
        'sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]',
        collapsed ? 'w-[64px]' : 'w-[236px]',
      )}
      data-testid="sidebar"
    >
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border', collapsed ? 'justify-center px-0' : 'px-4')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.companyName}</p>
            <p className="truncate text-[11px] text-sidebar-foreground/70">{brand.productName}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {groups.map((g) => (
          <div key={g.id}>
            {!collapsed && <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">{g.label}</p>}
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.group === g.id).map((item) => {
                const active = item.href === '/' ? location === '/' : location.startsWith(item.href);
                const Icon = item.icon;
                const label = t.nav[item.key];
                const link = (
                  <Link
                    href={item.href}
                    className={cn(
                      'group relative flex h-9 items-center gap-3 rounded-md text-[13px] font-medium transition-colors',
                      collapsed ? 'justify-center px-0' : 'px-2.5',
                      active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                    data-testid={`link-nav-${item.key}`}
                  >
                    {active && <motion.span layoutId="nav-active" className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary" />}
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                    {item.key === 'recovery' && pending > 0 && (
                      <span
                        className={cn(
                          'tabular rounded-full bg-sidebar-primary text-[10px] font-bold text-sidebar-primary-foreground',
                          collapsed ? 'absolute right-1.5 top-1 h-4 min-w-4 px-1 text-center leading-4' : 'ml-auto px-1.5 py-px',
                        )}
                        aria-label={t.nav.staleBadge(pending)}
                      >
                        {pending}
                      </span>
                    )}
                  </Link>
                );
                return (
                  <li key={item.href}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{label}</TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-2.5">
        {!collapsed && <p className="mb-2 px-2.5 text-[10px] uppercase tracking-[0.12em] text-sidebar-foreground/45">{t.nav.footer}</p>}
        <button
          onClick={onToggle}
          className={cn('flex h-8 w-full items-center gap-2 rounded-md text-xs text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground', collapsed ? 'justify-center' : 'px-2.5')}
          data-testid="button-toggle-sidebar"
          aria-label={collapsed ? t.nav.expand : t.nav.collapse}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!collapsed && t.nav.collapse}
        </button>
      </div>
    </aside>
  );
}

function Header() {
  const store = useStore();
  const { lang, setLang, t } = useLang();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState<string | null>(null);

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

  const notifications = useMemo(() => [...store.ws.notifications].sort((a, b) => (a.ts < b.ts ? 1 : -1)).slice(0, 5), [store.ws.notifications]);
  const unread = store.ws.notifications.filter((n) => !n.read).length;

  const go = (href: string) => {
    setSearchOpen(false);
    setLocation(href);
  };

  const switchPerson = (id: string) => {
    if (store.setPerson(id)) {
      const p = personById(id)!;
      toast({ title: t.toasts.roleSwitched(p.name), description: p.role ? t.roles[p.role] : '' });
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card/90 px-6 backdrop-blur supports-[backdrop-filter]:bg-card/75 xl:px-8">
      <div className="hidden items-center gap-2 lg:flex">
        <span className="text-sm font-semibold text-foreground">{brand.shortName}</span>
        <span className="text-border">/</span>
        <span className="text-sm text-muted-foreground">{brand.productName}</span>
      </div>

      <button
        onClick={() => setSearchOpen(true)}
        className="ml-auto flex h-9 w-full max-w-[340px] items-center gap-2 rounded-md border border-border bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
        data-testid="button-search"
      >
        <Search className="h-4 w-4" />
        <span className="truncate">{t.header.search}</span>
        <kbd className="ml-auto hidden rounded border border-border bg-card px-1.5 text-[10px] font-medium xl:inline">Ctrl K</kbd>
      </button>

      <Popover>
        <PopoverTrigger asChild>
          <button className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={t.header.notifications} data-testid="button-notifications">
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span key={unread} className="animate-pop tabular absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground" data-testid="text-unread-count">
                {unread}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[380px] p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-semibold">{t.header.notifications}</p>
              <p className="text-xs text-muted-foreground">{t.header.unread(unread)}</p>
            </div>
            <button
              className="text-xs font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline"
              disabled={unread === 0}
              onClick={() => {
                store.markAllRead();
                toast({ title: t.toasts.allRead });
              }}
              data-testid="button-mark-all-read"
            >
              {t.header.markAllRead}
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t.header.allCaughtUp}</p>
          ) : (
            <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => {
                      store.markRead(n.id);
                      setLocation(n.href);
                    }}
                    className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                    data-testid={`notification-${n.id}`}
                  >
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                    <span className="min-w-0">
                      <span className={cn('block text-sm leading-snug', n.read ? 'text-muted-foreground' : 'font-medium text-foreground')}>{notificationText(n, t)}</span>
                      <span className="tabular mt-0.5 block text-xs text-muted-foreground">{fmtDateTime(n.ts, lang)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PopoverContent>
      </Popover>

      <div className="flex h-9 items-center rounded-md border border-border bg-background p-0.5" role="group" aria-label={t.header.language}>
        {(['en', 'fr'] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={cn('h-full rounded px-2.5 text-xs font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            data-testid={`button-lang-${l}`}
          >
            {l}
          </button>
        ))}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-10 items-center gap-2.5 rounded-md border border-border bg-background py-1 pl-1.5 pr-2.5 text-left transition-colors hover:border-primary/30" data-testid="button-role-switcher">
            <PersonAvatar name={store.person.name} size="md" tone="accent" />
            <span className="hidden min-w-0 leading-tight md:block">
              <span className="block truncate text-[13px] font-semibold">{store.person.name}</span>
              <span className="block max-w-[180px] truncate text-[11px] text-muted-foreground">{store.person.role ? t.roles[store.person.role] : ''}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[300px]">
          <DropdownMenuLabel>
            <p className="text-xs font-semibold">{t.header.switchRole}</p>
            <p className="text-[11px] font-normal text-muted-foreground">{t.header.switchRoleHint}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {ROLE_PEOPLE.map((p) => (
            <DropdownMenuItem key={p.id} onSelect={() => switchPerson(p.id)} className="gap-3 py-2" data-testid={`menu-role-${p.id}`}>
              <PersonAvatar name={p.name} size="sm" tone={p.id === store.person.id ? 'accent' : 'primary'} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{p.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{p.role ? t.roles[p.role] : ''}</span>
              </span>
              {p.id === store.person.id && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={t.header.userMenu} data-testid="button-user-menu">
            <User className="h-[18px] w-[18px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[260px]">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-semibold">{store.person.name}</p>
            <p className="text-xs text-muted-foreground">{store.person.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{t.header.facilitator}</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => setResetOpen(true)} className="gap-2 text-stale focus:text-stale" data-testid="menu-reset-workspace">
            <RotateCcw className="h-4 w-4" /> {t.header.resetWorkspace}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.header.resetTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.header.resetBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                store.reset();
                toast({ title: t.toasts.reset, description: t.toasts.resetBody });
              }}
              data-testid="button-confirm-reset"
            >
              {t.header.resetConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={t.header.search} data-testid="input-search" />
        <CommandList>
          <CommandEmpty>{t.header.searchEmpty}</CommandEmpty>
          <CommandGroup heading={t.header.groupAccounts}>
            {ACCOUNTS.map((a) => {
              const deal = store.views.find((v) => v.account.id === a.id);
              return (
                <CommandItem key={a.id} value={`account ${a.name} ${a.city}`} onSelect={() => go(`/accounts?deal=${deal?.deal.id ?? ''}`)}>
                  <Building2 className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>{a.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{a.city}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t.header.groupDeals}>
            {store.views.map((v) => (
              <CommandItem key={v.deal.id} value={`deal ${v.deal.name} ${v.account.name}`} onSelect={() => go(`/accounts?deal=${v.deal.id}`)}>
                <Briefcase className="mr-2 h-4 w-4 text-muted-foreground" />
                <span>{v.deal.name}</span>
                <span className="tabular ml-auto text-xs text-muted-foreground">{fmtMoneyCompact(v.deal.amount, lang)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {store.views.some((v) => v.plan) && (
            <CommandGroup heading={t.header.groupPlans}>
              {store.views
                .filter((v) => v.plan)
                .map((v) => (
                  <CommandItem key={v.plan!.id} value={`plan ${v.deal.name} ${v.account.name} ${v.plan!.action}`} onSelect={() => go(`/recovery?plan=${v.deal.id}`)}>
                    <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{v.deal.name}</span>
                    <span className="ml-auto">
                      <PlanBadge status={v.plan!.status} />
                    </span>
                  </CommandItem>
                ))}
            </CommandGroup>
          )}
          <CommandGroup heading={t.header.groupPeople}>
            {PEOPLE.map((p) => (
              <CommandItem
                key={p.id}
                value={`person ${p.name} ${p.email}`}
                onSelect={() => {
                  setSearchOpen(false);
                  setPersonOpen(p.id);
                }}
              >
                <PersonAvatar name={p.name} size="xs" />
                <span className="ml-2">{p.name}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">{p.role ? t.roles[p.role] : p.title ? t.titles[p.title] : ''}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <PersonSheet personId={personOpen} onClose={() => setPersonOpen(null)} onOpenDeal={(id) => {
        setPersonOpen(null);
        setLocation(`/accounts?deal=${id}`);
      }} />
    </header>
  );
}

function PersonSheet({ personId, onClose, onOpenDeal }: { personId: string | null; onClose: () => void; onOpenDeal: (id: string) => void }) {
  const store = useStore();
  const { lang, t } = useLang();
  const p = personById(personId ?? undefined);
  const owned = store.views.filter((v) => v.deal.ownerId === personId);
  const nexts = store.views.filter((v) => v.deal.nextStepOwnerId === personId);
  const tasks = store.ws.tasks.filter((x) => x.assigneeId === personId);
  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full bg-background sm:max-w-[440px]" data-testid="drawer-person">
        {p && (
          <>
            <SheetHeader className="text-left">
              <p className="text-xs font-medium text-muted-foreground">{t.header.personDrawerTitle}</p>
              <div className="flex items-center gap-3 pt-1">
                <PersonAvatar name={p.name} size="md" tone="accent" />
                <div>
                  <SheetTitle>{p.name}</SheetTitle>
                  <SheetDescription>{p.role ? t.roles[p.role] : p.title ? t.titles[p.title] : ''}</SheetDescription>
                </div>
              </div>
            </SheetHeader>
            <div className="mt-5 space-y-1 rounded-lg border border-border bg-card p-4 text-sm">
              <p>{p.email}</p>
              <p className="text-muted-foreground">{p.site}</p>
            </div>
            {[
              { label: t.header.ownsDeals, list: owned },
              { label: t.header.nextStepsOwned, list: nexts },
            ].map((g) => (
              <div key={g.label} className="mt-5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{g.label}</p>
                {g.list.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t.header.noneYet}</p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                    {g.list.map((v) => (
                      <li key={v.deal.id}>
                        <button onClick={() => onOpenDeal(v.deal.id)} className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-sm hover:bg-muted/50">
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{v.deal.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{v.account.name}</span>
                          </span>
                          <span className="tabular text-xs text-muted-foreground">{fmtMoneyCompact(v.deal.amount, lang)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t.header.tasksAssigned}</p>
              {tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t.header.noneYet}</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {tasks.map((x) => (
                    <li key={x.id} className="flex justify-between gap-3 rounded-md border border-border bg-card px-3 py-2">
                      <span className="truncate">{x.title}</span>
                      <span className="tabular shrink-0 text-xs text-muted-foreground">
                        {fmtDate(x.due, lang)} · {personName(x.createdBy)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
