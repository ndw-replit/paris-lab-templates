import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Bell, CalendarRange, Check, ChevronsLeft, ChevronsRight, ClipboardList, FileClock, LayoutDashboard, RotateCcw, Search, Settings2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Avatar, BrandMark } from '@/components/kit';
import { brand, emailFor } from '@/config/brand';
import { cohort, MOBILIZATION, people } from '@/data/seed';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { cn } from '@/lib/utils';

const nav = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/register', key: 'nav.register', icon: ClipboardList },
  { href: '/planner', key: 'nav.planner', icon: CalendarRange },
  { href: '/audit', key: 'nav.audit', icon: FileClock },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];
export function AppShell({ children }: { children: ReactNode }) {
  const ws = useWorkspace();
  const { t, fmtDate } = useT();
  const [location, navigate] = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(`${brand.storageKey}:sidebar`) === '1');
  const [query, setQuery] = useState('');
  const [reset, setReset] = useState(false);
  const width = collapsed ? 64 : 232;
  return <div className="min-h-screen flex flex-col">
    <header className="sticky top-0 z-40 min-h-16 flex border-b bg-background/95 backdrop-blur-md">
      <Link href="/" className="shrink-0 flex items-center gap-2.5 px-4" style={{ width }}><BrandMark size={34} />{!collapsed && <div className="min-w-0"><div className="font-semibold text-sm">{brand.companyName}</div><div className="text-[10px] text-muted-foreground">{t('app.short')}</div></div>}</Link>
      <div className="flex-1 flex items-center flex-wrap gap-3 px-4 py-2">
        <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-1"><div className="text-sm font-semibold">{t('app.name')}</div><div className="text-[10px] font-medium text-muted-foreground border-l pl-3">{t('app.figures')}</div></div>
        <div className="relative hidden 2xl:block w-48"><Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" /><input className="border bg-card h-9 w-full pl-8 pr-2 text-xs" aria-label={t('search.placeholder')} placeholder={t('search.placeholder')} value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <div className="absolute top-10 inset-x-0 border bg-card shadow-lg z-50">{cohort.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())).map((p) => <button key={p.id} className="block text-left w-full p-2 text-xs hover:bg-secondary" onClick={() => { navigate(`/?person=${p.id}`); window.dispatchEvent(new Event('cohort-select')); setQuery(''); }}>{p.name}</button>)}{!cohort.some((p) => p.name.toLowerCase().includes(query.toLowerCase())) && <p className="p-3 text-xs">{t('search.empty')}</p>}</div>}
        </div>
        <div className="flex border bg-card" aria-label={t('lang.label')}>{(['en', 'fr'] as const).map((lang) => <button key={lang} data-testid={`button-lang-${lang}`} onClick={() => ws.setLanguage(lang)} className={cn('px-2.5 h-9 text-xs font-semibold', ws.state.language === lang ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{lang.toUpperCase()}</button>)}</div>
        <DropdownMenu><DropdownMenuTrigger asChild><button aria-label={t('notif.title')} className="border bg-card size-9 grid place-items-center relative"><Bell size={16} />{ws.state.notifications.some((n) => !n.read) && <span className="absolute top-1 right-1 size-1.5 bg-primary" />}</button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-80"><DropdownMenuLabel>{t('notif.title')}</DropdownMenuLabel><DropdownMenuItem onSelect={ws.markAllRead}>{t('notif.markAll')}</DropdownMenuItem><DropdownMenuSeparator />{ws.state.notifications.map((n) => <DropdownMenuItem key={n.id} onSelect={() => { ws.markRead(n.id); navigate(n.link); }}>{t(`notification.${n.key}`)}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
        <DropdownMenu><DropdownMenuTrigger asChild><button data-testid="button-role-switcher" className="flex items-center gap-2 border bg-card px-2 h-10 max-w-72"><Avatar initials={ws.person.initials} /><span className="text-left hidden md:block"><span className="block text-[9px] text-muted-foreground">{t('user.actAs')}</span><span className="block text-[11px] font-medium truncate">{t(`role.${ws.person.role}`)}</span></span></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-96"><DropdownMenuLabel>{t('user.actAs')}</DropdownMenuLabel>{people.map((p) => <DropdownMenuItem key={p.id} data-testid={`menu-role-${p.id}`} className="gap-2 items-start py-3" onSelect={() => ws.switchPerson(p.id)}><Avatar initials={p.initials} /><div><div className="font-medium text-sm">{p.name} {p.id === ws.person.id && <Check className="inline size-3" />}</div><div className="text-xs">{t(`role.${p.role}`)}</div><div className="text-[11px] text-muted-foreground mt-1">{t(`roleDesc.${p.role}`)}</div></div></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
        <DropdownMenu><DropdownMenuTrigger asChild><button aria-label={ws.person.name} data-testid="button-user-menu"><Avatar initials={ws.person.initials} className="size-9 bg-primary text-primary-foreground" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-72"><DropdownMenuLabel>{ws.person.name}<div className="font-normal text-[11px] text-muted-foreground">{emailFor(ws.person.name)}</div></DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem data-testid="button-reset-workspace" onSelect={() => setReset(true)}><RotateCcw size={14} />{t('user.reset')}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </div>
    </header>
    <div className="flex flex-1">
      <aside className="sticky top-16 h-[calc(100vh-4rem)] bg-sidebar text-sidebar-foreground shrink-0 flex flex-col transition-[width]" style={{ width }}>
        {!collapsed && <div className="px-5 pt-6 pb-3 text-[10px] uppercase tracking-[.15em] opacity-60">{t('nav.section')}</div>}
        <nav className={cn('px-2.5 space-y-1', collapsed && 'pt-6')}>{nav.map((n) => <Link key={n.href} href={n.href} title={t(n.key)} data-testid={`link-nav-${n.href.slice(1) || 'overview'}`} className={cn('h-10 flex items-center gap-3 px-3 text-[13px] border-l-2 border-transparent', location === n.href ? 'bg-sidebar-accent text-sidebar-accent-foreground border-white font-medium' : 'opacity-80 hover:bg-sidebar-accent/60')}><n.icon className="size-4 shrink-0" />{!collapsed && t(n.key)}</Link>)}</nav>
        <div className="flex-1" />{!collapsed && <div className="m-4 p-3 border border-white/20 text-xs"><div className="opacity-60">{t('nav.asOf')}</div><div className="mt-1">{fmtDate(ws.state.asOfDate)}</div><div className="mt-3 opacity-60">{t('nav.sites')}</div><div className="mt-1">{fmtDate(MOBILIZATION)}</div></div>}
        <button className="h-11 border-t border-white/20 flex items-center justify-center gap-2 text-[11px] opacity-70" aria-label={t(collapsed ? 'nav.expand' : 'nav.collapse')} onClick={() => { localStorage.setItem(`${brand.storageKey}:sidebar`, collapsed ? '0' : '1'); setCollapsed(!collapsed); }}>{collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} />{t('nav.collapse')}</>}</button>
      </aside>
      <main className="min-w-0 flex-1 p-5 lg:p-7 max-w-[1800px] mx-auto">{children}</main>
    </div>
    <AlertDialog open={reset} onOpenChange={setReset}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('user.resetTitle')}</AlertDialogTitle><AlertDialogDescription>{t('user.resetBody')}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction onClick={ws.resetWorkspace}>{t('user.reset')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
