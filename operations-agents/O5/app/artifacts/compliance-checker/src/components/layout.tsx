import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { brand, storageKey } from '@/config/brand';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PEOPLE, emailOf, personName } from '@/data/seed';
import { Initials, GatedButton } from '@/components/common';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  Bell, Building2, ChevronsLeft, ChevronsRight, ClipboardCheck, FileSearch, KanbanSquare, LayoutDashboard,
  RotateCcw, ScrollText, Search, Settings2, Check, ChevronDown, Users,
} from 'lucide-react';
import type { TKey } from '@/i18n/translations';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/suppliers', key: 'nav.suppliers', icon: Building2 },
  { href: '/remediation', key: 'nav.remediation', icon: KanbanSquare },
  { href: '/review', key: 'nav.review', icon: ClipboardCheck },
  { href: '/audit', key: 'nav.audit', icon: ScrollText },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

function Sidebar() {
  const { t } = useI18n();
  const [loc] = useLocation();
  const store = useStore();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(storageKey('sidebar')) === '1');
  const toggle = () => {
    localStorage.setItem(storageKey('sidebar'), collapsed ? '0' : '1');
    setCollapsed(!collapsed);
  };
  const submitted = store.state.gaps.filter((g) => g.packet.approvalStatus === 'submitted' && !g.resolvedAt).length;
  const open = store.state.gaps.filter((g) => !g.resolvedAt).length;
  return (
    <aside className={cn('sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out', collapsed ? 'w-[60px]' : 'w-[220px]')}>
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-brand-mark">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.companyName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/70">{brand.appName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {!collapsed && <div className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[.12em] text-sidebar-foreground/50">{t('nav.workspace')}</div>}
        {NAV.map((n) => {
          const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
          const badge = n.href === '/review' ? submitted : n.href === '/remediation' ? open : 0;
          const link = (
            <Link
              key={n.href}
              href={n.href}
              data-testid={'link-nav-' + (n.href.replace('/', '') || 'overview')}
              className={cn(
                'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-sidebar-primary" />}
              <n.icon className="size-4 shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{t(n.key)}</span>}
              {!collapsed && badge > 0 && (
                <span className={cn('rounded px-1.5 text-[10px] font-semibold tabular', n.href === '/review' ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-sidebar-border text-sidebar-accent-foreground')}>{badge}</span>
              )}
              {collapsed && badge > 0 && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-sidebar-primary" />}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={n.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{t(n.key)}</TooltipContent>
            </Tooltip>
          ) : link;
        })}
      </nav>
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 px-2 text-[11px] leading-snug text-sidebar-foreground/60">{t('shell.localNote')}</div>
        )}
        <button onClick={toggle} data-testid="button-toggle-sidebar" className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-xs hover:bg-sidebar-accent/60">
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          {!collapsed && t('nav.collapse')}
        </button>
      </div>
    </aside>
  );
}

function GlobalSearch() {
  const { t, tk } = useI18n();
  const store = useStore();
  const [, navigate] = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return { suppliers: [], gaps: [] };
    const suppliers = store.state.suppliers.filter((x) => x.id.toLowerCase().includes(s) || x.name.toLowerCase().includes(s)).slice(0, 6);
    const gaps = store.state.gaps.filter((g) => {
      const sup = store.supplier(g.supplierId);
      return g.id.toLowerCase().includes(s) || g.supplierId.toLowerCase().includes(s) || (sup?.name.toLowerCase().includes(s) ?? false) || tk('rule.' + g.rule).toLowerCase().includes(s) || g.packet.requestSubject.toLowerCase().includes(s);
    }).slice(0, 6);
    return { suppliers, gaps };
  }, [q, store, tk]);
  const go = (href: string) => {
    navigate(href);
    setOpen(false);
    setQ('');
    inputRef.current?.blur();
  };
  const has = results.suppliers.length + results.gaps.length > 0;
  return (
    <div className="relative w-full max-w-[380px]">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        value={q}
        data-testid="input-global-search"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (results.suppliers[0]) go('/suppliers?supplier=' + results.suppliers[0].id);
            else if (results.gaps[0]) go('/remediation?gap=' + results.gaps[0].id);
          }
          if (e.key === 'Escape') { setQ(''); inputRef.current?.blur(); }
        }}
        placeholder={t('header.search')}
        className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm outline-none transition focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
      />
      {open && q.trim() && (
        <div className="absolute left-0 right-0 top-10 z-50 overflow-hidden rounded-lg border border-popover-border bg-popover shadow-lg rise">
          {!has && <div className="px-3 py-4 text-center text-sm text-muted-foreground">{t('header.searchEmpty')}</div>}
          {results.suppliers.length > 0 && (
            <div className="py-1">
              <div className="eyebrow px-3 py-1">{t('nav.suppliers')}</div>
              {results.suppliers.map((s) => (
                <button key={s.id} onMouseDown={() => go('/suppliers?supplier=' + s.id)} data-testid={'search-result-supplier-' + s.id} className="flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm hover:bg-accent">
                  <span className="id-mono text-muted-foreground">{s.id}</span>
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="text-[11px] text-muted-foreground">{s.site}</span>
                </button>
              ))}
            </div>
          )}
          {results.gaps.length > 0 && (
            <div className="border-t border-border py-1">
              <div className="eyebrow px-3 py-1">{t('header.searchGaps')}</div>
              {results.gaps.map((g) => (
                <button key={g.id} onMouseDown={() => go('/remediation?gap=' + g.id)} data-testid={'search-result-gap-' + g.id} className="flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm hover:bg-accent">
                  <span className="id-mono text-muted-foreground">{g.id}</span>
                  <span className="flex-1 truncate">{store.supplier(g.supplierId)?.name} · {tk('gapTitle.' + g.rule + '.' + g.issue)}</span>
                  <span className="text-[11px] text-muted-foreground">{tk('approval.' + g.packet.approvalStatus)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface Notif { id: string; title: string; body: string; href: string; tone: 'bad' | 'warn' | 'ok' | 'info'; ts?: string }

function Notifications() {
  const { t, fmtDate, fmtDateTime } = useI18n();
  const store = useStore();
  const [, navigate] = useLocation();
  const items = useMemo<Notif[]>(() => {
    const s = store.state;
    const out: Notif[] = [];
    for (const g of s.gaps.filter((g) => g.rule === 'insurance' && !g.resolvedAt)) {
      const sup = store.supplier(g.supplierId);
      if (!sup || sup.insuranceExpiry >= s.lastRun.reviewDate) continue;
      out.push({ id: 'exp-' + g.id + '-' + sup.insuranceExpiry, tone: 'bad', title: t('notif.expired', { name: sup.name }), body: t('notif.expiredBody', { date: fmtDate(sup.insuranceExpiry) }), href: '/suppliers?supplier=' + sup.id });
    }
    for (const g of s.gaps.filter((g) => g.packet.approvalStatus === 'submitted')) {
      out.push({ id: 'sub-' + g.id + '-' + g.packet.submittedAt, tone: 'warn', title: t('notif.awaiting', { name: store.supplier(g.supplierId)?.name ?? '' }), body: t('notif.awaitingBody', { by: personName(g.packet.submittedBy) }), href: '/review?gap=' + g.id });
    }
    const ds = s.integrations.find((i) => i.id === 'docusign');
    if (ds?.status === 'warning') out.push({ id: 'ds-' + ds.lastSync, tone: 'warn', title: t('notif.docusign'), body: t('notif.docusignBody'), href: '/admin' });
    const decisions = s.audit.filter((a) => a.action === 'approve' || a.action === 'reject').slice(-2).reverse();
    for (const d of decisions) {
      out.unshift({ id: 'dec-' + d.id, tone: d.action === 'approve' ? 'ok' : 'bad', title: t(d.action === 'approve' ? 'notif.approved' : 'notif.rejected', { name: d.recordLabel }), body: personName(d.personId) + ' · ' + fmtDateTime(d.ts), href: '/review?status=all&gap=' + d.recordId });
    }
    return out.slice(0, 5);
  }, [store, t, fmtDate, fmtDateTime]);
  const unread = items.filter((i) => !store.state.readNotifications.includes(i.id));
  const tone = { bad: 'bg-bad', warn: 'bg-brand-accent', ok: 'bg-ok', info: 'bg-primary' };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button data-testid="button-notifications" className="relative flex size-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-accent hover:text-foreground" aria-label={t('header.notifications')}>
          <Bell className="size-4" />
          {unread.length > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-bad ring-2 ring-card pop" data-testid="status-unread-dot" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-sm font-semibold">{t('header.notifications')}</span>
          <button className="text-xs text-primary hover:underline disabled:opacity-40" disabled={!unread.length} onClick={() => store.markRead(items.map((i) => i.id))} data-testid="button-mark-all-read">
            {t('header.markAllRead')}
          </button>
        </div>
        {items.length === 0 && <div className="px-3 py-6 text-center text-sm text-muted-foreground">{t('header.noNotifications')}</div>}
        <div className="max-h-[360px] overflow-auto">
          {items.map((n) => {
            const isUnread = !store.state.readNotifications.includes(n.id);
            return (
              <button key={n.id} data-testid={'notification-' + n.id} onClick={() => { store.markRead([n.id]); navigate(n.href); }} className="flex w-full gap-3 border-b border-border/60 px-3 py-2.5 text-left last:border-0 hover:bg-accent/60">
                <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', tone[n.tone], !isUnread && 'opacity-30')} />
                <span className="min-w-0">
                  <span className={cn('block text-[13px] leading-snug', isUnread ? 'font-medium' : 'text-muted-foreground')}>{n.title}</span>
                  <span className="block text-xs text-muted-foreground">{n.body}</span>
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function RoleSwitcher() {
  const { t, tk } = useI18n();
  const store = useStore();
  const me = store.me;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-md border border-border bg-background px-2 text-left transition hover:border-primary/30">
          <Initials id={me.id} />
          <span className="hidden leading-tight lg:block">
            <span className="block text-[12px] font-medium">{personName(me.id)}</span>
            <span className="block text-[10px] text-muted-foreground">{tk('role.' + me.role)}</span>
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="eyebrow">{t('header.actingAs')}</DropdownMenuLabel>
        {PEOPLE.map((p) => (
          <DropdownMenuItem
            key={p.id}
            data-testid={'menu-person-' + p.id}
            onSelect={() => {
              if (p.id === me.id) return;
              store.switchPerson(p.id);
              toast(t('toast.roleSwitched', { name: p.firstName + ' ' + p.lastName }), { description: tk('role.' + p.role) });
            }}
            className="gap-2.5 py-2"
          >
            <Initials id={p.id} size="md" />
            <span className="flex-1 leading-tight">
              <span className="block text-sm font-medium">{p.firstName} {p.lastName}</span>
              <span className="block text-xs text-muted-foreground">{tk('role.' + p.role)}</span>
            </span>
            {p.id === me.id && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-background p-0.5" role="group" aria-label={t('header.language')}>
      {(['en', 'fr'] as const).map((l) => (
        <button key={l} data-testid={'button-lang-' + l} onClick={() => setLang(l)} className={cn('h-full rounded px-2 text-[11px] font-semibold uppercase tracking-wide transition', lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
          {l}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { t, tk } = useI18n();
  const store = useStore();
  const [, navigate] = useLocation();
  const [confirm, setConfirm] = useState(false);
  const me = store.me;
  const perm = store.can('reset_workspace');
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid="button-user-menu" className="flex size-8 items-center justify-center rounded-full ring-offset-2 transition hover:ring-2 hover:ring-primary/20">
            <Initials id={me.id} size="md" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-2 py-2">
            <div className="text-sm font-medium" data-testid="text-current-person">{personName(me.id)}</div>
            <div className="text-xs text-muted-foreground">{tk('role.' + me.role)}</div>
            <div className="mt-1 id-mono text-muted-foreground" data-testid="text-current-email">{emailOf(me)}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate('/admin?tab=roles')} data-testid="menu-permissions"><Users className="size-4" />{t('admin.rolesTab')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate('/audit')} data-testid="menu-audit"><FileSearch className="size-4" />{t('nav.audit')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          {perm.allowed ? (
            <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-bad focus:text-bad" data-testid="menu-reset-workspace"><RotateCcw className="size-4" />{t('header.resetWorkspace')}</DropdownMenuItem>
          ) : (
            <div className="px-2 py-1.5">
              <GatedButton perm={perm} variant="ghost" size="sm" className="w-full justify-start" data-testid="menu-reset-workspace"><RotateCcw className="size-4" />{t('header.resetWorkspace')}</GatedButton>
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('header.resetTitle')}</DialogTitle>
            <DialogDescription>{t('header.resetBody')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)} data-testid="button-cancel-reset">{t('common.cancel')}</Button>
            <Button variant="destructive" data-testid="button-confirm-reset" onClick={() => {
              if (store.resetWorkspace()) toast.success(t('toast.reset'), { description: t('toast.resetBody') });
              setConfirm(false);
            }}>{t('header.resetConfirm')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card/90 px-5 backdrop-blur">
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <Notifications />
            <div className="mx-1 h-6 w-px bg-border" />
            <RoleSwitcher />
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
