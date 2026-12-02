import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  Bell,
  Building2,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { brand, storageKey } from '@/config/brand';
import { COST_CENTRES, EMAILS, PEOPLE, type NotificationKind } from '@/data/seed';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { useStore } from '@/lib/store';
import { can } from '@/lib/permissions';
import { costCentreById, flaggedItems, personById } from '@/lib/finance';
import { TODAY } from '@/lib/today';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
import { Initials } from '@/components/person-chip';
import { StatusBadge } from '@/components/status-badge';

interface NavItem {
  href: string;
  key: TKey;
  icon: LucideIcon;
  match: (p: string) => boolean;
}

const NAV: NavItem[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard, match: (p) => p === '/' },
  { href: '/cost-centres', key: 'nav.costCentres', icon: Building2, match: (p) => p.startsWith('/cost-centres') },
  { href: '/forecast', key: 'nav.forecast', icon: TrendingUp, match: (p) => p.startsWith('/forecast') },
  { href: '/approvals', key: 'nav.approvals', icon: ClipboardCheck, match: (p) => p.startsWith('/approvals') },
  { href: '/audit', key: 'nav.audit', icon: ScrollText, match: (p) => p.startsWith('/audit') },
  { href: '/admin', key: 'nav.admin', icon: Settings2, match: (p) => p.startsWith('/admin') },
];

