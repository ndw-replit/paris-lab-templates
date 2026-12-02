import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { brand } from "@/config/brand";
import { useI18n } from "@/i18n";
import type { TKey } from "@/i18n/translations";
import { useStore } from "@/store";
import { peopleEmail } from "@/data/seed";
import { can } from "@/lib/permissions";
import { CURRENT_WEEK, WEEKS } from "@/lib/clock";
import { Avatar, Gate } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { PersonId } from "@/store/types";
import {
  Bell,
  Calculator,
  ChevronsLeft,
  ChevronsRight,
  FileStack,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  PhoneCall,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  Users,
  AlertTriangle,
  XCircle,
} from "lucide-react";

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard }[] = [
  { href: "/", key: "nav.overview", icon: LayoutDashboard },
  { href: "/leads", key: "nav.leads", icon: Users },
  { href: "/campaign", key: "nav.campaign", icon: Megaphone },
  { href: "/call-queue", key: "nav.callQueue", icon: ListChecks },
  { href: "/audit", key: "nav.audit", icon: ScrollText },
  { href: "/admin", key: "nav.admin", icon: Settings2 },
];

const COLLAPSE_KEY = "kestrel-launchpad:sidebar";

function Sidebar() {
  const [location] = useLocation();
  const { t } = useI18n();
  const { state } = useStore();
  const [collapsed, setCollapsed] = useState(() => window.localStorage.getItem(COLLAPSE_KEY) === "1");
  useEffect(() => window.localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0"), [collapsed]);
  const draftCount = state.packs.filter((p) => p.status === "submitted").length;
  const week = WEEKS.find((w) => w.code === CURRENT_WEEK)!;

  return (
    <aside className={cn("sticky top-0 flex h-[100dvh] shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300", collapsed ? "w-[60px]" : "w-[224px]")} data-testid="sidebar">
      <div className={cn("flex h-14 items-center gap-2.5 border-b border-sidebar-border", collapsed ? "justify-center px-0" : "px-4")}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="brand-mark">{brand.logoInitials}</span>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold">{brand.appName}</p>
            <p className="truncate text-[10px] uppercase tracking-[0.12em] text-sidebar-foreground/55">{brand.shortName}</p>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-0.5 p-2">
        {!collapsed && <p className="px-2.5 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/45">{t("nav.workspace")}</p>}
        {NAV.map((n) => {
          const active = n.href === "/" ? location === "/" : location.startsWith(n.href);
          const link = (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "group relative flex h-9 items-center gap-3 rounded-md text-[13px] transition-colors",
                collapsed ? "justify-center" : "px-2.5",
                active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
              data-testid={`link-nav-${n.href.replace("/", "") || "overview"}`}
            >
              {active && <span className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary" />}
              <n.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {!collapsed && <span className="truncate">{t(n.key)}</span>}
              {!collapsed && n.href === "/call-queue" && draftCount > 0 && (
                <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10px] font-semibold text-sidebar-primary-foreground tnum">{draftCount}</span>
              )}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={n.href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{t(n.key)}</TooltipContent>
            </Tooltip>
          ) : link;
        })}
      </nav>
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3 text-[11px]">
          <p className="font-semibold text-sidebar-primary">{t("shell.weekLabel", { week: CURRENT_WEEK })}</p>
          <p className="mt-0.5 text-sidebar-foreground/70 tnum">{t("shell.weekRange", { start: week.start.slice(8), end: week.end.slice(8) })}</p>
        </div>
      )}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex h-10 items-center justify-center gap-2 border-t border-sidebar-border text-[11px] text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground"
        data-testid="button-toggle-sidebar"
        aria-label={t("shell.collapse")}
      >
        {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> {t("shell.collapse")}</>}
      </button>
    </aside>
  );
}

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const { state } = useStore();
  const { t, eur } = useI18n();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-9 w-full max-w-[380px] items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-primary/30"
        data-testid="button-open-search"
      >
        <Search className="h-4 w-4" />
        <span className="truncate">{t("search.trigger")}</span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 font-mono text-[10px] lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t("search.input")} data-testid="input-global-search" />
        <CommandList>
          <CommandEmpty>{t("search.empty")}</CommandEmpty>
          <CommandGroup heading={t("search.leads")}>
            {state.leads.map((l) => (
              <CommandItem key={l.id} value={`${l.id} ${l.organisation} ${l.contactName} ${l.contactEmail}`} onSelect={() => go(`/leads?lead=${l.id}`)} data-testid={`search-lead-${l.id}`}>
                <Users className="text-muted-foreground" />
                <span className="font-mono text-[11px] text-muted-foreground">{l.id}</span>
                <span>{l.organisation}</span>
                <span className="ml-auto text-xs text-muted-foreground">{l.contactName}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.packs")}>
            {state.packs.map((p) => (
              <CommandItem key={p.id} value={`${p.week} ${t("search.packWord")} pack`} onSelect={() => go(`/call-queue?week=${p.week}&pack=${p.id}`)} data-testid={`search-pack-${p.week}`}>
                <FileStack className="text-muted-foreground" />
                <span>{t("search.packLabel", { week: p.week })}</span>
                <span className="ml-auto text-xs text-muted-foreground">{t(`status.${p.status}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.scenarios")}>
            {state.scenarios.map((s) => (
              <CommandItem key={s.id} value={`${s.name} scenario`} onSelect={() => go(`/campaign?tab=calculator&scenario=${s.id}`)} data-testid={`search-scenario-${s.id}`}>
                <Calculator className="text-muted-foreground" />
                <span>{s.name}</span>
                <span className="ml-auto text-xs text-muted-foreground tnum">{eur(s.annualSavings)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { state, markAllRead, markRead, personById } = useStore();
  const { t, dateTime } = useI18n();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;
  const items = [...state.notifications].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications" aria-label={t("notif.title")}>
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tnum" data-testid="badge-unread">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <p className="text-sm font-semibold">{t("notif.title")}</p>
          <button className="text-xs font-medium text-primary hover:underline disabled:opacity-40" disabled={!unread} onClick={markAllRead} data-testid="button-mark-all-read">{t("notif.markAll")}</button>
        </div>
        <ul className="max-h-[360px] divide-y overflow-y-auto">
          {items.map((n) => {
            const Icon = n.kind === "call_request" ? PhoneCall : n.kind === "pack_rejected" ? XCircle : AlertTriangle;
            const text =
              n.kind === "call_request"
                ? t("notif.callRequest", { org: n.organisation ?? "" })
                : n.kind === "pack_rejected"
                  ? t("notif.packRejected", { week: n.week ?? "", name: `${personById(n.personId)?.firstName ?? ""} ${personById(n.personId)?.lastName ?? ""}` })
                  : t("notif.m365");
            const href = n.kind === "call_request" ? `/leads?lead=${n.leadId}` : n.kind === "pack_rejected" ? `/call-queue?week=${n.week}` : "/admin";
            return (
              <li key={n.id}>
                <button
                  className={cn("flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60", !n.read && "bg-accent/10")}
                  onClick={() => { markRead(n.id); setOpen(false); navigate(href); }}
                  data-testid={`notification-${n.id}`}
                >
                  <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border bg-card", n.kind === "pack_rejected" && "text-destructive", n.kind === "integration_warning" && "text-[hsl(35_70%_35%)]", n.kind === "call_request" && "text-primary")}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-snug">{text}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground tnum">{dateTime(n.at)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function RoleSwitcher() {
  const { person, people, switchPerson } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  return (
    <Select
      value={person.id}
      onValueChange={(v) => {
        switchPerson(v as PersonId);
        const p = people.find((x) => x.id === v)!;
        toast({ title: t("toast.roleSwitched", { name: `${p.firstName} ${p.lastName}` }), description: t(`role.${p.role}`) });
      }}
    >
      <SelectTrigger className="h-9 w-[200px] bg-card xl:w-[250px]" data-testid="select-role">
        <SelectValue>
          <span className="flex items-center gap-2">
            <Avatar person={person} size="xs" />
            <span className="truncate text-[13px]"><span className="font-medium">{person.firstName} {person.lastName}</span> <span className="text-muted-foreground">· {t(`role.${person.role}`)}</span></span>
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {people.map((p) => (
          <SelectItem key={p.id} value={p.id} data-testid={`option-role-${p.id}`}>
            <span className="flex items-center gap-2">
              <Avatar person={p} size="xs" />
              <span><span className="font-medium">{p.firstName} {p.lastName}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span></span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex h-9 items-center rounded-md border bg-card p-0.5" role="group" aria-label={t("shell.language")} data-testid="toggle-language">
      {(["en", "fr"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} className={cn("h-full rounded px-2.5 text-xs font-semibold uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")} data-testid={`button-lang-${l}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { person, resetWorkspace } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  const perm = can(person, "reset_workspace");
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="rounded-full ring-offset-2 transition hover:ring-2 hover:ring-accent" data-testid="button-user-menu"><Avatar person={person} size="md" /></button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-semibold" data-testid="text-current-person">{person.firstName} {person.lastName}</p>
            <p className="text-xs text-muted-foreground">{t(`role.${person.role}`)}</p>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground" data-testid="text-current-email">{peopleEmail(person)}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <Gate result={perm} side="left">
            <DropdownMenuItem disabled={!perm.ok} onSelect={() => setConfirm(true)} className="text-destructive focus:text-destructive" data-testid="button-reset-workspace">
              <RotateCcw className="h-4 w-4" /> {t("reset.action")}
            </DropdownMenuItem>
          </Gate>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("reset.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("reset.body")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { resetWorkspace(); toast({ title: t("toast.reset") }); }} data-testid="button-confirm-reset">
              {t("reset.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/85 px-5 backdrop-blur">
          <div className="flex min-w-0 shrink-0 items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-primary text-[10px] font-bold text-primary-foreground">{brand.logoInitials}</span>
            <span className="hidden truncate text-sm font-semibold lg:inline" data-testid="text-company-name">{brand.companyName}</span>
            <span className="mx-1 h-4 w-px bg-border" />
          </div>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-[11px] text-muted-foreground 2xl:inline">{t("shell.today")}</span>
            <Notifications />
            <RoleSwitcher />
            <LangToggle />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
