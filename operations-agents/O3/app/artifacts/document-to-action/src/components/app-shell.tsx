import { useMemo, useRef, useState, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileText,
  ListChecks,
  Inbox,
  ScrollText,
  Settings2,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ChevronDown,
  Check,
  FileSearch,
  User,
  Hash,
  CalendarClock,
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { brand } from '@/config/brand';
import { useT, type TKey } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { PEOPLE, ROLES, ROLE_PERSON, TODAY, personById, type AppNotification } from '@/data/seed';
import { Initials } from '@/components/common';
import { ObligationDrawer } from '@/components/obligation-drawer';
import { cn } from '@/lib/utils';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/documents', key: 'nav.documents', icon: FileText },
  { href: '/tracker', key: 'nav.tracker', icon: ListChecks },
  { href: '/review', key: 'nav.review', icon: Inbox },
  { href: '/audit', key: 'nav.audit', icon: ScrollText },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const ws = useWorkspace();
  const { t, date } = useT();
  const [location] = useLocation();
  const collapsed = ws.sidebarCollapsed;
  const submittedCount = ws.obligations.filter((o) => o.status === 'submitted').length;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <Header />
      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            'sticky top-14 flex h-[calc(100dvh-3.5rem)] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out',
            collapsed ? 'w-[60px]' : 'w-[228px]',
          )}
          data-testid="sidebar"
        >
          {!collapsed && <div className="px-5 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">{t('nav.section')}</div>}
          <nav className={cn('flex flex-col gap-0.5 px-2', collapsed && 'pt-4')}>
            {NAV.map((n) => {
              const active = n.href === '/' ? location === '/' : location.startsWith(n.href);
              const Icon = n.icon;
              const link = (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    'group relative flex h-9 items-center gap-3 rounded-md px-3 text-[13px] font-medium transition-colors',
                    active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  )}
                  data-testid={`link-nav-${n.href === '/' ? 'overview' : n.href.slice(1)}`}
                >
                  {active && <motion.span layoutId="nav-active" className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary" />}
                  <Icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} />
                  {!collapsed && <span className="truncate">{t(n.key)}</span>}
                  {!collapsed && n.href === '/review' && submittedCount > 0 && (
                    <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10.5px] font-semibold text-sidebar-primary-foreground num">{submittedCount}</span>
                  )}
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
          </nav>
          <div className="mt-auto border-t border-sidebar-border p-2">
            {!collapsed && (
              <div className="mb-2 rounded-md bg-sidebar-accent/50 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">{t('nav.today')}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-medium text-sidebar-accent-foreground num">
                  <CalendarClock className="h-3.5 w-3.5 text-sidebar-primary" />
                  {date(TODAY)}
                </div>
                <div className="mt-1 text-[10.5px] text-sidebar-foreground/50">{t('nav.sites')}</div>
              </div>
            )}
            <button
              onClick={ws.toggleSidebar}
              className="flex h-8 w-full items-center gap-2 rounded-md px-3 text-[12px] text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              data-testid="button-toggle-sidebar"
              aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              {!collapsed && t('nav.collapse')}
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <motion.div key={location} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }} className="mx-auto max-w-[1440px] px-6 py-6 lg:px-8">
            {children}
          </motion.div>
        </main>
      </div>
      <ObligationDrawer />
    </div>
  );
}

