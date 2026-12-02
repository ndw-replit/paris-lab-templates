import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Bell, BookOpen, Check, ChevronDown, FileText, RotateCcw, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Initials } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { emailFor } from "@/config/brand";
import { APP_TODAY, HANDBOOK, PEOPLE } from "@/data/seed";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/types";

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const { t } = useT();
  const { state } = useStore();
  const [, navigate] = useLocation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => { setOpen(false); navigate(href); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="button-search"
        className="flex h-9 w-full max-w-[380px] items-center gap-2 rounded-md border border-border bg-card px-3 text-[13px] text-muted-foreground transition-colors hover:border-primary/30">
        <Search className="h-4 w-4" />
        <span className="flex-1 truncate text-left">{t("header.search")}</span>
        <kbd className="rounded border border-border bg-muted px-1.5 font-mono text-[10.5px]">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t("search.hint")} data-testid="input-search" />
        <CommandList>
          <CommandEmpty>{t("search.empty")}</CommandEmpty>
          <CommandGroup heading={t("search.requests")}>
            {state.requests.map((r) => (
              <CommandItem key={r.id} value={`${r.id} ${r.employee} ${t(`type.${r.type}`)} ${r.sourceText}`} onSelect={() => go(`/requests?request=${r.id}`)} data-testid={`search-request-${r.id}`}>
                <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="id-mono mr-2 text-primary">{r.id}</span>
                <span className="flex-1">{r.employee}</span>
                <span className="text-[11.5px] text-muted-foreground">{t(`type.${r.type}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.handbook")}>
            {HANDBOOK.map((s) => (
              <CommandItem key={s.id} value={`handbook ${t(`section.${s.id}`)} ${s.text}`} onSelect={() => go(`/requests?type=${s.id}`)}>
                <BookOpen className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="mr-2 font-medium">{t(`section.${s.id}`)}</span>
                <span className="truncate text-[11.5px] text-muted-foreground">{s.text}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search.people")}>
            {PEOPLE.map((p) => (
              <CommandItem key={p.id} value={`person ${p.name} ${t(`role.${p.roleId}`)}`} onSelect={() => go("/admin?tab=roles")}>
                <User className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{p.name}</span>
                <span className="text-[11.5px] text-muted-foreground">{t(`role.${p.roleId}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

function Notifications() {
  const { t, fmtTime } = useT();
  const { state, markAllRead, markRead } = useStore();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9" data-testid="button-notifications" aria-label={t("header.notifications")}>
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent ring-2 ring-background" data-testid="dot-unread" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <p className="text-[13px] font-semibold">{t("header.notifications")}</p>
          <button type="button" disabled={unread === 0} onClick={markAllRead} className="text-[12px] font-medium text-primary disabled:text-muted-foreground" data-testid="button-mark-all-read">
            {unread === 0 ? t("header.allRead") : t("header.markAllRead")}
          </button>
        </div>
        <ul>
          {state.notifications.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => { markRead(n.id); setOpen(false); navigate(n.href); }} data-testid={`notification-${n.id}`}
                className="flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors last:border-0 hover:bg-muted/60">
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-accent")} />
                <span className="flex-1">
                  <span className={cn("block text-[12.5px] leading-snug", n.read ? "text-muted-foreground" : "text-foreground")}>{t(`notif.${n.id}`)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmtTime(n.at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function LanguageToggle() {
  const { lang, setLang, t } = useT();
  const { toast } = useToast();
  const set = (l: Lang) => {
    if (l === lang) return;
    setLang(l);
    toast({ title: l === "fr" ? "Langue : français" : "Language: English" });
  };
  return (
    <div className="flex h-8 items-center rounded-md border border-border bg-card p-0.5" role="group" aria-label={t("header.language")}>
      {(["en", "fr"] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => set(l)} data-testid={`button-lang-${l}`}
          className={cn("h-7 rounded px-2 text-[11.5px] font-semibold uppercase transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function RoleSwitcher() {
  const { t } = useT();
  const { me, switchPerson } = useStore();
  const { toast } = useToast();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="button-role-switcher"
          className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-left transition-colors hover:border-primary/30">
          <span className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t("header.actingAs")}</span>
          <span className="text-[12.5px] font-semibold text-primary">{t(`role.${me.roleId}`)}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("header.switchRole")}</DropdownMenuLabel>
        {PEOPLE.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => { if (p.id !== me.id) { switchPerson(p.id); toast({ title: t("toast.roleSwitched", { name: p.name }), description: t(`role.${p.roleId}`) }); } }}
            className="gap-3 py-2" data-testid={`option-person-${p.id}`}>
            <Initials name={p.name} />
            <span className="flex-1">
              <span className="block text-[13px] font-medium">{p.name}</span>
              <span className="block text-[11.5px] text-muted-foreground">{t(`role.${p.roleId}`)}</span>
            </span>
            {p.id === me.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { t } = useT();
  const { me, reset } = useStore();
  const { toast } = useToast();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="rounded-full ring-offset-2 ring-offset-background transition-shadow hover:ring-2 hover:ring-accent" data-testid="button-user-menu" aria-label={t("header.userMenu")}>
            <Initials name={me.name} className="h-8 w-8 bg-primary text-primary-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="px-2 py-2">
            <p className="text-[13px] font-semibold" data-testid="text-user-name">{me.name}</p>
            <p className="text-[12px] text-muted-foreground">{t(`role.${me.roleId}`)}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground" data-testid="text-user-email">{emailFor(me.name)}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setConfirm(true)} className="gap-2 text-destructive focus:text-destructive" data-testid="button-reset-workspace">
            <RotateCcw className="h-4 w-4" /> {t("header.resetWorkspace")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("header.resetTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("header.resetBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { reset(); toast({ title: t("toast.reset"), description: t("toast.resetDesc") }); }} data-testid="button-confirm-reset">
              {t("header.resetWorkspace")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function Header() {
  const { fmtDate } = useT();
  const today = new Date(APP_TODAY.year, APP_TODAY.monthIndex, APP_TODAY.day);
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-6 backdrop-blur xl:px-8">
      <GlobalSearch />
      <div className="flex-1" />
      <span className="hidden whitespace-nowrap text-[12px] text-muted-foreground lg:inline" data-testid="text-today">
        {fmtDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      </span>
      <Notifications />
      <RoleSwitcher />
      <LanguageToggle />
      <UserMenu />
    </header>
  );
}
