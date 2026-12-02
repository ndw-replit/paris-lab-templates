import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeftRight, Bell, ChevronsLeft, ChevronsRight, ClipboardList, LayoutDashboard, Building2, RotateCcw, Settings2, SlidersHorizontal } from 'lucide-react';
import { brand } from '@/config/brand';
import { CASH_FLOOR, PEOPLE, TODAY } from '@/data/seed';
import { formatDate, formatDateTime, formatEurM } from '@/domain/format';
import { canResetWorkspace } from '@/domain/permissions';
import { formatParams, useT } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  markAllNotificationsRead,
  markNotificationRead,
  resetWorkspace,
  setLanguage,
  setSidebarCollapsed,
  switchRole,
  useCurrentUser,
  useWorkspace,
} from '@/state/workspace';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GlobalSearch } from '@/components/global-search';
import { Gate, report } from '@/components/shared';

const NAV = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/movements', key: 'nav.movements', icon: ArrowLeftRight },
  { href: '/planner', key: 'nav.planner', icon: SlidersHorizontal },
  { href: '/audit', key: 'nav.audit', icon: ClipboardList },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

function Sidebar() {
  const { t, lang } = useT();
  const ws = useWorkspace();
  const collapsed = ws.sidebarCollapsed;
  const [loc] = useLocation();
  return (
    <aside className={cn('sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200', collapsed ? 'w-[60px]' : 'w-[216px]')} data-testid="sidebar">
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border', collapsed ? 'justify-center px-0' : 'px-4')}>
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent text-[12px] font-bold tracking-wide text-primary" data-testid="img-logo">{brand.logoInitials}</div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-white">{brand.companyName}</div>
            <div className="truncate text-[10.5px] text-sidebar-foreground/60">{t('app.name')}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {NAV.map((n) => {
          const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
          const link = (
            <Link
              key={n.href}
              href={n.href}
              data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
              className={cn(
                'group relative flex h-9 items-center gap-3 rounded-md text-[13px] transition-colors',
                collapsed ? 'justify-center' : 'px-3',
                active ? 'bg-sidebar-accent font-medium text-white' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white',
              )}
            >
              {active && <span className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-accent" />}
              <n.icon className="h-4 w-4 shrink-0" />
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
      </nav>
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5 text-[11px]">
          <div className="flex justify-between text-sidebar-foreground/60"><span>{t('nav.floor')}</span><span className="num font-semibold text-accent">{formatEurM(CASH_FLOOR, lang, 1)}</span></div>
          <div className="mt-1 flex justify-between text-sidebar-foreground/60"><span>{t('nav.today')}</span><span className="text-sidebar-foreground">{formatDate(TODAY, lang)}</span></div>
        </div>
      )}
      <button
        onClick={() => setSidebarCollapsed(!collapsed)}
        className={cn('flex h-10 items-center gap-2 border-t border-sidebar-border text-[12px] text-sidebar-foreground/60 transition-colors hover:text-white', collapsed ? 'justify-center' : 'px-4')}
        data-testid="button-toggle-sidebar"
        aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
      >
        {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />{t('nav.collapse')}</>}
      </button>
    </aside>
  );
}

function Notifications() {
  const { t, lang } = useT();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = ws.notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative grid h-8 w-8 place-items-center rounded-md text-primary transition-colors hover:bg-secondary" aria-label={t('header.notifications')} data-testid="button-notifications">
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="num absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9.5px] font-semibold text-white" data-testid="text-unread-count">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-[13px] font-semibold text-primary">{t('header.notifications')}</span>
          <button className="text-[11.5px] text-primary/80 hover:text-primary hover:underline disabled:opacity-40" disabled={unread === 0} onClick={markAllNotificationsRead} data-testid="button-mark-all-read">{t('header.markAll')}</button>
        </div>
        {ws.notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">{t('header.noNotifications')}</div>
        ) : (
          <ul className="max-h-[360px] overflow-y-auto">
            {ws.notifications.map((n) => (
              <li key={n.id}>
                <button
                  className={cn('flex w-full gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors hover:bg-secondary/70', !n.read && 'bg-accent/10')}
                  onClick={() => { markNotificationRead(n.id); setOpen(false); if (n.href) navigate(n.href); }}
                  data-testid={`notification-${n.id}`}
                >
                  <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-destructive')} />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] leading-snug text-foreground">{t(`notification.${n.type}`, formatParams(n.params, lang))}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{formatDateTime(n.timestamp, lang)}</span>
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
  const { t } = useT();
  const ws = useWorkspace();
  const user = useCurrentUser();
  const [confirm, setConfirm] = useState(false);
  const resetCheck = canResetWorkspace(user);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-5 backdrop-blur">
      <div className="hidden min-w-0 items-center gap-2 xl:flex">
        <span className="grid h-6 w-6 place-items-center rounded bg-primary text-[10px] font-bold text-accent">{brand.logoInitials}</span>
        <span className="truncate text-[13px] font-semibold text-primary" data-testid="text-company-name">{brand.companyName}</span>
        <span className="text-[12px] text-muted-foreground">/ {brand.headquarters}</span>
      </div>
      <div className="flex-1"><GlobalSearch /></div>

      <div className="flex items-center rounded-md border border-border bg-card p-0.5 text-[11px] font-semibold" role="group" aria-label={t('header.language')}>
        {(['en', 'fr'] as const).map((l) => (
          <button key={l} onClick={() => setLanguage(l)} className={cn('rounded px-2 py-1 transition-colors', ws.language === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-primary')} data-testid={`button-lang-${l}`}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>

      <Notifications />

      <Select value={user.id} onValueChange={(id) => { const p = PEOPLE.find((x) => x.id === id); if (p && p.id !== user.id) report(switchRole(id), 'header.roleSwitched', { name: p.name, role: t(`role.${p.role}`) }); }}>
        <SelectTrigger className="h-8 w-[280px] bg-card text-[12px]" data-testid="select-role" aria-label={t('header.switchRole')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {PEOPLE.map((p) => (
            <SelectItem key={p.id} value={p.id} className="text-[12.5px]">
              <span className="font-medium">{p.name}</span> <span className="text-muted-foreground">· {t(`role.${p.role}`)}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="grid h-8 w-8 place-items-center rounded-full bg-primary text-[11px] font-semibold text-accent ring-offset-2 transition hover:ring-2 hover:ring-accent" aria-label={t('header.userMenu')} data-testid="button-user-menu">
            {user.initials}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <div className="label-caps">{t('header.actingAs')}</div>
            <div className="mt-1 text-[13px] font-semibold text-primary">{user.name}</div>
            <div className="text-[11.5px] text-muted-foreground">{t(`role.${user.role}`)} · {user.site}</div>
            <div className="text-[11.5px] text-muted-foreground">{user.email}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {resetCheck.allowed ? (
            <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-[12.5px]" data-testid="button-reset-workspace">
              <RotateCcw className="mr-2 h-3.5 w-3.5" />{t('header.reset')}
            </DropdownMenuItem>
          ) : (
            <Gate check={resetCheck} className="w-full">
              <DropdownMenuItem disabled className="w-full text-[12.5px]" data-testid="button-reset-workspace">
                <RotateCcw className="mr-2 h-3.5 w-3.5" />{t('header.reset')}
              </DropdownMenuItem>
            </Gate>
          )}
          <DropdownMenuSeparator />
          <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-muted-foreground"><Building2 className="h-3 w-3" />{brand.companyName} · {brand.sites.join(' · ')}</div>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('header.resetTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('header.resetBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reset-cancel">{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => report(resetWorkspace(), 'header.resetDone')} data-testid="button-reset-confirm">
              {t('header.resetConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] w-full">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="min-w-0 flex-1 px-5 py-5 2xl:px-8">{children}</main>
      </div>
    </div>
  );
}