function Header() {
  const ws = useWorkspace();
  const { t } = useT();
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-4 border-b bg-card/90 px-4 backdrop-blur-md">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" data-testid="link-home">
        <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary text-[12px] font-bold tracking-tight text-accent shadow-sm">
          {brand.logoInitials}
          <span className="absolute -bottom-[3px] left-1.5 right-1.5 h-[2px] rounded bg-accent" />
        </span>
        <span className="hidden flex-col leading-tight md:flex">
          <span className="text-[13px] font-semibold tracking-[-0.01em]" data-testid="text-company-name">{brand.companyName}</span>
          <span className="text-[11px] text-muted-foreground">{brand.productName}</span>
        </span>
      </Link>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1.5">
        <Notifications />
        <RoleSwitcher />
        <div className="flex h-8 items-center rounded-md border bg-background p-0.5" role="group" aria-label={t('lang.label')}>
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              onClick={() => ws.setLang(l)}
              className={cn('relative h-7 rounded px-2 text-[11.5px] font-semibold uppercase transition-colors', ws.lang === l ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              data-testid={`button-lang-${l}`}
            >
              {ws.lang === l && <motion.span layoutId="lang-pill" className="absolute inset-0 rounded bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
              <span className="relative">{l}</span>
            </button>
          ))}
        </div>
        <UserMenu />
      </div>
    </header>
  );
}

type Result = { id: string; group: TKey; label: string; sub: string; icon: typeof FileText; go: () => void };

