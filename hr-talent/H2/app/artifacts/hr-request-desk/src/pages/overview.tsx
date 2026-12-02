import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowUpRight, CalendarOff, ClipboardCheck } from "lucide-react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, OutcomeBadge, PageHeader, ROUTE_TONE, RouteBadge, StatusBadge } from "@/components/common";
import { useDrawer } from "@/components/drawer-context";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { can } from "@/lib/permissions";
import { isPrepared } from "@/lib/routing";
import { personName, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { REQUEST_TYPES, ROUTES, STATUSES, type RequestType, type RouteId } from "@/lib/types";

type Recv = "all" | "none" | "7" | "30";

export default function Overview() {
  const { t } = useT();
  const { state, me, prepare } = useStore();
  const { open } = useDrawer();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [recv, setRecv] = useState<Recv>("all");
  const [type, setType] = useState<RequestType | "all">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    if (recv === "7" || recv === "30") return [];
    return state.requests.filter((r) => type === "all" || r.type === type);
  }, [state.requests, recv, type]);

  const counts = useMemo(() => {
    const c: Record<RouteId, number> = { handbook: 0, manager: 0, director: 0, budget: 0 };
    rows.forEach((r) => { c[r.route] += 1; });
    return c;
  }, [rows]);

  const statusCounts = useMemo(() => STATUSES.map((s) => ({
    s, n: rows.filter((r) => state.packets[r.id].status === s).length,
  })), [rows, state.packets]);
  const unassignedDrafts = rows.filter((r) => state.packets[r.id].status === "draft" && !r.handler).length;

  const chartData = ROUTES.map((r, i) => ({ route: r, name: t(`route.${r}`), value: counts[r], fill: `hsl(var(--chart-${[3, 1, 2, 4][i]}))` }));
  const typeParam = type === "all" ? "" : `&type=${type}`;

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const doPrepare = () => {
    const res = prepare([...selected]);
    const byReason = new Map<string, string[]>();
    res.skipped.forEach((s) => byReason.set(s.reason, [...(byReason.get(s.reason) ?? []), s.id]));
    const desc = [...byReason.entries()].map(([reason, ids]) => `${ids.join(", ")}: ${t(reason as Parameters<typeof t>[0])}`).join(" · ");
    toast({
      title: res.prepared.length ? `${t("toast.prepared", { n: res.prepared.length })}${res.skipped.length ? ` · ${t("toast.skipped", { n: res.skipped.length })}` : ""}` : `${t("toast.nothingPrepared")} · ${t("toast.skipped", { n: res.skipped.length })}`,
      description: desc || res.prepared.join(", "),
    });
    setSelected(new Set());
  };

  const kpis: { key: RouteId; label: string }[] = ROUTES.map((r) => ({ key: r, label: t(`route.${r}`) }));

  return (
    <div>
      <PageHeader title={t("overview.title")} subtitle={t("overview.subtitle")}>
        <Select value={recv} onValueChange={(v) => setRecv(v as Recv)}>
          <SelectTrigger className="h-9 w-[230px] bg-card text-[13px]" data-testid="select-received"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(["all", "none", "7", "30"] as Recv[]).map((v) => <SelectItem key={v} value={v}>{t(`overview.recv.${v}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={(v) => setType(v as RequestType | "all")}>
          <SelectTrigger className="h-9 w-[200px] bg-card text-[13px]" data-testid="select-type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("overview.allTypes")}</SelectItem>
            {REQUEST_TYPES.map((v) => <SelectItem key={v} value={v}>{t(`type.${v}`)}</SelectItem>)}
          </SelectContent>
        </Select>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="col-span-2 md:col-span-1">
          <Link href={`/requests${type === "all" ? "" : `?type=${type}`}`} data-testid="card-kpi-total"
            className="group relative flex h-full flex-col justify-between overflow-hidden rounded-lg bg-primary p-4 text-primary-foreground transition-transform hover:-translate-y-0.5">
            <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full border-[10px] border-accent/30" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-primary-foreground/70">{t("overview.kpi.total")}</p>
            <p className="mt-2 text-[40px] font-semibold leading-none tabular-nums" data-testid="text-kpi-total">{rows.length}</p>
            <p className="mt-2 text-[11.5px] text-primary-foreground/70">{t("overview.kpi.totalHint")}</p>
          </Link>
        </motion.div>
        {kpis.map((k, i) => (
          <motion.div key={k.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * (i + 1) }}>
            <Link href={`/requests?route=${k.key}${typeParam}`} data-testid={`card-kpi-${k.key}`}
              className="group relative flex h-full flex-col rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_6px_20px_-12px_hsl(var(--primary)/0.4)]">
              <span className={cn("absolute inset-x-4 top-0 h-[3px] rounded-b-full", ROUTE_TONE[k.key].bar)} />
              <div className="flex items-start justify-between">
                <p className="text-[11.5px] font-medium text-muted-foreground">{k.label}</p>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <p className="mt-2 text-[32px] font-semibold leading-none tabular-nums text-primary" data-testid={`text-kpi-${k.key}`}>{counts[k.key]}</p>
              <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{t(`routeDesc.${k.key}`)}</p>
            </Link>
          </motion.div>
        ))}
      </div>
      <p className="mt-2 text-right text-[11.5px] text-muted-foreground tabular-nums" data-testid="text-reconcile">
        {t("overview.reconcile", { total: rows.length, h: counts.handbook, m: counts.manager, d: counts.director, b: counts.budget })}
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-lg border border-border bg-card p-5">
          <div className="mb-3">
            <h2 className="text-[14px] font-semibold">{t("overview.chartTitle")}</h2>
            <p className="text-[12px] text-muted-foreground">{t("overview.chartSub")}</p>
          </div>
          {rows.length === 0 ? (
            <EmptyState icon={<CalendarOff className="h-5 w-5" />} title={t("overview.noDatesTitle")} body={t("overview.noDatesBody")} className="py-6" />
          ) : (
            <div className="h-[210px]" data-testid="chart-routes">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 36, top: 4, bottom: 4 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={160} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <RTooltip cursor={{ fill: "hsl(var(--muted))" }} contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="value" radius={[0, 5, 5, 0]} barSize={24} cursor="pointer" animationDuration={700}
                    onClick={(d: { route?: RouteId }) => d.route && navigate(`/requests?route=${d.route}${typeParam}`)}>
                    {chartData.map((d) => <Cell key={d.route} fill={d.fill} />)}
                    <LabelList dataKey="value" position="right" style={{ fontSize: 12, fontWeight: 600, fill: "hsl(var(--foreground))" }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-[14px] font-semibold">{t("overview.pipeline")}</h2>
          <p className="mb-4 text-[12px] text-muted-foreground">{t("overview.pipelineSub")}</p>
          <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-muted">
            {rows.length > 0 && [
              { n: statusCounts[0].n, c: "bg-muted-foreground/60" },
              { n: statusCounts[1].n, c: "bg-accent" },
              { n: statusCounts[2].n, c: "bg-success" },
              { n: statusCounts[3].n, c: "bg-destructive" },
            ].map((seg, i) => <motion.div key={i} className={seg.c} initial={{ width: 0 }} animate={{ width: `${(seg.n / rows.length) * 100}%` }} transition={{ duration: 0.6 }} />)}
          </div>
          <ul className="space-y-2">
            <li className="flex items-center justify-between text-[13px]">
              <span className="flex items-center gap-2"><StatusBadge status="draft" /><span className="text-[11.5px] text-muted-foreground" data-testid="text-pipeline-unassigned">{t("overview.draftUnassigned", { n: unassignedDrafts })}</span></span>
              <span className="tabular-nums font-medium" data-testid="text-pipeline-draft">{statusCounts[0].n}</span>
            </li>
            {statusCounts.slice(1).map(({ s, n }) => (
              <li key={s} className="flex items-center justify-between text-[13px]"><StatusBadge status={s} /><span className="tabular-nums font-medium" data-testid={`text-pipeline-${s}`}>{n}</span></li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-5 rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-[14px] font-semibold">{t("overview.listTitle")}</h2>
            {selected.size > 0 && <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[11.5px] font-medium text-accent-foreground" data-testid="text-selected-count">{t("overview.selected", { n: selected.size })}</span>}
          </div>
          <Button size="sm" disabled={selected.size === 0} onClick={doPrepare} className="gap-1.5" data-testid="button-prepare-packets">
            <ClipboardCheck className="h-4 w-4" /> {t("overview.prepare")}
          </Button>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<CalendarOff className="h-5 w-5" />} title={t("overview.noDatesTitle")} body={t("overview.noDatesBody")}
            action={<Button variant="outline" size="sm" onClick={() => setRecv("all")} data-testid="button-show-all-dates">{t("overview.showAll")}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="w-10 px-5 py-2"><Checkbox checked={allSelected} onCheckedChange={(c) => setSelected(c ? new Set(rows.map((r) => r.id)) : new Set())} aria-label={t("overview.selectAll")} data-testid="checkbox-select-all" /></th>
                  <th className="px-2 py-2 font-medium">{t("col.id")}</th>
                  <th className="px-2 py-2 font-medium">{t("col.employee")}</th>
                  <th className="px-2 py-2 font-medium">{t("col.type")}</th>
                  <th className="px-2 py-2 font-medium">{t("col.route")}</th>
                  <th className="px-2 py-2 font-medium">{t("col.handler")}</th>
                  <th className="px-2 py-2 pr-5 font-medium">{t("col.status")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const p = state.packets[r.id];
                  const blocked = can(me.id, "prepare", r);
                  return (
                    <motion.tr key={r.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.4) }}
                      className={cn("cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-muted/50", selected.has(r.id) && "bg-accent/10")}
                      onClick={() => open(r.id)} data-testid={`row-overview-${r.id}`}>
                      <td className="px-5 py-2" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggle(r.id)} data-testid={`checkbox-${r.id}`} />
                      </td>
                      <td className="px-2 py-2"><span className="id-mono text-primary">{r.id}</span></td>
                      <td className="px-2 py-2 font-medium">{r.employee}</td>
                      <td className="px-2 py-2 text-muted-foreground">{t(`type.${r.type}`)}</td>
                      <td className="px-2 py-2"><RouteBadge route={r.route} /></td>
                      <td className="px-2 py-2">{personName(r.handler) ?? <span className="text-muted-foreground">{t("common.unassigned")}</span>}</td>
                      <td className="px-2 py-2 pr-5">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={p.status} />
                          {p.status === "approved" && <OutcomeBadge route={r.route} />}
                          {blocked && !isPrepared(p) && <span className="sr-only">{t(blocked)}</span>}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
