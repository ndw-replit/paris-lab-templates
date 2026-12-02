import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, Gate, PageHeader, Panel } from "@/components/common";
import { useI18n } from "@/i18n";
import type { TKey } from "@/i18n/translations";
import { useStore } from "@/store";
import { can } from "@/lib/permissions";
import { TODAY_ISO } from "@/lib/clock";
import { useToast } from "@/hooks/use-toast";
import type { AuditAction, AuditEntry, AuditValue, PersonId } from "@/store/types";
import { ArrowRight, Download, Lock, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

const ACTIONS: AuditAction[] = ["import", "create", "edit", "ai_draft", "submit", "approve", "reject", "role_switch", "integration_refresh", "reset", "activity_logged", "meeting_recorded", "scenario_saved", "owner_assigned", "export"];

const localDay = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function AuditPage() {
  const { state, person, personById, logExport } = useStore();
  const i18n = useI18n();
  const { t, dateTime, date } = i18n;
  const { toast } = useToast();
  const [action, setAction] = useState("all");
  const [who, setWho] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const perm = can(person, "export_audit");

  const fmtVal = (v?: AuditValue | null): string => {
    if (!v) return "";
    switch (v.k) {
      case "status": return t(`status.${v.v}` as TKey);
      case "outcome": return t(`outcome.${v.v}` as TKey);
      case "role": return t(`role.${v.v}` as TKey);
      case "integration_status": return t(`intStatus.${v.v}` as TKey);
      case "activity": return t(`activity.${v.v}` as TKey);
      case "intent": return t(`intent.${v.v}` as TKey);
      case "person": { const p = personById(v.v); return p ? `${p.firstName} ${p.lastName}` : v.v; }
      case "date": return date(v.v);
      case "number": return i18n.num(Number(v.v), 2);
      default: return v.v;
    }
  };
  const fieldLabel = (e: AuditEntry) => {
    if (!e.field) return "";
    const known: Record<string, TKey> = { headline: "campaign.field.headline", audience: "campaign.field.audience", offer: "campaign.field.offer", callToAction: "campaign.field.callToAction", owner: "leads.col.owner", nextCallDate: "leads.col.nextCall", outcome: "leads.col.outcome", status: "common.status" };
    return known[e.field] ? t(known[e.field]) : e.field.startsWith("LD-") ? t("audit.openerFor", { id: e.field }) : e.field;
  };
  const recordLabel = (e: AuditEntry) => `${t(`record.${e.recordType}`)} ${e.recordType === "pack" ? e.recordLabel : e.recordType === "lead" ? `${e.recordId} · ${e.recordLabel}` : e.recordLabel}`;

  const rows = useMemo(
    () =>
      [...state.audit]
        .filter((e) => (action === "all" || e.action === action) && (who === "all" || e.personId === who) && (!from || localDay(e.at) >= from) && (!to || localDay(e.at) <= to))
        .sort((a, b) => b.at.localeCompare(a.at)),
    [state.audit, action, who, from, to],
  );

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const head = [t("audit.col.timestamp"), t("audit.col.person"), t("audit.col.role"), t("audit.col.action"), t("audit.col.record"), t("audit.col.field"), t("audit.col.before"), t("audit.col.after"), t("audit.col.note")];
    const lines = rows.map((e) => {
      const p = personById(e.personId);
      return [dateTime(e.at), p ? `${p.firstName} ${p.lastName}` : e.personId, t(`role.${e.role}`), t(`auditAction.${e.action}`), recordLabel(e), fieldLabel(e), fmtVal(e.before), fmtVal(e.after), e.note ?? ""].map(esc).join(",");
    });
    const blob = new Blob(["\ufeff" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-trail-${TODAY_ISO}-${i18n.lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    logExport(rows.length);
    toast({ title: t("toast.exported"), description: t("toast.exportedBody", { n: rows.length }) });
  };

  const filtered = action !== "all" || who !== "all" || from || to;
  return (
    <div>
      <PageHeader
        eyebrow={t("audit.eyebrow")}
        title={t("nav.audit")}
        description={t("audit.description")}
        actions={
          <Gate result={perm}>
            <Button disabled={!perm.ok || !rows.length} onClick={exportCsv} data-testid="button-export-csv"><Download /> {t("audit.export")}</Button>
          </Gate>
        }
      />
      <div className="rise mb-4 flex items-center gap-2 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2 text-xs text-primary" data-testid="text-append-only">
        <Lock className="h-3.5 w-3.5" /> {t("audit.appendOnly")}
      </div>
      <Panel className="rise">
        <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t("audit.col.action")}</Label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="h-8 w-[190px] text-xs" data-testid="filter-action"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("filter.allActions")}</SelectItem>{ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`auditAction.${a}`)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t("audit.col.person")}</Label>
            <Select value={who} onValueChange={setWho}>
              <SelectTrigger className="h-8 w-[170px] text-xs" data-testid="filter-person"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("filter.allPeople")}</SelectItem>{(["ines", "camille", "julien", "paul"] as PersonId[]).map((id) => { const p = personById(id)!; return <SelectItem key={id} value={id}>{p.firstName} {p.lastName}</SelectItem>; })}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label className="text-[11px] text-muted-foreground">{t("audit.from")}</Label><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] text-xs" data-testid="filter-date-from" /></div>
          <div className="space-y-1"><Label className="text-[11px] text-muted-foreground">{t("audit.to")}</Label><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] text-xs" data-testid="filter-date-to" /></div>
          {filtered && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setAction("all"); setWho("all"); setFrom(""); setTo(""); }}>{t("filter.clear")}</Button>}
          <span className="ml-auto text-xs text-muted-foreground tnum" data-testid="text-audit-count">{t("audit.count", { n: rows.length, total: state.audit.length })}</span>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm" data-testid="table-audit">
              <thead className="bg-secondary/40">
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">{t("audit.col.timestamp")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("audit.col.person")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("audit.col.action")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("audit.col.record")}</th>
                  <th className="px-4 py-2.5 font-medium">{t("audit.col.change")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => {
                  const p = personById(e.personId);
                  const b = fmtVal(e.before), a = fmtVal(e.after);
                  return (
                    <tr key={e.id} className="rise border-b align-top last:border-0 hover:bg-secondary/30" style={{ animationDelay: `${Math.min(i, 25) * 15}ms` }} data-testid={`row-audit-${e.id}`}>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted-foreground">{dateTime(e.at)}</td>
                      <td className="px-2 py-2.5"><span className="flex items-center gap-2"><Avatar person={p} size="xs" /><span><span className="block text-xs font-medium">{p?.firstName} {p?.lastName}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</span></span></span></td>
                      <td className="px-2 py-2.5"><span className={cn("inline-flex rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", e.action === "reject" && "border-destructive/30 text-destructive", e.action === "approve" && "border-[hsl(var(--chart-4)/.4)] text-[hsl(var(--chart-4))]", e.action === "ai_draft" && "border-accent bg-accent/20")}>{t(`auditAction.${e.action}`)}</span></td>
                      <td className="px-2 py-2.5 text-xs">{recordLabel(e)}{e.field && <span className="block text-[11px] text-muted-foreground">{fieldLabel(e)}</span>}</td>
                      <td className="max-w-[420px] px-4 py-2.5 text-xs">
                        {(b || a) && (
                          <span className="flex flex-wrap items-start gap-1.5">
                            {b && <span className="rounded bg-destructive/[0.06] px-1.5 py-0.5 text-foreground/70 line-through decoration-destructive/40">{b}</span>}
                            {b && a && <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />}
                            {a && <span className="rounded bg-[hsl(var(--chart-4)/.08)] px-1.5 py-0.5">{a}</span>}
                          </span>
                        )}
                        {e.note && <span className="mt-1 block italic text-muted-foreground">"{e.note}"</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={SearchX} title={t("audit.emptyTitle")} body={t("audit.emptyBody")} />
        )}
      </Panel>
    </div>
  );
}
