import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Bell, ChevronsLeft, ChevronsRight, ClipboardCheck, History, LayoutDashboard, LogOut, Rows3, Search, Settings2 } from "lucide-react";
import { Avatar } from "@/components/common";
import { LineDrawer } from "@/components/line-drawer";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { brand } from "@/config/brand";
import * as seed from "@/data/seed";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/translations";
import { emailFor, fmtTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import type { UserId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { userById, useWorkspace } from "@/store/workspace";

const NAV = [
  { href: "/", key: "overview", icon: LayoutDashboard },
  { href: "/lines", key: "lines", icon: Rows3 },
  { href: "/review", key: "review", icon: ClipboardCheck },
  { href: "/audit", key: "audit", icon: History },
  { href: "/admin", key: "admin", icon: Settings2 },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("kestrel-sidebar") === "1");
  useEffect(() => localStorage.setItem("kestrel-sidebar", collapsed ? "1" : "0"), [collapsed]);
  const [location] = useLocation();
  const t = useT();
  const ws = useWorkspace();
  const pending = ws.periodReviews.filter((r) => r.status === "submitted").length;

  return (
    <div className="relative z-[1] flex min-h-[100dvh]">
      <aside className={cn("sticky top-0 flex h-[100dvh] shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-out", collapsed ? "w-[60px]" : "w-[220px]")}>
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-[12px] font-bold tracking-tight text-sidebar-primary-foreground" data-testid="img-logo">{brand.logoInitials}</div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[13px] font-semibold">{brand.companyName}</div>
              <div className="truncate text-[10.5px] text-sidebar-foreground/60">{t("nav.workspace")}</div>
            </div>
          )}
        </div>
        <nav className="flex-1 space-y-0.5 px-2 py-3">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = href === "/" ? location === "/" : location.startsWith(href);
            const link = (
              <Link key={href} href={href} data-testid={`link-nav-${key}`} className={cn("group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-[13px] transition-colors", active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground")}>
                <span className={cn("absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary transition-transform duration-300", active ? "scale-y-100" : "scale-y-0")} />
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{t(`nav.${key}`)}</span>}
                {!collapsed && key === "review" && pending > 0 && <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 text-[10.5px] font-semibold text-sidebar-primary-foreground">{pending}</span>}
              </Link>
            );
            return collapsed ? (
              <Tooltip key={href}><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{t(`nav.${key}`)}</TooltipContent></Tooltip>
            ) : link;
          })}
        </nav>
        {!collapsed && (
          <div className="mx-3 mb-3 rounded-md border border-sidebar-border px-3 py-2 text-[11px] text-sidebar-foreground/70">
            <div className="font-medium text-sidebar-foreground">{brand.productName}</div>
            <div>{brand.sites.join(" · ")}</div>
          </div>
        )}
        <button data-testid="button-collapse-sidebar" onClick={() => setCollapsed((c) => !c)} className="flex h-10 items-center gap-2 border-t border-sidebar-border px-4 text-[12px] text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground">
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" />{t("nav.collapse")}</>}
        </button>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-5">{children}</main>
      </div>
      <LineDrawer />
    </div>
  );
}

