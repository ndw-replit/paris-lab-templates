import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell, Calculator, CalendarDays, ChevronsLeft, ChevronsRight, FileClock, LayoutDashboard, LogOut, RotateCcw, Scale, Search, Settings2, UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { brand, uiStorageKey } from '@/config/brand';
import { useT, type TKey } from '@/i18n/translations';
import { useStore } from '@/store/store';
import { fullName } from '@/lib/permissions';
import { personEmail } from '@/lib/people';
import { ROLE_LABEL_EN, jobTotal } from '@/lib/costing';
import { cn } from '@/lib/utils';
import { fmtPeriod } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Mono, StatusBadge } from '@/components/common';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/jobs', key: 'nav.jobs', icon: Calculator },
  { href: '/rates', key: 'nav.rates', icon: Scale },
  { href: '/audit', key: 'nav.audit', icon: FileClock },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

function readCollapsed() {
  try {
    return JSON.parse(localStorage.getItem(uiStorageKey) ?? '{}').collapsed === true;
  } catch {
    return false;
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t } = useT();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  useEffect(() => {
    localStorage.setItem(uiStorageKey, JSON.stringify({ collapsed }));
  }, [collapsed]);

  return (
    <div className="ledger-grain flex min-h-[100dvh] bg-background">
      <aside className={cn('sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200', collapsed ? 'w-[60px]' : 'w-[220px]')}>
        <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border', collapsed ? 'justify-center px-0' : 'px-4')}>
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="brand-mark">{brand.logoInitials}</div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold text-white/95">{brand.appName}</div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">{brand.companyName}</div>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-0.5 px-2 py-3">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = href === '/' ? location === '/' : location.startsWith(href);
            const link = (
              <Link
                key={href}
                href={href}
                data-testid={`link-nav-${href.replace('/', '') || 'overview'}`}
                className={cn(
                  'group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors',
                  active ? 'bg-sidebar-accent text-white' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white',
                  collapsed && 'justify-center px-0',
                )}
              >
                {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-sidebar-primary" />}
                <Icon className={cn('h-[17px] w-[17px] shrink-0', active && 'text-sidebar-primary')} />
                {!collapsed && <span className="truncate">{t(key)}</span>}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{t(key)}</TooltipContent>
              </Tooltip>
            ) : (
              link
            );
          })}
        </nav>
        {!collapsed && (
          <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3 text-[11px] leading-relaxed text-sidebar-foreground/70">
            <div className="mb-1 font-semibold uppercase tracking-[0.1em] text-sidebar-primary">{t('shell.formulaTitle')}</div>
            <span className="font-mono text-[11px] text-white/85">{t('shell.formula')}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex h-10 items-center justify-center gap-2 border-t border-sidebar-border text-[12px] text-sidebar-foreground/60 hover:text-white"
          data-testid="button-toggle-sidebar"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />{t('shell.collapse')}</>}
        </button>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-6 py-6 xl:px-8">
          <AnimatePresence mode="wait">
            <motion.div key={location} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }}>
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function Header() {
  const store = useStore();
  const { state, me } = store;
  const { t, lang, dateTime, longDate, role: roleLabel } = useT();
  const [, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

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

  const unread = state.notifications.filter((n) => !n.read).length;
  const initials = `${me.firstName[0]}${me.lastName[0]}`;

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-6 backdrop-blur xl:px-8">
      <div className="hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-border bg-card px-2.5 py-1.5 text-[12px] text-muted-foreground lg:flex" data-testid="text-today">
        <CalendarDays className="h-3.5 w-3.5 text-primary" />
        <span>{t('shell.today', { date: longDate(state.today) })}</span>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="mx-auto flex h-9 w-full max-w-md items-center gap-2 rounded-md border border-border bg-card px-3 text-[13px] text-muted-foreground shadow-xs transition-colors hover:border-primary/30"
        data-testid="button-search"
      >
        <Search className="h-4 w-4" />
        <span className="truncate">{t('search.trigger')}</span>
        <kbd className="ml-auto rounded border border-border bg-muted px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications" aria-label={t('notif.title')}>
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">{unread}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[380px] p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <span className="text-[13px] font-semibold">{t('notif.title')}</span>
              <button className="text-xs text-primary hover:underline disabled:opacity-40" disabled={!unread} onClick={() => store.markAllRead()} data-testid="button-mark-all-read">{t('notif.markAll')}</button>
            </div>
            <div className="max-h-[380px] overflow-y-auto scroll-thin">
              {state.notifications.map((n) => {
                const vars: Record<string, string> = { ...n.params };
                if (n.params.period) vars.period = fmtPeriod(n.params.period, lang);
                if (n.params.date) vars.date = longDate(n.params.date);
                return (
                  <div key={n.id} className={cn('flex gap-3 border-b border-border/60 px-4 py-3 last:border-0', !n.read && 'bg-[hsl(var(--accent-soft)/0.45)]')} data-testid={`notification-${n.id}`}>
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-[hsl(38_80%_48%)]')} />
                    <div className="min-w-0 flex-1">
                      <button className="text-left" onClick={() => { store.markNotificationRead(n.id); navigate(n.link); }}>
                        <div className="text-[13px] font-medium text-foreground">{t(`notif.${n.kind}.title`, vars)}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">{t(`notif.${n.kind}.body`, vars)}</div>
                      </button>
                      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span>{dateTime(n.at)}</span>
                        {!n.read && <button className="text-primary hover:underline" onClick={() => store.markNotificationRead(n.id)} data-testid={`button-read-${n.id}`}>{t('notif.markRead')}</button>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>

        <Select
          value={me.id}
          onValueChange={(id) => {
            store.switchPerson(id);
            const p = state.people.find((x) => x.id === id);
            if (p) toast.success(t('toast.roleSwitched', { name: fullName(p), role: roleLabel(p.role) }));
          }}
        >
          <SelectTrigger className="h-9 w-[300px] shrink-0 bg-card text-left" data-testid="select-role">
            <div className="flex min-w-0 items-center gap-2">
              <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {state.people.map((p) => (
              <SelectItem key={p.id} value={p.id} data-testid={`option-person-${p.id}`}>
                <span className="font-medium">{fullName(p)}</span>
                <span className="ml-1.5 text-muted-foreground">· {roleLabel(p.role)}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex h-9 items-center rounded-md border border-border bg-card p-0.5" role="group" aria-label={t('shell.language')}>
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              onClick={() => store.setLang(l)}
              className={cn('h-full rounded px-2.5 text-[12px] font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-primary')}
              data-testid={`button-lang-${l}`}
            >
              {l}
            </button>
          ))}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[12px] font-bold text-accent-foreground ring-2 ring-card" data-testid="button-user-menu">{initials}</button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>
              <div className="text-[13px]">{fullName(me)}</div>
              <div className="text-xs font-normal text-muted-foreground">{personEmail(me)}</div>
              <div className="mt-1 text-xs font-normal text-muted-foreground">{roleLabel(me.role)}{me.site ? ` · ${me.site}` : ''}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setResetOpen(true)} data-testid="menu-reset-workspace">
              <RotateCcw className="mr-2 h-4 w-4" />{t('shell.reset')}
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <LogOut className="mr-2 h-4 w-4" />{t('shell.signedInAs', { role: roleLabel(me.role) })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              onClick={() => {
                store.reset();
                toast.success(t('toast.reset'));
                navigate('/');
              }}
            >
              {t('reset.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}


function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { state } = useStore();
  const { t, eur, period, jobRole, siteLabel } = useT();
  const [, navigate] = useLocation();
  const go = (href: string) => {
    onOpenChange(false);
    navigate(href);
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t('search.input')} data-testid="input-global-search" />
      <CommandList className="max-h-[420px] scroll-thin">
        <CommandEmpty>{t('search.none')}</CommandEmpty>
        <CommandGroup heading={t('search.jobs')}>
          {[...state.jobs].reverse().map((j) => {
            const pack = state.packs.find((p) => p.site === j.site && p.period === j.period);
            return (
              <CommandItem key={j.id} value={`${j.id} ${j.site} ${j.period} ${ROLE_LABEL_EN[j.role]} ${jobRole(j.role)}`} onSelect={() => go(`/jobs?job=${j.id}`)} data-testid={`search-job-${j.id}`}>
                <Mono className="w-16 text-primary">{j.id}</Mono>
                <span className="text-[13px]">{j.site}</span>
                <span className="text-xs text-muted-foreground">{period(j.period)}</span>
                <span className="num ml-auto text-xs">{eur(jobTotal(j))}</span>
                {pack && <StatusBadge status={pack.status} />}
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading={t('search.packs')}>
          {state.packs.map((p) => (
            <CommandItem key={p.id} value={`${p.id} ${p.site} ${p.period}`} onSelect={() => go(`/jobs?pack=${p.id}`)} data-testid={`search-pack-${p.id}`}>
              <Mono className="text-primary">{p.id}</Mono>
              <span className="text-xs text-muted-foreground">{period(p.period)}</span>
              <span className="ml-auto"><StatusBadge status={p.status} /></span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t('search.rates')}>
          {state.rates.map((r) => (
            <CommandItem key={r.id} value={`${r.id} ${ROLE_LABEL_EN[r.role]} ${jobRole(r.role)} ${r.site} ${r.reason}`} onSelect={() => go(`/rates?rate=${r.id}`)} data-testid={`search-rate-${r.id}`}>
              <Mono className="w-12 text-primary">{r.id}</Mono>
              <span className="text-[13px]">{jobRole(r.role)}</span>
              <span className="text-xs text-muted-foreground">{siteLabel(r.site)}</span>
              <span className="num ml-auto text-xs">{eur(r.newRate)}/h</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
