import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronsLeft,
  ChevronsRight,
  FileSearch,
  FileSpreadsheet,
  Hourglass,
  LayoutDashboard,
  ListOrdered,
  RotateCcw,
  Search,
  Settings2,
} from 'lucide-react';
import { BRAND, emailFor } from '@/config/brand';
import { useApp } from '@/store/store';
import { cn } from '@/lib/utils';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { hoursFreed, sheetRows } from '@/lib/metrics';
import { TODAY } from '@/data/seed';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { GuardTip, Initials } from '@/components/common';
import { useToast } from '@/hooks/use-toast';

const K_COLLAPSE = `${BRAND.storageKeyPrefix}:sidebar`;

function Sidebar() {
  const { t } = useApp();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(K_COLLAPSE) === '1');
  useEffect(() => localStorage.setItem(K_COLLAPSE, collapsed ? '1' : '0'), [collapsed]);

  const sections = [
    {
      label: t.nav.sectionFactory,
      items: [
        { href: '/', label: t.nav.overview, icon: LayoutDashboard },
        { href: '/inventory', label: t.nav.inventory, icon: FileSpreadsheet },
        { href: '/queue', label: t.nav.queue, icon: ListOrdered },
        { href: '/hours', label: t.nav.hours, icon: Hourglass },
      ],
    },
    {
      label: t.nav.sectionControl,
      items: [
        { href: '/audit', label: t.nav.audit, icon: FileSearch },
        { href: '/admin', label: t.nav.admin, icon: Settings2 },
      ],
    },
  ];

  return (
    <aside
      className={cn(
        'sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200',
        collapsed ? 'w-[60px]' : 'w-[224px]',
      )}
    >
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border', collapsed ? 'justify-center px-0' : 'px-4')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground">
          {BRAND.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{BRAND.appName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/70">{BRAND.companyName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-4">
        {sections.map((sec) => (
          <div key={sec.label}>
            {!collapsed && (
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50">{sec.label}</div>
            )}
            <ul className="space-y-0.5">
              {sec.items.map((it) => {
                const active = it.href === '/' ? location === '/' : location.startsWith(it.href);
                const link = (
                  <Link
                    href={it.href}
                    data-testid={`link-nav-${it.href.replace('/', '') || 'overview'}`}
                    className={cn(
                      'group relative flex h-8 items-center gap-2.5 rounded-md text-[13px] transition-colors',
                      collapsed ? 'justify-center' : 'px-2.5',
                      active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                    )}
                  >
                    {active && <motion.span layoutId="nav-active" className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary" />}
                    <it.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {!collapsed && <span className="truncate">{it.label}</span>}
                  </Link>
                );
                return (
                  <li key={it.href}>
                    {collapsed ? (
                      <Tooltip delayDuration={100}>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{it.label}</TooltipContent>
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
      {!collapsed && <PilotCard />}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        data-testid="button-toggle-sidebar"
        className="flex h-10 items-center gap-2 border-t border-sidebar-border px-4 text-[12px] text-sidebar-foreground/70 hover:text-sidebar-accent-foreground"
      >
        {collapsed ? <ChevronsRight className="mx-auto h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        {!collapsed && t.nav.collapse}
      </button>
    </aside>
  );
}

function PilotCard() {
  const { t, lang, state } = useApp();
  const { freed, before } = hoursFreed(state);
  const pct = Math.round((freed / Math.max(before, 1)) * 100);
  return (
    <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3" data-testid="card-pilot">
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/60">{t.nav.pilotCard}</div>
      <div className="mt-1 text-[12px] text-sidebar-accent-foreground num">{t.nav.pilotFreed(freed, before)}</div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-sidebar-border">
        <div className="h-full rounded-full bg-sidebar-primary" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-sidebar-foreground/70 num">
        <span>{pct}%</span>
        <span>{fmtDate(TODAY, lang)}</span>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const { state, t, lang } = useApp();
  const [, setLocation] = useLocation();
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

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const m = (...xs: string[]) => xs.some((x) => x.toLowerCase().includes(s));
    const rows = sheetRows(state);
    const sheetName = (id: string) => state.sheets.find((x) => x.id === id)?.name ?? id;
    const out: { label: string; items: { key: string; title: string; sub: string; href: string }[] }[] = [
      {
        label: t.header.groups.sheets,
        items: rows
          .filter((x) => m(x.id, x.name, x.owner, x.backupOwner ?? '', t.dept[x.department]))
          .map((x) => ({
            key: x.id,
            title: `${x.id} · ${x.name}`,
            sub: `${t.dept[x.department]} · ${x.owner} · ${x.score} · ${t.sheetStatus[x.status]}`,
            href: `/inventory?sheet=${x.id}`,
          })),
      },
      {
        label: t.header.groups.requests,
        items: state.requests
          .filter((r) => m(r.id, r.appName, sheetName(r.sheetId), r.dataOwner))
          .map((r) => ({ key: r.id, title: `${r.id} · ${r.appName}`, sub: `${sheetName(r.sheetId)} · ${t.requestStatus[r.status]}`, href: `/queue?request=${r.id}` })),
      },
      {
        label: t.header.groups.apps,
        items: state.sheets
          .filter((s) => s.liveApp && m(s.liveApp.appName, s.liveApp.owner, s.name))
          .map((s) => ({ key: `app-${s.id}`, title: s.liveApp!.appName, sub: `${s.name} · ${s.liveApp!.owner}`, href: `/hours` })),
      },
    ];
    return out.filter((g) => g.items.length).map((g) => ({ ...g, items: g.items.slice(0, 5) }));
  }, [q, state, t]);
  void lang;

  const go = (href: string) => {
    setLocation(href);
    setOpen(false);
    setQ('');
  };

  return (
    <div ref={ref} className="relative w-full max-w-[420px]">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        data-testid="input-global-search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && groups[0]?.items[0]) go(groups[0].items[0].href);
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={t.header.search}
        className="h-8 w-full rounded-md border bg-card pl-8 pr-3 text-[12.5px] outline-none transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/20"
      />
      <AnimatePresence>
        {open && q.trim() && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-10 z-50 max-h-[420px] overflow-y-auto rounded-lg border bg-popover p-1.5 shadow-lg"
          >
            {groups.length === 0 ? (
              <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">{t.header.noResults}</div>
            ) : (
              groups.map((g) => (
                <div key={g.label} className="mb-1">
                  <div className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{g.label}</div>
                  {g.items.map((it) => (
                    <button
                      key={it.key}
                      type="button"
                      data-testid={`search-result-${it.key}`}
                      onClick={() => go(it.href)}
                      className="flex w-full flex-col items-start rounded-md px-2 py-1.5 text-left hover:bg-secondary"
                    >
                      <span className="text-[12.5px] font-medium text-foreground">{it.title}</span>
                      <span className="line-clamp-1 text-[11.5px] text-muted-foreground">{it.sub}</span>
                    </button>
                  ))}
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
  const { state, t, lang, markNotificationsRead } = useApp();
  const items = [...state.notifications].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const unread = state.notifications.filter((n) => !n.read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" className="relative flex h-8 w-8 items-center justify-center rounded-md border bg-card hover:bg-secondary">
          <Bell className="h-4 w-4 text-primary" strokeWidth={1.75} />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold text-accent-foreground num">{unread}</span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-[12.5px] font-semibold">{t.header.notifications}</span>
          {unread > 0 && (
            <button type="button" className="text-[11.5px] text-primary hover:underline" onClick={markNotificationsRead} data-testid="button-mark-read">
              {t.header.markAllRead}
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-muted-foreground">{t.header.noNotifications}</div>
        ) : (
          <ul className="divide-y">
            {items.map((n) => (
              <li key={n.id} className="flex gap-2.5 px-3 py-2.5">
                <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-border' : 'bg-accent')} />
                <div>
                  <div className="text-[12.5px] leading-snug text-foreground">{t.notif[n.code](n.params)}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground num">{fmtDateTime(n.at, lang)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const { person, t, gate, resetWorkspace } = useApp();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const g = gate('resetWorkspace');
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" data-testid="button-user-menu" className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-secondary">
            <Initials id={person.id} size="md" />
            <div className="hidden text-left leading-tight xl:block">
              <div className="text-[12.5px] font-medium">{person.firstName} {person.lastName}</div>
              <div className="text-[11px] text-muted-foreground">{t.roles[person.role]}</div>
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <div className="text-[13px] font-semibold">{person.firstName} {person.lastName}</div>
            <div className="text-[12px] text-muted-foreground" data-testid="text-user-email">{emailFor(person.firstName, person.lastName)}</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="tone tone-info">{t.roles[person.role]}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <GuardTip gate={g} side="left">
            <DropdownMenuItem
              disabled={!g.ok}
              onSelect={() => setConfirm(true)}
              data-testid="button-reset-workspace"
              className="gap-2 text-[12.5px]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {t.header.resetWorkspace}
            </DropdownMenuItem>
          </GuardTip>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.header.resetTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.header.resetBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              onClick={() => {
                resetWorkspace();
                toast({ title: t.toast.reset, description: t.toast.resetBody });
              }}
            >
              {t.header.confirmReset}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Header() {
  const { t, lang, setLang, person, people, switchPerson } = useApp();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/90 px-5 backdrop-blur">
      <div className="hidden items-center gap-2 lg:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[9.5px] font-bold text-primary-foreground">{BRAND.logoInitials}</span>
        <span className="text-[12.5px] font-semibold text-primary">{BRAND.companyName}</span>
        <span className="text-[12.5px] text-muted-foreground">/ {BRAND.appName}</span>
      </div>
      <div className="flex flex-1 justify-center">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-2">
        <Select value={person.id} onValueChange={switchPerson}>
          <SelectTrigger data-testid="select-role" className="h-8 w-auto gap-1.5 whitespace-nowrap bg-card text-[12px]">
            <span className="text-muted-foreground">{t.header.viewAs}</span>
            <SelectValue>
              <span className="font-medium">
                {person.firstName} {person.lastName}
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {people.map((p) => (
              <SelectItem key={p.id} value={p.id} data-testid={`option-person-${p.id}`}>
                <span className="font-medium">{p.firstName} {p.lastName}</span>
                <span className="ml-1.5 text-muted-foreground">· {t.roles[p.role]}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex h-8 rounded-md border bg-card p-0.5" role="group" aria-label={t.header.language}>
          {(['en', 'fr'] as const).map((l) => (
            <button
              key={l}
              type="button"
              data-testid={`button-lang-${l}`}
              onClick={() => setLang(l)}
              className={cn('rounded px-2 text-[11px] font-semibold uppercase transition-colors', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {l}
            </button>
          ))}
        </div>
        <Notifications />
        <UserMenu />
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return (
    <div className="grain flex min-h-[100dvh] bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main key={location.split('?')[0]} className="rise mx-auto w-full max-w-[1440px] flex-1 px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