const COLLAPSE_KEY = storageKey('sidebar-collapsed');

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} location={location} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onSearch={() => setPaletteOpen(true)} />
        <main className="relative flex-1 px-5 pb-10 pt-5 xl:px-8">
          <motion.div key={location.split('?')[0]} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }} className="mx-auto w-full max-w-[1440px]">
            {children}
          </motion.div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Sidebar({ collapsed, onToggle, location }: { collapsed: boolean; onToggle: () => void; location: string }) {
  const { t, f } = useI18n();
  const { state } = useStore();
  const awaiting = state.commentaries.filter((c) => c.status === 'submitted').length;
  const items = flaggedItems(state.commentaries).filter((i) => i.month === '2026-10');
  const approved = items.filter((i) => i.commentary?.status === 'approved').length;

  return (
    <aside className={cn('sticky top-0 z-40 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out', collapsed ? 'w-[64px]' : 'w-[64px] lg:w-[224px]')} data-testid="sidebar">
      <div className="pointer-events-none absolute inset-0 sidebar-texture" />
      <div className={cn('relative flex h-14 items-center border-b border-sidebar-border px-3', collapsed ? 'justify-center' : 'justify-center lg:justify-between')}>
        {!collapsed && (
          <div className="hidden min-w-0 pl-1 lg:block">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-primary">{t('shell.cockpit')}</div>
            <div className="truncate text-[12.5px] font-medium text-sidebar-accent-foreground">{t('shell.financeClose')}</div>
          </div>
        )}
        <button onClick={onToggle} className="hidden h-8 w-8 place-items-center rounded-md text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:grid" aria-label={t('shell.toggleSidebar')} data-testid="button-toggle-sidebar">
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="relative flex-1 space-y-0.5 px-2 py-3">
        {NAV.map((item) => {
          const active = item.match(location);
          const Icon = item.icon;
          const link = (
            <Link
              href={item.href}
              className={cn(
                'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                collapsed ? 'justify-center' : 'justify-center lg:justify-start',
              )}
              data-testid={`link-nav-${item.href.replace('/', '') || 'overview'}`}
            >
              {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-sidebar-primary" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              <Icon className={cn('h-[17px] w-[17px] shrink-0', active ? 'text-sidebar-primary' : '')} strokeWidth={1.8} />
              {!collapsed && <span className="hidden flex-1 truncate lg:inline">{t(item.key)}</span>}
              {item.href === '/approvals' && awaiting > 0 && (
                <span className={cn('grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sidebar-primary px-1 text-[10.5px] font-semibold text-sidebar-primary-foreground tabular-nums', collapsed ? 'absolute right-1 top-1 h-4 min-w-4 text-[9.5px]' : 'absolute right-1 top-1 lg:static')}>
                  {awaiting}
                </span>
              )}
            </Link>
          );
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right" className={cn(!collapsed && 'lg:hidden')}>{t(item.key)}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="relative mx-3 mb-3 hidden rounded-lg border border-sidebar-border bg-sidebar-accent/50 p-3 lg:block">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-primary">{t('shell.closeCard', { month: f.month('2026-10') })}</div>
          <div className="mt-1.5 flex items-baseline gap-1 text-sidebar-accent-foreground">
            <span className="text-xl font-semibold tabular-nums">{approved}</span>
            <span className="text-[12px] text-sidebar-foreground/80">/ {items.length} {t('shell.approved')}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-sidebar-border">
            <motion.div className="h-full origin-left rounded-full bg-sidebar-primary" initial={{ scaleX: 0 }} animate={{ scaleX: items.length ? approved / items.length : 0 }} transition={{ duration: 0.8, ease: 'easeOut' }} />
          </div>
          <div className="mt-2 text-[11px] leading-snug text-sidebar-foreground/75">{t('shell.today', { date: f.date(TODAY) })}</div>
        </div>
      )}
      <div className={cn('relative border-t border-sidebar-border px-3 py-2.5 text-[10.5px] text-sidebar-foreground/60', collapsed ? 'text-center' : 'text-center lg:text-left')}>
        {collapsed ? brand.logoInitials : <><span className="lg:hidden">{brand.logoInitials}</span><span className="hidden lg:inline">{brand.headquarters} · {brand.sites.length} {t('shell.sites')}</span></>}
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */

function Header({ onSearch }: { onSearch: () => void }) {
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md xl:px-6">
      <Link href="/" className="flex min-w-0 items-center gap-2.5" data-testid="link-home">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary text-[12px] font-bold tracking-wide text-accent shadow-sm">{brand.logoInitials}</span>
        <span className="hidden min-w-0 leading-tight md:block">
          <span className="block truncate text-[13px] font-semibold text-foreground">{brand.companyName}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{brand.appName}</span>
        </span>
      </Link>
      <button onClick={onSearch} className="ml-2 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border bg-card px-3 text-left text-[13px] text-muted-foreground transition-colors hover:border-[hsl(var(--primary)/0.3)] md:max-w-[320px] xl:max-w-[380px]" data-testid="button-open-search">
        <Search className="h-4 w-4 shrink-0" />
        <span className="truncate">{t('header.search')}</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground xl:inline">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <Notifications />
        <RoleSwitcher />
        <LangToggle />
        <UserMenu />
      </div>
    </header>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="relative flex h-8 items-center rounded-md border bg-card p-0.5 text-[11.5px] font-semibold" aria-label={t('header.language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} className={cn('relative z-0 h-full rounded-[4px] px-2 uppercase transition-colors', lang === l ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')} data-testid={`button-lang-${l}`}>
          {lang === l && <motion.span layoutId="lang-pill" className="absolute inset-0 -z-10 rounded-[4px] bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          {l}
        </button>
      ))}
    </div>
  );
}

function RoleSwitcher() {
  const { t } = useI18n();
  const { user, users, switchRole } = useStore();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex h-9 items-center gap-2 rounded-md border bg-card py-1 pl-1 pr-2 text-left transition-colors hover:border-[hsl(var(--primary)/0.3)]" data-testid="button-role-switcher">
          <Initials person={user} />
          <span className="hidden min-w-0 leading-tight lg:block">
            <span className="block max-w-[140px] truncate text-[12.5px] font-semibold text-foreground" data-testid="text-current-user">{user.name}</span>
            <span className="block max-w-[140px] truncate text-[10.5px] text-muted-foreground">{t(`role.${user.roleId ?? 'audit'}`)}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('header.viewAs')}</DropdownMenuLabel>
        {users.map((p) => (
          <DropdownMenuItem
            key={p.id}
            onSelect={() => {
              if (p.id === user.id) return;
              switchRole(p.id);
              toast({ title: t('toast.roleTitle', { name: p.name }), description: t(`roleDesc.${p.roleId ?? 'audit'}`) });
            }}
            className="gap-2.5 py-2"
            data-testid={`menu-role-${p.id}`}
          >
            <Initials person={p} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[13px] font-medium">{p.name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t(`role.${p.roleId ?? 'audit'}`)}</span>
            </span>
            {p.id === user.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { t } = useI18n();
  const { user, reset } = useStore();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [confirm, setConfirm] = useState(false);
  const check = can(user, 'workspace.reset');
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="grid h-9 w-9 place-items-center rounded-md border bg-card text-muted-foreground transition-colors hover:text-foreground" aria-label={t('header.userMenu')} data-testid="button-user-menu">
            <UserRound className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <div className="text-[13px] font-semibold">{user.name}</div>
            <div className="text-[11.5px] text-muted-foreground">{user.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate('/audit')} data-testid="menu-audit"><ScrollText className="h-4 w-4" /> {t('nav.audit')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate('/admin?tab=roles')} data-testid="menu-permissions"><Users className="h-4 w-4" /> {t('header.permissions')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          {check.ok ? (
            <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-[hsl(var(--destructive))] focus:text-[hsl(var(--destructive))]" data-testid="menu-reset">
              <RotateCcw className="h-4 w-4" /> {t('header.reset')}
            </DropdownMenuItem>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-not-allowed" tabIndex={0}>
                  <DropdownMenuItem disabled data-testid="menu-reset"><RotateCcw className="h-4 w-4" /> {t('header.reset')}</DropdownMenuItem>
                </div>
              </TooltipTrigger>
              <TooltipContent side="left">{check.reason ? t(check.reason, check.params) : ''}</TooltipContent>
            </Tooltip>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.desc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                reset();
                toast({ title: t('toast.resetTitle'), description: t('toast.resetDesc') });
              }}
              className="bg-[hsl(var(--destructive))] text-primary-foreground"
              data-testid="button-confirm-reset"
            >
              {t('reset.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const NOTIF_ICON: Record<NotificationKind, LucideIcon> = {
  submitted: ClipboardCheck,
  reminder: Mail,
  callouts: TrendingUp,
  salesforce: Settings2,
  xero: FileText,
};

function Notifications() {
  const { t, f } = useI18n();
  const { state, markRead, markAllRead } = useStore();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;
  const items = [...state.notifications].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative grid h-9 w-9 place-items-center rounded-md border bg-card text-muted-foreground transition-colors hover:text-foreground" aria-label={t('notif.title')} data-testid="button-notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <motion.span key={unread} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[hsl(var(--destructive))] px-1 text-[10px] font-semibold text-primary-foreground tabular-nums" data-testid="text-unread-count">
              {unread}
            </motion.span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <div className="text-[13px] font-semibold">{t('notif.title')}</div>
          <button onClick={markAllRead} disabled={unread === 0} className="text-[12px] font-medium text-primary disabled:text-muted-foreground" data-testid="button-mark-all-read">{t('notif.markAll')}</button>
        </div>
        <ul className="max-h-[380px] overflow-auto py-1">
          {items.map((n) => {
            const Icon = NOTIF_ICON[n.kind];
            return (
              <li key={n.id}>
                <button
                  onClick={() => {
                    markRead(n.id);
                    setOpen(false);
                    navigate(n.href);
                  }}
                  className="flex w-full gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60"
                  data-testid={`notification-${n.id}`}
                >
                  <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full', n.read ? 'bg-muted text-muted-foreground' : 'bg-secondary text-primary')}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[12.5px] leading-snug', n.read ? 'text-foreground/75' : 'font-medium text-foreground')}>{t(`notif.${n.kind}.title`)}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-snug text-muted-foreground">{t(`notif.${n.kind}.body`)}</span>
                    <span className="mt-1 block text-[10.5px] text-muted-foreground/80 tabular-nums">{f.dateTime(n.at)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[hsl(var(--destructive))]" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */

function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t, f } = useI18n();
  const { state } = useStore();
  const [, navigate] = useLocation();
  const go = (href: string) => {
    onOpenChange(false);
    navigate(href);
  };
  const commentaries = useMemo(() => [...state.commentaries].sort((a, b) => b.month.localeCompare(a.month)), [state.commentaries]);
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t('palette.hint')} data-testid="input-search" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{t('palette.empty')}</CommandEmpty>
        <CommandGroup heading={t('palette.pages')}>
          {NAV.map((n) => (
            <CommandItem key={n.href} value={`page ${t(n.key)}`} onSelect={() => go(n.href)}>
              <n.icon className="h-4 w-4 text-muted-foreground" /> {t(n.key)}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t('palette.costCentres')}>
          {COST_CENTRES.map((c) => (
            <CommandItem key={c.id} value={`cc ${c.name} ${c.code} ${c.site}`} onSelect={() => go(`/cost-centres/${c.id}?month=${state.month}`)} data-testid={`search-cc-${c.id}`}>
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{c.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{c.code}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t('palette.commentaries')}>
          {commentaries.map((c) => {
            const cc = costCentreById(c.costCentreId)!;
            return (
              <CommandItem key={c.id} value={`commentary ${cc.name} ${f.month(c.month)} ${c.status} ${c.text.slice(0, 60)}`} onSelect={() => go(`/cost-centres/${cc.id}?month=${c.month}&tab=commentary`)}>
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{cc.name} · {f.month(c.month)}</span>
                <StatusBadge status={c.status} />
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading={t('palette.people')}>
          {PEOPLE.map((p) => {
            const owned = COST_CENTRES.find((c) => c.ownerId === p.id);
            return (
              <CommandItem key={p.id} value={`person ${p.name} ${p.title} ${p.email}`} onSelect={() => go(owned ? `/cost-centres/${owned.id}?month=${state.month}` : `/audit?person=${p.id}`)}>
                <Initials person={p} size="xs" />
                <span className="flex-1">{p.name}</span>
                <span className="truncate text-[11px] text-muted-foreground">{p.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading={t('palette.emails')}>
          {EMAILS.map((e) => (
            <CommandItem key={e.id} value={`email ${e.subject} ${personById(e.fromId)?.name}`} onSelect={() => go(e.costCentreId ? `/cost-centres/${e.costCentreId}?month=2026-10&tab=email` : '/approvals')}>
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 truncate">{e.subject}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">{f.date(e.date)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t('palette.scenarios')}>
          {state.scenarios.map((s) => (
            <CommandItem key={s.id} value={`scenario ${s.name}`} onSelect={() => go(`/forecast?scenario=${s.id}`)}>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1">{s.name}</span>
              <span className="text-[11px] text-muted-foreground">{personById(s.createdBy)?.name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
