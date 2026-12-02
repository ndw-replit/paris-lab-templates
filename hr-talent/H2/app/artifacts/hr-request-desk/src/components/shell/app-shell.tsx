import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ChevronsLeft, ChevronsRight, GitFork, Inbox, LayoutDashboard, ScrollText, Settings2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { brand, storageKey } from "@/config/brand";
import { useT } from "@/i18n/context";
import type { TKey } from "@/i18n/translations";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Header } from "@/components/shell/header";
import { RequestDrawer } from "@/components/request/request-drawer";

const NAV: { group: TKey; items: { href: string; label: TKey; icon: typeof Inbox; count?: boolean }[] }[] = [
  { group: "nav.workspace", items: [
    { href: "/", label: "nav.overview", icon: LayoutDashboard },
    { href: "/requests", label: "nav.requests", icon: Inbox, count: true },
    { href: "/routing", label: "nav.routing", icon: GitFork },
  ] },
  { group: "nav.governance", items: [
    { href: "/audit", label: "nav.audit", icon: ScrollText },
    { href: "/admin", label: "nav.admin", icon: Settings2 },
  ] },
];

const SIDEBAR_KEY = storageKey("sidebar-collapsed");

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t } = useT();
  const { state } = useStore();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === "1");
  useEffect(() => { localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0"); }, [collapsed]);

  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));
  const connected = state.integrations.filter((i) => i.status === "connected").length;

  return (
    <div className="paper-grain flex min-h-[100dvh] bg-background">
      <aside className={cn("sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-[236px]")} data-testid="sidebar">
        <div className="flex h-14 items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">
            {brand.logoInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-semibold text-sidebar-accent-foreground" data-testid="text-company">{brand.companyName}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/70">{t("app.name")}</p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV.map((g) => (
            <div key={g.group}>
              {!collapsed && <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/50">{t(g.group)}</p>}
              <ul className="space-y-0.5">
                {g.items.map((it) => {
                  const active = isActive(it.href);
                  const link = (
                    <Link href={it.href} data-testid={`link-nav-${it.href.replace("/", "") || "overview"}`}
                      className={cn("group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors",
                        active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground")}>
                      {active && <motion.span layoutId="nav-indicator" className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r-full bg-sidebar-primary" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
                      <it.icon className={cn("h-4 w-4 shrink-0", active ? "text-sidebar-primary" : "")} />
                      {!collapsed && <span className="flex-1 truncate">{t(it.label)}</span>}
                      {!collapsed && it.count && <span className="rounded bg-sidebar-primary/15 px-1.5 text-[10.5px] font-semibold tabular-nums text-sidebar-primary">{state.requests.length}</span>}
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

        <div className="space-y-2 border-t border-sidebar-border p-3">
          {!collapsed && (
            <Link href="/admin?tab=integrations" className="block rounded-md px-2 py-1.5 text-[11.5px] text-sidebar-foreground/75 hover:bg-sidebar-accent/60" data-testid="link-health">
              <span className="flex items-center gap-2">
                <span className={cn("h-1.5 w-1.5 rounded-full", connected === state.integrations.length ? "bg-emerald-300" : "bg-sidebar-primary")} />
                {t("nav.health")}: {t("nav.healthOk", { n: connected, total: state.integrations.length })}
              </span>
            </Link>
          )}
          <button type="button" onClick={() => setCollapsed((c) => !c)} data-testid="button-toggle-sidebar"
            className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground">
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && t("nav.collapse")}
          </button>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-6 pb-10 pt-6 xl:px-8">
          <motion.div key={location} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>
      <RequestDrawer />
    </div>
  );
}
