import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Building2,
  FileSignature,
  CalendarDays,
  ScrollText,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ChevronDown,
  Check,
  RotateCcw,
  Briefcase,
  UserRound,
  FileText,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { brand, emailFor } from "@/config/brand";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { APP_USER_IDS, TODAY } from "@/data/seed";
import { latestVersion } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { PersonAvatar, usePerm } from "./shared";
import type { TKey } from "@/i18n/translations";

const NAV: { href: string; key: TKey; icon: typeof LayoutDashboard; group: "w" | "g" }[] = [
  { href: "/", key: "nav.overview", icon: LayoutDashboard, group: "w" },
  { href: "/accounts", key: "nav.accounts", icon: Building2, group: "w" },
  { href: "/briefs", key: "nav.briefs", icon: FileSignature, group: "w" },
  { href: "/meetings", key: "nav.meetings", icon: CalendarDays, group: "w" },
  { href: "/audit", key: "nav.audit", icon: ScrollText, group: "g" },
  { href: "/admin", key: "nav.admin", icon: Settings2, group: "g" },
];

const COLLAPSE_KEY = "kestrel-abb:sidebar-collapsed";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === "1");
  const [location] = useLocation();
  const { t, fmtDate } = useI18n();
  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <aside
        className={cn(
          "sticky top-0 z-30 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)]",
          collapsed ? "w-[60px]" : "w-[224px]",
        )}
      >
        <div className={cn("flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5", collapsed && "justify-center px-0")}>
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="brand-mark">
            {brand.logoInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold text-sidebar-accent-foreground" data-testid="text-company-name">
                {brand.companyName}
              </div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">{brand.productName}</div>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-4">
          {(["w", "g"] as const).map((g) => (
            <div key={g}>
              {!collapsed && <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-sidebar-foreground/45">{t(g === "w" ? "nav.workspace" : "nav.governance")}</div>}
              <ul className="space-y-0.5">
                {NAV.filter((n) => n.group === g).map((n) => {
                  const active = isActive(n.href);
                  const link = (
                    <Link
                      href={n.href}
                      data-testid={`link-nav-${n.href.replace("/", "") || "overview"}`}
                      className={cn(
                        "group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors",
                        active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                        collapsed && "justify-center px-0",
                      )}
                    >
                      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-sidebar-primary" />}
                      <n.icon className={cn("h-[16px] w-[16px] shrink-0", active && "text-sidebar-primary")} strokeWidth={1.75} />
                      {!collapsed && <span className="truncate">{t(n.key)}</span>}
                    </Link>
                  );
                  return (
                    <li key={n.href}>
                      {collapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>{link}</TooltipTrigger>
                          <TooltipContent side="right">{t(n.key)}</TooltipContent>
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
        <div className="border-t border-sidebar-border p-2">
          {!collapsed && (
            <div className="mb-2 rounded-md border border-sidebar-border/80 px-2.5 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-sidebar-foreground/45">{t("nav.today")}</div>
              <div className="text-[12px] text-sidebar-accent-foreground tnum">{fmtDate(TODAY, "full")}</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            data-testid="button-toggle-sidebar"
            className={cn("flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[12px] text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground", collapsed && "justify-center px-0")}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && t("nav.collapse")}
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-5 py-5 lg:px-7" key={location.split("?")[0]}>
          {children}
        </main>
      </div>
    </div>
  );
}

function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur-md lg:px-7">
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        data-testid="button-open-search"
        className="flex h-8 min-w-0 max-w-[420px] flex-1 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-left text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{t("header.search")}</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] md:inline">Ctrl K</kbd>
      </button>
      <div className="ml-auto flex items-center gap-1.5">
        <LangToggle />
        <Notifications />
        <div className="mx-1 h-6 w-px bg-border" />
        <RoleSwitcher />
        <UserMenu />
      </div>
      <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}

function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-card p-0.5 text-[11px] font-semibold" role="group" aria-label={t("header.language")}>
      {(["en", "fr"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          data-testid={`button-lang-${l}`}
          className={cn("h-full rounded px-2 uppercase tracking-wide transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Notifications() {
  const { ws, actions } = useWorkspace();
  const { t, tx, fmtDate, fmtDateTime } = useI18n();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = ws.notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" data-testid="button-notifications" aria-label={t("header.notifications")}>
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="pop absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-background" data-testid="indicator-unread" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <span className="text-[13px] font-semibold">{t("header.notifications")}</span>
          <button type="button" className="text-[11.5px] font-medium text-primary hover:underline disabled:opacity-40" disabled={unread === 0} onClick={actions.markAllRead} data-testid="button-mark-all-read">
            {t("header.markAllRead")}
          </button>
        </div>
        <ul className="stagger max-h-[360px] overflow-y-auto py-1">
          {ws.notifications.length === 0 && <li className="px-3 py-6 text-center text-[12.5px] text-muted-foreground">{t("header.noNotifications")}</li>}
          {[...ws.notifications]
            .sort((a, b) => b.at.localeCompare(a.at))
            .map((n) => {
              const params = { ...n.params };
              if (params.date) params.date = fmtDate(params.date, "dayMonth");
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    data-testid={`notification-${n.id}`}
                    onClick={() => {
                      actions.markRead(n.id);
                      setOpen(false);
                      navigate(n.href);
                    }}
                    className="flex w-full gap-2.5 px-3 py-2.5 text-left hover:bg-muted/60"
                  >
                    <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                    <span className="min-w-0">
                      <span className={cn("block text-[12.5px] leading-snug", !n.read && "font-medium")}>{tx(n.key, params)}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground tnum">{fmtDateTime(n.at)}</span>
                    </span>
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
  const { ws, me, actions } = useWorkspace();
  const { t, tx } = useI18n();
  const { toast } = useToast();
  const users = ws.people.filter((p) => APP_USER_IDS.includes(p.id));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex h-9 items-center gap-2 rounded-md px-1.5 text-left hover:bg-muted" data-testid="button-role-switcher">
          <PersonAvatar name={`${me.firstName} ${me.lastName}`} size={28} />
          <span className="hidden min-w-0 leading-tight md:block">
            <span className="block truncate text-[12.5px] font-semibold" data-testid="text-current-person">
              {me.firstName} {me.lastName}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">{tx(`role.${me.roleId}`)}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[290px]">
        <DropdownMenuLabel className="label-caps">{t("header.switchPerson")}</DropdownMenuLabel>
        {users.map((p) => (
          <DropdownMenuItem
            key={p.id}
            data-testid={`option-person-${p.id}`}
            className="gap-2.5 py-2"
            onSelect={() => {
              if (p.id === me.id) return;
              actions.switchPerson(p.id);
              toast({ title: t("roleSwitch.toast", { name: `${p.firstName} ${p.lastName}` }), description: tx(`role.${p.roleId}`) });
            }}
          >
            <PersonAvatar name={`${p.firstName} ${p.lastName}`} size={26} tone={p.id === me.id ? "gold" : "navy"} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[12.5px] font-medium">
                {p.firstName} {p.lastName}
              </span>
              <span className="block text-[11px] text-muted-foreground">{tx(`role.${p.roleId}`)}</span>
            </span>
            {p.id === me.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { me, actions } = useWorkspace();
  const { t, tx } = useI18n();
  const { toast } = useToast();
  const perm = usePerm();
  const [confirm, setConfirm] = useState(false);
  const p = perm("workspace.reset");
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" data-testid="button-user-menu">
            <UserRound className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[260px]">
          <div className="px-2 py-2">
            <div className="label-caps">{t("header.signedInAs")}</div>
            <div className="mt-1 text-[13px] font-semibold">
              {me.firstName} {me.lastName}
            </div>
            <div className="text-[11.5px] text-muted-foreground" data-testid="text-current-email">
              {emailFor(me.firstName, me.lastName)}
            </div>
            <div className="text-[11.5px] text-muted-foreground">{tx(`role.${me.roleId}`)}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!p.allowed} onSelect={() => setConfirm(true)} data-testid="button-reset-workspace" className="gap-2 text-[12.5px]">
            <RotateCcw className="h-3.5 w-3.5" /> {t("header.resetWorkspace")}
          </DropdownMenuItem>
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
            <AlertDialogAction
              data-testid="button-confirm-reset"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                actions.resetWorkspace();
                toast({ title: t("reset.done"), description: t("reset.doneBody") });
              }}
            >
              {t("reset.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { ws } = useWorkspace();
  const { t, tx, fmtDate, fmtMoney } = useI18n();
  const [, navigate] = useLocation();
  const go = (href: string) => {
    onOpenChange(false);
    navigate(href);
  };
  const accName = (id: string) => ws.accounts.find((a) => a.id === id)?.name ?? "";
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t("header.search")} data-testid="input-global-search" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{t("search.empty")}</CommandEmpty>
        <CommandGroup heading={t("search.group.accounts")}>
          {ws.accounts.map((a) => (
            <CommandItem key={a.id} value={`account ${a.name} ${a.city}`} onSelect={() => go(`/accounts/${a.id}`)} className="gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span>{a.name}</span>
              <span className="ml-auto text-[11px] text-muted-foreground">{a.city}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t("search.group.deals")}>
          {ws.deals.map((d) => (
            <CommandItem key={d.id} value={`deal ${d.name} ${accName(d.accountId)}`} onSelect={() => go(`/accounts/${d.accountId}`)} className="gap-2">
              <Briefcase className="h-4 w-4 text-muted-foreground" />
              <span>{d.name}</span>
              <span className="ml-auto text-[11px] text-muted-foreground tnum">{fmtMoney(d.amountEur)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t("search.group.stakeholders")}>
          {ws.stakeholders.map((s) => (
            <CommandItem key={s.id} value={`stakeholder ${s.name} ${s.role} ${accName(s.accountId)}`} onSelect={() => go(`/accounts/${s.accountId}?tab=stakeholders`)} className="gap-2">
              <UserRound className="h-4 w-4 text-muted-foreground" />
              <span>{s.name}</span>
              <span className="ml-auto truncate text-[11px] text-muted-foreground">
                {s.role} · {accName(s.accountId)}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t("search.group.meetings")}>
          {ws.meetings.map((m) => (
            <CommandItem key={m.id} value={`meeting ${m.title} ${accName(m.accountId)}`} onSelect={() => go(`/meetings?meeting=${m.id}`)} className="gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span>
                {accName(m.accountId)} · {m.title}
              </span>
              <span className="ml-auto text-[11px] text-muted-foreground tnum">{fmtDate(m.date)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t("search.group.briefs")}>
          {ws.briefs.map((b) => {
            const m = ws.meetings.find((x) => x.id === b.meetingId);
            const v = latestVersion(b);
            return (
              <CommandItem key={b.id} value={`brief ${accName(b.accountId)} ${m?.title ?? ""}`} onSelect={() => go(`/briefs?meeting=${b.meetingId}`)} className="gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span>
                  {accName(b.accountId)} · {m?.title}
                </span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  v{v?.version} · {v ? tx(`status.${v.status}`) : ""}
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
