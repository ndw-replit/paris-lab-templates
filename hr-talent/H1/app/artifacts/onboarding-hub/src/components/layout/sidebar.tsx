import { Link, useLocation } from "wouter";
import { CalendarRange, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ScrollText, SlidersHorizontal, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { brand } from "@/config/brand";
import { HIRES, SITES, TODAY } from "@/data/seed";
import { useT, type TKey } from "@/i18n";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const NAV: { section: TKey; items: { href: string; label: TKey; icon: LucideIcon }[] }[] = [
  { section: "nav_sectionWork", items: [
    { href: "/", label: "nav_overview", icon: LayoutDashboard },
    { href: "/starters", label: "nav_starters", icon: Users },
    { href: "/planner", label: "nav_planner", icon: CalendarRange },
  ] },
  { section: "nav_sectionGov", items: [
    { href: "/audit", label: "nav_audit", icon: ScrollText },
    { href: "/admin", label: "nav_admin", icon: SlidersHorizontal },
  ] },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { t, fmt } = useT();
  const [location] = useLocation();
  return (
    <aside className={cn(
      "sticky top-0 h-[100dvh] shrink-0 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border transition-[width] duration-300 ease-out",
      collapsed ? "w-[64px]" : "w-[232px]",
    )}>
      <div className="flex items-center gap-2.5 px-3.5 h-14 border-b border-sidebar-border">
        <div className="grid size-9 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground text-[13px] font-bold tracking-tight shrink-0 shadow-[inset_0_-2px_0_hsl(var(--sidebar-primary-foreground)/0.15)]" data-testid="img-company-mark">
          {brand.logoInitials}
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight animate-rise">
            <div className="text-[13px] font-semibold text-sidebar-accent-foreground truncate">{brand.companyName}</div>
            <div className="text-[11px] text-sidebar-foreground/70 truncate">{brand.appName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {NAV.map((g) => (
          <div key={g.section}>
            {!collapsed && <div className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/45">{t(g.section)}</div>}
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const active = it.href === "/" ? location === "/" : location.startsWith(it.href);
                const link = (
                  <Link href={it.href} data-testid={`link-nav-${it.href.replace("/", "") || "overview"}`}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-md px-2.5 h-9 text-[13px] transition-colors",
                      active ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "hover:bg-sidebar-accent/55 hover:text-sidebar-accent-foreground",
                      collapsed && "justify-center px-0",
                    )}>
                    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-sidebar-primary" />}
                    <it.icon className={cn("size-[17px] shrink-0", active ? "text-sidebar-primary" : "opacity-80")} strokeWidth={1.8} />
                    {!collapsed && <span className="truncate">{t(it.label)}</span>}
                  </Link>
                );
                return (
                  <li key={it.href}>
                    {collapsed ? (
                      <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(it.label)}</TooltipContent></Tooltip>
                    ) : link}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {!collapsed && (
        <div className="mx-2.5 mb-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-3">
          <div className="text-[11px] font-semibold text-sidebar-accent-foreground">{t("sidebar_cohort")}</div>
          <div className="text-[11px] text-sidebar-foreground/70 mt-0.5">{t("sidebar_cohortHint", { count: HIRES.length, sites: SITES.length })}</div>
          <div className="mt-2 pt-2 border-t border-sidebar-border text-[11px] flex justify-between">
            <span className="text-sidebar-foreground/60">{t("sidebar_today")}</span>
            <span className="text-sidebar-primary font-medium">{fmt(TODAY, "day")}</span>
          </div>
        </div>
      )}
      <button onClick={onToggle} data-testid="button-toggle-sidebar"
        className="flex items-center gap-2 h-10 px-4 border-t border-sidebar-border text-[12px] text-sidebar-foreground/70 hover:text-sidebar-accent-foreground transition-colors">
        {collapsed ? <PanelLeftOpen className="size-4 mx-auto" /> : <><PanelLeftClose className="size-4" />{t("sidebar_collapse")}</>}
      </button>
    </aside>
  );
}
