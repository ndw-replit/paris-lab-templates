import { useMemo, useState } from "react";
import { Download, Lock, SearchX } from "lucide-react";
import { ActionButton, Avatar, EmptyState, PageHeader, Panel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import * as seed from "@/data/seed";
import { useToast } from "@/hooks/use-toast";
import { useT, type TFn } from "@/i18n/translations";
import { downloadCsv, fmtDateTime, parisDay } from "@/lib/format";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { AuditAction, AuditChange, Language } from "@/lib/types";
import { FilterSelect } from "@/pages/lines";
import { userById, useWorkspace } from "@/store/workspace";

const FREE_TEXT = new Set<AuditChange["field"]>(["note", "evidence", "rejectionReason"]);

const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "attach_evidence", "run_checks", "role_switch", "integration_refresh", "export", "reset"];

export function changeValue(c: AuditChange, v: string | null, t: TFn, lang: Language): string {
  if (v == null || v === "") return "—";
  if (c.field === "status") return t(`status.${v}`);
  if (c.field === "disposition") return t(`disposition.${v}`);
  if (c.field === "role") return t(`roles.${v}`);
  if (c.field === "lastSync") return fmtDateTime(v, lang);
  return v;
}

export default function AuditTrail() {
  const ws = useWorkspace();
  const t = useT();
  const lang = ws.data.language;
  const { toast } = useToast();
  const [action, setAction] = useState("all");
  const [person, setPerson] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(() => [...ws.data.auditTrail].sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)).filter((a) => {
    const d = parisDay(a.at);
    return (action === "all" || a.action === action) && (person === "all" || a.userId === person) && (!from || d >= from) && (!to || d <= to);
  }), [ws.data.auditTrail, action, person, from, to]);

  const exportCsv = () => {
    const header = [t("audit.col.at"), t("audit.col.person"), t("audit.col.role"), t("audit.col.action"), t("audit.col.record"), t("audit.col.change")];
    const data = rows.map((a) => [fmtDateTime(a.at, lang), userById(a.userId)?.name ?? a.userId, t(`roles.${a.role}`), t(`audit.actions.${a.action}`), `${t(`audit.recordTypes.${a.recordType}`)} ${a.recordId}`,
      a.changes.map((c) => `${t(`audit.fields.${c.field}`)}: ${changeValue(c, c.before, t, lang)} -> ${changeValue(c, c.after, t, lang)}`).join("; ")]);
    downloadCsv(`audit-trail-${parisDay(new Date().toISOString())}.csv`, header, data);
    ws.recordExport("audit-trail");
    toast({ title: t("toast.exported"), description: t("toast.exportedBody", { n: data.length }) });
  };

  const filtered = action !== "all" || person !== "all" || from || to;
  return (
    <div>
      <PageHeader title={t("audit.title")} subtitle={t("audit.subtitle")}>
        <ActionButton check={can(ws.user, "export_audit")} variant="outline" data-testid="button-export-audit" onClick={exportCsv} disabled={rows.length === 0}><Download />{t("common.export")}</ActionButton>
      </PageHeader>
      <div className="rise mb-3 flex items-center gap-2.5 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2 text-[12.5px] text-primary" data-testid="notice-append-only">
        <Lock className="h-4 w-4 shrink-0" />{t("audit.appendOnly")}
      </div>
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <FilterSelect value={action} onChange={setAction} testid="filter-action" all={t("audit.allActions")} options={ACTIONS.map((a) => [a, t(`audit.actions.${a}`)])} width="w-[200px]" />
          <FilterSelect value={person} onChange={setPerson} testid="filter-person" all={t("audit.allPeople")} options={seed.users.map((u) => [u.id, u.name])} />
          <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t("common.from")}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[145px] bg-card text-[12.5px]" data-testid="input-date-from" /></label>
          <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t("common.to")}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[145px] bg-card text-[12.5px]" data-testid="input-date-to" /></label>
          {filtered && <Button variant="ghost" size="sm" onClick={() => { setAction("all"); setPerson("all"); setFrom(""); setTo(""); }}>{t("common.clearFilters")}</Button>}
          <span className="num ml-auto text-[12px] text-muted-foreground">{t("audit.entries", { n: rows.length })}</span>
        </div>
        {rows.length === 0 ? <EmptyState icon={SearchX} title={t("audit.empty")} /> : (
          <div className="max-h-[calc(100dvh-260px)] overflow-auto">
            <table className="w-full text-[12.5px]">
              <thead className="text-left text-[11.5px] text-muted-foreground">
                <tr className="border-b border-border">{(["at", "person", "role", "action", "record", "change"] as const).map((k) => <th key={k} className="sticky top-0 z-10 bg-card px-3 py-2 font-medium">{t(`audit.col.${k}`)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((a, i) => {
                  const u = userById(a.userId);
                  return (
                    <tr key={a.id} className="rise row-hover border-b border-border/60 align-top" style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }} data-testid={`row-audit-${a.id}`}>
                      <td className="num whitespace-nowrap px-3 py-2 text-muted-foreground">{fmtDateTime(a.at, lang)}<div className="font-mono text-[10.5px] opacity-70">{a.id}</div></td>
                      <td className="whitespace-nowrap px-3 py-2"><span className="flex items-center gap-1.5"><Avatar initials={u?.initials ?? "?"} className="h-5 w-5 text-[9px]" />{u?.name}</span></td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{t(`roles.${a.role}`)}</td>
                      <td className="whitespace-nowrap px-3 py-2"><span className="rounded bg-primary/[0.07] px-1.5 py-0.5 font-medium text-primary">{t(`audit.actions.${a.action}`)}</span></td>
                      <td className="whitespace-nowrap px-3 py-2"><span className="text-muted-foreground">{t(`audit.recordTypes.${a.recordType}`)}</span> <span className="font-mono text-[11.5px]">{a.recordId}</span></td>
                      <td className="px-3 py-2">
                        {a.changes.length === 0 ? <span className="text-muted-foreground">—</span> : a.changes.map((c, j) => (
                          <div key={j} className="max-w-[460px] leading-snug [word-spacing:1px]">
                            <span className="text-[11px] text-muted-foreground">{t(`audit.fields.${c.field}`)}</span>{" "}
                            <span className={cn("text-muted-foreground line-through decoration-muted-foreground/40", !FREE_TEXT.has(c.field) && "whitespace-nowrap")}>{changeValue(c, c.before, t, lang)}</span>{" "}
                            <span className="text-muted-foreground">→</span>{" "}
                            <span className={cn("font-medium", !FREE_TEXT.has(c.field) && "whitespace-nowrap")}>{changeValue(c, c.after, t, lang)}</span>
                          </div>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
