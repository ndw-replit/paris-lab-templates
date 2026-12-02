import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CalendarRange,
  Check,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  FileClock,
  LayoutDashboard,
  RotateCcw,
  Search,
  Settings2,
  UserRound,
  Wrench,
  FileText,
} from 'lucide-react';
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
import { brand, emailFor } from '@/config/brand';
import { people, technicians, trainingRecords, type NotificationItem } from '@/data/seed';
import { useT, type Translator } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { Avatar, BrandMark } from '@/components/kit';
import { cn } from '@/lib/utils';
import type { TKey } from '@/i18n/translations';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/register', key: 'nav.register', icon: ClipboardList },
  { href: '/planner', key: 'nav.planner', icon: CalendarRange },
  { href: '/audit', key: 'nav.audit', icon: FileClock },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

const COLLAPSE_KEY = `${brand.storageKey}:sidebar`;

export function notificationText(n: NotificationItem, tr: Translator): string {
  const params: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(n.params)) {
    params[k] = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? tr.fmtDate(v) : typeof v === 'number' ? tr.fmtNum(v) : v;
  }
  return tr.t(`notification.${n.key}`, params);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const [location] = useLocation();
  const tr = useT();
  const { t, fmtDate } = tr;
  const { state } = useWorkspace();

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
  }, [collapsed]);

  const width = collapsed ? 64 : 232;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-40 h-14 flex items-center border-b bg-background/85 backdrop-blur-md">
        <div className="flex items-center gap-2.5 px-4 h-full shrink-0 transition-[width] duration-300 border-r border-transparent" style={{ width }}>
          <Link href="/" className="flex items-center gap-2.5 min-w-0" data-testid="link-home">
            <BrandMark size={30} />
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[13px] font-semibold truncate" data-testid="text-company">{brand.companyName}</div>
                <div className="text-[10.5px] text-muted-foreground truncate">{t('app.short')}</div>
              </div>
            )}
          </Link>
        </div>
        <div className="flex-1 flex items-center gap-2 px-4 min-w-0">
          <GlobalSearch />
          <div className="flex-1" />
          <LanguageToggle />
          <Notifications />
          <RoleSwitcher />
          <UserMenu />
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="sticky top-14 h-[calc(100dvh-3.5rem)] shrink-0 bg-sidebar text-sidebar-foreground flex flex-col transition-[width] duration-300 ease-out overflow-hidden" style={{ width }}>
          {!collapsed && <div className="px-5 pt-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50">{t('nav.section')}</div>}
          <nav className={cn('flex flex-col gap-0.5 px-2.5', collapsed && 'pt-4')}>
            {NAV.map((n) => {
              const active = n.href === '/' ? location === '/' : location.startsWith(n.href);
              const Icon = n.icon;
              const link = (
                <Link key={n.href} href={n.href} data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
                  className={cn('relative flex items-center gap-3 rounded-lg h-9 px-2.5 text-[13px] transition-colors',
                    active ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground')}>
                  {active && <motion.span layoutId="nav-active" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-sidebar-primary" />}
                  <Icon className={cn('size-[17px] shrink-0', active && 'text-sidebar-primary')} />
                  {!collapsed && <span className="truncate">{t(n.key)}</span>}
                </Link>
              );
              return collapsed ? (
                <Tooltip key={n.href}><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(n.key)}</TooltipContent></Tooltip>
              ) : link;
            })}
          </nav>
          <div className="flex-1" />
          {!collapsed && (
            <div className="mx-3 mb-3 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-3 text-[11.5px]">
              <div className="text-sidebar-foreground/55">{t('nav.asOf')}</div>
              <div className="font-semibold text-sidebar-accent-foreground tnum">{fmtDate(state.asOfDate)}</div>
              <div className="mt-2 text-sidebar-foreground/55">{t('nav.sites')}</div>
              <div className="text-sidebar-accent-foreground/90">{brand.sites.join(' · ')}</div>
            </div>
          )}
          <button onClick={() => setCollapsed((c) => !c)} data-testid="button-collapse-sidebar"
            className="flex items-center gap-2 h-11 px-5 border-t border-sidebar-border text-[12px] text-sidebar-foreground/60 hover:text-sidebar-accent-foreground transition-colors">
            {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" />{t('nav.collapse')}</>}
          </button>
        </aside>

        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={location} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}
              className="px-6 lg:px-8 py-6 max-w-[1480px] mx-auto">
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function GlobalSearch() {
  const { t } = useT();
  const { state } = useWorkspace();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return null;
    const recs = trainingRecords.filter((r) => `${r.employee} ${r.course} ${r.id}`.toLowerCase().includes(s));
    const techs = technicians.filter((x) => `${x.name} ${x.techId} ${x.area}`.toLowerCase().includes(s));
    const plans = state.renewalPlans.filter((p) => {
      const r = trainingRecords.find((x) => x.id === p.recordId);
      return `${p.id} ${r?.employee ?? ''}`.toLowerCase().includes(s);
    });
    return { recs, techs, plans };
  }, [q, state.renewalPlans]);

  const go = (href: string) => {
    navigate(href);
    setQ('');
    setOpen(false);
    ref.current?.blur();
  };
  const total = results ? results.recs.length + results.techs.length + results.plans.length : 0;

  return (
    <div className="relative w-full max-w-[420px]">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={t('search.placeholder')} data-testid="input-global-search"
        className="w-full h-9 rounded-lg border bg-card pl-9 pr-9 text-[13px] outline-none focus:ring-2 focus:ring-ring/20 focus:border-primary/40 transition placeholder:text-muted-foreground/80" />
      <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono rounded border px-1.5 text-muted-foreground bg-background">/</kbd>
      <AnimatePresence>
        {open && results && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }}
            className="absolute left-0 right-0 top-11 z-50 rounded-xl border bg-popover shadow-xl p-1.5 max-h-[420px] overflow-y-auto scrollbar-thin">
            {total === 0 && <div className="px-3 py-6 text-center text-xs text-muted-foreground">{t('search.empty', { q })}</div>}
            {results.recs.length > 0 && <SearchGroup label={t('search.records')}>
              {results.recs.map((r) => (
                <SearchItem key={r.id} icon={<UserRound />} title={r.employee} sub={`${r.course} · ${r.id}`} onSelect={() => go(`/register?record=${r.id}&tab=evidence`)} />
              ))}
            </SearchGroup>}
            {results.plans.length > 0 && <SearchGroup label={t('search.plans')}>
              {results.plans.map((p) => {
                const r = trainingRecords.find((x) => x.id === p.recordId)!;
                return <SearchItem key={p.id} icon={<FileText />} title={p.id} sub={`${r.employee} · ${r.course} · ${t(`status.${p.status}`)}`} onSelect={() => go(`/register?record=${r.id}&tab=renewal`)} />;
              })}
            </SearchGroup>}
            {results.techs.length > 0 && <SearchGroup label={t('search.technicians')}>
              {results.techs.map((x) => (
                <SearchItem key={x.techId} icon={<Wrench />} title={x.name} sub={`${x.techId} · ${x.area}`} onSelect={() => go(`/register?view=coverage&tech=${x.techId}`)} />
              ))}
            </SearchGroup>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SearchGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-1">
      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function SearchItem({ icon, title, sub, onSelect }: { icon: ReactNode; title: string; sub: string; onSelect: () => void }) {
  return (
    <button onMouseDown={(e) => e.preventDefault()} onClick={onSelect} data-testid={`search-result-${title}`}
      className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-secondary transition-colors [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
      <span className="grid place-items-center size-7 rounded-md border bg-card shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium truncate">{title}</span>
        <span className="block text-[11px] text-muted-foreground truncate">{sub}</span>
      </span>
    </button>
  );
}

function LanguageToggle() {
  const { state, setLanguage } = useWorkspace();
  const { t } = useT();
  return (
    <div className="flex items-center rounded-lg border bg-card p-0.5" role="group" aria-label={t('lang.label')}>
      {(['en', 'fr'] as const).map((l) => (
        <button key={l} onClick={() => setLanguage(l)} data-testid={`button-lang-${l}`}
          className={cn('relative h-7 w-9 rounded-md text-[11.5px] font-semibold uppercase transition-colors', state.language === l ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {state.language === l && <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-md bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}

function Notifications() {
  const tr = useT();
  const { t, fmtDateTime } = tr;
  const { state, markRead, markAllRead } = useWorkspace();
  const [, navigate] = useLocation();
  const items = [...state.notifications].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const unread = items.filter((n) => !n.read).length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="relative grid place-items-center size-9 rounded-lg border bg-card hover:bg-secondary transition-colors" data-testid="button-notifications" aria-label={t('notif.title')}>
          <Bell className="size-4" />
          {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[hsl(var(--chart-2))] ring-2 ring-card" data-testid="dot-unread" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b">
          <div>
            <div className="text-sm font-semibold">{t('notif.title')}</div>
            <div className="text-[11px] text-muted-foreground">{t('notif.unread', { count: unread })}</div>
          </div>
          <button onClick={(e) => { e.preventDefault(); markAllRead(); }} disabled={!unread} data-testid="button-mark-all-read"
            className="text-[11.5px] font-medium text-primary disabled:text-muted-foreground disabled:cursor-not-allowed flex items-center gap-1"><Check className="size-3" />{t('notif.markAll')}</button>
        </div>
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">{t('notif.empty')}</div>
        ) : (
          <div className="py-1">
            {items.map((n) => (
              <DropdownMenuItem key={n.id} onSelect={() => { markRead(n.id); navigate(n.link); }} data-testid={`notification-${n.id}`}
                className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-none cursor-pointer">
                <span className={cn('mt-1.5 size-1.5 rounded-full shrink-0', n.read ? 'bg-transparent' : 'bg-[hsl(var(--chart-2))]')} />
                <div className="min-w-0">
                  <div className={cn('text-[12.5px] leading-snug', !n.read && 'font-medium')}>{notificationText(n, tr)}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 tnum">{fmtDateTime(n.timestamp)}</div>
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RoleSwitcher() {
  const { t } = useT();
  const { person, switchPerson } = useWorkspace();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="hidden md:flex items-center gap-2 h-9 rounded-lg border bg-card pl-1.5 pr-3 hover:bg-secondary transition-colors" data-testid="button-role-switcher">
          <Avatar initials={person.initials} className="size-6 text-[10px]" />
          <span className="text-left leading-tight">
            <span className="block text-[10px] text-muted-foreground">{t('user.actAs')}</span>
            <span className="block text-[12px] font-medium" data-testid="text-current-role">{t(`role.${person.role}`)}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[320px]">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-[0.1em] text-muted-foreground">{t('user.actAs')}</DropdownMenuLabel>
        {people.map((p) => (
          <DropdownMenuItem key={p.id} data-testid={`menu-role-${p.id}`} className="items-start gap-2.5 py-2 cursor-pointer"
            onSelect={() => {
              if (p.id === person.id) return;
              switchPerson(p.id);
              toast({ title: t('toast.roleSwitched', { name: p.name }), description: t('toast.roleSwitchedBody', { role: t(`role.${p.role}`) }) });
            }}>
            <Avatar initials={p.initials} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium flex items-center gap-1.5">{p.name}{p.id === person.id && <Check className="size-3.5 text-primary" />}</div>
              <div className="text-[11.5px] text-muted-foreground">{t(`role.${p.role}`)}</div>
              <div className="text-[11px] text-muted-foreground/80 mt-0.5 leading-snug">{t(`roleDesc.${p.role}`)}</div>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { t } = useT();
  const { person, resetWorkspace } = useWorkspace();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-primary/20 transition" data-testid="button-user-menu">
            <Avatar initials={person.initials} className="size-9 bg-primary text-primary-foreground text-xs" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-3 py-2.5">
            <div className="text-sm font-semibold" data-testid="text-user-name">{person.name}</div>
            <div className="text-xs text-muted-foreground">{t(`role.${person.role}`)}</div>
            <div className="text-xs text-muted-foreground mt-0.5 font-mono" data-testid="text-user-email">{emailFor(person.name)}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-[hsl(var(--danger))] cursor-pointer" data-testid="button-reset-workspace">
            <RotateCcw className="size-4" />{t('user.reset')}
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
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-reset" className="bg-destructive text-destructive-foreground"
              onClick={() => { resetWorkspace(); toast({ title: t('toast.reset'), description: t('toast.resetBody') }); }}>
              {t('user.reset')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
