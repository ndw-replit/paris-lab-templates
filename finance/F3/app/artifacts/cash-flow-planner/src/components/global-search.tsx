import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { FileText, History, Layers, Plug, Search, User, Users } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { EVIDENCE, PEOPLE, SOURCE_MOVEMENTS } from '@/data/seed';
import { formatDateTime, formatEurK } from '@/domain/format';
import { personById } from '@/domain/permissions';
import { useT } from '@/i18n';
import { selectScenario, useScenarios, useWorkspace } from '@/state/workspace';

export function GlobalSearch() {
  const { t, lang, scenarioName } = useT();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const scenarios = useScenarios();
  const ws = useWorkspace();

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

  const customers = useMemo(() => SOURCE_MOVEMENTS.filter((m) => m.counterparty), []);
  const audit = useMemo(() => [...ws.audit].reverse().slice(0, 60), [ws.audit]);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-8 w-full max-w-[420px] items-center gap-2 rounded-md border border-border bg-card px-3 text-left text-[12.5px] text-muted-foreground transition-colors hover:border-primary/30"
        data-testid="button-global-search"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 truncate">{t('header.search')}</span>
        <kbd className="rounded border border-border bg-secondary px-1.5 text-[10px] font-medium">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder={t('header.search')} data-testid="input-global-search" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>{t('search.empty')}</CommandEmpty>
          <CommandGroup heading={t('search.scenarios')}>
            {scenarios.map((s) => (
              <CommandItem key={s.id} value={`scenario ${scenarioName(s)} ${s.name}`} onSelect={() => { selectScenario(s.id); go(`/planner?scenario=${s.id}`); }}>
                <Layers className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="truncate">{scenarioName(s)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.customers')}>
            {customers.map((m) => (
              <CommandItem key={m.id} value={`customer ${m.counterparty} ${m.reference} ${m.id}`} onSelect={() => go(`/movements?week=${m.week}`)}>
                <Users className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="flex-1 truncate">{m.counterparty}</span>
                <span className="num ml-2 text-[11px] text-muted-foreground">{m.reference} · {t('search.week', { week: m.week })} · {formatEurK(m.amount, lang)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.evidence')}>
            {EVIDENCE.map((e) => (
              <CommandItem key={e.id} value={`evidence ${e.title} ${e.subject ?? ''}`} onSelect={() => go(`/movements?week=${e.weeks.includes(7) ? 7 : e.weeks[0]}`)}>
                <FileText className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="truncate">{e.subject ?? e.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.audit')}>
            {audit.map((a) => (
              <CommandItem key={a.id} value={`audit ${a.id} ${a.recordLabel} ${personById(a.userId).name} ${t(`auditAction.${a.action}`)}`} onSelect={() => go('/audit')}>
                <History className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="flex-1 truncate">{a.recordLabelKey ? t(a.recordLabelKey) : a.recordLabel}</span>
                <span className="ml-2 text-[11px] text-muted-foreground">{t(`auditAction.${a.action}`)} · {personById(a.userId).name} · {formatDateTime(a.timestamp, lang)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.integrations')}>
            {ws.integrations.map((i) => (
              <CommandItem key={i.id} value={`integration ${i.name} ${t(i.purposeKey)}`} onSelect={() => go('/admin')}>
                <Plug className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="flex-1">{i.name}</span>
                <span className="text-[11px] text-muted-foreground">{t(i.purposeKey)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading={t('search.people')}>
            {PEOPLE.map((p) => (
              <CommandItem key={p.id} value={`person ${p.name} ${t(`role.${p.role}`)}`} onSelect={() => go('/admin?tab=roles')}>
                <User className="mr-2 h-3.5 w-3.5 text-primary/70" />
                <span className="flex-1">{p.name}</span>
                <span className="text-[11px] text-muted-foreground">{t(`role.${p.role}`)}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
