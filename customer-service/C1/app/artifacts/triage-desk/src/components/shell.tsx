import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Bell, ChevronsLeft, ChevronsRight, ClipboardCheck, Gauge, Inbox, Layers, LogOut, RotateCcw, ScrollText, Search, Settings2, Check, UserCog,
} from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Initials, StatusBadge } from "@/components/kit";
import { TicketDrawer } from "@/components/ticket-drawer";
import { brand, emailFor } from "@/config/brand";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import { ROLE_ORDER, USERS } from "@/data/seed";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", key: "nav.overview", icon: Gauge },
  { href: "/tickets", key: "nav.tickets", icon: Inbox },
  { href: "/problems", key: "nav.problems", icon: Layers },
  { href: "/approvals", key: "nav.approvals", icon: ClipboardCheck },
  { href: "/audit", key: "nav.audit", icon: ScrollText, group: "gov" },
  { href: "/admin", key: "nav.admin", icon: Settings2, group: "gov" },
];
const COLLAPSE_KEY = "triage-desk:sidebar-collapsed";

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { state } = useStore();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === "1");
  useEffect(() => { localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0"); }, [collapsed]);
  const pending = state.tickets.filter((x) => x.reply.status === "submitted").length + state.problems.filter((p) => p.update.status === "submitted").length;

  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));
  return (
    <div className="paper-grain flex min-h-[100dvh] w-full">
      <aside className={cn("sticky top-0 z-20 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out", collapsed ? "w-[64px]" : "w-[228px]")}>
        <div className="flex h-14 items-center gap-2.5 px-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground">{brand.logoInitials}</div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold text-white">{brand.productName}</div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">{brand.companyName}</div>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-0.5 px-2 pt-3">
          {NAV.map((n, i) => {
            const active = isActive(n.href);
            const Icon = n.icon;
            const link = (
              <Link key={n.href} href={n.href} data-testid={`link-nav-${n.href.replace("/", "") || "overview"}`}
                className={cn("group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors",
                  active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-white",
                  NAV[i - 1] && n.group && !NAV[i - 1].group && "mt-5")}>
                <span className={cn("absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-sidebar-primary transition-all duration-300", active ? "opacity-100" : "opacity-0 scale-y-0")} />
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{t(n.key)}</span>}
                {!collapsed && n.href === "/approvals" && pending > 0 && (
                  <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold text-sidebar-primary-foreground tnum">{pending}</span>
                )}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={n.href}><TooltipTrigger asChild><div>{link}</div></TooltipTrigger><TooltipContent side="right">{t(n.key)}</TooltipContent></Tooltip>
            ) : link;
          })}
        </nav>
        <div className="border-t border-sidebar-border p-2">
          {!collapsed && <div className="mb-2 px-2.5 text-[10.5px] leading-snug text-sidebar-foreground/55">{t("shell.snapshot")}</div>}
          <button data-testid="button-toggle-sidebar" onClick={() => setCollapsed((c) => !c)}
            className="flex h-8 w-full items-center gap-3 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-white">
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && t("nav.collapse")}
          </button>
        </div>
      </aside>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 px-5 py-5 lg:px-7">{children}</main>
      </div>
      <TicketDrawer />
    </div>
  );
}

