import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Download, FilterX, Lock, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState, Gated, PageHeader, useTypedFormat } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { brand } from "@/config/brand";
import { APP_TODAY, PEOPLE } from "@/data/seed";
import { can } from "@/lib/permissions";
import { localDateKey } from "@/lib/audit";
import { personName, useStore } from "@/lib/store";
import { AUDIT_ACTIONS, type AuditEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACTION_TONE: Partial<Record<AuditEntry["action"], string>> = {
  approve: "bg-success/10 text-success border-success/30",
  reject: "bg-destructive/10 text-destructive border-destructive/30",
  submit: "bg-accent/25 text-accent-foreground border-accent",
  route_change: "bg-primary/[0.07] text-primary border-primary/25",
  reset: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function AuditTrail() {
  const { t, fmtDateTime, lang } = useT();
  const { state, me, logExport } = useStore();
  const { toast } = useToast();
  const fmt = useTypedFormat();
  const [action, setAction] = useState("all");
  const [person, setPerson] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(() => state.audit.filter((e) => {
    if (action !== "all" && e.action !== action) return false;
    if (person !== "all" && e.personId !== person) return false;
    const d = localDateKey(e.at);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return true;
  }), [state.audit, action, person, from, to]);

  const anyFilter = action !== "all" || person !== "all" || from || to;
  const exportBlock = can(me.id, "export");

  const doExport = () => {
    const header = ["audit.col.time", "audit.col.person", "audit.col.role", "audit.col.action", "audit.col.record", "audit.col.field", "audit.col.before", "audit.col.after", "audit.col.note"] as const;
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [header.map((h) => esc(t(h))).join(",")];
    rows.forEach((e) => lines.push([
      fmtDateTime(e.at), personName(e.personId) ?? "", t(`role.${e.roleId}`), t(`action.${e.action}`), fmt.record(e),
      e.field ? t(`field.${e.field}`) : "", fmt.value(e.before), fmt.value(e.after), e.note ?? "",
    ].map(esc).join(",")));
    const d = `${APP_TODAY.year}-${String(APP_TODAY.monthIndex + 1).padStart(2, "0")}-${APP_TODAY.day}`;
    const file = `${brand.shortName.toLowerCase().replace(/\s+/g, "-")}-audit-trail-${lang}-${d}.csv`;
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    logExport(rows.length);
    toast({ title: t("toast.exported"), description: t("toast.exportedDesc", { n: rows.length, file }) });
  };

  return (
    <div>
      <PageHeader title={t("audit.title")} subtitle={t("audit.subtitle")}>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11.5px] text-muted-foreground"><Lock className="h-3 w-3" />{t("audit.appendOnly")}</span>
        <Gated reason={exportBlock ? t(exportBlock) : null}>
          <Button size="sm" disabled={!!exportBlock} onClick={doExport} className="gap-1.5" data-testid="button-export-csv"><Download className="h-4 w-4" />{t("audit.export")}</Button>
        </Gated>
      </PageHeader>

      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">{t("audit.filterAction")}</Label>
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-9 w-[220px] bg-card text-[13px]" data-testid="filter-action"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("audit.allActions")}</SelectItem>
              {AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">{t("audit.filterPerson")}</Label>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger className="h-9 w-[190px] bg-card text-[13px]" data-testid="filter-person"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("audit.allPeople")}</SelectItem>
              {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="from" className="text-[11px] text-muted-foreground">{t("audit.from")}</Label>
          <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[160px] bg-card text-[13px]" data-testid="input-date-from" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to" className="text-[11px] text-muted-foreground">{t("audit.to")}</Label>
          <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[160px] bg-card text-[13px]" data-testid="input-date-to" />
        </div>
        {anyFilter && (
          <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => { setAction("all"); setPerson("all"); setFrom(""); setTo(""); }} data-testid="button-clear-audit-filters">
            <FilterX className="h-4 w-4" />{t("common.clearFilters")}
          </Button>
        )}
        <span className="ml-auto text-[12px] tabular-nums text-muted-foreground" data-testid="text-audit-count">{t("audit.entries", { n: rows.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {rows.length === 0 ? (
          <EmptyState icon={<ScrollText className="h-5 w-5" />} title={t("audit.emptyTitle")} body={t("audit.emptyBody")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-[12.5px]">
              <thead className="bg-muted/50">
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  {(["time", "person", "action", "record", "field", "before", "after"] as const).map((c) => (
                    <th key={c} className="px-3 py-2.5 font-semibold first:pl-5">{t(`audit.col.${c}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.012, 0.3) }}
                    className="border-b border-border/60 align-top last:border-0 hover:bg-muted/40" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 pl-5 tabular-nums text-muted-foreground">{fmtDateTime(e.at)}</td>
                    <td className="px-3 py-2.5"><p className="font-medium">{personName(e.personId)}</p><p className="text-[11px] text-muted-foreground">{t(`role.${e.roleId}`)}</p></td>
                    <td className="px-3 py-2.5"><span className={cn("inline-flex whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium", ACTION_TONE[e.action] ?? "border-border bg-secondary")}>{t(`action.${e.action}`)}</span></td>
                    <td className="px-3 py-2.5"><span className={e.record.startsWith("HR-") ? "id-mono text-primary" : ""}>{fmt.record(e)}</span></td>
                    <td className="px-3 py-2.5 text-muted-foreground">{e.field ? t(`field.${e.field}`) : ""}</td>
                    <td className="max-w-[220px] px-3 py-2.5 text-muted-foreground"><p className="line-clamp-3 break-words">{fmt.value(e.before) || <span className="opacity-40">—</span>}</p></td>
                    <td className="max-w-[260px] px-3 py-2.5">
                      <p className="line-clamp-3 break-words">{fmt.value(e.after) || <span className="opacity-40">—</span>}</p>
                      {e.note && <p className="mt-1 line-clamp-2 text-[11.5px] italic text-muted-foreground">{e.note}</p>}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
