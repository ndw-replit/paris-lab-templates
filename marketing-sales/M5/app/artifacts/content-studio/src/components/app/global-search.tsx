import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { FileText, History, PenLine, Search, User } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useI18n } from '@/i18n/use-i18n';
import { people } from '@/data/seed';
import { fullName } from '@/lib/people';
import { useWorkspace } from '@/store/workspace';
import { StatusBadge } from './status-badge';

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { data } = useWorkspace();
  const { t, dateTime } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (href: string) => { setOpen(false); setLocation(href); };
  const urlOf = (id: string) => data.pages.find((p) => p.id === id)?.url ?? id;
  const audit = [...data.audit].reverse().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="button-global-search"
        className="group flex h-8 w-full max-w-[360px] items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] px-2.5 text-left text-xs text-sidebar-foreground/70 transition hover:border-white/20 hover:bg-white/10">
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 truncate">{t('search.trigger')}</span>
        <kbd className="rounded border border-white/15 px-1.5 py-px font-mono text-[10px] text-sidebar-foreground/60">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search.input')} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('search.empty')}</CommandEmpty>
          <CommandGroup heading={t('search.pages')}>
            {data.pages.map((p) => (
              <CommandItem key={p.id} value={`page ${p.url} ${p.keyword}`} onSelect={() => go(`/pages?page=${p.id}`)}>
                <FileText className="text-muted-foreground" />
                <span className="font-medium">{p.url}</span>
                <span className="ml-auto truncate text-xs text-muted-foreground">{p.keyword}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.refreshes')}>
            {data.refreshes.map((r) => (
              <CommandItem key={r.id} value={`refresh ${urlOf(r.pageId)} ${t(`status.${r.status}`)}`} onSelect={() => go(`/editor/${r.pageId}`)}>
                <PenLine className="text-muted-foreground" />
                <span>{urlOf(r.pageId)}</span>
                <span className="ml-auto"><StatusBadge status={r.status} /></span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.people')}>
            {people.map((p) => (
              <CommandItem key={p.id} value={`person ${fullName(p)} ${t(`role.${p.role}`)}`} onSelect={() => go(`/planner?owner=${p.id}`)}>
                <User className="text-muted-foreground" />
                <span>{fullName(p)}</span>
                <span className="ml-auto text-xs text-muted-foreground">{t(`role.${p.role}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.audit')}>
            {audit.map((a) => (
              <CommandItem key={a.id} value={`audit ${a.id} ${t(`action.${a.action}`)} ${a.record.label}`} onSelect={() => go(`/audit?entry=${a.id}`)}>
                <History className="text-muted-foreground" />
                <span>{t(`action.${a.action}`)}</span>
                <span className="truncate text-muted-foreground">{a.record.label}</span>
                <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">{dateTime(a.at)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
