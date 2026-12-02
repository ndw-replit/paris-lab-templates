import { useEffect, useState } from 'react';
import { FileSearch, Gavel, Search } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { StatusBadge, RecBadge } from '@/components/badges';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';

export function CommandSearch() {
  const { t } = useI18n();
  const { applications, ws, openApp } = useStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (id: string, tab: 'evidence' | 'decision') => {
    setOpen(false);
    openApp(id, tab);
  };

  const decisions = Object.values(ws.decisions).filter((d) => d.status !== 'draft');

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        data-testid="button-open-search"
        className="group flex h-8 w-full max-w-[340px] items-center gap-2 rounded-md border border-input bg-card px-2.5 text-[12.5px] text-muted-foreground shadow-2xs transition-colors hover:border-primary/40 hover:text-foreground"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="truncate">{t('search.trigger')}</span>
        <kbd className="ml-auto rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('search.placeholder')} data-testid="input-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('search.empty')}</CommandEmpty>
          <CommandGroup heading={t('search.applications')}>
            {applications.map((a) => {
              const d = ws.decisions[a.id];
              return (
                <CommandItem
                  key={a.id}
                  value={`${a.id} ${a.candidate} ${a.location}`}
                  onSelect={() => go(a.id, 'evidence')}
                  className="gap-2.5 !py-2"
                  data-testid={`search-result-${a.id}`}
                >
                  <FileSearch className="!h-4 !w-4 text-muted-foreground" />
                  <span className="w-14 font-mono text-[11px] text-muted-foreground">{a.id}</span>
                  <span className="text-[13px]">{a.candidate}</span>
                  <span className="text-[11px] text-muted-foreground">{a.location}</span>
                  <span className="ml-auto flex gap-1">
                    <RecBadge rec={d.recommendation} />
                    <StatusBadge status={d.status} />
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandGroup heading={t('search.decisions')}>
            {decisions.map((d) => (
              <CommandItem
                key={`d-${d.appId}`}
                value={`decision ${d.appId} ${t(`status.${d.status}`)} ${t(`rec.${d.recommendation}`)}`}
                onSelect={() => go(d.appId, 'decision')}
                className="gap-2.5 !py-2"
              >
                <Gavel className="!h-4 !w-4 text-muted-foreground" />
                <span className="w-14 font-mono text-[11px] text-muted-foreground">{d.appId}</span>
                <span className="text-[13px]">{t('search.decisionFor', { rec: t(`rec.${d.recommendation}`) })}</span>
                <span className="ml-auto">
                  <StatusBadge status={d.status} />
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
