import { useMemo, useState } from "react";
import { Download, Lock, ScrollText } from "lucide-react";
import { useI18n, type TKey } from "@/i18n";
import { useStore, personById, logExport } from "@/store/store";
import { people } from "@/data/seed";
import type { AuditAction, AuditEntry } from "@/data/types";
import { Avatar2, EmptyState, GateButton, Mono, PageHeader, Panel, SortTh, Th, useSort } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { brand } from "@/config/brand";
import { TODAY } from "@/lib/clock";

const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "cancel", "move", "role_switch", "integration_refresh", "reset", "export"];
const PAGE = 15;

export default function Audit() {
  const { t, dateTime, value, fieldLabel } = useI18n();
  const { toast } = useToast();
  const entries = useStore((s) => s.audit);
  const [action, setAction] = useState("all");
  const [person, setPerson] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => entries.filter((e) => {
    const d = e.at.slice(0, 10);
    const local = new Date(e.at); const ld = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(local.getDate()).padStart(2, "0")}`;
    return (action === "all" || e.action === action) && (person === "all" || e.personId === person) && (!from || (ld || d) >= from) && (!to || (ld || d) <= to);
  }), [entries, action, person, from, to]);
  const sort = useSort(filtered, "at", { at: (e) => e.at, person: (e) => personById(e.personId).name, action: (e) => t(`action.${e.action}` as TKey), record: (e) => e.recordLabel, role: (e) => t(`role.${e.role}` as TKey) }, "desc");
  const pages = Math.max(1, Math.ceil(sort.sorted.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const visible = sort.sorted.slice(cur * PAGE, cur * PAGE + PAGE);

  const recordText = (e: AuditEntry) => {
    let label = e.recordLabel;
    if (e.recordType === "a11y_check") { const [sc, kind] = e.recordId.split(":"); label = `${t(`screen.${sc}` as TKey)} · ${t(`check.${kind}` as TKey)}`; }
    if (e.recordType === "integration") label = t(`admin.int.${e.recordId}` as TKey);
    return `${t(`rtype.${e.recordType}` as TKey)} · ${label}`;
  };
  const short = (v: string) => (v.length > 140 ? `${v.slice(0, 137)}…` : v);
  const changeText = (e: AuditEntry) => e.changes.map((c) => c.kind === "text" && c.before == null && c.after == null ? fieldLabel(c.field) : `${fieldLabel(c.field)}: ${value(c, c.before)} → ${value(c, c.after)}`).join("; ");

  const exportCsv = () => {
    const head = [t("audit.col.time"), "ID", t("audit.col.person"), t("audit.col.role"), t("audit.col.action"), t("audit.col.record"), t("audit.col.change"), t("field.note")];
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = sort.sorted.map((e) => [e.at, e.id, personById(e.personId).name, t(`role.${e.role}` as TKey), t(`action.${e.action}` as TKey), recordText(e), changeText(e), e.note ?? ""].map(q).join(","));
    const r = logExport(sort.sorted.length);
    if (!r.ok) { toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" }); return; }
    const blob = new Blob(["\uFEFF" + [head.map(q).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${brand.shortName.toLowerCase()}-audit-trail-${TODAY}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: t("audit.exported", { count: lines.length }), description: a.download });
  };
  const clear = () => { setAction("all"); setPerson("all"); setFrom(""); setTo(""); setPage(0); };

  return (
    <div>
      <PageHeader title={t("audit.title")} subtitle={t("audit.subtitle")}
        actions={<><span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground"><Lock className="h-3 w-3" />{t("audit.readonly")}</span>
          <GateButton perm="audit.export" size="sm" onClick={exportCsv} data-testid="button-export-csv"><Download className="h-3.5 w-3.5" />{t("audit.export")}</GateButton></>} />
      <Panel bodyClass="p-0" title={t("common.rows", { count: filtered.length })}
        actions={
          <>
            <Select value={action} onValueChange={(v) => { setAction(v); setPage(0); }}>
              <SelectTrigger className="h-8 w-[180px] text-[12px]" data-testid="filter-action"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("audit.allActions")}</SelectItem>{ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}` as TKey)}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={person} onValueChange={(v) => { setPerson(v); setPage(0); }}>
              <SelectTrigger className="h-8 w-[160px] text-[12px]" data-testid="filter-person"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("audit.allPeople")}</SelectItem>{people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            <label className="flex items-center gap-1 text-[11.5px] text-muted-foreground">{t("common.from")}<Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} className="h-8 w-[136px] text-[12px]" data-testid="filter-from" /></label>
            <label className="flex items-center gap-1 text-[11.5px] text-muted-foreground">{t("common.to")}<Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} className="h-8 w-[136px] text-[12px]" data-testid="filter-to" /></label>
          </>
        }>
        {visible.length === 0 ? (
          <EmptyState icon={<ScrollText className="h-5 w-5" />} title={t("audit.empty")} action={<Button size="sm" variant="outline" onClick={clear} data-testid="button-clear-audit">{t("common.clear")}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/40"><tr>
                <SortTh label={t("audit.col.time")} k="at" sort={sort} /><SortTh label={t("audit.col.person")} k="person" sort={sort} /><SortTh label={t("audit.col.role")} k="role" sort={sort} />
                <SortTh label={t("audit.col.action")} k="action" sort={sort} /><SortTh label={t("audit.col.record")} k="record" sort={sort} /><Th>{t("audit.col.change")}</Th>
              </tr></thead>
              <tbody>
                {visible.map((e, i) => (
                  <tr key={e.id} className="border-b border-border/60 align-top last:border-0 fade-up" style={{ animationDelay: `${i * 20}ms` }} data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2"><div className="tabular">{dateTime(e.at)}</div><Mono className="text-muted-foreground">{e.id}</Mono></td>
                    <td className="px-3 py-2"><span className="flex items-center gap-1.5 whitespace-nowrap"><Avatar2 name={personById(e.personId).name} className="h-5 w-5 text-[9px]" />{personById(e.personId).name}</span></td>
                    <td className="px-3 py-2 text-muted-foreground">{t(`role.${e.role}` as TKey)}</td>
                    <td className="px-3 py-2"><span className="whitespace-nowrap rounded bg-primary/[0.07] px-1.5 py-0.5 text-[11.5px] font-medium text-primary">{t(`action.${e.action}` as TKey)}</span></td>
                    <td className="px-3 py-2">{recordText(e)}</td>
                    <td className="max-w-[380px] px-3 py-2 text-[12px]">
                      {e.changes.map((c, k) => (
                        <div key={k}>
                          <span className="text-muted-foreground">{fieldLabel(c.field)}</span>
                          {!(c.kind === "text" && c.before == null && c.after == null) && <>: <span className="text-muted-foreground line-through decoration-muted-foreground/40" title={value(c, c.before)}>{short(value(c, c.before))}</span> <span className="text-muted-foreground">→</span> <span className="font-medium" title={value(c, c.after)}>{short(value(c, c.after))}</span></>}
                        </div>
                      ))}
                      {e.note && <div className="text-muted-foreground italic">{e.note}</div>}
                      {!e.changes.length && !e.note && <span className="text-muted-foreground">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t px-4 py-2 text-[12px] text-muted-foreground">
          <span>{t("common.page", { page: cur + 1, total: pages })}</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" disabled={cur === 0} onClick={() => setPage(cur - 1)} data-testid="button-prev-page">{t("common.prev")}</Button>
            <Button size="sm" variant="outline" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} data-testid="button-next-page">{t("common.next")}</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
