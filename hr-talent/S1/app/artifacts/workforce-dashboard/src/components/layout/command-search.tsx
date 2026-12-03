import { useEffect } from "react";
import { useLocation } from "wouter";
import { Building2, FileText, LayoutDashboard } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { locations } from "@/data/seed";
import { useT } from "@/i18n/i18n";
import { useAppState } from "@/store/store";
import { scopeLabel } from "@/lib/format";
export function CommandSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useT(), { data } = useAppState(), [, nav] = useLocation();
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpenChange(!open); } };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [open, onOpenChange]);
  const go = (to: string) => { onOpenChange(false); nav(to); };
  return <CommandDialog open={open} onOpenChange={onOpenChange}><CommandInput placeholder={t.search.inputHint} /><CommandList><CommandEmpty>{t.search.empty}</CommandEmpty><CommandGroup heading={t.search.pages}>{(["overview", "sites", "planner", "audit", "admin"] as const).map((key, i) => <CommandItem key={key} onSelect={() => go(["/", "/sites", "/planner", "/audit", "/admin"][i])}><LayoutDashboard />{t.nav[key]}</CommandItem>)}</CommandGroup><CommandGroup heading={t.search.sites}>{locations.map(l => <CommandItem key={l.id} onSelect={() => go(`/sites?location=${l.id}`)}><Building2 />{t.locations[l.id]}</CommandItem>)}</CommandGroup><CommandGroup heading={t.search.summaries}>{data.summaries.map(s => <CommandItem key={s.id} onSelect={() => go(`/planner?summary=${s.id}`)}><FileText />{t.quarters[s.quarter]} · {scopeLabel(s.scope, t)} · {t.status[s.status]}</CommandItem>)}</CommandGroup></CommandList></CommandDialog>;
}
