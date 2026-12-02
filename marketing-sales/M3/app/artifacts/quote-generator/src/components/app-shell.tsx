import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Bell,
  Building2,
  Check,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  FilePlus2,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Lock,
  Mail,
  RotateCcw,
  Search,
  Settings2,
  UserRound,
} from 'lucide-react';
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
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Initials, StatusBadge } from '@/components/kit';
import { brand } from '@/config/brand';
import { customerById, customerRequests, customers, people } from '@/data/seed';
import { useI18n } from '@/i18n';
import { translations, type TKey } from '@/i18n/translations';
import { latestVersion } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { notifications, useWorkspace } from '@/store/workspace';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; group: 'w' | 'g' }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard, group: 'w' },
  { href: '/quotes', key: 'nav.quotes', icon: FileSpreadsheet, group: 'w' },
  { href: '/builder', key: 'nav.builder', icon: FilePlus2, group: 'w' },
  { href: '/approvals', key: 'nav.approvals', icon: ClipboardCheck, group: 'g' },
  { href: '/audit', key: 'nav.audit', icon: History, group: 'g' },
  { href: '/admin', key: 'nav.admin', icon: Settings2, group: 'g' },
];

const SIDEBAR_KEY = 'kestrel.qpg.sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(SIDEBAR_KEY);
      if (v !== null) return v === '1';
    } catch {
      /* ignore */
    }
    return typeof window !== 'undefined' && window.innerWidth < 1180;
  });
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} location={location} />
      <div className="paper-grain relative flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="relative z-[1] min-w-0 flex-1 px-5 pb-10 pt-5 xl:px-7">
          <motion.div key={location} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ collapsed, onToggle, location }: { collapsed: boolean; onToggle: () => void; location: string }) {
  const { t } = useI18n();
  const isActive = (href: string) => (href === '/' ? location === '/' : location === href || location.startsWith(`${href}/`));
  const group = (g: 'w' | 'g', label: string) => (
    <div className="mt-4">
      {!collapsed && <div className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{label}</div>}
      {NAV.filter((n) => n.group === g).map((n) => {
        const active = isActive(n.href);
        const Icon = n.icon;
        const link = (
          <Link
            key={n.href}
            href={n.href}
            data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
            className={cn(
              'group relative mx-2 my-0.5 flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors',
              active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              collapsed && 'justify-center px-0',
            )}
          >
            {active && <motion.span layoutId="nav-active" className="absolute left-[-8px] top-1.5 h-[calc(100%-12px)] w-[3px] rounded-r bg-sidebar-primary" />}
            <Icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} />
            {!collapsed && <span className="truncate">{t(n.key)}</span>}
          </Link>
        );
        return collapsed ? (
          <Tooltip key={n.href}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{t(n.key)}</TooltipContent>
          </Tooltip>
        ) : (
          link
        );
      })}
    </div>
  );

  return (
    <aside
      className={cn(
        'no-print sticky top-0 z-20 flex h-[100dvh] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        collapsed ? 'w-[60px]' : 'w-[228px]',
      )}
    >
      <Link href="/" className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3', collapsed && 'justify-center px-0')} data-testid="link-home">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground">
          {brand.logoInitials}
        </span>
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.companyName}</span>
            <span className="block truncate text-[10.5px] text-sidebar-foreground/60">{t('app.title')}</span>
          </span>
        )}
      </Link>
      <nav className="flex-1 overflow-y-auto pb-4">
        {group('w', t('nav.workspace'))}
        {group('g', t('nav.governance'))}
      </nav>
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-2.5">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold text-sidebar-accent-foreground">
            <Lock className="h-3.5 w-3.5 text-sidebar-primary" />
            {t('nav.priceLocked')}
          </div>
          <div className="mt-0.5 pl-[22px] text-[10.5px] text-sidebar-foreground/60">{t('nav.priceLockedSub')}</div>
        </div>
      )}
      <button
        onClick={onToggle}
        className="flex h-10 items-center justify-center gap-2 border-t border-sidebar-border text-[11.5px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
        data-testid="button-toggle-sidebar"
        aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
      >
        {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />{t('nav.collapse')}</>}
      </button>
    </aside>
  );
}

