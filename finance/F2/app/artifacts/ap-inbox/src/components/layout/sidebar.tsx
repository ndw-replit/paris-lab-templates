import { Link, useLocation } from 'wouter';
import { ClipboardCheck, Inbox, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ScrollText, Settings2, type LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';

const NAV: { href: string; key: TranslationKey; icon: LucideIcon }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard },
  { href: '/inbox', key: 'nav.inbox', icon: Inbox },
  { href: '/reviews', key: 'nav.reviews', icon: ClipboardCheck },
  { href: '/audit', key: 'nav.audit', icon: ScrollText },
  { href: '/admin', key: 'nav.admin', icon: Settings2 },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  const [location] = useLocation();
  const { queue, rows } = useWorkspace();
  const pending = queue.filter((r) => r.reviewStatus !== 'approved').length;
  const counts: Record<string, number> = { '/inbox': rows.length, '/reviews': pending };

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out md:flex',
        collapsed ? 'w-[60px]' : 'w-[216px]',
      )}
    >
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5', collapsed && 'justify-center px-0')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold">{brand.productName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/60">{brand.shortName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-3">
        {NAV.map(({ href, key, icon: Icon }) => {
          const active = href === '/' ? location === '/' : location.startsWith(href);
          const count = counts[href];
          const link = (
            <Link
              href={href}
              data-testid={`link-nav-${href.replace('/', '') || 'overview'}`}
              className={cn(
                'group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                active ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                collapsed && 'justify-center px-0',
              )}
            >
              {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary" />}
              <Icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} strokeWidth={1.8} />
              {!collapsed && <span className="flex-1 truncate">{t(key)}</span>}
              {!collapsed && count !== undefined && count > 0 && (
                <span className={cn('tnum rounded px-1.5 text-[10px] font-semibold', href === '/reviews' ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-sidebar-foreground/10 text-sidebar-foreground/80')}>
                  {count}
                </span>
              )}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{t(key)}</TooltipContent>
            </Tooltip>
          ) : (
            <div key={href}>{link}</div>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && <p className="px-2.5 pb-2 text-[10px] leading-snug text-sidebar-foreground/45">{brand.companyName} · {brand.sites.join(' · ')}</p>}
        <button
          type="button"
          onClick={onToggle}
          data-testid="button-toggle-sidebar"
          className={cn('flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/60 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground', collapsed && 'justify-center px-0')}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && t('nav.collapse')}
          {collapsed && <span className="sr-only">{t('nav.expand')}</span>}
        </button>
      </div>
    </aside>
  );
}
