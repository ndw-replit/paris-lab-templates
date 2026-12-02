import { useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowDown, ArrowUp, ArrowUpDown, SearchX } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, TrendBadge } from "@/components/common/ui-bits";
import { SiteDrawer } from "@/components/sites/site-drawer";
import { months, sites, snapshots } from "@/data/seed";
import type { Month, SiteName } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { fmtMonth, fmtNum, fmtPct, fmtSigned } from "@/lib/format";
import { isBelowPlan, leaverTrend } from "@/lib/workforce";
import { cn } from "@/lib/utils";

type SortKey = "site" | "month" | "planned" | "actual" | "gap" | "gapPct" | "hires" | "leavers" | "trend";
const ALLM = "all";

export default function Sites() {
  const { t, lang } = useT();
  const search = useSearch();
  const [, nav] = useLocation();
  const q = new URLSearchParams(search);
  const openSite = q.get("site") as SiteName | null;
  const openMonth = (q.get("month") as Month | null) ?? "2026-10";
  const tab = q.get("tab") ?? "trend";
  const [month, setMonth] = useState<string>(openSite && q.get("month") ? openMonth : "2026-10");
  const [under, setUnder] = useState(false);
  const [rising, setRising] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "gapPct", dir: 1 });

  const rows = useMemo(() => {
    const r = snapshots
      .filter((s) => month === ALLM || s.month === month)
      .map((s) => ({ ...s, gap: s.actual - s.planned, gapPct: (s.actual - s.planned) / s.planned, trend: leaverTrend(s.site, s.month) }))
      .filter((s) => (!under || isBelowPlan(s)) && (!rising || s.trend === "rising"));
    const order = { rising: 0, not_rising: 1, insufficient: 2 };
    return r.sort((a, b) => {
      const k = sort.key;
      const av = k === "trend" ? order[a.trend] : k === "planned" ? a.planned : a[k];
      const bv = k === "trend" ? order[b.trend] : k === "planned" ? b.planned : b[k];
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });
  }, [month, under, rising, sort]);

  const setQuery = (site: string | null, m?: string, tb?: string) => {
    if (!site) return nav("/sites");
    const p = new URLSearchParams({ site, month: m ?? openMonth });
    if (tb && tb !== "trend") p.set("tab", tb);
    nav(`/sites?${p.toString()}`);
  };

  const cols: { key: SortKey; label: string; num?: boolean }[] = [
    { key: "site", label: t.common.site }, { key: "month", label: t.common.month },
    { key: "planned", label: t.common.plan, num: true }, { key: "actual", label: t.common.actual, num: true },
    { key: "gap", label: t.common.gap, num: true }, { key: "gapPct", label: t.common.gapPct, num: true },
    { key: "hires", label: t.common.hires, num: true }, { key: "leavers", label: t.common.leavers, num: true },
    { key: "trend", label: t.common.trend },
  ];

  return (
    <div>
      <PageHeader title={t.sites.title} subtitle={t.sites.subtitle} />
      <Panel>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-4 py-3">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="h-8 w-[160px] bg-card text-[13px]" data-testid="select-sites-month"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALLM}>{t.common.allMonths}</SelectItem>
              {months.map((m) => <SelectItem key={m} value={m}>{fmtMonth(m, t, true)}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-[13px]"><Switch checked={under} onCheckedChange={setUnder} data-testid="switch-under-plan" />{t.sites.filterUnder}</label>
          <label className="flex items-center gap-2 text-[13px]"><Switch checked={rising} onCheckedChange={setRising} data-testid="switch-rising" />{t.sites.filterRising}</label>
          <span className="ml-auto text-xs text-muted-foreground tabular" data-testid="text-row-count">{tpl(t.sites.rows, { n: rows.length })}</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<SearchX className="size-5" />} title={t.sites.emptyTitle} body={t.sites.emptyBody}
            action={<Button size="sm" variant="outline" onClick={() => { setUnder(false); setRising(false); setMonth(ALLM); }}>{t.common.clear}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13px]">
              <thead>
                <tr className="border-b bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  {cols.map((c) => (
                    <th key={c.key} className={cn("px-3 py-2 font-medium first:pl-4", c.num ? "text-right" : "text-left")}>
                      <button className={cn("inline-flex items-center gap-1 hover:text-foreground", sort.key === c.key && "text-foreground")} data-testid={`sort-${c.key}`}
                        onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : 1 }))}>
                        {c.label}
                        {sort.key === c.key ? (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.site + r.month} onClick={() => setQuery(r.site, r.month)} data-testid={`row-site-${r.site}-${r.month}`}
                    style={{ animationDelay: `${i * 25}ms` }}
                    className={cn("rise-in cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-primary-soft/60", openSite === r.site && openMonth === r.month && "bg-primary-soft")}>
                    <td className="py-2.5 pl-4 pr-3 font-medium">{r.site}{sites.find((s) => s.name === r.site)?.isHq && <span className="ml-1.5 rounded bg-primary-soft px-1 text-[10px] font-semibold uppercase text-primary">{t.common.hq}</span>}</td>
                    <td className="px-3 text-muted-foreground">{fmtMonth(r.month, t)}</td>
                    <td className="px-3 text-right tabular">{fmtNum(r.planned, lang)}</td>
                    <td className="px-3 text-right tabular">{fmtNum(r.actual, lang)}</td>
                    <td className={cn("px-3 text-right font-medium tabular", r.gap < 0 && "text-destructive")}>{fmtSigned(r.gap, lang)}</td>
                    <td className="px-3 text-right tabular">
                      <span className="inline-flex items-center justify-end gap-2">
                        <span className="h-1.5 w-12 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-destructive/70" style={{ width: `${Math.min(100, Math.abs(r.gapPct) * 1000 / 0.8)}%` }} /></span>
                        {fmtPct(r.gapPct, lang)}
                      </span>
                    </td>
                    <td className="px-3 text-right tabular">{r.hires}</td>
                    <td className="px-3 text-right tabular">{r.leavers}</td>
                    <td className="px-3"><TrendBadge trend={r.trend} month={fmtMonth(r.month, t)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <SiteDrawer site={openSite} month={openMonth} tab={tab} onTabChange={(tb) => setQuery(openSite, openMonth, tb)} onClose={() => setQuery(null)} />
    </div>
  );
}
