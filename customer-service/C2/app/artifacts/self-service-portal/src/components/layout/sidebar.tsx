import { Link, useLocation } from 'wouter';
import { ClipboardCheck, Gauge, Headset, LibraryBig, PanelLeftClose, PanelLeftOpen, ScrollText, Settings2, type LucideIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';

interface Item {
  href: string;
  key: 'overview' | 'customerDesk' | 'helpContent' | 'reviewQueue' | 'auditTrail' | 'admin';
  icon: LucideIcon;
  section: 'sectionDecide' | 'sectionOperate' | 'sectionGovern';
}

const ITEMS: Item[] = [
  { href: '/', key: 'overview', icon: Gauge, section: 'sectionDecide' },
  { href: '/customer-desk', key: 'customerDesk', icon: Headset, section: 'sectionOperate' },
  { href: '/help-content', key: 'helpContent', icon: LibraryBig, section: 'sectionOperate' },
  { href: '/review-queue', key: 'reviewQueue', icon: ClipboardCheck, section: 'sectionGovern' },
  { href: '/audit-trail', key: 'auditTrail', icon: ScrollText, section: 'sectionGovern' },
  { href: '/admin', key: 'admin', icon: Settings2, section: 'sectionGovern' },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [location] = useLocation();
  const { t } = useI18n();
  const { state } = useStore();
  const pending =
    state.changeRequests.filter((c) => c.status === 'submitted').length + state.articles.filter((a) => a.status === 'submitted').length;

  const sections = ['sectionDecide', 'sectionOperate', 'sectionGovern'] as const;

  return (
    <aside
      className={cn(
        'sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)]',
        collapsed ? 'w-[64px]' : 'w-[232px]',
      )}
    >
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5', collapsed && 'justify-center px-0')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground" data-testid="img-logo">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.productName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/70">{brand.companyName}</div>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {sections.map((s) => (
          <div key={s}>
            {!collapsed ? (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{t.nav[s]}</div>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" />
            )}
            <ul className="space-y-0.5">
              {ITEMS.filter((i) => i.section === s).map((item) => {
                const active = item.href === '/' ? location === '/' : location.startsWith(item.href);
                const Icon = item.icon;
                const badge = item.key === 'reviewQueue' && pending > 0 ? pending : null;
                const link = (
                  <Link
                    href={item.href}
                    data-testid={`link-nav-${item.key}`}
                    className={cn(
                      'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors duration-150',
                      active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                      collapsed && 'justify-center px-0',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary transition-transform duration-200',
                        active ? 'scale-y-100' : 'scale-y-0',
                      )}
                    />
                    <Icon className={cn('h-[17px] w-[17px] shrink-0', active && 'text-sidebar-primary')} strokeWidth={1.8} />
                    {!collapsed && <span className="truncate">{t.nav[item.key]}</span>}
                    {badge !== null &&
                      (collapsed ? (
                        <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
                      ) : (
                        <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold tabular text-sidebar-primary-foreground">{badge}</span>
                      ))}
                  </Link>
                );
                return (
                  <li key={item.href}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{t.nav[item.key]}</TooltipContent>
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

      <div className="border-t border-sidebar-border p-2.5">
        <button
          type="button"
          onClick={onToggle}
          data-testid="button-toggle-sidebar"
          className={cn(
            'flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
            collapsed && 'justify-center px-0',
          )}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && t.nav.collapse}
        </button>
      </div>
    </aside>
  );
}
