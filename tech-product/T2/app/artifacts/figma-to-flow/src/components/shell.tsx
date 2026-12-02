import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  Bell, CalendarClock, ChevronsLeft, ChevronsRight, ClipboardCheck, FlaskConical, LayoutDashboard,
  LogOut, RotateCcw, ScrollText, Search, Settings2, UserRoundCog, Check, Building2, FileText, Users,
} from "lucide-react";
import { brand } from "@/config/brand";
import { people, buildings } from "@/data/seed";
import { useI18n, type TKey } from "@/i18n";
import {
  useStore, setSidebar, setLang, switchPerson, personById, markNotificationsRead, resetWorkspace, buildingById,
} from "@/store/store";
import { cn } from "@/lib/utils";
import { Avatar2, GateButton } from "@/components/common";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; section: "workspace" | "governance" }[] = [
  { href: "/", key: "nav.overview", icon: LayoutDashboard, section: "workspace" },
  { href: "/booking-flow", key: "nav.bookingFlow", icon: CalendarClock, section: "workspace" },
  { href: "/readiness", key: "nav.readiness", icon: ClipboardCheck, section: "workspace" },
  { href: "/research", key: "nav.research", icon: FlaskConical, section: "workspace" },
  { href: "/audit", key: "nav.audit", icon: ScrollText, section: "governance" },
  { href: "/admin", key: "nav.admin", icon: Settings2, section: "governance" },
];

