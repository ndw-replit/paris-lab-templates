import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, SearchX, X } from "lucide-react";
import { HIRES, SITES, START_DATES } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { hasGap, progressOf } from "@/lib/derive";
import { useStarterDrawer } from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { HireRecord } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, PageHeader, PersonAvatar } from "@/components/common/layout-bits";
import { MissingBadge, ProgressMini, StatusBadge } from "@/components/common/badges";

type SortKey = "id" | "name" | "role" | "site" | "startDate" | "manager" | "buddy" | "safety" | "progress" | "plan";
const GAPS = ["all", "buddy", "safety", "any", "none"] as const;
type GapF = (typeof GAPS)[number];
const MANAGERS = Array.from(new Set(HIRES.map((h) => h.manager))).sort();

export default function Starters() {
  const { t, fmt, tv } = useT();
  const { data } = useWorkspace();
  const drawer = useStarterDrawer();
  const initialGap = new URLSearchParams(useSearch()).get("gap");
  const [q, setQ] = useState("");
  const [site, setSite] = useState("all");
  const [manager, setManager] = useState("all");
  const [start, setStart] = useState("all");
  const [gap, setGap] = useState<GapF>(GAPS.includes(initialGap as GapF) ? (initialGap as GapF) : "all");
  useEffect(() => { if (initialGap && GAPS.includes(initialGap as GapF)) setGap(initialGap as GapF); }, [initialGap]);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "id", dir: 1 });

  const rows = useMemo(() => {
    const val = (h: HireRecord): string | number => {
      switch (sort.key) {
        case "progress": return progressOf(data.plans[h.id]);
        case "plan": return data.plans[h.id].status;
        default: return h[sort.key];
      }
    };
    return HIRES.filter((h) => {
      if (site !== "all" && h.site !== site) return false;
      if (manager !== "all" && h.manager !== manager) return false;
      if (start !== "all" && h.startDate !== start) return false;
      if (gap === "buddy" && h.buddy) return false;
      if (gap === "safety" && h.safety === "done") return false;
      if (gap === "any" && !hasGap(h)) return false;
      if (gap === "none" && hasGap(h)) return false;
      if (q.trim() && !`${h.id} ${h.name} ${h.role} ${tv(h.role)} ${h.manager} ${h.buddy}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
      return true;
    }).sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
  }, [q, site, manager, start, gap, sort, data.plans]);

  const filtered = q || site !== "all" || manager !== "all" || start !== "all" || gap !== "all";
  const clear = () => { setQ(""); setSite("all"); setManager("all"); setStart("all"); setGap("all"); };
  const Th = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cn("px-2.5 py-2.5 text-left font-medium", className)}>
      <button onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))} className="inline-flex items-center gap-1 hover:text-foreground transition-colors" data-testid={`sort-${k}`}>
        {children}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );
  const F = ({ value, onChange, label, items, testid }: { value: string; onChange: (v: string) => void; label: string; items: [string, string][]; testid: string }) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-9 w-auto min-w-[130px] bg-card text-[13px]", value !== "all" && "border-primary/40 bg-primary-soft")} data-testid={testid}>
        <span className="text-muted-foreground mr-1">{label}:</span><SelectValue />
      </SelectTrigger>
      <SelectContent><SelectItem value="all">{t("all")}</SelectItem>{items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );

  return (
    <div>
      <PageHeader title={t("st_title")} subtitle={t("st_subtitle")} />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("st_search")} className="h-9 pl-8 bg-card" data-testid="input-starter-search" />
        </div>
        <F value={site} onChange={setSite} label={t("st_site")} items={SITES.map((s) => [s, s])} testid="filter-site" />
        <F value={manager} onChange={setManager} label={t("st_manager")} items={MANAGERS.map((m) => [m, m])} testid="filter-manager" />
        <F value={start} onChange={setStart} label={t("st_start")} items={START_DATES.map((d) => [d, fmt(d, "day")])} testid="filter-start" />
        <F value={gap} onChange={(v) => setGap(v as GapF)} label={t("st_gap")} items={[["buddy", t("gap_buddy")], ["safety", t("gap_safety")], ["any", t("gap_any")], ["none", t("gap_none")]]} testid="filter-gap" />
        {filtered && <Button variant="ghost" size="sm" onClick={clear} data-testid="button-clear-filters"><X />{t("clearFilters")}</Button>}
        <span className="ml-auto text-xs text-muted-foreground tabular" data-testid="text-result-count">{rows.length === 1 ? t("resultsOne") : t("results", { count: rows.length })}</span>
      </div>
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13px]">
            <thead className="bg-muted/50 text-[11.5px] text-muted-foreground border-b">
              <tr>
                <Th k="id">{t("col_id")}</Th><Th k="name">{t("col_name")}</Th><Th k="role">{t("col_role")}</Th><Th k="site">{t("col_site")}</Th>
                <Th k="startDate">{t("col_start")}</Th><Th k="manager">{t("col_manager")}</Th><Th k="buddy">{t("col_buddy")}</Th>
                <Th k="safety">{t("col_safety")}</Th><Th k="progress">{t("col_checklist")}</Th><Th k="plan">{t("col_plan")}</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((h) => {
                const p = data.plans[h.id];
                return (
                  <tr key={h.id} onClick={() => drawer.open(h.id)} className={cn("cursor-pointer transition-colors hover:bg-primary-soft/60", drawer.hire === h.id && "bg-accent-soft/60")} data-testid={`row-starter-${h.id}`}>
                    <td className="px-2.5 py-2.5 font-mono text-[12px] text-muted-foreground">{h.id}</td>
                    <td className="px-2.5 py-2.5"><span className="flex items-center gap-2 font-medium whitespace-nowrap"><PersonAvatar name={h.name} size="sm" />{h.name}</span></td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">{tv(h.role)}</td>
                    <td className="px-2.5 py-2.5">{h.site}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap tabular">{fmt(h.startDate, "day")}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">{h.manager}</td>
                    <td className="px-2.5 py-2.5">
                      {h.buddy ? <span className="whitespace-nowrap">{h.buddy}</span> : <MissingBadge />}
                      {p.proposedBuddy && <div className="text-[11px] text-accent-strong mt-0.5 whitespace-nowrap">{t("proposed", { name: p.proposedBuddy })}</div>}
                    </td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      {h.safety === "done" ? <span className="text-success font-medium">{t("safety_done")}</span> : <span className="text-warning font-medium">{t("safety_notStarted")}</span>}
                      {p.proposedSafetyDate && <div className="text-[11px] text-accent-strong mt-0.5">{t("proposed", { name: fmt(p.proposedSafetyDate, "day") })}</div>}
                    </td>
                    <td className="px-2.5 py-2.5"><ProgressMini value={progressOf(p)} /></td>
                    <td className="px-2.5 py-2.5"><StatusBadge status={p.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <EmptyState icon={SearchX} title={t("st_emptyTitle")} body={t("st_emptyBody")} action={<Button variant="outline" onClick={clear}>{t("clearFilters")}</Button>} />}
      </div>
    </div>
  );
}
