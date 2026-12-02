import { Link, useLocation } from 'wouter';
import { ClipboardCheck, Columns3, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ScrollText, SlidersHorizontal } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { JOB } from '@/data/seed';
import { brand } from '@/config/brand';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard, id: 'overview' },
  { href: '/applications', key: 'nav.applications', icon: ClipboardCheck, id: 'applications' },
  { href: '/shortlist', key: 'nav.shortlist', icon: Columns3, id: 'shortlist' },
  { href: '/audit', key: 'nav.audit', icon: ScrollText, id: 'audit' },
  { href: '/admin', key: 'nav.admin', icon: SlidersHorizontal, id: 'admin' },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  const [location] = useLocation();
  const { ws } = useStore();
  const awaiting = Object.values(ws.decisions).filter((d) => d.status === 'submitted').length;

  return (
    <aside
      className={cn(
        'sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out',
        collapsed ? 'w-[60px]' : 'w-[228px]',
      )}
      data-testid="sidebar"
    >
      <div className={cn('flex h-14 items-center border-b border-sidebar-border', collapsed ? 'justify-center px-0' : 'px-4')}>
        {collapsed ? (
          <div className="h-2 w-2 rounded-full bg-sidebar-primary" />
        ) : (
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-primary">{t('app.desk')}</p>
            <p className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.appName}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {!collapsed && <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">{t('nav.section')}</p>}
        {NAV.map((item) => {
          const active = item.href === '/' ? location === '/' : location.startsWith(item.href);
          const Icon = item.icon;
          const link = (
            <Link
              href={item.href}
              data-testid={`link-nav-${item.id}`}
              className={cn(
                'group relative flex h-9 items-center gap-2.5 rounded-md text-[13px] font-medium transition-colors',
                collapsed ? 'justify-center px-0' : 'px-2.5',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground',
              )}
            >
              <span
                className={cn(
                  'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary transition-all duration-300',
                  active ? 'opacity-100' : 'opacity-0 -translate-x-1',
                )}
              />
              <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-sidebar-primary' : '')} strokeWidth={1.8} />
              {!collapsed && <span className="truncate">{t(item.key)}</span>}
              {!collapsed && item.id === 'shortlist' && awaiting > 0 && (
                <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold leading-[16px] text-sidebar-primary-foreground tabular">
                  {awaiting}
                </span>
              )}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{t(item.key)}</TooltipContent>
            </Tooltip>
          ) : (
            <div key={item.href}>{link}</div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/60">{t('sidebar.activeReq')}</p>
          <p className="mt-1 text-[12px] font-medium leading-snug text-sidebar-accent-foreground">{t(`req.${JOB.requisitionId}`)}</p>
          <p className="mt-0.5 font-mono text-[10px] text-sidebar-foreground/60">{JOB.requisitionId}</p>
        </div>
      )}

      <button
        onClick={onToggle}
        data-testid="button-toggle-sidebar"
        className={cn(
          'flex h-10 items-center gap-2 border-t border-sidebar-border text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/40 hover:text-sidebar-accent-foreground',
          collapsed ? 'justify-center' : 'px-4',
        )}
        aria-label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        {!collapsed && t('sidebar.collapse')}
      </button>
    </aside>
  );
}
