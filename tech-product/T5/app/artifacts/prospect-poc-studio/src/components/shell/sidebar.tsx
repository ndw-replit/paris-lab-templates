import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ClipboardCheck, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ScrollText, Settings2, Users, Wand2 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { branding } from '@/config/branding';
import { useI18n, type TKey } from '@/i18n';
import { cn } from '@/lib/utils';

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; group: 'work' | 'gov' }[] = [
  { href: '/', key: 'nav.overview', icon: LayoutDashboard, group: 'work' },
  { href: '/pipeline', key: 'nav.pipeline', icon: Users, group: 'work' },
  { href: '/builder', key: 'nav.builder', icon: Wand2, group: 'work' },
  { href: '/packs', key: 'nav.packs', icon: ClipboardCheck, group: 'work' },
  { href: '/audit', key: 'nav.audit', icon: ScrollText, group: 'gov' },
  { href: '/admin', key: 'nav.admin', icon: Settings2, group: 'gov' },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [location] = useLocation();
  const { t } = useI18n();
  const isActive = (href: string) => (href === '/' ? location === '/' : location.startsWith(href));

  const renderGroup = (group: 'work' | 'gov', label: TKey) => (
    <div className="mt-4 first:mt-0">
      {!collapsed && <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/40">{t(label)}</div>}
      <div className="space-y-0.5">
        {NAV.filter((n) => n.group === group).map((n) => {
          const active = isActive(n.href);
          const link = (
            <Link
              key={n.href}
              href={n.href}
              data-testid={`link-nav-${n.href.replace('/', '') || 'overview'}`}
              className={cn(
                'relative flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors',
                active ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground',
                collapsed && 'justify-center px-0',
              )}
            >
              {active && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-sidebar-primary" />}
              <n.icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} />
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
      </div>
    </div>
  );

  return (
    <aside className={cn('sticky top-0 flex h-[100dvh] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300', collapsed ? 'w-[60px]' : 'w-[224px]')}>
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3', collapsed && 'justify-center px-0')}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground" data-testid="img-logo">
          {branding.logoInitials}
        </span>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{branding.companyName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/55">{branding.productName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-4">
        {renderGroup('work', 'nav.group.work')}
        {renderGroup('gov', 'nav.group.governance')}
      </nav>
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 rounded-md bg-sidebar-accent/40 px-3 py-2 text-[11px] leading-snug text-sidebar-foreground/65">
            <div className="font-semibold text-sidebar-accent-foreground/90">{t('nav.sites')}</div>
            Lyon · Grenoble · Annecy · Saint-Etienne
          </div>
        )}
        <button type="button" onClick={onToggle} data-testid="button-toggle-sidebar" className={cn('flex w-full items-center gap-2 rounded-md px-3 py-2 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground', collapsed && 'justify-center px-0')}>
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && t('nav.collapse')}
        </button>
      </div>
    </aside>
  );
}
