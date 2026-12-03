import { useMemo, useState } from "react";
import { Download, Lock, SearchX } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, GatedButton, PageHeader, Panel } from "@/components/common/ui-bits";
import { brand } from "@/config/brand";
import { people } from "@/data/seed";
import type { AuditAction, AuditChange, AuditEntry, SummaryStatus } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl, type Dict } from "@/i18n/translations";
import { fmtDateTime, fmtMonth, fmtNum, scopeLabel } from "@/lib/format";
import { can } from "@/lib/permissions";
import { getPerson, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "role_switch", "integration_refresh", "reset", "delete", "load"];
const ALLV = "all";
const actionTone: Record<AuditAction, string> = {
  create: "bg-primary-soft text-primary", edit: "bg-muted text-foreground", ai_draft: "bg-primary-soft text-primary", submit: "bg-accent-soft text-foreground",
  approve: "bg-[hsl(var(--success)/0.1)] text-success", reject: "bg-destructive/10 text-destructive", role_switch: "bg-muted text-muted-foreground",
  integration_refresh: "bg-muted text-muted-foreground", reset: "bg-destructive/10 text-destructive", delete: "bg-destructive/10 text-destructive", load: "bg-primary-soft text-primary",
};

const valueText = (c: AuditChange, v: string | undefined, t: Dict) => (v === undefined || v === "" ? "-" : c.field === "status" ? t.status[v as SummaryStatus] ?? v : v);
export const recordText = (e: AuditEntry, t: Dict) => {
  const label = e.record.type === "summary" || e.record.type === "activity" ? scopeLabel(e.record.label, t)
    : e.record.type === "integration" ? t.integrationNames[e.record.label as keyof Dict["integrationNames"]]
    : e.record.type === "scenario" && (e.record.label === "base" || e.record.label === "saudi") ? t.scenarios[e.record.label]
    : e.record.label;
  return e.record.quarter ? `${label} · ${t.quarters[e.record.quarter]}` : label;
};
const changeText = (e: AuditEntry, t: Dict) => e.changes.map((c) => `${t.audit.fields[c.field]}: ${valueText(c, c.before, t)} -> ${valueText(c, c.after, t)}`).join(" | ");

export default function Audit() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const [action, setAction] = useState(ALLV);
  const [who, setWho] = useState(ALLV);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(() => [...data.audit]
    .filter((e) => (action === ALLV || e.action === action) && (who === ALLV || e.personId === who) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to))
    .sort((a, b) => (a.at < b.at ? 1 : -1)), [data.audit, action, who, from, to]);

  const exportCsv = () => {
    const c = t.audit.csv;
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [[c.timestamp, c.person, c.role, c.action, c.recordId, c.record, c.changes].map(esc).join(",")];
    rows.forEach((e) => lines.push([e.at.replace("T", " "), getPerson(e.personId).name, t.roles[e.role], t.actions[e.action], e.record.id, recordText(e, t), changeText(e, t)].map(esc).join(",")));
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${brand.shortName.toLowerCase()}-audit-2026-12-03-${lang}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast({ title: t.toasts.exported, description: tpl(t.audit.count, { n: fmtNum(rows.length, lang) }) });
  };
  const filtered = action !== ALLV || who !== ALLV || from || to;

  return (
    <div>
      <PageHeader title={t.audit.title} subtitle={t.audit.subtitle} actions={
        <>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-[11px] text-muted-foreground"><Lock className="size-3" />{t.audit.readOnly}</span>
          <GatedButton gate={can(person, "export_audit")} size="sm" onClick={exportCsv} disabled={!rows.length} data-testid="button-export-csv"><Download />{t.audit.export}</GatedButton>
        </>
      } />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-8 w-[190px] bg-card text-[13px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALLV}>{t.audit.allActions}</SelectItem>{ACTIONS.map((a) => <SelectItem key={a} value={a}>{t.actions[a]}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={who} onValueChange={setWho}>
            <SelectTrigger className="h-8 w-[180px] bg-card text-[13px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALLV}>{t.audit.allPeople}</SelectItem>{people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t.common.from}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] bg-card text-[13px]" data-testid="input-audit-from" /></label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t.common.to}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] bg-card text-[13px]" data-testid="input-audit-to" /></label>
          {filtered && <Button size="sm" variant="ghost" onClick={() => { setAction(ALLV); setWho(ALLV); setFrom(""); setTo(""); }}>{t.common.clear}</Button>}
          <span className="ml-auto text-xs text-muted-foreground tabular">{tpl(t.audit.count, { n: fmtNum(rows.length, lang) })}</span>
        </div>
        {rows.length === 0 ? <EmptyState icon={<SearchX className="size-5" />} title={t.audit.emptyTitle} body={t.audit.emptyBody} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-[12.5px]">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pl-4 pr-3 font-medium">{t.audit.when}</th><th className="px-3 font-medium">{t.audit.person}</th>
                  <th className="px-3 font-medium">{t.audit.action}</th><th className="px-3 font-medium">{t.audit.record}</th><th className="px-3 pr-4 font-medium">{t.audit.change}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <tr key={e.id} className="rise-in border-b border-border/60 align-top last:border-0 hover:bg-muted/30" style={{ animationDelay: `${Math.min(i, 20) * 15}ms` }} data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap py-2.5 pl-4 pr-3 tabular text-muted-foreground">{fmtDateTime(e.at, t)}</td>
                    <td className="px-3 py-2.5"><p className="font-medium">{getPerson(e.personId).name}</p><p className="text-[11px] text-muted-foreground">{t.roles[e.role]}</p></td>
                    <td className="px-3 py-2.5"><span className={cn("whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium", actionTone[e.action])}>{t.actions[e.action]}</span></td>
                    <td className="px-3 py-2.5"><p>{recordText(e, t)}</p><p className="font-mono text-[10.5px] text-muted-foreground">{e.record.id}</p></td>
                    <td className="max-w-[420px] px-3 py-2.5 pr-4">
                      {e.changes.length === 0 ? <span className="text-muted-foreground">-</span> : e.changes.map((c, j) => (
                        <p key={j} className="leading-snug"><span className="text-muted-foreground">{t.audit.fields[c.field]}: </span>
                          {c.before !== undefined && <><span className="text-muted-foreground line-through decoration-muted-foreground/40">{valueText(c, c.before, t)}</span><span className="mx-1 text-muted-foreground">→</span></>}
                          <span className="text-foreground">{valueText(c, c.after, t)}</span></p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
