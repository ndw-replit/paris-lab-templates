import { useEffect } from "react";
import { useLocation } from "wouter";
import { Building2, CalendarDays, FileText, LineChart } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { sites, snapshots } from "@/data/seed";
import { useT } from "@/i18n/i18n";
import { useAppState } from "@/store/store";
import { fmtMonth, scopeLabel } from "@/lib/format";

export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useT();
  const { data } = useAppState();
  const [, nav] = useLocation();
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpenChange(!open); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onOpenChange]);
  const go = (to: string) => { onOpenChange(false); nav(to); };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={t.search.placeholder} data-testid="input-search" />
      <CommandList className="max-h-[420px]">
        <CommandEmpty>{t.search.empty}</CommandEmpty>
        <CommandGroup heading={t.search.sites}>
          {sites.map((s) => (
            <CommandItem key={s.name} value={`site ${s.name} ${s.code}`} onSelect={() => go(`/sites?site=${encodeURIComponent(s.name)}&month=2026-10`)}>
              <Building2 className="text-muted-foreground" />{s.name}{s.isHq && <span className="ml-auto text-[10px] uppercase text-muted-foreground">{t.common.hq}</span>}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.snapshots}>
          {snapshots.map((s) => (
            <CommandItem key={s.site + s.month} value={`snapshot ${s.site} ${s.month} ${fmtMonth(s.month, t, true)}`} onSelect={() => go(`/sites?site=${encodeURIComponent(s.site)}&month=${s.month}`)}>
              <CalendarDays className="text-muted-foreground" />{s.site} · {fmtMonth(s.month, t, true)}
              <span className="ml-auto tabular text-xs text-muted-foreground">{s.actual} / {s.planned}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.summaries}>
          {data.summaries.map((s) => (
            <CommandItem key={s.id} value={`summary ${s.id} ${s.scope} ${fmtMonth(s.month, t, true)}`}
              onSelect={() => go(`/planner?summary=${s.id}`)}>
              <FileText className="text-muted-foreground" /><span className="font-mono text-xs">{s.id}</span>
              <span className="text-muted-foreground">{scopeLabel(s.scope, t)} · {fmtMonth(s.month, t)}</span>
              <span className="ml-auto text-xs text-muted-foreground">{t.status[s.status]}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading={t.search.scenarios}>
          {data.scenarios.map((s) => (
            <CommandItem key={s.id} value={`scenario ${s.id} ${s.name}`} onSelect={() => go(`/planner?scenario=${s.id}`)}>
              <LineChart className="text-muted-foreground" />{s.name}<span className="ml-auto font-mono text-xs text-muted-foreground">{s.id}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