function Header() {
  const { t, fmt, lang, setLang } = useI18n();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const me = ws.me;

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

  const unread = notifications.filter((n) => !ws.state.readNotifications.includes(n.id));
  const go = (href: string) => {
    setSearchOpen(false);
    navigate(href);
  };

  const changeLang = (l: 'en' | 'fr') => {
    if (l === lang) return;
    ws.logLanguage(lang, l);
    setLang(l);
    toast(translations[l]['toast.language']);
  };

  return (
    <header className="no-print sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-5 backdrop-blur xl:px-7">
      <button
        onClick={() => setSearchOpen(true)}
        className="group flex h-9 min-w-0 max-w-[420px] flex-1 items-center gap-2 rounded-md border border-input/80 bg-card px-3 text-left text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30"
        data-testid="button-global-search"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{t('header.search')}</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 text-[10px] font-medium lg:inline">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <span className="hidden whitespace-nowrap text-[11.5px] text-muted-foreground xl:inline">
          {t('header.today')} · <span className="tnum font-medium text-primary">{fmt.date(brand.appToday)}</span>
        </span>

        <div className="ml-1 flex rounded-md border bg-card p-0.5" role="group" aria-label={t('header.language')}>
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              onClick={() => changeLang(l)}
              className={cn('rounded px-2 py-1 text-[11px] font-semibold transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-primary')}
              data-testid={`button-lang-${l}`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-9 w-9" data-testid="button-notifications" aria-label={t('header.notifications')}>
              <Bell className="h-4 w-4 text-primary" />
              {unread.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold text-accent-foreground">
                  {unread.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[360px] p-0">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <span className="text-[13px] font-semibold text-primary">{t('header.notifications')}</span>
              <button
                className="text-[11.5px] font-medium text-primary/70 hover:text-primary disabled:opacity-40"
                disabled={unread.length === 0}
                onClick={() => ws.markNotificationsRead(notifications.map((n) => n.id))}
                data-testid="button-mark-read"
              >
                {t('header.markAllRead')}
              </button>
            </div>
            {unread.length === 0 && notifications.length === 0 ? (
              <p className="px-3 py-6 text-center text-[12px] text-muted-foreground">{t('header.noNotifications')}</p>
            ) : (
              <ul className="max-h-[360px] overflow-y-auto">
                {notifications.map((n) => {
                  const isUnread = !ws.state.readNotifications.includes(n.id);
                  return (
                    <li key={n.id}>
                      <button
                        className="flex w-full items-start gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-muted/60"
                        onClick={() => {
                          ws.markNotificationsRead([n.id]);
                          navigate(n.href);
                        }}
                        data-testid={`notification-${n.id}`}
                      >
                        <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', isUnread ? 'bg-accent' : 'bg-transparent')} />
                        <span className="min-w-0">
                          <span className={cn('block text-[12.5px] leading-snug', isUnread ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                            {t(`notif.${n.kind}`, n.params)}
                          </span>
                          <span className="tnum mt-0.5 block text-[11px] text-muted-foreground">{fmt.dateTime(n.at)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {unread.length === 0 && <p className="border-t px-3 py-2 text-center text-[11px] text-muted-foreground">{t('header.noNotifications')}</p>}
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-md border bg-card py-1 pl-1 pr-2.5 text-left transition-colors hover:border-primary/30" data-testid="button-role-switcher">
              <Initials id={me.id} size="md" />
              <span className="hidden min-w-0 leading-tight md:block">
                <span className="block max-w-[150px] truncate text-[12.5px] font-semibold text-primary" data-testid="text-current-person">{me.name}</span>
                <span className="block max-w-[150px] truncate text-[10.5px] text-muted-foreground">{t(`role.${me.role}`)}</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t('header.switchPerson')}</DropdownMenuLabel>
            {people.map((p) => (
              <DropdownMenuItem
                key={p.id}
                onClick={() => {
                  ws.switchPerson(p.id);
                  if (p.id !== me.id) toast(t('toast.personSwitched', { name: p.name }), { description: t(`role.${p.role}`) });
                }}
                className="gap-2.5 py-2"
                data-testid={`menu-person-${p.id}`}
              >
                <Initials id={p.id} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{p.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span>
                </span>
                {p.id === me.id && <Check className="h-4 w-4 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9" data-testid="button-user-menu" aria-label={t('header.userMenu')}>
              <UserRound className="h-4 w-4 text-primary" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>
              <div className="text-[13px] font-semibold">{me.name}</div>
              <div className="text-[11px] font-normal text-muted-foreground">{`${me.emailLocal}@${brand.emailDomain}`}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setResetOpen(true)} className="gap-2" data-testid="menu-reset-workspace">
              <RotateCcw className="h-4 w-4" />
              {t('header.resetWorkspace')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('header.resetTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('header.resetBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                ws.reset();
                toast.success(t('toast.reset'), { description: t('toast.resetBody') });
                navigate('/');
              }}
              data-testid="button-confirm-reset"
            >
              {t('header.resetWorkspace')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={t('header.searchInput')} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('header.searchEmpty')}</CommandEmpty>
          <CommandGroup heading={t('header.groupQuotes')}>
            {ws.state.quotes.map((q) => {
              const v = latestVersion(q);
              const c = customerById(q.customerId);
              return (
                <CommandItem key={q.id} value={`${q.id} ${c?.name} ${c?.site}`} onSelect={() => go(`/quotes?open=${q.id}`)} className="gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  <span className="tnum font-medium">{q.id}</span>
                  <span className="truncate text-muted-foreground">{c?.name}</span>
                  <span className="ml-auto">
                    <StatusBadge status={v.status} />
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t('header.groupCustomers')}>
            {customers.map((c) => (
              <CommandItem key={c.id} value={`customer ${c.name} ${c.site} ${c.city}`} onSelect={() => go(`/quotes?customer=${c.id}`)} className="gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                <span>{c.name}</span>
                <span className="ml-auto text-[11px] text-muted-foreground">{c.site}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('header.groupRequests')}>
            {customerRequests.map((r) => {
              const q = ws.state.quotes.find((x) => x.requestId === r.id);
              return (
                <CommandItem
                  key={r.id}
                  value={`request ${r.subject} ${r.from} ${customerById(r.customerId)?.name}`}
                  onSelect={() => go(q ? `/quotes?open=${q.id}&tab=request` : `/quotes?customer=${r.customerId}`)}
                  className="gap-2"
                >
                  <Mail className="h-4 w-4 text-primary" />
                  <span className="truncate">{r.subject}</span>
                  <span className="tnum ml-auto shrink-0 text-[11px] text-muted-foreground">{fmt.dateShort(r.date)}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
