import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell, ClipboardCheck, GanttChartSquare, LayoutDashboard, ListChecks, PanelLeftClose, PanelLeftOpen, RotateCcw,
  ScrollText, Search, Settings2, UserRound, ChevronDown, Check as CheckIcon, MessagesSquare, Users,
} from 'lucide-react';
import { brand, emailFor } from '@/config/brand';
import { useWorkspace } from '@/store/workspace';
import { PEOPLE, CONVERSATIONS, AGENTS, personById, type PersonId } from '@/data/seed';
import type { TKey } from '@/i18n/translations';
import { cn } from '@/lib/utils';
import { Initials } from '@/components/common';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { toast } from '@/hooks/use-toast';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; section: 'work' | 'gov' }[] = [
  { href: '/', key: 'nav_overview', icon: LayoutDashboard, section: 'work' },
  { href: '/reviews', key: 'nav_reviews', icon: ListChecks, section: 'work' },
  { href: '/coaching', key: 'nav_coaching', icon: GanttChartSquare, section: 'work' },
  { href: '/approvals', key: 'nav_approvals', icon: ClipboardCheck, section: 'gov' },
  { href: '/audit', key: 'nav_audit', icon: ScrollText, section: 'gov' },
  { href: '/admin', key: 'nav_admin', icon: Settings2, section: 'gov' },
];

