import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, ArrowUpDown, FilterX, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dash, EmptyState, OutcomeBadge, PageHeader, RouteBadge, StatusBadge } from "@/components/common";
import { useDrawer } from "@/components/drawer-context";
import { useT } from "@/i18n/context";
import type { TKey } from "@/i18n/translations";
import { isPrepared, targetKey } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { REQUEST_TYPES, ROUTES, STATUSES, type HRRequest } from "@/lib/types";

type SortKey = "id" | "employee" | "type" | "amount" | "route" | "handler" | "section" | "target" | "status";

export default function Requests() {
  const { t, fmtEur } = useT();
  const { state } = useStore();
  const { open, openId } = useDrawer();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "id", dir: 1 });

  const route = params.get("route") ?? "all";
  const type = params.get("type") ?? "all";
  const handler = params.get("handler") ?? "all";
  const status = params.get("status") ?? "all";
  const reqParam = params.get("request");

  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(search);
    if (!v || v === "all") p.delete(k); else p.set(k, v);
    const qs = p.toString();
    navigate(`/requests${qs ? `?${qs}` : ""}`, { replace: true });
  };

  useEffect(() => {
    if (reqParam && state.requests.some((r) => r.id === reqParam)) {
      open(reqParam);
      setParam("request", null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reqParam]);

  const sortVal = (r: HRRequest): string | number => {
    const p = state.packets[r.id];
    switch (sort.key) {
      case "id": return Number(r.id.replace(/\D/g, ""));
      case "employee": return r.employee;
      case "type": return t(`type.${r.type}`);
      case "amount": return r.amountEur ?? -1;
      case "route": return t(`route.${r.route}`);
      case "handler": return personName(r.handler) ?? "~";
      case "section": return t(`section.${r.type}`);
      case "target": return t(targetKey(r.type));
      case "status": return STATUSES.indexOf(p.status) * 2 + (isPrepared(p) ? 1 : 0);
    }
  };

  const rows = useMemo(() => {
    const list = state.requests.filter((r) => {
      const p = state.packets[r.id];
      if (route !== "all" && r.route !== route) return false;
      if (type !== "all" && r.type !== type) return false;
      if (handler === "unassigned" && r.handler) return false;
      if (handler !== "all" && handler !== "unassigned" && r.handler !== handler) return false;
      if (status !== "all" && p.status !== status) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const va = sortVal(a); const vb = sortVal(b);
      return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.requests, state.packets, route, type, handler, status, sort, t]);

  const anyFilter = route !== "all" || type !== "all" || handler !== "all" || status !== "all";

  const cols: { key: SortKey; label: TKey; className?: string }[] = [
    { key: "id", label: "col.id", className: "w-[72px]" },
    { key: "employee", label: "col.employee" },
    { key: "type", label: "col.type" },
    { key: "amount", label: "col.amount", className: "text-right" },
    { key: "route", label: "col.route" },
    { key: "handler", label: "col.handler" },
    { key: "section", label: "col.section" },
    { key: "target", label: "col.target" },
    { key: "status", label: "col.status" },
  ];

  const FilterSelect = ({ value, k, all, options, testid }: { value: string; k: string; all: string; options: { v: string; l: string }[]; testid: string }) => (
    <Select value={value} onValueChange={(v) => setParam(k, v)}>
      <SelectTrigger className={cn("h-9 w-[190px] bg-card text-[13px]", value !== "all" && "border-primary/40 text-primary")} data-testid={testid}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {options.map((o) => <SelectItem key={o.v} value={o.v}>{o.l}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div>
      <PageHeader title={t("requests.title")} subtitle={t("requests.subtitle")} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <FilterSelect testid="filter-route" value={route} k="route" all={t("requests.allRoutes")} options={ROUTES.map((r) => ({ v: r, l: t(`route.${r}`) }))} />
        <FilterSelect testid="filter-type" value={type} k="type" all={t("requests.allTypes")} options={REQUEST_TYPES.map((r) => ({ v: r, l: t(`type.${r}`) }))} />
        <FilterSelect testid="filter-handler" value={handler} k="handler" all={t("requests.allHandlers")} options={[
          { v: "unassigned", l: t("common.unassigned") }, { v: "amelie", l: "Amelie Laurent" }, { v: "lucie", l: "Lucie Perrin" },
        ]} />
        <FilterSelect testid="filter-status" value={status} k="status" all={t("requests.allStatuses")} options={STATUSES.map((s) => ({ v: s, l: t(`status.${s}`) }))} />
        {anyFilter && (
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => navigate("/requests", { replace: true })} data-testid="button-clear-filters">
            <FilterX className="h-4 w-4" /> {t("common.clearFilters")}
          </Button>
        )}
        <span className="ml-auto text-[12px] tabular-nums text-muted-foreground" data-testid="text-showing">{t("requests.showing", { n: rows.length, total: state.requests.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {rows.length === 0 ? (
          <EmptyState icon={<SearchX className="h-5 w-5" />} title={t("requests.emptyTitle")} body={t("requests.emptyBody")}
            action={<Button variant="outline" size="sm" onClick={() => navigate("/requests", { replace: true })}>{t("common.clearFilters")}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-[13px]">
              <thead className="bg-muted/50">
                <tr className="border-b border-border text-left">
                  {cols.map((c) => (
                    <th key={c.key} className={cn("px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-5", c.className)}>
                      <button type="button" className={cn("inline-flex items-center gap-1 hover:text-foreground", sort.key === c.key && "text-primary")}
                        onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : 1 }))} data-testid={`sort-${c.key}`}>
                        {t(c.label)}
                        {sort.key === c.key ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const p = state.packets[r.id];
                  return (
                    <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.018, 0.35) }}
                      onClick={() => open(r.id)} data-testid={`row-request-${r.id}`}
                      className={cn("group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/10", openId === r.id && "bg-accent/15")}>
                      <td className="relative px-3 py-2.5 pl-5">
                        <span className="absolute inset-y-0 left-0 w-[3px] bg-accent opacity-0 transition-opacity group-hover:opacity-100" />
                        <span className="id-mono text-primary">{r.id}</span>
                      </td>
                      <td className="px-3 py-2.5 font-medium">{r.employee}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t(`type.${r.type}`)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{r.amountEur !== null ? fmtEur(r.amountEur) : <Dash />}</td>
                      <td className="px-3 py-2.5"><RouteBadge route={r.route} /></td>
                      <td className="px-3 py-2.5">{personName(r.handler) ?? <span className="text-muted-foreground">{t("common.unassigned")}</span>}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t(`section.${r.type}`)}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{t(targetKey(r.type))}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusBadge status={p.status} />
                          {p.status === "approved" && <OutcomeBadge route={r.route} />}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
