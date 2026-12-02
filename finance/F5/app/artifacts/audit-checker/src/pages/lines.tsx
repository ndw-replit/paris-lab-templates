import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, SearchX } from "lucide-react";
import { EmptyState, PageHeader, Panel, RuleChip, StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useT } from "@/i18n/translations";
import { fmtDay, fmtMoney } from "@/lib/format";
import { RULE_IDS } from "@/lib/rules";
import type { SourceLine } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/store/workspace";

type SortKey = "line_id" | "employee" | "type" | "category" | "amount_eur" | "date" | "receipt" | "approval_ref" | "failed" | "status";
const CATS: SourceLine["category"][] = ["hotel", "meal", "train", "fuel", "overtime"];

export default function Lines() {
  const ws = useWorkspace();
  const t = useT();
  const lang = ws.data.language;
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [rule, setRule] = useState(params.get("rule") ?? "all");
  const [employee, setEmployee] = useState("all");
  const [category, setCategory] = useState("all");
  const [onlyEx, setOnlyEx] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "line_id", dir: 1 });

  useEffect(() => {
    const p = new URLSearchParams(search);
    const r = p.get("rule");
    if (r) setRule(r);
    const l = p.get("line");
    if (l) ws.openLine(l);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const employees = useMemo(() => [...new Set(ws.lines.map((l) => l.employee))].sort(), [ws.lines]);
  const reviewOf = (id: string) => ws.data.reviews.find((r) => r.lineId === id);
  const statusRank = ["not_started", "draft", "submitted", "approved", "rejected"];

  const rows = useMemo(() => {
    const out = ws.lines.filter((l) => {
      const ev = ws.evalById[l.line_id];
      if (employee !== "all" && l.employee !== employee) return false;
      if (category !== "all" && l.category !== category) return false;
      if (rule !== "all" && !ev.failedRuleIds.includes(rule as (typeof RULE_IDS)[number])) return false;
      if (onlyEx && ev.failedRuleIds.length === 0) return false;
      return true;
    });
    const val = (l: SourceLine): string | number => {
      if (sort.key === "failed") return ws.evalById[l.line_id].failedRuleIds[0] ?? "~";
      if (sort.key === "status") { const r = ws.data.reviews.find((x) => x.lineId === l.line_id); return r ? statusRank.indexOf(r.status) : 99; }
      return l[sort.key];
    };
    return [...out].sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws.lines, ws.evalById, ws.data.reviews, employee, category, rule, onlyEx, sort]);

  const filtered = employee !== "all" || category !== "all" || rule !== "all" || onlyEx;
  const clear = () => { setEmployee("all"); setCategory("all"); setRule("all"); setOnlyEx(false); };

  const Th = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={cn("sticky top-0 z-10 bg-card px-3 py-2 font-medium", right && "text-right")}>
      <button data-testid={`sort-${k}`} onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))} className={cn("inline-flex items-center gap-1 transition-colors hover:text-primary", sort.key === k && "text-primary")}>
        {label}{sort.key === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader title={t("lines.title")} subtitle={`${t(`period.${ws.data.periodId}`)} · ${t("lines.subtitle")}`} />
      {ws.lines.length === 0 ? (
        <Panel><EmptyState icon={Inbox} title={t("overview.emptyTitle")} body={t("overview.emptyBody")}><Button variant="outline" onClick={() => ws.setPeriod("2026-10")}>{t("overview.viewOctober")}</Button></EmptyState></Panel>
      ) : (
        <Panel>
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
            <FilterSelect value={employee} onChange={setEmployee} testid="filter-employee" all={t("lines.allEmployees")} options={employees.map((e) => [e, e])} width="w-[190px]" />
            <FilterSelect value={category} onChange={setCategory} testid="filter-category" all={`${t("lines.category")}: ${t("common.all")}`} options={CATS.map((c) => [c, t(`category.${c}`)])} />
            <FilterSelect value={rule} onChange={setRule} testid="filter-rule" all={t("lines.allRules")} options={RULE_IDS.map((r) => [r, `${r} · ${t(`rules.${r}.name`)}`])} width="w-[230px]" />
            <label className="ml-1 flex items-center gap-2 text-[12.5px]"><Switch checked={onlyEx} onCheckedChange={setOnlyEx} data-testid="toggle-exceptions" />{t("lines.exceptionsOnly")}</label>
            {filtered && <Button variant="ghost" size="sm" onClick={clear} data-testid="button-clear-filters">{t("common.clearFilters")}</Button>}
            <span className="num ml-auto text-[12px] text-muted-foreground" data-testid="text-line-count">{t("lines.showing", { n: rows.length, total: ws.lines.length })}</span>
          </div>
          {rows.length === 0 ? (
            <EmptyState icon={SearchX} title={t("lines.empty")}><Button variant="outline" size="sm" onClick={clear}>{t("common.clearFilters")}</Button></EmptyState>
          ) : (
            <div className="max-h-[calc(100dvh-230px)] overflow-auto">
              <table className="w-full text-[12.5px]">
                <thead className="text-left text-[11.5px] text-muted-foreground">
                  <tr className="border-b border-border">
                    <Th k="line_id" label={t("lines.col.line")} /><Th k="employee" label={t("lines.col.employee")} /><Th k="type" label={t("lines.col.type")} /><Th k="category" label={t("lines.col.category")} />
                    <Th k="amount_eur" label={t("lines.col.amount")} right /><Th k="date" label={t("lines.col.date")} /><Th k="receipt" label={t("lines.col.receipt")} /><Th k="approval_ref" label={t("lines.col.approval")} />
                    <Th k="failed" label={t("lines.col.failed")} /><Th k="status" label={t("lines.col.status")} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((l, i) => {
                    const ev = ws.evalById[l.line_id];
                    const r = reviewOf(l.line_id);
                    const ex = ev.failedRuleIds.length > 0;
                    return (
                      <tr key={l.line_id} data-testid={`row-line-${l.line_id}`} onClick={() => ws.openLine(l.line_id)} style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }}
                        className={cn("rise row-hover cursor-pointer border-b border-border/60", ex && "bg-[hsl(6_70%_97%)]", ws.drawerLineId === l.line_id && "bg-accent/20")}>
                        <td className="relative px-3 py-1.5 font-mono text-[12px]">{ex && <span className="absolute inset-y-0 left-0 w-[3px] bg-[hsl(4_60%_50%)]" />}{l.line_id}</td>
                        <td className="px-3 py-1.5 font-medium">{l.employee}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-muted-foreground">{t(`type.${l.type}`)}</td>
                        <td className="whitespace-nowrap px-3 py-1.5">{t(`category.${l.category}`)}</td>
                        <td className="num px-3 py-1.5 text-right font-medium">{fmtMoney(l.amount_eur, lang)}</td>
                        <td className="num px-3 py-1.5 text-muted-foreground">{fmtDay(l.date, lang)}</td>
                        <td className={cn("px-3 py-1.5", l.receipt === "no" && "font-semibold text-[hsl(4_60%_42%)]")}>{t(`receipt.${l.receipt}`)}</td>
                        <td className="px-3 py-1.5 font-mono text-[11.5px] text-muted-foreground">{l.approval_ref || "—"}</td>
                        <td className="px-3 py-1.5">{ex ? <span className="flex gap-1">{ev.failedRuleIds.map((f) => <RuleChip key={f} id={f} className="bg-[hsl(4_60%_45%)]" />)}</span> : <span className="text-[11.5px] text-muted-foreground">{t("lines.passed")}</span>}</td>
                        <td className="px-3 py-1.5">{r ? <StatusBadge status={r.status} /> : <span className="text-muted-foreground">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}

export function FilterSelect({ value, onChange, options, all, testid, width = "w-[170px]" }: { value: string; onChange: (v: string) => void; options: [string, string][]; all: string; testid: string; width?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-8 bg-card text-[12.5px]", width, value !== "all" && "border-primary/50 bg-accent/10")} data-testid={testid}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