function GlobalSearch() {
  const ws = useWorkspace();
  const { t } = useT();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const results = useMemo<Result[]>(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: Result[] = [];
    const close = () => { setOpen(false); setQ(''); };
    ws.contracts.forEach((c) => {
      if (`${c.title} ${c.counterparty} ${c.file}`.toLowerCase().includes(s))
        out.push({ id: c.id, group: 'search.contracts', label: c.counterparty, sub: c.title, icon: FileText, go: () => { navigate(`/documents/${c.id}`); close(); } });
    });
    ws.contracts.forEach((c) =>
      c.clauses.forEach((cl) => {
        if (`${cl.ref} ${cl.heading} ${cl.text}`.toLowerCase().includes(s))
          out.push({ id: `${c.id}-${cl.ref}`, group: 'search.clauses', label: `${cl.ref} ${cl.heading}`, sub: `${c.counterparty} · ${cl.text}`, icon: Hash, go: () => { navigate(`/documents/${c.id}?clause=${cl.ref}`); close(); } });
      }),
    );
    ws.obligations.forEach((o) => {
      const c = ws.contracts.find((x) => x.id === o.contractId);
      if (`${o.title} ${o.task} ${o.clauseRef} ${c?.counterparty}`.toLowerCase().includes(s))
        out.push({ id: o.id, group: 'search.obligations', label: o.title, sub: `${c?.counterparty} · ${o.clauseRef}`, icon: ListChecks, go: () => { ws.openObligation(o.id); close(); } });
    });
    PEOPLE.forEach((p) => {
      if (`${p.name} ${p.title} ${p.email}`.toLowerCase().includes(s))
        out.push({ id: p.id, group: 'search.people', label: p.name, sub: p.role ? t(`role.${p.role}`) : p.title, icon: User, go: () => { navigate(`/tracker?owner=${p.id}`); close(); } });
    });
    return out.slice(0, 14);
  }, [q, ws, navigate, t]);

  const groups = Array.from(new Set(results.map((r) => r.group)));

  return (
    <div ref={ref} className="relative w-full max-w-[440px]">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && results[0]) results[0].go();
        }}
        placeholder={t('search.placeholder')}
        className="h-9 w-full rounded-md border bg-background pl-9 pr-3 text-[13px] outline-none transition-shadow placeholder:text-muted-foreground/80 focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
        data-testid="input-global-search"
      />
      <AnimatePresence>
        {open && q.trim().length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-11 z-50 max-h-[420px] overflow-y-auto rounded-lg border bg-popover p-1.5 shadow-xl scrollbar-thin"
            data-testid="dropdown-search-results"
          >
            {results.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-4 text-[13px] text-muted-foreground"><FileSearch className="h-4 w-4" />{t('search.noResults')}</div>
            ) : (
              groups.map((g) => (
                <div key={g} className="mb-1">
                  <div className="eyebrow px-2.5 pb-1 pt-2">{t(g)}</div>
                  {results.filter((r) => r.group === g).map((r) => {
                    const Icon = r.icon;
                    return (
                      <button key={r.id} onClick={r.go} className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-accent/20" data-testid={`result-search-${r.id}`}>
                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{r.label}</span>
                          <span className="block truncate text-[11.5px] text-muted-foreground">{r.sub}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Notifications() {
  const ws = useWorkspace();
  const { t, date, dateTime } = useT();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = ws.notifications.filter((n) => !n.read).length;
  const text = (n: AppNotification) => {
    const p = { ...n.params, date: n.params.date ? date(n.params.date) : '' };
    return t(`notif.${n.kind}`, p);
  };
  const go = (n: AppNotification) => {
    ws.markRead(n.id);
    setOpen(false);
    if (n.target.type === 'obligation') ws.openObligation(n.target.id);
    else navigate(n.target.path);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label={t('notif.open')} data-testid="button-notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-2 w-2" data-testid="indicator-unread">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[hsl(var(--danger))] opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[hsl(var(--danger))]" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <span className="text-[13px] font-semibold">{t('notif.title')}</span>
          <button onClick={ws.markAllRead} disabled={unread === 0} className="text-[11.5px] font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline" data-testid="button-mark-all-read">
            {t('notif.markAll')}
          </button>
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {ws.notifications.length === 0 && <div className="p-4 text-[13px] text-muted-foreground">{t('notif.empty')}</div>}
          {ws.notifications.map((n) => (
            <button key={n.id} onClick={() => go(n)} className="flex w-full gap-3 border-b px-4 py-3 text-left transition-colors last:border-0 hover:bg-accent/10" data-testid={`notification-${n.id}`}>
              <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-[hsl(var(--danger))]')} />
              <span className="min-w-0">
                <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{text(n)}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground num">{dateTime(n.ts)}</span>
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function RoleSwitcher() {
  const ws = useWorkspace();
  const { t } = useT();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex h-8 items-center gap-2 rounded-md border bg-background pl-1 pr-2 transition-colors hover:border-primary/40" data-testid="button-role-switcher">
          <Initials id={ws.person.id} />
          <span className="hidden text-left leading-tight lg:block">
            <span className="block text-[10px] text-muted-foreground">{t('roleSwitch.label')}</span>
            <span className="block text-[12px] font-semibold" data-testid="text-current-role">{t(`role.${ws.role}`)}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[290px]">
        <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">{t('roleSwitch.hint')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ROLES.map((r) => {
          const p = personById(ROLE_PERSON[r])!;
          return (
            <DropdownMenuItem
              key={r}
              onSelect={() => {
                if (r === ws.role) return;
                ws.setRole(r);
                toast({ title: t('roleSwitch.toast', { name: p.name }), description: t(`role.${r}`) });
              }}
              className="gap-2.5 py-2"
              data-testid={`option-role-${r}`}
            >
              <Initials id={p.id} size="md" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{p.name}</span>
                <span className="block text-[11.5px] text-muted-foreground">{t(`role.${r}`)}</span>
              </span>
              {ws.role === r && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const ws = useWorkspace();
  const { t } = useT();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="ml-1 rounded-full ring-offset-2 transition hover:ring-2 hover:ring-accent" aria-label={t('user.menu')} data-testid="button-user-menu">
            <Initials id={ws.person.id} size="md" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[270px]">
          <div className="px-3 py-2.5">
            <div className="text-[13px] font-semibold" data-testid="text-user-name">{ws.person.name}</div>
            <div className="text-[12px] text-muted-foreground">{t(`role.${ws.role}`)}</div>
            <div className="mt-1 font-mono text-[11px] text-muted-foreground" data-testid="text-user-email">{ws.person.email}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('user.workshop')}</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => setConfirm(true)} className="gap-2 text-[hsl(var(--danger))]" data-testid="button-reset-workspace">
            <RotateCcw className="h-3.5 w-3.5" />
            {t('user.reset')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('user.resetTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('user.resetBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-[hsl(var(--danger))] text-white"
              onClick={() => {
                ws.resetWorkspace();
                toast({ title: t('user.resetToast'), description: t('user.resetToastBody') });
              }}
              data-testid="button-confirm-reset"
            >
              {t('user.resetConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