function Header() {
  const t = useT();
  const ws = useWorkspace();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const lang = ws.data.language;

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((o) => !o); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const notes = [...ws.data.notifications].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const unread = ws.data.notifications.filter((n) => !n.read).length;

  const openRecord = (recordId?: string) => {
    if (!recordId) return;
    const review = ws.data.reviews.find((r) => r.id === recordId);
    if (review) { navigate("/review"); ws.openLine(review.lineId); return; }
    if (recordId.startsWith("RUN-")) navigate("/");
    else navigate("/admin");
  };

  const switchUser = (id: UserId) => {
    if (id === ws.user.id) return;
    ws.switchUser(id);
    const u = userById(id)!;
    toast({ title: t("toast.roleSwitched", { name: u.name }), description: t("toast.roleSwitchedBody", { role: t(`roles.${u.role}`) }) });
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-6 backdrop-blur">
      <div className="hidden min-w-0 lg:block">
        <div className="truncate text-[13px] font-semibold text-primary">{brand.productName}</div>
        <div className="truncate text-[11px] text-muted-foreground">{brand.companyName} · {t(`period.${ws.data.periodId}`)}</div>
      </div>
      <button data-testid="button-search" onClick={() => setSearchOpen(true)} className="mx-auto flex h-9 w-full max-w-[420px] items-center gap-2 rounded-md border border-input bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:border-primary/40">
        <Search className="h-4 w-4" /><span className="truncate">{t("common.search")}</span>
        <kbd className="ml-auto rounded border border-border bg-muted px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-1.5">
        <div className="flex h-8 items-center rounded-md border border-input bg-card p-0.5" role="group" aria-label={t("header.language")}>
          {(["en", "fr"] as const).map((l) => (
            <button key={l} data-testid={`button-lang-${l}`} onClick={() => ws.setLanguage(l)} className={cn("h-full rounded px-2 text-[11.5px] font-semibold uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>

        <Popover open={bellOpen} onOpenChange={setBellOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
              <Bell className="h-4 w-4" />
              {unread > 0 && <span key={unread} className="pop absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold text-accent-foreground">{unread}</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[360px] p-0">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-[13px] font-semibold text-primary">{t("header.notifications")}</span>
              <button className="text-[11.5px] text-muted-foreground hover:text-primary disabled:opacity-40" disabled={unread === 0} onClick={ws.markAllRead} data-testid="button-mark-all-read">{t("header.markAllRead")}</button>
            </div>
            {notes.length === 0 ? <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">{t("header.noNotifications")}</p> : (
              <ul className="max-h-[360px] overflow-y-auto">
                {notes.map((n) => (
                  <li key={n.id}>
                    <button data-testid={`notification-${n.id}`} onClick={() => { ws.markRead(n.id); setBellOpen(false); openRecord(n.recordId); }} className="flex w-full gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors hover:bg-accent/10">
                      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                      <span className="flex-1">
                        <span className={cn("block text-[12.5px] leading-snug", !n.read && "font-medium")}>{t(`notifications.${n.kind}`, n.params)}</span>
                        <span className="text-[11px] text-muted-foreground">{fmtTime(n.at, lang)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button data-testid="button-user-menu" className="flex h-9 items-center gap-2 rounded-md border border-transparent px-1.5 transition-colors hover:border-border hover:bg-card">
              <Avatar initials={ws.user.initials} className="h-7 w-7 bg-primary text-[10.5px] text-primary-foreground" />
              <span className="hidden text-left leading-tight xl:block">
                <span className="block text-[12.5px] font-medium" data-testid="text-current-user">{ws.user.name}</span>
                <span className="block text-[10.5px] text-muted-foreground">{t(`roles.${ws.user.role}`)}</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="font-normal">
              <div className="text-[13px] font-semibold">{ws.user.name}</div>
              <div className="text-[11.5px] text-muted-foreground">{t(`roles.${ws.user.role}`)}</div>
              <div className="font-mono text-[11px] text-muted-foreground">{emailFor(ws.user.name)}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="eyebrow">{t("header.switchPerson")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={ws.user.id} onValueChange={(v) => switchUser(v as UserId)}>
              {seed.users.map((u) => (
                <DropdownMenuRadioItem key={u.id} value={u.id} data-testid={`menu-user-${u.id}`}>
                  <span className="flex flex-col"><span className="text-[13px]">{u.name}</span><span className="text-[11px] text-muted-foreground">{t(`roles.${u.role}`)}</span></span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={!can(ws.user, "reset_workspace").allowed} onSelect={() => setResetOpen(true)} data-testid="menu-reset" className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" />{t("header.resetWorkspace")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={t("common.search")} data-testid="input-search" />
        <CommandList>
          <CommandEmpty>{t("common.noResults")}</CommandEmpty>
          <CommandGroup heading={t("common.reviews")}>
            {ws.data.reviews.map((r) => {
              const l = seed.sourceLines.find((x) => x.line_id === r.lineId)!;
              return (
                <CommandItem key={r.id} value={`${r.id} ${r.lineId} ${l.employee}`} onSelect={() => { setSearchOpen(false); ws.openLine(r.lineId); }}>
                  <span className="font-mono text-xs">{r.id}</span><span className="text-muted-foreground">{r.lineId} · {l.employee}</span><span className={`st st-${r.status} ml-auto`}>{t(`status.${r.status}`)}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t("common.lines")}>
            {seed.sourceLines.map((l) => {
              const ref = seed.enrichment[l.line_id]?.receiptRef;
              return (
                <CommandItem key={l.line_id} value={`${l.line_id} ${l.employee} ${ref ?? ""}`} onSelect={() => { setSearchOpen(false); ws.openLine(l.line_id); }}>
                  <span className="font-mono text-xs">{l.line_id}</span><span>{l.employee}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">{t(`category.${l.category}`)}{ref ? ` · ${ref}` : ""}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("header.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("header.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-reset-confirm" className="bg-destructive text-destructive-foreground" onClick={() => { ws.closeLine(); ws.reset(); toast({ title: t("toast.reset"), description: t("toast.resetBody") }); }}>{t("header.resetConfirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