function Header() {
  const { t, lang, setLang } = useI18n();
  const store = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [, setLocation] = useLocation();
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((o) => !o); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const go = (path: string) => { setSearchOpen(false); setLocation(path); };
  const approvals = useMemo(() => [
    ...store.state.tickets.filter((x) => x.reply.text || x.reply.status !== "draft").map((x) => ({ id: x.id, label: x.customer, status: x.reply.status })),
    ...store.state.problems.filter((p) => p.update.text || p.update.status !== "draft").map((p) => ({ id: p.id, label: p.title, status: p.update.status })),
  ], [store.state]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur-md lg:px-7">
      <button data-testid="button-search" onClick={() => setSearchOpen(true)}
        className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-input bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:border-primary/40">
        <Search className="h-4 w-4" /><span className="truncate">{t("shell.search")}</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] md:inline">Ctrl K</kbd>
      </button>
      <div className="flex-1" />
      <div className="flex items-center rounded-lg border border-input bg-card p-0.5" role="group" aria-label={t("shell.language")}>
        {(["en", "fr"] as const).map((l) => (
          <button key={l} data-testid={`button-lang-${l}`} onClick={() => setLang(l)}
            className={cn("h-7 rounded-md px-2.5 text-[11px] font-semibold uppercase transition-all", lang === l ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
        ))}
      </div>
      <Notifications />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid="button-role-switcher" className="flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-2.5 text-left transition-colors hover:border-primary/40">
            <UserCog className="h-4 w-4 text-primary" />
            <span className="hidden text-[12px] font-medium lg:inline">{t(`role.${store.role}`)}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("shell.switchRole")}</DropdownMenuLabel>
          {ROLE_ORDER.map((r) => (
            <DropdownMenuItem key={r} data-testid={`menu-role-${r}`} onClick={() => store.switchRole(r)} className="gap-2.5 py-2">
              <Initials name={USERS[r].name} />
              <div className="min-w-0 flex-1"><div className="text-[13px] font-medium">{USERS[r].name}</div><div className="text-[11px] text-muted-foreground">{t(`role.${r}`)}</div></div>
              {store.role === r && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid="button-user-menu" className="rounded-full ring-2 ring-transparent transition hover:ring-accent">
            <Initials name={store.person} className="h-9 w-9 bg-primary text-[12px] text-primary-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <div className="px-2.5 py-2">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("shell.actingAs")}</div>
            <div data-testid="text-current-person" className="mt-1 text-[14px] font-semibold">{store.person}</div>
            <div className="text-[12px] text-muted-foreground">{t(`role.${store.role}`)} · {brand.companyName}</div>
            <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{emailFor(store.person)}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem data-testid="button-reset-workspace" onClick={() => setResetOpen(true)} className="gap-2 text-destructive focus:text-destructive">
            <RotateCcw className="h-4 w-4" />{t("shell.reset")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("shell.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("shell.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-reset" className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => store.reset()}>
              <LogOut className="mr-1.5 h-4 w-4 rotate-180" />{t("shell.resetConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput data-testid="input-global-search" placeholder={t("shell.search")} />
        <CommandList>
          <CommandEmpty>{t("shell.searchEmpty")}</CommandEmpty>
          <CommandGroup heading={t("shell.searchTickets")}>
            {store.state.tickets.map((x) => (
              <CommandItem key={x.id} value={`${x.id} ${x.subject} ${x.customer} ${x.site}`} onSelect={() => go(`/tickets?ticket=${x.id}`)}>
                <span className="w-16 font-mono text-[11px] text-primary">{x.id}</span>
                <span className="truncate">{x.subject}</span>
                <span className="ml-auto truncate pl-2 text-[11px] text-muted-foreground">{x.customer}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("shell.searchProblems")}>
            {store.state.problems.map((p) => (
              <CommandItem key={p.id} value={`${p.id} ${p.title} ${p.fault}`} onSelect={() => go(`/problems/${p.id}`)}>
                <span className="w-16 font-mono text-[11px] text-primary">{p.id}</span><span className="truncate">{p.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {approvals.length > 0 && (
            <CommandGroup heading={t("shell.searchApprovals")}>
              {approvals.map((a) => (
                <CommandItem key={`ap-${a.id}`} value={`approval ${a.id} ${a.label}`} onSelect={() => go(`/approvals?item=${a.id}`)}>
                  <span className="w-16 font-mono text-[11px] text-primary">{a.id}</span><span className="truncate">{a.label}</span>
                  <StatusBadge status={a.status} className="ml-auto" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </header>
  );
}

function Notifications() {
  const { t, fmtTime } = useI18n();
  const { state } = useStore();
  const [, setLocation] = useLocation();
  const [seen, setSeen] = useState(false);
  const items = useMemo(() => {
    const live = state.audit.filter((e) => ["submit", "approve", "reject"].includes(e.action)).slice(-2).reverse().map((e) => ({
      key: e.id, text: t(e.action === "submit" ? "notif.submitted" : e.action === "approve" ? "notif.approved" : "notif.rejected", { person: e.person, id: e.recordId }),
      time: fmtTime(e.ts), href: `/approvals?item=${e.recordId}`, live: true,
    }));
    const fixed = [
      { key: "w1", text: t("notif.waiting", { id: "TK-5015" }), time: "15:30", href: "/tickets?ticket=TK-5015", live: false },
      { key: "w2", text: t("notif.waiting", { id: "TK-5031" }), time: "15:30", href: "/tickets?ticket=TK-5031", live: false },
      { key: "w3", text: t("notif.waiting", { id: "TK-5047" }), time: "15:30", href: "/tickets?ticket=TK-5047", live: false },
      { key: "pr", text: t("notif.pr"), time: "15:10", href: "/problems/PR-E14", live: false },
      { key: "jira", text: t("notif.jira"), time: "15:12", href: "/admin", live: false },
    ];
    return [...live, ...fixed].slice(0, 5);
  }, [state.audit, t, fmtTime]);
  return (
    <Popover onOpenChange={(o) => o && setSeen(true)}>
      <PopoverTrigger asChild>
        <button data-testid="button-notifications" className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-input bg-card transition-colors hover:border-primary/40">
          <Bell className="h-4 w-4 text-primary" />
          {!seen && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-card" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-border px-3.5 py-2.5 text-[12px] font-semibold">{t("shell.notifications")}</div>
        <ul className="py-1">
          {items.map((n) => (
            <li key={n.key}>
              <button onClick={() => setLocation(n.href)} className="flex w-full items-start gap-2.5 px-3.5 py-2 text-left text-[12.5px] transition-colors hover:bg-muted">
                <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", n.live ? "bg-accent" : "bg-primary/50")} />
                <span className="flex-1">{n.text}</span>
                <span className="tnum text-[11px] text-muted-foreground">{n.time}</span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
