import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import {
  Bell,
  Boxes,
  CalendarRange,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  Gauge,
  History,
  RotateCcw,
  Search,
  Settings2,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { brand, emailFor } from "@/config/brand";
import { ASSETS, PEOPLE, VEHICLES } from "@/data/seed";
import { TOMORROW, formatDate, formatTime, minutesToDeadline } from "@/lib/clock";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { markNotifsRead, personById, resetWorkspace, setLang, switchPerson, useAppState, useEvaluation } from "@/store";
import { translate, useT, type TKey } from "@/i18n/translations";
import { Initials, formatRemaining } from "@/components/kit";

const NAV: { href: string; key: TKey; icon: typeof Gauge }[] = [
  { href: "/", key: "nav.overview", icon: Gauge },
  { href: "/board", key: "nav.board", icon: CalendarRange },
  { href: "/resources", key: "nav.resources", icon: Users },
  { href: "/fixes", key: "nav.fixes", icon: ClipboardCheck },
  { href: "/audit", key: "nav.audit", icon: History },
  { href: "/admin", key: "nav.admin", icon: Settings2 },
];

function useMinuteTick() {
  const [, set] = useState(0);
  useEffect(() => {
    const i = setInterval(() => set((x) => x + 1), 30000);
    return () => clearInterval(i);
  }, []);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("kestrel-dispatch-board:sidebar") === "1");
  const [loc] = useLocation();
  const t = useT();
  const { lang } = useAppState();
  useMinuteTick();
  const mins = minutesToDeadline();

  useEffect(() => {
    localStorage.setItem("kestrel-dispatch-board:sidebar", collapsed ? "1" : "0");
  }, [collapsed]);

  return (
    <div className="grain flex min-h-[100dvh] w-full bg-background">
      <aside
        className={cn(
          "sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out",
          collapsed ? "w-[60px]" : "w-[224px]",
        )}
      >
        <div className={cn("flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5", collapsed && "justify-center px-0")}>
          <div className="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">
            {brand.logoInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold text-white/95">{brand.companyName}</div>
              <div className="truncate text-[11px] text-sidebar-primary">{brand.appName}</div>
            </div>
          )}
        </div>
        {!collapsed && <div className="px-4 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{t("nav.section")}</div>}
        <nav className={cn("flex flex-1 flex-col gap-0.5 px-2", collapsed && "pt-3")}>
          {NAV.map((n) => {
            const active = n.href === "/" ? loc === "/" : loc.startsWith(n.href);
            const link = (
              <Link
                key={n.href}
                href={n.href}
                data-testid={`link-nav-${n.href.replace("/", "") || "overview"}`}
                className={cn(
                  "group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] font-medium transition-colors",
                  active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                <span className={cn("absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-sidebar-primary transition-opacity", active ? "opacity-100" : "opacity-0")} />
                <n.icon className={cn("size-[17px] shrink-0", active && "text-sidebar-primary")} />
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
        </nav>
        {!collapsed && (
          <div className="mx-3 mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
            <div className="text-[10.5px] uppercase tracking-wider text-sidebar-foreground/55">{t("nav.deadlineLabel")}</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-xl font-semibold text-sidebar-primary">18:00</span>
              <span className={cn("text-[11px]", mins < 0 ? "text-[hsl(4_80%_70%)]" : "text-sidebar-foreground/70")}>
                {mins < 0 ? t("common.passedDeadline") : formatRemaining(mins, lang)}
              </span>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-10 items-center justify-center gap-2 border-t border-sidebar-border text-[12px] text-sidebar-foreground/60 transition-colors hover:text-white"
          data-testid="button-toggle-sidebar"
          aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          {!collapsed && t("nav.collapse")}
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="min-w-0 flex-1 px-5 py-5 xl:px-7">{children}</main>
      </div>
    </div>
  );
}

function Header() {
  const t = useT();
  const { lang } = useAppState();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-5 backdrop-blur xl:px-7">
      <div className="hidden min-w-0 items-center gap-2 lg:flex">
        <span className="truncate text-[12.5px] text-muted-foreground">
          {t("header.today")} · <span className="font-medium text-foreground">{formatDate("2026-11-27", lang)}</span>
        </span>
      </div>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-2">
        <LangToggle />
        <Notifications />
        <PersonSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}

function LangToggle() {
  const { lang } = useAppState();
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-card p-0.5 text-[11px] font-semibold" data-testid="toggle-language">
      {(["en", "fr"] as const).map((l) => (
        <button
          key={l}
          onClick={() => {
            if (l === lang) return;
            setLang(l);
            toast.success(translate(l, "toast.lang"));
          }}
          className={cn("h-full rounded px-2 uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          data-testid={`button-lang-${l}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function PersonSwitcher() {
  const t = useT();
  const { personId, lang } = useAppState();
  const me = personById(personId);
  return (
    <Select
      value={personId}
      onValueChange={(v) => {
        switchPerson(v);
        const p = personById(v);
        toast.success(translate(lang, "toast.roleSwitched", { name: p.name, role: translate(lang, `role.${p.role}` as TKey) }));
      }}
    >
      <SelectTrigger className="h-9 w-auto gap-2 border-border bg-card pl-1.5 pr-2 text-left" data-testid="select-person">
        <div className="flex min-w-0 items-center gap-2">
          <Initials name={me.name} />
          <div className="hidden min-w-0 flex-col leading-tight xl:flex">
            <div className="truncate text-[12px] font-semibold">{me.name}</div>
            <div className="truncate text-[10.5px] text-muted-foreground">{t(`role.${me.role}` as TKey)}</div>
          </div>
        </div>
      </SelectTrigger>
      <SelectContent align="end">
        <div className="px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("header.switchPerson")}</div>
        {PEOPLE.map((p) => (
          <SelectItem key={p.id} value={p.id} data-testid={`option-person-${p.id}`}>
            <span className="flex flex-col leading-tight">
              <span className="text-[12.5px] font-medium">{p.name}</span>
              <span className="text-[11px] text-muted-foreground">{t(`role.${p.role}` as TKey)}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function UserMenu() {
  const t = useT();
  const { personId } = useAppState();
  const me = personById(personId);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground" data-testid="button-user-menu" aria-label="menu">
            <Settings2 className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
            <Initials name={me.name} className="size-9" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-semibold">{me.name}</span>
              <span className="block truncate text-[11px] font-normal text-muted-foreground">{emailFor(me.name)}</span>
              <span className="mt-0.5 block truncate text-[11px] font-medium text-primary">{t(`role.${me.role}` as TKey)}</span>
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-fail focus:text-fail" data-testid="menu-reset-workspace">
            <RotateCcw className="size-4" />
            {t("header.resetWorkspace")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary">{t("header.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("header.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              data-testid="button-confirm-reset"
              onClick={() => {
                resetWorkspace();
                toast.success(t("toast.reset"));
              }}
            >
              {t("header.resetConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function Notifications() {
  const t = useT();
  const { proposals, integrations, readNotifs, audit, lang } = useAppState();
  const ev = useEvaluation(TOMORROW);
  const [, setLoc] = useLocation();
  const items = useMemo(() => {
    const conf = Object.values(ev).filter((e) => e.conflict).length;
    const list: { id: string; text: string; href: string; ts: string; tone: "fail" | "info" | "warn" | "ok" }[] = [];
    list.push(
      conf > 0
        ? { id: `conf-${conf}`, text: t("notif.conflicts", { n: conf }), href: "/board", ts: "", tone: "fail" }
        : { id: "conf-0", text: t("notif.noConflicts"), href: "/board", ts: "", tone: "ok" },
    );
    const decided = [...audit].reverse().find((a) => a.action === "approve" || a.action === "reject");
    if (decided)
      list.push({
        id: `dec-${decided.id}`,
        text: t(decided.action === "approve" ? "notif.approved" : "notif.rejected", { id: decided.record, name: personById(decided.personId).name }),
        href: `/fixes?fix=${decided.record}`,
        ts: decided.ts,
        tone: decided.action === "approve" ? "ok" : "warn",
      });
    proposals
      .filter((p) => p.status === "submitted")
      .slice(-2)
      .forEach((p) =>
        list.push({ id: `sub-${p.id}-${p.updatedAt}`, text: t("notif.submitted", { id: p.id, name: personById(p.lastEditedBy).name }), href: `/fixes?fix=${p.id}`, ts: p.updatedAt, tone: "info" }),
      );
    const sap = integrations.find((i) => i.id === "sap");
    if (sap) list.push({ id: `sap-${sap.lastSync}`, text: t("notif.sync", { name: "SAP" }), href: "/admin", ts: sap.lastSync, tone: "ok" });
    list.push({ id: "gmail-triage", text: t("notif.gmail"), href: "/admin", ts: integrations.find((i) => i.id === "gmail")?.lastSync ?? "", tone: "warn" });
    return list.slice(0, 5);
  }, [ev, proposals, integrations, audit, t]);
  const unread = items.filter((i) => !readNotifs.includes(i.id)).length;
  const tone = { fail: "bg-fail", info: "bg-primary", warn: "bg-pending", ok: "bg-pass" };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground" data-testid="button-notifications" aria-label={t("header.notifications")}>
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-fail px-1 text-[9.5px] font-bold text-white ring-2 ring-background" data-testid="badge-unread">
              {unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
          <span className="text-[13px] font-semibold text-primary">{t("header.notifications")}</span>
          <button
            className="text-[11.5px] font-medium text-primary underline-offset-2 hover:underline disabled:text-muted-foreground disabled:no-underline"
            disabled={unread === 0}
            onClick={() => markNotifsRead(items.map((i) => i.id))}
            data-testid="button-mark-all-read"
          >
            {t("header.markAllRead")}
          </button>
        </div>
        <ul className="max-h-[360px] overflow-y-auto py-1">
          {items.map((n) => {
            const isUnread = !readNotifs.includes(n.id);
            return (
              <li key={n.id}>
                <button
                  onClick={() => {
                    markNotifsRead([n.id]);
                    setLoc(n.href);
                  }}
                  className="flex w-full items-start gap-2.5 px-3 py-2 text-left hover:bg-muted/60"
                  data-testid={`notif-${n.id}`}
                >
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", tone[n.tone], !isUnread && "opacity-25")} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[12.5px] leading-snug", isUnread ? "font-medium text-foreground" : "text-muted-foreground")}>{n.text}</span>
                    {n.ts && <span className="font-mono text-[10.5px] text-muted-foreground">{formatTime(n.ts, lang)}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {unread === 0 && <div className="border-t border-border px-3 py-2 text-center text-[11.5px] text-muted-foreground">{t("header.noNotifs")}</div>}
      </PopoverContent>
    </Popover>
  );
}

function GlobalSearch() {
  const t = useT();
  const { jobs, crews, proposals } = useAppState();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [, setLoc] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { group: TKey; id: string; label: string; sub: string; href: string; icon: typeof Gauge }[] = [];
    for (const j of jobs)
      if (`${j.id} ${j.site} ${j.area} ${j.skill} ${j.crewId ?? ""}`.toLowerCase().includes(s))
        out.push({ group: "search.job", id: j.id, label: j.id, sub: `${j.site} · ${j.date.slice(8)}/${j.date.slice(5, 7)} ${j.start}`, href: `/board?date=${j.date}&job=${j.id}`, icon: Wrench });
    for (const c of crews)
      if (`${c.id} ${c.lead} ${c.area} ${c.skill}`.toLowerCase().includes(s))
        out.push({ group: "search.crew", id: c.id, label: c.name, sub: `${c.area} · ${c.lead}`, href: `/resources?crew=${encodeURIComponent(c.id)}`, icon: Users });
    for (const v of [...VEHICLES.map((v) => ({ id: v.id, sub: `${v.model} · ${v.plate}` })), { id: "RENTAL-VAN", sub: t("ext.RENTAL-VAN.label") }])
      if (`${v.id} ${v.sub}`.toLowerCase().includes(s)) {
        const crew = crews.find((c) => c.vehicleId === v.id) ?? (v.id === "RENTAL-VAN" ? crews.find((c) => c.id === "Crew D") : undefined);
        out.push({ group: "search.vehicle", id: v.id, label: v.id, sub: `${v.sub}${crew ? ` · ${crew.name}` : ""}`, href: crew ? `/resources?crew=${encodeURIComponent(crew.id)}` : "/resources", icon: Truck });
      }
    for (const a of ASSETS)
      if (`${a.id} ${a.type} ${a.area}`.toLowerCase().includes(s))
        out.push({ group: "search.asset", id: a.id, label: `${a.id} · ${t(`assetType.${a.type}` as TKey)}`, sub: a.site, href: `/resources?asset=${a.id}`, icon: Boxes });
    for (const p of proposals)
      if (`${p.id} ${p.jobIds.join(" ")} ${p.proposedCrewId ?? ""} ${p.proposedVehicleId ?? ""}`.toLowerCase().includes(s))
        out.push({ group: "search.fix", id: p.id, label: p.id, sub: p.jobIds.join(", "), href: `/fixes?fix=${p.id}`, icon: ClipboardCheck });
    return out.slice(0, 14);
  }, [q, jobs, crews, proposals, t]);

  const go = (href: string) => {
    setLoc(href);
    setOpen(false);
    setQ("");
    inputRef.current?.blur();
  };

  return (
    <Popover open={open && q.trim().length > 0} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="relative w-full max-w-[420px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) go(results[0].href);
              if (e.key === "Escape") setOpen(false);
            }}
            placeholder={t("header.search")}
            className="h-9 w-full rounded-md border border-border bg-card pl-8 pr-12 text-[12.5px] outline-none transition-shadow placeholder:text-muted-foreground/80 focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
            data-testid="input-global-search"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground md:block">Ctrl K</kbd>
        </div>
      </PopoverAnchor>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[340px] p-1" onOpenAutoFocus={(e) => e.preventDefault()}>
        {q.trim().length < 2 ? (
          <div className="px-3 py-4 text-center text-[12px] text-muted-foreground">{t("header.searchHint")}</div>
        ) : results.length === 0 ? (
          <div className="px-3 py-4 text-center text-[12px] text-muted-foreground">{t("header.searchEmpty")}</div>
        ) : (
          <ul className="max-h-[380px] overflow-y-auto">
            {results.map((r, i) => (
              <li key={`${r.group}-${r.id}`}>
                {(i === 0 || results[i - 1].group !== r.group) && (
                  <div className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t(r.group)}</div>
                )}
                <button onClick={() => go(r.href)} className="flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left hover:bg-muted" data-testid={`search-result-${r.id}`}>
                  <r.icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">
                    <span className="block font-mono text-[12px] font-semibold text-primary">{r.label}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{r.sub}</span>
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
