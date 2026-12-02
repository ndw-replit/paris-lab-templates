import { useMemo, useState } from "react";
import { Download, Lock, SearchX, X } from "lucide-react";
import { toast } from "sonner";
import { brand } from "@/config/brand";
import { TODAY } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import type { AuditAction } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Guarded } from "@/components/common/guarded";
import { EmptyState, PageHeader, PersonAvatar } from "@/components/common/layout-bits";
import { ChangeCell, useAuditFormat } from "@/components/common/audit-value";

const ACTIONS: AuditAction[] = ["create", "edit", "aiDraft", "submit", "approve", "reject", "attach", "roleSwitch", "integrationRefresh", "export", "reset"];

export default function Audit() {
  const { t, fmt, lang } = useT();
  const ws = useWorkspace();
  const af = useAuditFormat();
  const [action, setAction] = useState("all");
  const [person, setPerson] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const people = Array.from(new Set(ws.data.audit.map((e) => e.person))).sort();
  const rows = useMemo(() => ws.data.audit.filter((e) => {
    const d = e.ts.slice(0, 10);
    return (action === "all" || e.action === action) && (person === "all" || e.person === person) && (!from || d >= from) && (!to || d <= to);
  }).slice().reverse(), [ws.data.audit, action, person, from, to]);
  const filtered = action !== "all" || person !== "all" || from || to;

  const exportCsv = () => {
    if (!ws.recordExport(rows.length)) return;
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const head = [t("csv_timestamp"), t("csv_person"), t("csv_role"), t("csv_action"), t("csv_record"), t("csv_field"), t("csv_before"), t("csv_after")];
    const lines = rows.map((e) => [fmt(e.ts, "datetime"), e.person, t(`role_${e.role}`), t(`action_${e.action}`), af.record(e), af.field(e), af.vals(e.before), af.vals(e.after)].map(esc).join(","));
    const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${brand.shortName.toLowerCase()}-audit-${TODAY}-${lang}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success(t("au_exported", { n: rows.length }));
  };

  return (
    <div>
      <PageHeader title={t("au_title")} subtitle={t("au_subtitle")} actions={
        <Guarded denial={ws.can("exportAudit")}><Button onClick={exportCsv} data-testid="button-export-audit"><Download />{t("au_export")}</Button></Guarded>} />
      <div className="flex items-center gap-2 rounded-lg border border-primary/15 bg-primary-soft/60 px-3 py-2 text-xs mb-3" data-testid="text-append-only"><Lock className="size-3.5 text-primary" />{t("au_appendOnly")}</div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-9 w-[220px] bg-card text-[13px]" data-testid="filter-action"><span className="text-muted-foreground mr-1">{t("au_action")}:</span><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("all")}</SelectItem>{ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action_${a}`)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-9 w-[210px] bg-card text-[13px]" data-testid="filter-person"><span className="text-muted-foreground mr-1">{t("au_person")}:</span><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("all")}</SelectItem>{people.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t("au_from")}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px] bg-card" data-testid="input-date-from" /></label>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t("au_to")}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px] bg-card" data-testid="input-date-to" /></label>
        {filtered && <Button size="sm" variant="ghost" onClick={() => { setAction("all"); setPerson("all"); setFrom(""); setTo(""); }}><X />{t("clearFilters")}</Button>}
        <span className="ml-auto text-xs text-muted-foreground tabular">{rows.length === 1 ? t("resultsOne") : t("results", { count: rows.length })}</span>
      </div>
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[13px]">
            <thead className="bg-muted/50 text-[11.5px] text-muted-foreground border-b">
              <tr>{[t("col_ts"), t("col_person"), t("col_roleAt"), t("col_action"), t("col_record"), t("col_change")].map((h) => <th key={h} className="px-3 py-2.5 text-left font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((e) => (
                <tr key={e.id} className="hover:bg-muted/30 align-top" data-testid={`row-audit-${e.id}`}>
                  <td className="px-3 py-2.5 whitespace-nowrap tabular text-muted-foreground">{fmt(e.ts, "datetime")}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap"><span className="flex items-center gap-2"><PersonAvatar name={e.person} size="sm" />{e.person}</span></td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">{t(`role_${e.role}`)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap"><span className="rounded-md bg-secondary px-2 py-0.5 text-[11.5px] font-medium text-secondary-foreground">{t(`action_${e.action}`)}</span></td>
                  <td className="px-3 py-2.5 whitespace-nowrap font-medium">{af.record(e)}</td>
                  <td className="px-3 py-2.5"><ChangeCell entry={e} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <EmptyState icon={SearchX} title={t("au_emptyTitle")} body={t("au_emptyBody")} />}
      </div>
    </div>
  );
}
