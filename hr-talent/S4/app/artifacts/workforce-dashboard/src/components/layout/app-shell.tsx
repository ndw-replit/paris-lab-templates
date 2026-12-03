import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard, Building2, LineChart, ScrollText, Settings2, PanelLeftClose, PanelLeftOpen, Search, Bell, ChevronDown,
  RotateCcw, Check, UserRound, Wallet, Users,
} from "lucide-react";
import { brand } from "@/config/brand";
import { people } from "@/data/seed";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { actions, useAppState, useCurrentPerson } from "@/store/store";
import { emailOf, fmtDate, fmtDateTime, scopeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CommandSearch } from "./command-search";
import type { AppNotification } from "@/data/types";

const initials = (n: string) => n.split(" ").map((p) => p[0]).join("");

function NavItem({ href, icon: Icon, label, collapsed }: { href: string; icon: typeof LayoutDashboard; label: string; collapsed: boolean }) {
  const [loc] = useLocation();
  const active = href === "/" ? loc === "/" : loc.startsWith(href);
  const link = (
    <Link href={href} data-testid={`link-nav-${href.replace("/", "") || "overview"}`}
      className={cn("group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors",
        active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground")}>
      {active && <motion.span layoutId="nav-active" className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary" />}
      <Icon className={cn("size-[17px] shrink-0", active && "text-sidebar-primary")} />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
  if (!collapsed) return link;
  return <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{label}</TooltipContent></Tooltip>;
}

function notifText(n: AppNotification, t: ReturnType<typeof useT>["t"]) {
  return tpl(t.notif[n.kind], {
    scope: scopeLabel(n.params.scope, t),
  });
}

function notifHref(n: AppNotification) {
  if (n.params.recordId) return `/decisions?decision=${n.params.recordId}`;
  return "/admin";
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang } = useT();
  const { data, prefs, persistenceError } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const [, nav] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const collapsed = prefs.sidebarCollapsed;
  const unread = data.notifications.filter((n) => !n.read).length;

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: t.nav.planner },
    { href: "/rates", icon: Building2, label: t.nav.rates },
    { href: "/decisions", icon: LineChart, label: t.nav.decisions },
    { href: "/audit", icon: ScrollText, label: t.nav.audit },
    { href: "/admin", icon: Settings2, label: t.nav.admin },
  ];

  return (
    <div className="flex min-h-[100dvh] bg-background">
      <aside className={cn("sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out", collapsed ? "w-[60px]" : "w-[216px]")}>
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3">
          <div className="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-wide text-sidebar-primary-foreground" data-testid="img-logo">{brand.logoInitials}</div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold text-white/95">{brand.companyName}</div>
              <div className="truncate text-[11px] text-sidebar-foreground/80" title={t.appName}>{t.appName}</div>
            </div>
          )}
        </div>
        {!collapsed && <div className="px-4 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/80">{t.nav.section}</div>}
        <nav className={cn("flex flex-col gap-0.5 px-2", collapsed && "pt-3")}>
          {navItems.map((n) => <NavItem key={n.href} {...n} collapsed={collapsed} />)}
        </nav>
        <div className="mt-auto border-t border-sidebar-border p-2">
          {!collapsed && (
            <div className="mb-2 rounded-md bg-sidebar-accent/50 px-2.5 py-2 text-[11px] text-sidebar-foreground/70">
              {tpl(t.header.asOf, { date: fmtDate("2026-12-03", t) })}
            </div>
          )}
          <button onClick={() => actions.toggleSidebar()} data-testid="button-toggle-sidebar"
            className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white">
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed && t.nav.collapse}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:px-6">
          <div className="hidden min-w-0 items-center gap-2 lg:flex"><span className="truncate text-[12px] font-semibold">{t.appName}</span><span className="whitespace-nowrap border border-primary/20 bg-primary-soft px-1.5 py-1 text-[10px] font-medium text-primary">{t.illustrative}</span></div>
          <button onClick={() => setSearchOpen(true)} data-testid="button-open-search"
            className="flex h-9 min-w-9 flex-1 items-center gap-2 border border-input bg-card px-2 text-[12px] text-muted-foreground transition-colors hover:border-primary/40 xl:max-w-[250px]" aria-label={t.header.search}>
            <Search className="size-4 shrink-0" /><span className="hidden truncate xl:block">{t.header.search}</span>
            <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] lg:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <div className="flex h-8 items-center rounded-md border border-input bg-card p-0.5" role="group" aria-label={t.header.language}>
              {(["en", "fr"] as const).map((l) => (
                <button key={l} data-testid={`button-lang-${l}`}
                  onClick={() => { actions.setLang(l); }}
                  className={cn("h-7 rounded px-2 text-[11px] font-semibold uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
              ))}
            </div>

            <Popover open={notifOpen} onOpenChange={setNotifOpen}>
              <PopoverTrigger asChild>
                <button className="relative grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" data-testid="button-notifications" aria-label={t.header.notifications}>
                  <Bell className="size-[18px]" />
                  {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-accent ring-2 ring-background" data-testid="status-unread" />}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[360px] p-0">
                <div className="flex items-center justify-between border-b px-3 py-2.5">
                  <span className="text-[13px] font-semibold">{t.header.notifications}</span>
                  <button className="text-xs font-medium text-primary hover:underline disabled:opacity-40" disabled={!unread} onClick={() => actions.markAllRead()} data-testid="button-mark-all-read">{t.header.markAllRead}</button>
                </div>
                <div className="max-h-[340px] overflow-auto">
                  {data.notifications.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">{t.header.noNotifications}</p>}
                  {data.notifications.slice(0, 5).map((n) => (
                    <button key={n.id} onClick={() => { setNotifOpen(false); nav(notifHref(n)); }} className={cn("flex w-full gap-2.5 border-b text-left hover:bg-muted/60 border-border/60 px-3 py-2.5 last:border-0", !n.read && "bg-primary-soft/60")} data-testid={`notification-${n.id}`}>
                      <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                      <div className="min-w-0">
                        <p className="text-[13px] leading-snug text-foreground">{notifText(n, t)}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{fmtDateTime(n.at, t)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-md border border-input bg-card pl-1 pr-2 text-left hover:border-primary/40">
                  <span className="grid size-7 place-items-center rounded bg-primary text-[11px] font-semibold text-primary-foreground">{initials(person.name)}</span>
                  <span className="hidden min-w-0 max-w-[200px] leading-tight md:block">
                    <span className="block truncate text-[12px] font-semibold text-foreground" data-testid="text-current-person">{person.name}</span>
                    <span className="block truncate text-[10.5px] text-muted-foreground" title={t.roles[person.role]}>{t.roles[person.role]}</span>
                  </span>
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.header.switchRole}</DropdownMenuLabel>
                {people.map((p) => (
                  <DropdownMenuItem key={p.id} data-testid={`menu-person-${p.id}`} onSelect={() => {
                    actions.switchPerson(p.id);
                    if (p.id !== person.id) toast({ title: tpl(t.toasts.switched, { name: p.name }), description: t.roles[p.role] });
                  }} className="gap-2.5">
                    <span className="grid size-7 place-items-center rounded bg-primary-soft text-[11px] font-semibold text-primary">{initials(p.name)}</span>
                    <span className="leading-tight"><span className="block text-[13px]">{p.name}</span><span className="block text-[11px] text-muted-foreground">{t.roles[p.role]}</span></span>
                    {p.id === person.id && <Check className="ml-auto size-4 text-primary" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" data-testid="button-user-menu" aria-label={t.header.account}><UserRound className="size-[18px]" /></button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="px-2 py-2">
                  <p className="text-[13px] font-semibold">{person.name}</p>
                  <p className="text-xs text-muted-foreground" data-testid="text-user-email">{emailOf(person.name, brand.emailDomain)}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{t.roles[person.role]} · {brand.companyName}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setResetOpen(true)} data-testid="button-reset-workspace" className="gap-2 text-destructive focus:text-destructive">
                  <RotateCcw className="size-4" />{t.header.reset}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-2 border-b bg-primary-soft/40 px-4 py-2 lg:hidden"><span className="text-xs font-semibold">{t.appName}</span><span className="border border-primary/20 px-1.5 py-0.5 text-[10px] text-primary">{t.illustrative}</span></div>
        {persistenceError && <p role="alert" className="bg-destructive/10 px-4 py-2 text-xs text-destructive">{t.header.storageError}</p>}

        <main className="min-w-0 flex-1 px-4 py-5 lg:px-6">
          <AnimatePresence mode="wait">
            <PageFade>{children}</PageFade>
          </AnimatePresence>
        </main>
      </div>

      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.header.resetTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.header.resetBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reset-cancel">{t.header.cancel}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-reset-confirm" className="bg-destructive text-destructive-foreground"
              onClick={() => { actions.reset(); toast({ title: t.toasts.reset }); nav("/"); }}>{t.header.resetConfirm}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PageFade({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  return (
    <motion.div key={loc} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="mx-auto max-w-[1440px]">
      {children}
    </motion.div>
  );
}
