import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Bell,
  CalendarRange,
  Check,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  Users,
} from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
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
import { cn } from '@/lib/utils';
import { brand, emailFor, storagePrefix } from '@/config/brand';
import { TODAY } from '@/data/seed';
import { useStore } from '@/domain/store';
import { fmtDate, fmtStamp, useT } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { Initials, Mono } from './common';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; section: 'ops' | 'gov' }[] = [
  { href: '/', key: 'nav_overview', icon: LayoutDashboard, section: 'ops' },
  { href: '/requests', key: 'nav_requests', icon: ClipboardList, section: 'ops' },
  { href: '/schedule', key: 'nav_schedule', icon: CalendarRange, section: 'ops' },
  { href: '/approvals', key: 'nav_approvals', icon: ClipboardCheck, section: 'ops' },
  { href: '/audit', key: 'nav_audit', icon: ScrollText, section: 'gov' },
  { href: '/admin', key: 'nav_admin', icon: Settings2, section: 'gov' },
];

const COLLAPSE_KEY = `${storagePrefix}.sidebar`;

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const t = useT();
  const [location] = useLocation();
  const { ws, lang } = useStore();
  const submitted = ws.proposals.filter((p) => p.status === 'Submitted').length;
  const sections: ('ops' | 'gov')[] = ['ops', 'gov'];
  return (
    <aside
      className={cn(
        'sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)]',
        collapsed ? 'w-[60px]' : 'w-[228px]',
      )}
      data-testid="sidebar"
    >
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 fade">
            <p className="truncate text-[13px] font-semibold leading-tight text-sidebar-accent-foreground">{brand.productName}</p>
            <p className="truncate text-[11px] leading-tight text-sidebar-foreground/70">{brand.companyName}</p>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-4">
        {sections.map((sec) => (
          <div key={sec}>
            {!collapsed && <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">{t(sec === 'ops' ? 'nav_section_ops' : 'nav_section_gov')}</p>}
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.section === sec).map((n) => {
                const active = n.href === '/' ? location === '/' : location.startsWith(n.href);
                const Icon = n.icon;
                const link = (
                  <Link
                    href={n.href}
                    data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
                    className={cn(
                      'group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                      active ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    <span className={cn('absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r bg-sidebar-primary transition-opacity', active ? 'opacity-100' : 'opacity-0')} />
                    <Icon className={cn('size-4 shrink-0', active ? 'text-sidebar-primary' : '')} strokeWidth={1.8} />
                    {!collapsed && <span className="truncate">{t(n.key)}</span>}
                    {n.href === '/approvals' && submitted > 0 && (
                      <span
                        className={cn(
                          'num rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold leading-4 text-sidebar-primary-foreground',
                          collapsed ? 'absolute right-1 top-1' : 'ml-auto',
                        )}
                      >
                        {submitted}
                      </span>
                    )}
                  </Link>
                );
                return (
                  <li key={n.href}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{t(n.key)}</TooltipContent>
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
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 rounded-md bg-sidebar-accent/50 px-2.5 py-2 text-[11px] text-sidebar-foreground/80">
            <p className="font-medium text-sidebar-accent-foreground">
              {t('today_is')} · {fmtDate(lang, TODAY, true)}
            </p>
            <p>{t('hq', { city: brand.headquarters })} · Lyon · Grenoble · Annecy · Saint-Etienne</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggle}
          data-testid="button-toggle-sidebar"
          className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          {!collapsed && t('collapse')}
        </button>
      </div>
    </aside>
  );
}

function GlobalSearch() {
  const t = useT();
  const { ws } = useStore();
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
        type="button"
        onClick={() => setOpen(true)}
        data-testid="button-global-search"
        className="flex h-8 w-full max-w-[380px] items-center gap-2 rounded-md border border-border bg-card px-2.5 text-[13px] text-muted-foreground shadow-xs transition-colors hover:border-primary/30"
      >
        <Search className="size-3.5" />
        <span className="truncate">{t('search_hint')}</span>
        <kbd className="ml-auto whitespace-nowrap rounded border border-border bg-muted px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search_hint')} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('search_empty')}</CommandEmpty>
          <CommandGroup heading={t('search_group_requests')}>
            {ws.requests.map((r) => (
              <CommandItem key={r.id} value={`${r.id} ${r.site} ${r.area}`} onSelect={() => go(`/requests?id=${r.id}`)}>
                <Mono className="w-12">{r.id}</Mono>
                <span>{r.site}</span>
                <span className="ml-auto text-xs text-muted-foreground">{r.area}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search_group_techs')}>
            {ws.technicians.map((x) => (
              <CommandItem key={x.id} value={`${x.id} ${x.name} ${x.area}`} onSelect={() => go(`/schedule?tech=${x.id}`)}>
                <Users className="size-3.5" />
                <span>{x.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {x.area} · {x.skills.map((s) => t(`skillcap_${s}` as TKey)).join(', ')}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search_group_proposals')}>
            {ws.proposals.map((p) => (
              <CommandItem key={p.id} value={`${p.id} proposal`} onSelect={() => go(`/approvals?id=${p.id}`)}>
                <Mono className="w-20">{p.id}</Mono>
                <span className="ml-auto text-xs text-muted-foreground">{t(`status_${p.status}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search_group_ops')}>
            {ws.opsRequests.map((o) => (
              <CommandItem key={o.id} value={`${o.id} ${o.site} ${o.type}`} onSelect={() => go(`/approvals?related=${o.id}`)}>
                <Mono className="w-16">{o.id}</Mono>
                <span>{t(`ops_type_${o.type}` as TKey)}</span>
                <span className="ml-auto text-xs text-muted-foreground">{o.site}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const t = useT();
  const { ws, lang } = useStore();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setSeen(true);
      }}
    >
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" className="relative flex size-8 items-center justify-center rounded-md text-foreground/75 transition-colors hover:bg-muted hover:text-foreground">
          <Bell className="size-4" />
          {!seen && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent-strong ring-2 ring-background" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="border-b border-border px-4 py-3">
          <p className="text-[13px] font-semibold">{t('notifications')}</p>
          <p className="text-xs text-muted-foreground">{t('notifications_sub')}</p>
        </div>
        <ul className="divide-y divide-border/70">
          {ws.notifications.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                data-testid={`notification-${n.id}`}
                onClick={() => {
                  setOpen(false);
                  navigate(n.href);
                }}
                className="flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-strong" />
                <span className="min-w-0">
                  <span className="block text-[13px] leading-snug">{t(n.key, n.params)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmtStamp(lang, n.time)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function RoleSwitcher() {
  const t = useT();
  const { ws, person, switchPerson } = useStore();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-2 pr-3 text-left shadow-xs transition-colors hover:border-primary/30">
          <Initials name={`${person.firstName} ${person.lastName}`} tone="accent" className="size-6" />
          <span className="min-w-0 leading-tight">
            <span className="block text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t('acting_as')}</span>
            <span className="block max-w-[180px] truncate text-[12px] font-medium" data-testid="text-current-role">
              {person.firstName} {person.lastName} · {t(`role_${person.role}`)}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[320px]">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          <span className="block font-semibold text-foreground">{t('switch_role')}</span>
          {t('switch_role_hint')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ws.people.map((p) => (
          <DropdownMenuItem
            key={p.id}
            data-testid={`option-person-${p.id}`}
            className="items-start gap-2.5 py-2"
            onSelect={() => {
              if (p.id === person.id) return;
              switchPerson(p.id);
              toast({ title: t('toast_role', { name: `${p.firstName} ${p.lastName}` }), description: t(`role_${p.role}`) });
            }}
          >
            <Initials name={`${p.firstName} ${p.lastName}`} tone={p.id === person.id ? 'accent' : 'muted'} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium">
                {p.firstName} {p.lastName}
              </span>
              <span className="block text-[11px] text-muted-foreground">{t(`role_${p.role}`)}</span>
            </span>
            {p.id === person.id && <Check className="mt-1 size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LangToggle() {
  const { lang, setLang } = useStore();
  const t = useT();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-card p-0.5 shadow-xs" role="group" aria-label={t('language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          type="button"
          data-testid={`button-lang-${l}`}
          onClick={() => setLang(l)}
          className={cn('h-6 rounded px-2 text-[11px] font-semibold uppercase tracking-wide transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const t = useT();
  const { person, reset } = useStore();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const name = `${person.firstName} ${person.lastName}`;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="button-user-menu" className="rounded-full ring-offset-2 ring-offset-background transition hover:ring-2 hover:ring-primary/20">
            <Initials name={name} className="size-8" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="flex items-center gap-2.5 px-2 py-2">
            <Initials name={name} className="size-9" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{t(`role_${person.role}`)}</p>
              <p className="truncate font-mono text-[11px] text-muted-foreground" data-testid="text-user-email">
                {emailFor(person.firstName, person.lastName)}
              </p>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem data-testid="button-reset-workspace" onSelect={() => setConfirm(true)} className="gap-2 text-destructive focus:text-destructive">
            <RotateCcw className="size-4" /> {t('reset_workspace')}
          </DropdownMenuItem>
          <DropdownMenuItem disabled className="gap-2">
            <LogOut className="size-4" /> {brand.companyName}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset_title')}</AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed">{t('reset_body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              className="bg-destructive text-destructive-foreground"
              onClick={() => {
                reset();
                toast({ title: t('toast_reset'), description: t('toast_reset_d') });
              }}
            >
              {t('confirm_reset')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  }, [collapsed]);
  return (
    <div className="grain flex min-h-[100dvh] bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="relative z-[1] flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-5 backdrop-blur">
          <div className="flex shrink-0 items-center gap-2 pr-2">
            <span className="flex size-6 items-center justify-center rounded bg-primary text-[10px] font-bold text-accent">{brand.logoInitials}</span>
            <span className="hidden text-[13px] font-semibold xl:inline">{brand.companyName}</span>
          </div>
          <div className="flex flex-1 justify-center">
            <GlobalSearch />
          </div>
          <div className="flex items-center gap-2">
            <Notifications />
            <LangToggle />
            <RoleSwitcher />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
