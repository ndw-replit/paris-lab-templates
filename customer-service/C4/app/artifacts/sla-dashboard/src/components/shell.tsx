import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell, CheckCheck, ChevronsLeft, ChevronsRight, ClipboardCheck, FileText, Gauge, LayoutList, RotateCcw,
  ScrollText, Search, Settings2, UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { RiskBadge, StatusBadge } from '@/components/bits';
import { QueueDrawer } from '@/components/queue-drawer';
import { PlanDrawer } from '@/components/plan-drawer';
import { brand, emailFor } from '@/config/brand';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { hours, initials, shortDateTime } from '@/lib/format';
import { deny } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useClocks, useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { QueueName } from '@/types';

const NAV: { href: string; key: TKey; icon: typeof Gauge; group: 0 | 1 }[] = [
  { href: '/', key: 'nav.overview', icon: Gauge, group: 0 },
  { href: '/queues', key: 'nav.queues', icon: LayoutList, group: 0 },
  { href: '/planner', key: 'nav.planner', icon: FileText, group: 0 },
  { href: '/approvals', key: 'nav.approvals', icon: ClipboardCheck, group: 1 },
  { href: '/audit', key: 'nav.audit', icon: ScrollText, group: 1 },
  { href: '/admin', key: 'nav.admin', icon: Settings2, group: 1 },
];
const COLLAPSE_KEY = 'kestrel-sla-sidebar';

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [loc] = useLocation();
  const { t } = useLanguage();
  const { state } = useStore();
  const pending = state.plans.filter((p) => p.status === 'submitted').length;
  const item = (n: (typeof NAV)[number]) => {
    const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
    const Icon = n.icon;
    const link = (
      <Link
        key={n.href}
        href={n.href}
        data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
        className={cn(
          'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors',
          active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
          collapsed && 'justify-center px-0',
        )}
      >
        {active && <span className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary" />}
        <Icon className={cn('size-4 shrink-0', active && 'text-sidebar-primary')} />
        {!collapsed && <span className="truncate">{t(n.key)}</span>}
        {!collapsed && n.href === '/approvals' && pending > 0 && (
          <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-bold tabular text-sidebar-primary-foreground">{pending}</span>
        )}
      </Link>
    );
    return collapsed ? (
      <Tooltip key={n.href}><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(n.key)}</TooltipContent></Tooltip>
    ) : link;
  };
  return (
    <aside className={cn('sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out', collapsed ? 'w-[60px]' : 'w-[228px]')}>
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5', collapsed && 'justify-center px-0')}>
        <div className="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">{brand.logoInitials}</div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground" data-testid="text-company">{brand.companyName}</div>
            <div className="truncate text-[10.5px] text-sidebar-foreground/60">{brand.appName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {[0, 1].map((g) => (
          <div key={g} className="space-y-0.5">
            {!collapsed && <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/45">{t(g === 0 ? 'nav.section' : 'nav.section2')}</div>}
            {NAV.filter((n) => n.group === g).map(item)}
          </div>
        ))}
      </nav>
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-sidebar-primary">
            <span className="size-1.5 animate-pulse rounded-full bg-sidebar-primary" />{t('app.snapshotShort')}
          </div>
          <p className="mt-1 text-[11px] leading-snug text-sidebar-foreground/65">{t('app.clocksFrozen')}</p>
        </div>
      )}
      <button type="button" onClick={onToggle} className="flex h-10 items-center justify-center gap-2 border-t border-sidebar-border text-[12px] text-sidebar-foreground/60 transition-colors hover:text-sidebar-accent-foreground" data-testid="button-toggle-sidebar">
        {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" />{t('nav.collapse')}</>}
      </button>
    </aside>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const { t, lang } = useLanguage();
  const { queues, state } = useStore();
  const clocks = useClocks();
  const { openQueue, openPlan } = useUi();
  const [, navigate] = useLocation();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const go = (fn: () => void) => { setOpen(false); fn(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="button-search" className="flex h-8 w-full max-w-[380px] items-center gap-2 rounded-md border bg-card px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30">
        <Search className="size-3.5" />
        <span className="truncate">{t('header.search')}</span>
        <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search.hint')} data-testid="input-search" />
        <CommandList>
          <CommandEmpty>{t('search.empty')}</CommandEmpty>
          <CommandGroup heading={t('search.queues')}>
            {queues.map((q) => (
              <CommandItem key={q.queue} value={`queue ${q.queue}`} onSelect={() => go(() => { navigate('/queues'); openQueue(q.queue); })}>
                <LayoutList className="text-muted-foreground" />{q.queue}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.tickets')}>
            {clocks.map((c) => (
              <CommandItem key={c.id} value={`${c.id} ${c.queue} ${c.agent} ${c.subject} ${c.site}`} onSelect={() => go(() => { navigate('/queues'); openQueue(c.queue, 'tickets', c.id); })}>
                <span className="w-12 font-semibold tabular">{c.id}</span>
                <span className="flex-1 truncate">{c.subject}</span>
                <span className="tabular text-xs text-muted-foreground">{hours(c.remaining, lang, true)}</span>
                <RiskBadge risk={c.risk} />
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.plans')}>
            {state.plans.map((p) => (
              <CommandItem key={p.id} value={`${p.id} ${p.title} ${p.queue} ${p.owner}`} onSelect={() => go(() => { navigate('/approvals'); openPlan(p.id); })}>
                <span className="w-14 font-semibold tabular">{p.id}</span>
                <span className="flex-1 truncate">{p.title}</span>
                <StatusBadge status={p.status} />
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { t, lang } = useLanguage();
  const { state, markAllRead, markRead } = useStore();
  const { openQueue, openPlan } = useUi();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const items = [...state.notifications].sort((a, b) => +new Date(b.ts) - +new Date(a.ts)).slice(0, 5);
  const unread = state.notifications.filter((n) => !n.read).length;
  const text = (n: (typeof items)[number]) => {
    const p: Record<string, string | number> = { ...n.params };
    if (typeof p.hours === 'number') p.hours = hours(p.hours, lang);
    return t(`notif.${n.key}` as TKey, p);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-8" data-testid="button-notifications">
          <Bell className="size-4" />
          {unread > 0 && <span key={unread} className="pop absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-[hsl(var(--risk-breached))] px-1 text-[9.5px] font-bold text-white tabular">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-3.5 py-2.5">
          <div>
            <div className="text-[13px] font-semibold">{t('notif.title')}</div>
            <div className="text-[11px] text-muted-foreground">{t('notif.unread', { n: unread })}</div>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead} disabled={unread === 0} data-testid="button-mark-all-read"><CheckCheck className="size-3.5" />{t('notif.markAll')}</Button>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">{t('notif.empty')}</p>
        ) : (
          <ul className="max-h-[360px] overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  data-testid={`notification-${n.id}`}
                  onClick={() => {
                    markRead(n.id);
                    setOpen(false);
                    if (n.target?.kind === 'queue') { navigate('/queues'); openQueue(n.target.id as QueueName, 'tickets', String(n.params.ticket ?? '')); }
                    else if (n.target?.kind === 'plan') { navigate('/approvals'); openPlan(n.target.id); }
                    else if (n.target?.kind === 'admin') navigate('/admin');
                  }}
                  className="flex w-full gap-2.5 border-b px-3.5 py-2.5 text-left transition-colors last:border-0 hover:bg-muted/50"
                >
                  <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : n.key === 'breached' ? 'bg-[hsl(var(--risk-breached))]' : 'bg-[hsl(var(--risk-at-risk))]')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{text(n)}</span>
                    <span className="mt-0.5 block text-[11px] tabular text-muted-foreground">{shortDateTime(n.ts, lang)}</span>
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

function Header() {
  const { t, lang, setLang } = useLanguage();
  const { me, people, setPerson, reset } = useStore();
  const { toast } = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const resetDeny = deny(me.role, 'reset_workspace');
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-5 backdrop-blur-md">
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1.5">
        <Notifications />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex h-8 items-center gap-2 rounded-md border bg-card px-2 text-left transition-colors hover:border-primary/30" data-testid="button-role-switcher">
              <span className="eyebrow hidden xl:inline">{t('header.actingAs')}</span>
              <span className="text-[12.5px] font-semibold">{me.name}</span>
              <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10.5px] text-muted-foreground lg:inline">{t(`role.${me.role}` as TKey)}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="text-xs">{t('header.switchPerson')}</DropdownMenuLabel>
            {people.map((p) => (
              <DropdownMenuItem
                key={p.id}
                data-testid={`menu-person-${p.id}`}
                onSelect={() => {
                  if (p.id === me.id) return;
                  setPerson(p.id);
                  toast({ title: t('toast.roleSwitch', { name: p.name }), description: t(`role.${p.role}` as TKey) });
                }}
                className={cn('flex items-start gap-2.5 py-2', p.id === me.id && 'bg-muted')}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[10.5px] font-semibold text-primary-foreground">{initials(p.name)}</span>
                <span>
                  <span className="block text-[12.5px] font-medium">{p.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}` as TKey)}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex h-8 rounded-md border bg-card p-0.5" role="group" aria-label={t('header.language')}>
          {(['en', 'fr'] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} data-testid={`button-lang-${l}`} className={cn('rounded px-2 text-[11px] font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>{l}</button>
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="grid size-8 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground ring-2 ring-background transition-transform hover:scale-105" data-testid="button-user-menu" aria-label={t('user.menu')}>
              {initials(me.name)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <div className="px-2.5 py-2">
              <div className="flex items-center gap-2 text-[13px] font-semibold"><UserRound className="size-3.5" />{me.name}</div>
              <div className="text-[11.5px] text-muted-foreground">{t(`role.${me.role}` as TKey)}</div>
              <div className="mt-0.5 text-[11.5px] text-muted-foreground" data-testid="text-user-email">{emailFor(me.name)}</div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!!resetDeny} onSelect={() => setResetOpen(true)} data-testid="menu-reset"><RotateCcw className="size-3.5" />{t('user.reset')}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-reset" onClick={() => { reset(); toast({ title: t('toast.reset'), description: t('toast.resetBody') }); }}>{t('reset.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [loc] = useLocation();
  const { t } = useLanguage();
  useEffect(() => {
    const n = NAV.find((x) => (x.href === '/' ? loc === '/' : loc.startsWith(x.href)));
    document.title = `${n ? t(n.key) + ' · ' : ''}${brand.appName} · ${brand.shortName}`;
  }, [loc, t]);
  const toggle = () => setCollapsed((c) => { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1'); return !c; });
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main key={loc} className="page-in mx-auto w-full max-w-[1440px] flex-1 px-5 py-6 lg:px-7">{children}</main>
      </div>
      <QueueDrawer />
      <PlanDrawer />
    </div>
  );
}