function Sidebar() {
  const { t } = useI18n();
  const collapsed = useStore((s) => s.prefs.sidebarCollapsed);
  const [loc] = useLocation();
  const sections: ("workspace" | "governance")[] = ["workspace", "governance"];
  return (
    <aside className={cn("sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out", collapsed ? "w-[60px]" : "w-[228px]")}>
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="brand-mark">{brand.logoInitials}</div>
        {!collapsed && (
          <div className="min-w-0 leading-tight fade-up">
            <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{brand.productName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/70">{brand.companyName}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-4">
        {sections.map((sec) => (
          <div key={sec}>
            {!collapsed && <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{t(sec === "workspace" ? "nav.workspace" : "nav.governance")}</div>}
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.section === sec).map((n) => {
                const active = n.href === "/" ? loc === "/" : loc.startsWith(n.href);
                const Icon = n.icon;
                const link = (
                  <Link href={n.href} data-testid={`link-nav-${n.href.slice(1) || "overview"}`}
                    className={cn("group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                      active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground")}>
                    <span className={cn("absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-sidebar-primary transition-all duration-300", active ? "opacity-100" : "scale-y-0 opacity-0")} />
                    <Icon className={cn("h-[17px] w-[17px] shrink-0", active && "text-sidebar-primary")} />
                    {!collapsed && <span className="truncate">{t(n.key)}</span>}
                  </Link>
                );
                return (
                  <li key={n.href}>
                    {collapsed ? (
                      <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(n.key)}</TooltipContent></Tooltip>
                    ) : link}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-2">
        {!collapsed && (
          <div className="mb-2 px-2 text-[10.5px] leading-snug text-sidebar-foreground/55">
            {brand.headquarters} · {t("nav.footer", { count: brand.headcount.toLocaleString("en-GB"), sites: brand.sites.length })}
          </div>
        )}
        <button type="button" onClick={() => setSidebar(!collapsed)} data-testid="button-toggle-sidebar"
          className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground">
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!collapsed && t("nav.collapse")}
        </button>
      </div>
    </aside>
  );
}

function GlobalSearch() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const bookings = useStore((s) => s.bookings);
  const checklist = useStore((s) => s.checklist);
  const packs = useStore((s) => s.packs);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const go = (href: string) => { setOpen(false); navigate(href); };
  const draft = [...packs].reverse().find((p) => p.status === "draft") ?? packs[packs.length - 1];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="button-search"
        className="flex h-8 w-full max-w-[380px] items-center gap-2 rounded-md border border-border bg-card px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30">
        <Search className="h-3.5 w-3.5" />
        <span className="truncate">{t("header.search")}</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t("header.search")} data-testid="input-global-search" />
        <CommandList>
          <CommandEmpty>{t("header.searchEmpty")}</CommandEmpty>
          <CommandGroup heading={t("search.group.bookings")}>
            {bookings.map((b) => (
              <CommandItem key={b.id} value={`${b.id} ${buildingById(b.buildingId)?.name} ${t(`cat.${b.category}` as TKey)}`} onSelect={() => go(`/booking-flow?open=${b.id}`)}>
                <CalendarClock className="h-3.5 w-3.5" /><span className="font-mono text-xs">{b.id}</span>
                <span className="text-muted-foreground">{buildingById(b.buildingId)?.name} · {t(`bstatus.${b.status}` as TKey)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.group.sites")}>
            {buildings.map((b) => (
              <CommandItem key={b.id} value={`${b.name} ${b.site}`} onSelect={() => go(`/booking-flow?site=${b.id}`)}>
                <Building2 className="h-3.5 w-3.5" />{b.name}<span className="text-muted-foreground">{b.site}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.group.gaps")}>
            {checklist.map((r) => (
              <CommandItem key={r.id} value={`${r.id} ${t(`group.${r.groupId}` as TKey)} ${t(`screen.${r.screenId}` as TKey)} ${r.evidence}`} onSelect={() => go(`/readiness?open=${r.id}`)}>
                <ClipboardCheck className="h-3.5 w-3.5" /><span className="font-mono text-xs">{r.id}</span>
                <span className="truncate text-muted-foreground">{t(`group.${r.groupId}` as TKey)} · {t(`screen.${r.screenId}` as TKey)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.group.packs")}>
            {packs.map((p) => (
              <CommandItem key={p.id} value={`pack ${p.version} ${t(`pack.${p.status}` as TKey)}`} onSelect={() => go(`/research?pack=${p.id}`)}>
                <FileText className="h-3.5 w-3.5" />{p.version}<span className="text-muted-foreground">{t(`pack.${p.status}` as TKey)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.group.participants")}>
            {draft.participants.map((p) => (
              <CommandItem key={p.id} value={`${p.name} ${p.building} ${p.site}`} onSelect={() => go(`/research?participant=${p.id}`)}>
                <Users className="h-3.5 w-3.5" />{p.name}<span className="text-muted-foreground">{p.building} · {p.site}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { t, rel } = useI18n();
  const items = useStore((s) => s.notifications);
  const [, navigate] = useLocation();
  const unread = items.filter((n) => !n.read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" aria-label={t("header.notifications")}
          className="relative grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute right-1 top-1 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-accent px-0.5 text-[9px] font-bold text-accent-foreground pop-in">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-[13px] font-semibold">{t("header.notifications")}</span>
          <button type="button" className="text-[11.5px] font-medium text-primary hover:underline disabled:opacity-40" disabled={!unread} onClick={markNotificationsRead} data-testid="button-mark-read">{t("header.markAll")}</button>
        </div>
        {items.length === 0 ? <div className="p-6 text-center text-xs text-muted-foreground">{t("notif.empty")}</div> : (
          <ul className="max-h-[320px] overflow-y-auto py-1">
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => { markNotificationsRead(); navigate(n.href); }} data-testid={`notification-${n.id}`}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors hover:bg-muted/70">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent ring-2 ring-accent/30")} />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] leading-snug text-foreground">{t(`notif.${n.code}` as TKey, n.params)}</span>
                    <span className="text-[11px] text-muted-foreground">{rel(n.at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Header() {
  const { t } = useI18n();
  const { toast } = useToast();
  const lang = useStore((s) => s.prefs.lang);
  const pid = useStore((s) => s.prefs.personId);
  const me = personById(pid);
  const [confirm, setConfirm] = useState(false);
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur">
      <div className="hidden min-w-0 items-center gap-2 text-[12.5px] xl:flex">
        <span className="font-semibold text-foreground">{brand.companyName}</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="text-muted-foreground">{brand.productName}</span>
      </div>
      <div className="flex flex-1 justify-center xl:justify-center"><GlobalSearch /></div>
      <div className="flex items-center gap-1.5">
        <Notifications />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" data-testid="button-role-switcher" className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2 text-[12px] font-medium transition-colors hover:border-primary/30">
              <UserRoundCog className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="hidden lg:inline">{t(`role.${me.role}` as TKey)}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("header.switchRole")}</DropdownMenuLabel>
            {people.map((p) => (
              <DropdownMenuItem key={p.id} data-testid={`role-${p.id}`} onSelect={() => { if (p.id !== pid) { switchPerson(p.id); toast({ title: t("header.roleSwitched", { name: p.name }), description: t(`role.${p.role}` as TKey) }); } }} className="gap-2.5">
                <Avatar2 name={p.name} />
                <span className="min-w-0 flex-1"><span className="block text-[12.5px] font-medium">{p.name}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}` as TKey)}</span></span>
                {p.id === pid && <Check className="h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex h-8 items-center rounded-md border border-border bg-card p-0.5 text-[11px] font-semibold" role="group" aria-label={t("header.language")}>
          {(["en", "fr"] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} data-testid={`button-lang-${l}`}
              className={cn("h-full rounded px-2 uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" data-testid="button-user-menu" className="ml-1 flex items-center gap-2 rounded-md py-1 pl-1 pr-2 transition-colors hover:bg-muted">
              <Avatar2 name={me.name} className="h-7 w-7 bg-accent text-accent-foreground" />
              <span className="hidden text-left leading-tight 2xl:block"><span className="block text-[12px] font-semibold">{me.name}</span></span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <div className="flex items-center gap-3 px-2 py-2">
              <Avatar2 name={me.name} className="h-9 w-9 bg-accent text-[12px] text-accent-foreground" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold" data-testid="text-current-person">{me.name}</div>
                <div className="text-[11.5px] text-muted-foreground">{t(`role.${me.role}` as TKey)}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">{me.email}</div>
              </div>
            </div>
            <DropdownMenuSeparator />
            <div className="px-1 py-1">
              <GateButton perm="workspace.reset" variant="ghost" size="sm" className="w-full justify-start gap-2 text-destructive" onClick={() => setConfirm(true)} data-testid="button-reset">
                <RotateCcw className="h-3.5 w-3.5" />{t("header.reset")}
              </GateButton>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled className="gap-2 text-[11.5px]"><LogOut className="h-3.5 w-3.5" />{brand.companyName} · {brand.headquarters}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("header.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("header.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-reset-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-reset-confirm" className="bg-destructive text-destructive-foreground" onClick={() => {
              const r = resetWorkspace();
              if (r.ok) toast({ title: t("header.resetDone"), description: t("header.resetDoneBody") });
              else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
            }}>{t("header.resetConfirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const lang = useStore((s) => s.prefs.lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-5 py-5">{children}</main>
      </div>
    </div>
  );
}


