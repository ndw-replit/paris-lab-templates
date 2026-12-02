import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { CalendarClock, FileText, LibraryBig, Search, Send, Receipt } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const { t, window: win } = useI18n();
  const { state } = useStore();

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const go = (url: string) => {
    setOpen(false);
    navigate(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="button-open-search"
        className="group flex h-9 w-full max-w-[420px] items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-left text-[13px] text-muted-foreground transition-all hover:border-primary/30 hover:shadow-[0_2px_10px_-6px_hsl(var(--primary)/0.4)]"
      >
        <Search className="h-4 w-4 shrink-0 transition-colors group-hover:text-primary" />
        <span className="flex-1 truncate">{t.header.searchHint}</span>
        <kbd className="hidden rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t.header.searchHint} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t.search.empty}</CommandEmpty>
          <CommandGroup heading={t.search.bookings}>
            {state.bookings.map((b) => (
              <CommandItem key={b.ref} value={`${b.ref} ${b.customer} ${b.technician}`} onSelect={() => go(`/customer-desk?ref=${b.ref}&tab=technician`)}>
                <CalendarClock className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="ref-chip mr-2 text-primary">{b.ref}</span>
                <span className="truncate">{b.customer}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">{b.technician} · {win(b.window)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t.search.invoices}>
            {state.invoices.map((i) => (
              <CommandItem key={i.ref} value={`${i.ref} ${i.customer} ${i.bookingRef}`} onSelect={() => go(`/customer-desk?ref=${i.bookingRef}&tab=invoice`)}>
                <Receipt className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="ref-chip mr-2 text-primary">{i.ref}</span>
                <span className="truncate">{i.customer}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t.search.articles}>
            {state.articles.map((a) => (
              <CommandItem key={a.ref} value={`${a.ref} ${a.question}`} onSelect={() => go(`/help-content?open=${a.ref}`)}>
                <LibraryBig className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="ref-chip mr-2 text-primary">{a.ref}</span>
                <span className="truncate">{a.question}</span>
                <span className="ml-auto text-xs text-muted-foreground">{t.status[a.status]}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t.search.requests}>
            {state.changeRequests.map((c) => (
              <CommandItem
                key={c.ref}
                value={`${c.ref} ${c.bookingRef}`}
                onSelect={() => go(c.status === 'draft' ? `/customer-desk?ref=${c.bookingRef}&tab=visit&vcr=${c.ref}` : `/review-queue?open=${c.ref}`)}
              >
                <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="ref-chip mr-2 text-primary">{c.ref}</span>
                <span className="truncate">{c.bookingRef} → {win(c.requestedWindow)}</span>
                <span className="ml-auto text-xs text-muted-foreground">{t.status[c.status]}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t.search.handoffs}>
            {state.handoffs.map((h) => (
              <CommandItem key={h.ref} value={`${h.ref} ${h.reference} ${h.message}`} onSelect={() => go(`/customer-desk?handoff=${h.ref}`)}>
                <Send className="mr-2 h-4 w-4 text-muted-foreground" />
                <span className="ref-chip mr-2 text-primary">{h.ref}</span>
                <span className="truncate">{t.reasons[h.reason]} · {h.reference}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
