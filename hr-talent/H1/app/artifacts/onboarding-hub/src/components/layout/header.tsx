import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Bell, BookOpen, Check, ChevronDown, FileText, RotateCcw, Search, UserRound } from "lucide-react";
import { toast } from "sonner";
import { brand, emailFor } from "@/config/brand";
import { HANDBOOK_SECTIONS, HIRES, NOTIFICATIONS, PEOPLE } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { useStarterDrawer } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PersonAvatar, StatusBadgeInline } from "./header-bits";

export function Header() {
  const { t, fmt, tv, lang, setLang } = useT();
  const ws = useWorkspace();
  const { me, data } = ws;
  const [, setLocation] = useLocation();
  const drawer = useStarterDrawer();
  const [searchOpen, setSearchOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (id: string, tab?: "handbook") => { setSearchOpen(false); drawer.open(id, tab); };
  const unread = data.notificationsRead ? 0 : NOTIFICATIONS.length;
  const notifText = (n: (typeof NOTIFICATIONS)[number]) => {
    switch (n.type) {
      case "missingBuddy": return [t("notif_missingBuddy", n.params), t("notif_missingBuddyBody")];
      case "safety": return [t("notif_safety", n.params), t("notif_safetyBody")];
      case "plansDue": return [t("notif_plansDue", n.params), t("notif_plansDueBody")];
      default: return [t("notif_workday"), t("notif_workdayBody", { count: n.params.count, time: fmt(n.params.time, "time") })];
    }
  };

  return (
    <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-5 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <button onClick={() => setSearchOpen(true)} data-testid="button-open-search"
        className="group flex items-center gap-2 h-9 w-full max-w-[420px] rounded-lg border bg-card px-3 text-[13px] text-muted-foreground hover:border-primary/30 transition-colors">
        <Search className="size-4" />
        <span className="flex-1 text-left truncate">{t("search_placeholder")}</span>
        <kbd className="hidden md:inline rounded border bg-muted px-1.5 text-[10px] font-medium">Ctrl K</kbd>
      </button>
      <div className="flex-1" />

      <div className="flex items-center rounded-lg border bg-card p-0.5" role="group" aria-label={t("lang_label")}>
        {(["en", "fr"] as const).map((l) => (
          <button key={l} onClick={() => setLang(l)} data-testid={`button-lang-${l}`}
            className={cn("h-7 px-2.5 rounded-md text-[11px] font-semibold uppercase tracking-wide transition-colors",
              lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {l}
          </button>
        ))}
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
            <Bell className="size-[18px]" />
            {unread > 0 && <span className="absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground ring-2 ring-background">{unread}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[360px] p-0">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <span className="text-sm font-semibold">{t("notif_title")}</span>
            {unread > 0 ? (
              <button className="text-xs text-primary hover:underline" onClick={ws.markNotificationsRead} data-testid="button-mark-read">{t("notif_markRead")}</button>
            ) : <span className="text-xs text-muted-foreground flex items-center gap-1"><Check className="size-3" />{t("notif_allRead")}</span>}
          </div>
          <ul className="divide-y">
            {NOTIFICATIONS.map((n) => {
              const [title, body] = notifText(n);
              return (
                <li key={n.id}>
                  <button onClick={() => setLocation(n.href)} data-testid={`notification-${n.id}`}
                    className="w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex gap-3">
                    <span className={cn("mt-1.5 size-2 rounded-full shrink-0", data.notificationsRead ? "bg-transparent" : "bg-accent")} />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">{title}</span>
                      <span className="block text-xs text-muted-foreground mt-0.5">{body}</span>
                      <span className="block text-[11px] text-muted-foreground/80 mt-1 tabular">{fmt(n.ts, "datetime")}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button data-testid="button-role-switcher" className="flex items-center gap-2 h-9 rounded-lg border bg-card pl-1.5 pr-2.5 hover:border-primary/30 transition-colors">
            <PersonAvatar name={me.name} />
            <span className="text-left leading-tight hidden lg:block">
              <span className="block text-[12.5px] font-medium">{me.name}</span>
              <span className="block text-[10.5px] text-muted-foreground">{t(`role_${me.role}`)}</span>
            </span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="text-[11px] uppercase tracking-wide text-muted-foreground">{t("role_switch")}</DropdownMenuLabel>
          {PEOPLE.map((p) => (
            <DropdownMenuItem key={p.id} onClick={() => ws.switchPerson(p.id)} data-testid={`menu-role-${p.id}`} className="gap-2.5 py-2">
              <PersonAvatar name={p.name} />
              <span className="flex-1 leading-tight">
                <span className="block text-[13px] font-medium">{p.name}</span>
                <span className="block text-[11px] text-muted-foreground">{t(`role_${p.role}`)}</span>
              </span>
              {p.id === me.id && <Check className="size-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" data-testid="button-user-menu"><UserRound className="size-[18px]" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <div className="px-3 py-2.5">
            <div className="text-[11px] text-muted-foreground">{t("user_signedAs")}</div>
            <div className="text-sm font-semibold mt-0.5" data-testid="text-user-name">{me.name}</div>
            <div className="text-xs text-muted-foreground">{emailFor(me.name)}</div>
            <div className="mt-1.5"><StatusBadgeInline>{t(`role_${me.role}`)}</StatusBadgeInline></div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setResetOpen(true)} data-testid="menu-reset" className="gap-2 text-destructive focus:text-destructive">
            <RotateCcw className="size-4" />{t("user_reset")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("reset_title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("reset_body")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-reset" className="bg-destructive text-destructive-foreground"
              onClick={() => { ws.reset(); toast.success(t("toast_reset")); }}>
              {t("reset_confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder={t("search_placeholder")} data-testid="input-global-search" />
        <CommandList>
          <CommandEmpty>{t("search_empty")}</CommandEmpty>
          <CommandGroup heading={t("search_starters")}>
            {HIRES.map((h) => (
              <CommandItem key={h.id} value={`${h.id} ${h.name} ${h.role} ${tv(h.role)} ${h.site} ${h.manager}`} onSelect={() => go(h.id)} className="gap-2.5">
                <PersonAvatar name={h.name} size="sm" />
                <span className="font-medium">{h.name}</span>
                <span className="text-xs text-muted-foreground">{h.id} · {tv(h.role)} · {h.site}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t("search_sections")}>
            {HANDBOOK_SECTIONS.map((s) => (
              <CommandItem key={s.title} value={`${s.title} ${s.body}`} onSelect={() => go(HIRES[0].id, "handbook")} className="gap-2.5">
                <BookOpen className="size-4 text-primary" />
                <span className="font-medium">{s.title}</span>
                <span className="text-xs text-muted-foreground truncate">{s.body}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {data.answers.length > 0 && (
            <CommandGroup heading={t("search_answers")}>
              {data.answers.map((a) => (
                <CommandItem key={a.id} value={`${a.id} ${a.question} ${a.answer}`} onSelect={() => go(a.hireId, "handbook")} className="gap-2.5">
                  <FileText className="size-4 text-primary" />
                  <span className="font-medium">{a.id}</span>
                  <span className="text-xs text-muted-foreground truncate">{a.question}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
      <span className="sr-only">{brand.appName}</span>
    </header>
  );
}