function Sidebar() {
  const { t, sidebarCollapsed: c, setSidebarCollapsed, state } = useWorkspace();
  const [loc] = useLocation();
  const pending = state.reviews.filter((r) => r.status === 'submitted').length;
  const approved = state.reviews.filter((r) => r.status === 'approved').length;
  return (
    <aside className={cn('sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out', c ? 'w-[64px]' : 'w-[236px]')}>
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground" data-testid="img-logo">{brand.logoInitials}</div>
        {!c && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.productName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/60">{brand.companyName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {(['work', 'gov'] as const).map((sec) => (
          <div key={sec}>
            {!c && <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/45">{t(sec === 'work' ? 'nav_section_work' : 'nav_section_gov')}</div>}
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.section === sec).map((n) => {
                const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
                const Icon = n.icon;
                const badge = n.href === '/approvals' && pending > 0 ? pending : null;
                const link = (
                  <Link
                    href={n.href}
                    data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
                    className={cn(
                      'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors',
                      active ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    <span className={cn('absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary transition-opacity', active ? 'opacity-100' : 'opacity-0')} />
                    <Icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} />
                    {!c && <span className="truncate">{t(n.key)}</span>}
                    {badge != null && (
                      <span className={cn('ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-bold text-sidebar-primary-foreground tnum', c && 'absolute right-1 top-1 ml-0 px-1')}>{badge}</span>
                    )}
                  </Link>
                );
                return (
                  <li key={n.href}>
                    {c ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{t(n.key)}</TooltipContent>
                      </Tooltip>
                    ) : link}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {!c && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">{t('sidebar_coverage')}</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg font-semibold text-sidebar-accent-foreground tnum">{approved}/5</span>
            <span className="text-[11px] text-sidebar-foreground/60">{t('status_approved').toLowerCase()}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-sidebar-border">
            <div className="h-full origin-left rounded-full bg-sidebar-primary transition-transform duration-500" style={{ transform: `scaleX(${approved / 5})` }} />
          </div>
          <div className="mt-1.5 text-[10.5px] text-sidebar-foreground/50">{t('sidebar_queue')}</div>
        </div>
      )}
      <button
        onClick={() => setSidebarCollapsed(!c)}
        data-testid="button-toggle-sidebar"
        className="flex h-10 items-center gap-2 border-t border-sidebar-border px-5 text-[12px] text-sidebar-foreground/60 transition-colors hover:text-sidebar-accent-foreground"
      >
        {c ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        {!c && t('collapse')}
      </button>
    </aside>
  );
}

function GlobalSearch() {
  const { t, state } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        data-testid="button-search"
        className="group flex h-9 w-full max-w-[420px] items-center gap-2 rounded-md border border-border bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:border-primary/30"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 truncate text-left">{t('search_placeholder')}</span>
        <kbd className="rounded border border-border bg-muted px-1.5 text-[10px] font-medium">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search_placeholder')} data-testid="input-search" />
        <CommandList>
          <CommandEmpty>{t('search_empty')}</CommandEmpty>
          <CommandGroup heading={t('search_conversations')}>
            {CONVERSATIONS.map((c) => {
              const r = state.reviews.find((x) => x.id === c.id)!;
              return (
                <CommandItem key={c.id} value={`${c.id} ${c.agent} ${c.customerOrg} ${c.turns.map((x) => x.text).join(' ')}`} onSelect={() => go(`/reviews?open=${c.id}`)}>
                  <MessagesSquare className="mr-2 h-4 w-4 text-primary" />
                  <span className="font-medium tnum">{c.id}</span>
                  <span className="ml-2 text-muted-foreground">{c.agent}</span>
                  <span className="ml-2 truncate text-xs text-muted-foreground/80">“{c.turns[0].text}”</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">{t(`status_${r.status}`)}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          {state.coaching.length > 0 && (
            <CommandGroup heading={t('search_coaching')}>
              {state.coaching.map((c) => (
                <CommandItem key={c.id} value={`${c.id} ${c.agent} ${c.reviewId} ${t(`crit_${c.focus}`)}`} onSelect={() => go(`/coaching?open=${c.id}`)}>
                  <GanttChartSquare className="mr-2 h-4 w-4 text-primary" />
                  <span className="font-medium">{c.id}</span>
                  <span className="ml-2 text-muted-foreground">{c.agent} · {c.reviewId}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">{t(`stage_${c.stage}`)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandGroup heading={t('search_people')}>
            {AGENTS.map((a) => (
              <CommandItem key={a.name} value={`${a.name} ${a.site} agent`} onSelect={() => go(`/reviews?agent=${encodeURIComponent(a.name)}`)}>
                <UserRound className="mr-2 h-4 w-4 text-primary" />
                {a.name}
                <span className="ml-2 text-xs text-muted-foreground">{t('role_agent')} · {a.site}</span>
              </CommandItem>
            ))}
            {PEOPLE.map((p) => (
              <CommandItem key={p.id} value={`${p.name} ${t(`role_${p.role}` as TKey)}`} onSelect={() => go(`/audit?person=${p.id}`)}>
                <Users className="mr-2 h-4 w-4 text-primary" />
                {p.name}
                <span className="ml-2 text-xs text-muted-foreground">{t(`role_${p.role}` as TKey)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { t, state, markAllRead, markRead, fmtDateTime } = useWorkspace();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;
  const items = state.notifications.slice(0, 5);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button data-testid="button-notifications" className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label={t('notifications')}>
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tnum" data-testid="badge-unread">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <span className="text-[13px] font-semibold">{t('notifications')}</span>
          <button onClick={markAllRead} disabled={!unread} data-testid="button-mark-all-read" className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline">{t('mark_all_read')}</button>
        </div>
        {items.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-muted-foreground">{t('no_notifications')}</div>
        ) : (
          <ul className="max-h-[340px] overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => { markRead(n.id); setOpen(false); navigate(n.href); }}
                  className="flex w-full gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-secondary/60"
                >
                  <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent ring-2 ring-accent/30')} />
                  <span className="min-w-0">
                    <span className={cn('block text-[13px]', !n.read && 'font-medium')}>{t(n.key, n.vars)}</span>
                    <span className="text-[11px] text-muted-foreground">{fmtDateTime(n.ts)}</span>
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
  const { t, person, switchPerson } = useWorkspace();
  const me = personById(person);
  const pick = (id: PersonId) => {
    if (id === person) return;
    switchPerson(id);
    const p = personById(id);
    toast({ title: t('toast_role', { name: p.name }), description: t('toast_role_desc', { role: t(`role_${p.role}` as TKey) }) });
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-md border border-border bg-card pl-1.5 pr-2.5 text-left transition-colors hover:border-primary/30">
          <Initials name={me.name} className="h-6 w-6 bg-primary text-primary-foreground" />
          <span className="leading-tight">
            <span className="block text-[12px] font-medium">{me.name}</span>
            <span className="block text-[10.5px] text-muted-foreground">{t(`role_${me.role}` as TKey)}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">{t('act_as')}</DropdownMenuLabel>
        {PEOPLE.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => pick(p.id)} data-testid={`option-person-${p.id}`} className="gap-2.5 py-2">
            <Initials name={p.name} />
            <span className="flex-1 leading-tight">
              <span className="block text-[13px]">{p.name}</span>
              <span className="block text-[11px] text-muted-foreground">{t(`role_${p.role}` as TKey)}</span>
            </span>
            {p.id === person && <CheckIcon className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useWorkspace();
  return (
    <div className="flex h-9 items-center rounded-md border border-border bg-card p-0.5" role="group" aria-label={t('language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          data-testid={`button-lang-${l}`}
          onClick={() => setLang(l)}
          className={cn('h-full rounded px-2.5 text-[11px] font-semibold uppercase tracking-wide transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { t, person, reset } = useWorkspace();
  const me = personById(person);
  const [confirm, setConfirm] = useState(false);
  const [, navigate] = useLocation();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid="button-user-menu" className="flex h-9 w-9 items-center justify-center rounded-full ring-2 ring-accent/60 transition-shadow hover:ring-accent">
            <Initials name={me.name} className="h-8 w-8 bg-accent text-accent-foreground text-[11px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-3 py-2.5">
            <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t('signed_in')}</div>
            <div className="mt-1 text-[13px] font-semibold" data-testid="text-user-name">{me.name}</div>
            <div className="text-xs text-muted-foreground" data-testid="text-user-email">{emailFor(me.name)}</div>
            <div className="mt-1 text-xs text-primary">{t(`role_${me.role}` as TKey)} · {me.site}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirm(true)} data-testid="button-reset-workspace" className="gap-2 text-destructive focus:text-destructive">
            <RotateCcw className="h-4 w-4" />
            {t('reset_workspace')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset_title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset_body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              className="bg-destructive text-destructive-foreground"
              onClick={() => { reset(); navigate('/'); toast({ title: t('reset_workspace'), description: t('toast_reset') }); }}
            >
              {t('reset_confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const key = useMemo(() => loc, [loc]);
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-6 backdrop-blur-md">
          <div className="hidden items-center gap-2 pr-2 xl:flex">
            <span className="text-[13px] font-semibold text-primary">{brand.shortName}</span>
            <span className="text-border">/</span>
          </div>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <Notifications />
            <LangToggle />
            <RoleSwitcher />
            <UserMenu />
          </div>
        </header>
        <main key={key} className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-6 fade-up">{children}</main>
      </div>
    </div>
  );
}
