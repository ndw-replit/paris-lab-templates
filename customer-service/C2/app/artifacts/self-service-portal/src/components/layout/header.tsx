import { useState } from 'react';
import { useLocation } from 'wouter';
import { AlertTriangle, Bell, CalendarClock, Check, ChevronDown, LibraryBig, RefreshCw, RotateCcw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { brand, emailFor } from '@/config/brand';
import { PEOPLE, TODAY } from '@/data/seed';
import { fmt, useI18n } from '@/i18n/i18n';
import { dictionaries, type Lang } from '@/i18n/translations';
import { useStore } from '@/store/store';
import { Initials } from '@/components/common';
import { GlobalSearch } from './global-search';

function useNotifications() {
  const { t, dateTime, date } = useI18n();
  const { state } = useStore();
  const items: { id: string; icon: typeof Bell; title: string; body?: string; href: string; tone: 'gold' | 'navy' }[] = [];
  state.changeRequests
    .filter((c) => c.status === 'submitted')
    .forEach((c) =>
      items.push({
        id: c.ref,
        icon: CalendarClock,
        title: fmt(t.notif.awaitingReview, { ref: c.ref }),
        body: fmt(t.notif.awaitingReviewBody, { booking: c.bookingRef, date: dateTime(c.submittedAt ?? c.createdAt) }),
        href: `/review-queue?open=${c.ref}`,
        tone: 'gold',
      }),
    );
  state.articles
    .filter((a) => a.status === 'submitted')
    .forEach((a) => items.push({ id: a.ref, icon: LibraryBig, title: fmt(t.notif.articleSubmitted, { ref: a.ref }), body: a.question, href: `/review-queue?open=${a.ref}`, tone: 'gold' }));
  state.integrations
    .filter((i) => i.status === 'warning')
    .forEach((i) =>
      items.push({ id: i.id, icon: AlertTriangle, title: fmt(t.notif.integrationWarning, { name: i.name }), body: i.warningRef ? fmt(t.admin.xeroWarning, { ref: i.warningRef }) : undefined, href: '/admin', tone: 'gold' }),
    );
  const due = state.articles.filter((a) => a.reviewDate === TODAY && (a.status === 'draft' || a.status === 'submitted'));
  if (due.length)
    items.push({ id: 'due', icon: LibraryBig, title: fmt(t.notif.reviewToday, { count: due.length }), body: `${due.map((a) => a.ref).join(', ')} · ${fmt(t.notif.reviewTodayBody, { date: date(TODAY) })}`, href: '/help-content', tone: 'navy' });
  state.integrations
    .filter((i) => i.status === 'syncing')
    .forEach((i) => items.push({ id: `${i.id}-s`, icon: RefreshCw, title: fmt(t.notif.integrationSyncing, { name: i.name }), href: '/admin', tone: 'navy' }));
  return items.slice(0, 5);
}

export function Header() {
  const { t, lang, setLang } = useI18n();
  const { person, switchPerson, resetWorkspace } = useStore();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [resetOpen, setResetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifications = useNotifications();

  const changeLang = (l: Lang) => {
    if (l === lang) return;
    setLang(l);
    toast({ title: dictionaries[l].header.languageChanged });
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-5 backdrop-blur-md">
      <div className="hidden shrink-0 items-center gap-2 pr-2 xl:flex">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{brand.shortName}</span>
        <span className="h-3 w-px bg-border" />
        <span className="text-[12px] text-muted-foreground">{t.app.governance}</span>
      </div>
      <div className="flex min-w-0 flex-1">
        <GlobalSearch />
      </div>

      <Popover open={notifOpen} onOpenChange={setNotifOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={t.header.notifications}
            data-testid="button-notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
          >
            <Bell className="h-[18px] w-[18px]" />
            {notifications.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground ring-2 ring-background">
                {notifications.length}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[360px] p-0">
          <div className="border-b border-border px-4 py-3 text-sm font-semibold">{t.header.notifications}</div>
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">{t.header.noNotifications}</p>
          ) : (
            <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    data-testid={`notification-${n.id}`}
                    onClick={() => {
                      setNotifOpen(false);
                      navigate(n.href);
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/60"
                  >
                    <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', n.tone === 'gold' ? 'bg-accent/35 text-accent-foreground' : 'bg-secondary text-primary')}>
                      <n.icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium leading-snug text-foreground">{n.title}</span>
                      {n.body && <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{n.body}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PopoverContent>
      </Popover>

      <div className="flex h-8 items-center rounded-lg border border-border bg-card p-0.5" role="group" aria-label={t.header.language}>
        {(['en', 'fr'] as Lang[]).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => changeLang(l)}
            data-testid={`button-lang-${l}`}
            className={cn(
              'h-7 rounded-md px-2.5 text-[11px] font-semibold uppercase tracking-wider transition-all',
              lang === l ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-primary',
            )}
          >
            {l}
          </button>
        ))}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            data-testid="button-role-switcher"
            className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card pl-1 pr-2 transition-colors hover:border-primary/30"
          >
            <Initials name={person.name} />
            <span className="hidden min-w-0 text-left leading-tight lg:block">
              <span className="block max-w-[140px] truncate text-[12px] font-semibold text-foreground" data-testid="text-current-person">{person.name}</span>
              <span className="block max-w-[140px] truncate text-[10px] text-muted-foreground">{t.roles[person.role]}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <div className="px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{t.header.signedInAs}</div>
            <div className="mt-1 text-sm font-semibold">{person.name}</div>
            <div className="text-xs text-muted-foreground">{t.roles[person.role]} · {person.site}</div>
            <div className="mt-0.5 font-mono text-[11px] text-muted-foreground" data-testid="text-current-email">{emailFor(person.name)}</div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{t.header.switchPerson}</DropdownMenuLabel>
          {PEOPLE.map((p) => (
            <DropdownMenuItem
              key={p.id}
              data-testid={`menu-person-${p.id}`}
              onSelect={() => {
                if (p.id === person.id) return;
                switchPerson(p.id);
                toast({ title: fmt(t.header.personSwitched, { name: p.name }), description: fmt(t.header.personSwitchedBody, { role: t.roles[p.role] }) });
              }}
              className="gap-2.5"
            >
              <Initials name={p.name} className={cn('h-6 w-6 text-[9px]', p.id !== person.id && 'bg-secondary text-primary')} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px]">{p.name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{t.roles[p.role]}</span>
              </span>
              {p.id === person.id && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setResetOpen(true)} data-testid="menu-reset-workspace" className="gap-2.5 text-destructive focus:text-destructive">
            <RotateCcw className="h-4 w-4" />
            {t.header.resetWorkspace}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.header.resetTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>{t.header.resetBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              data-testid="button-confirm-reset"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                resetWorkspace();
                toast({ title: t.header.resetDone });
              }}
            >
              {t.header.resetConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
