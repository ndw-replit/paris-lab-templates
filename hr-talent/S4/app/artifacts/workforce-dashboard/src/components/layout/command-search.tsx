import { useEffect } from "react";
import { useLocation } from "wouter";
import { FileText, Users } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { staffingNeeds } from "@/data/seed";
import { useT } from "@/i18n/i18n";
import { useAppState } from "@/store/store";
export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useT();
  const { data } = useAppState();
  const [, nav] = useLocation();
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpenChange(!open); } };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  }, [open, onOpenChange]);
  const go = (to: string) => { onOpenChange(false); nav(to); };
  return <CommandDialog open={open} onOpenChange={onOpenChange}><CommandInput placeholder={t.header.search} aria-label={t.header.search} /><CommandList className="max-h-[420px]"><CommandEmpty>{t.common.noMatches}</CommandEmpty>
    <CommandGroup heading={t.nav.section}>{[["/", t.nav.planner], ["/rates", t.nav.rates], ["/decisions", t.nav.decisions], ["/audit", t.nav.audit], ["/admin", t.nav.admin]].map(([path, label]) => <CommandItem key={path} onSelect={() => go(path)}>{label}</CommandItem>)}</CommandGroup>
    <CommandGroup heading={t.planner.choose}>{staffingNeeds.map(n => <CommandItem key={n.id} onSelect={() => go(`/?need=${n.id}`)}><Users />{t.needs[n.id]}</CommandItem>)}</CommandGroup>
    <CommandGroup heading={t.decisions.title}>{data.decisions.map(d => <CommandItem key={d.id} onSelect={() => go(`/decisions?decision=${d.id}`)}><FileText /><span className="font-mono text-[10px]">{d.id}</span>{t.needs[d.needId]}<span className="ml-auto text-[11px]">{t.status[d.status]}</span></CommandItem>)}</CommandGroup>
  </CommandList></CommandDialog>;
}
