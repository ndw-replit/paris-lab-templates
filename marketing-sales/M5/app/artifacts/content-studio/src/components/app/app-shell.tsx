import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { CalendarRange, ChevronsLeft, ChevronsRight, FileSearch, LayoutDashboard, PenLine, Settings2, ShieldCheck } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { brand } from '@/config/brand';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { cn } from '@/lib/utils';
import { GlobalSearch } from './global-search';
import { LanguageToggle, RoleSwitcher, UserMenu } from './header-controls';
import { Notifications } from './notifications';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/pages', key: 'nav.pages', icon: FileSearch },
  { href: '/editor', key: 'nav.editor', icon: PenLine },
  { href: '/planner', key: 'nav.planner', icon: CalendarRange },
  { href: '/audit', key: 'nav.audit', icon: ShieldCheck },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];
const COLLAPSE_KEY = 'kestrel-studio.sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const toggle = () => setCollapsed((c) => { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1'); return !c; });
  const isActive = (href: string) => (href === '/' ? location === '/' : location === href || location.startsWith(`${href}/`));

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 pr-2" data-testid="link-home">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-[12px] font-bold tracking-tight text-accent-foreground shadow-[inset_0_-2px_0_hsl(0_0%_0%/0.12)]">{brand.logoInitials}</span>
          <span className="hidden leading-tight md:block">
            <span className="block text-[13px] font-semibold text-white">{brand.companyName}</span>
            <span className="block text-[11px] text-sidebar-foreground/60">{brand.appName}</span>
          </span>
        </Link>
        <div className="mx-2 hidden h-6 w-px bg-white/10 md:block" />
        <div className="flex min-w-0 flex-1"><GlobalSearch /></div>
        <div className="flex items-center gap-1.5">
          <Notifications />
          <RoleSwitcher />
          <LanguageToggle />
          <UserMenu />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className={cn('sticky top-14 hidden h-[calc(100dvh-3.5rem)] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex', collapsed ? 'w-[60px]' : 'w-[224px]')}>
          {!collapsed && <p className="px-4 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{t('nav.section')}</p>}
          <nav className={cn('flex flex-col gap-0.5 px-2', collapsed && 'pt-3')}>
            {NAV.map(({ href, key, icon: Icon }) => {
              const active = isActive(href);
              const link = (
                <Link href={href} data-testid={`link-nav-${href.replace('/', '') || 'overview'}`}
                  className={cn('group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors',
                    active ? 'bg-sidebar-accent font-medium text-white' : 'text-sidebar-foreground/75 hover:bg-white/[0.06] hover:text-white', collapsed && 'justify-center px-0')}>
                  {active && <motion.span layoutId="nav-pill" className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-accent" />}
                  <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-accent' : 'opacity-80')} />
                  {!collapsed && <span className="truncate">{t(key)}</span>}
                </Link>
              );
              return collapsed ? (
                <Tooltip key={href}><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(key)}</TooltipContent></Tooltip>
              ) : <div key={href}>{link}</div>;
            })}
          </nav>
          <div className="mt-auto border-t border-sidebar-border p-2">
            {!collapsed && <p className="px-2 pb-2 text-[10.5px] leading-relaxed text-sidebar-foreground/45">{t('nav.sites')}</p>}
            <button type="button" onClick={toggle} data-testid="button-toggle-sidebar"
              className={cn('flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-xs text-sidebar-foreground/70 transition hover:bg-white/[0.06] hover:text-white', collapsed && 'justify-center px-0')}>
              {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />{t('nav.collapse')}</>}
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1400px] px-5 py-6 lg:px-7">{children}</div>
        </main>
      </div>
    </div>
  );
}
