import { useState } from "react";
import { Download, Lock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, GatedButton, PageHeader, Panel } from "@/components/common/ui-bits";
import { brand } from "@/config/brand";
import { people } from "@/data/seed";
import type { AuditAction, AuditChange, AuditEntry, IntegrationId, NeedId, SeatMix, SummaryStatus } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { countLabel, tpl, type Dict, type Lang } from "@/i18n/translations";
import { fmtDateTime, fmtNum, fmtPct } from "@/lib/format";
import { can } from "@/lib/permissions";
import { getPerson, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { OPTION_CODES } from "../../../../lib/api-zod/src/business-rules";
const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "slider_change", "role_switch", "integration_refresh", "reset"];
const valueText = (c: AuditChange, v: string | undefined, t: Dict, lang: Lang) => {
  if (!v) return "—";
  if (c.field === "comment" && v === "seed_approval") return t.decisions.seedApproval;
  if (c.field === "status") return t.status[v as SummaryStatus] ?? v;
  if (c.field === "durationMonths" || c.field === "startsInMonths") return countLabel(Number(v), "month", t);
  if (c.field === "inCountryMin") return fmtPct(Number(v), lang, false);
  if (c.field === "totalCost" || c.field === "saving") return new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(v));
  if (c.field === "mix") {
    try { const mix = JSON.parse(v) as SeatMix; return OPTION_CODES.map(o => countLabel(mix[o], o, t)).join(" · "); } catch { return v; }
  }
  return v;
};
const recordText = (e: AuditEntry, t: Dict) => e.record.type === "decision" || e.record.type === "planner" ? t.needs[e.record.label as NeedId] : e.record.type === "integration" ? t.admin.integrations[e.record.id as IntegrationId] : e.record.label;
export default function Audit() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const [action, setAction] = useState("all");
  const [who, setWho] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const rows = [...data.audit].filter(e => (action === "all" || e.action === action) && (who === "all" || e.personId === who) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)).sort((a, b) => b.at.localeCompare(a.at));
  const exportCsv = () => {
    if (!can(person, "export_audit").allowed) return;
    const c = t.audit.csv;
    const escape = (v: string) => `"${(/^[=+@-]/.test(v) ? "'" : "") + v.replace(/"/g, '""')}"`;
    const lines = [[c.timestamp, c.person, c.role, c.action, c.recordId, c.record, c.changes], ...rows.map(e => [e.at, getPerson(e.personId).name, t.roles[e.role], t.actions[e.action], e.record.id, recordText(e, t), e.changes.map(change => `${t.fields[change.field]}: ${valueText(change, change.before, t, lang)} → ${valueText(change, change.after, t, lang)}`).join(" | ")])].map(row => row.map(escape).join(","));
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `${brand.shortName}-audit-2026-12-03-${lang}.csv`; a.click(); URL.revokeObjectURL(url);
    toast({ title: t.toasts.exported });
  };
  return <div><PageHeader title={t.audit.title} subtitle={t.audit.subtitle} actions={<><span className="inline-flex items-center gap-1 border bg-muted px-2 py-1 text-xs text-muted-foreground"><Lock className="size-3" />{t.audit.readOnly}</span><GatedButton gate={can(person, "export_audit")} size="sm" disabled={!rows.length} onClick={exportCsv} data-testid="button-export-csv"><Download />{t.audit.export}</GatedButton></>} />
    <Panel><div className="flex flex-wrap items-center gap-2 border-b p-3">
      <Select value={action} onValueChange={setAction}><SelectTrigger className="h-8 w-[210px]" aria-label={t.audit.action}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t.audit.allActions}</SelectItem>{ACTIONS.map(a => <SelectItem key={a} value={a}>{t.actions[a]}</SelectItem>)}</SelectContent></Select>
      <Select value={who} onValueChange={setWho}><SelectTrigger className="h-8 w-[180px]" aria-label={t.audit.person}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t.audit.allPeople}</SelectItem>{people.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t.common.from}<Input type="date" value={from} onChange={e => setFrom(e.target.value)} className="h-8 w-[140px]" /></label><label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t.common.to}<Input type="date" value={to} onChange={e => setTo(e.target.value)} className="h-8 w-[140px]" /></label>
      {(action !== "all" || who !== "all" || from || to) && <Button size="sm" variant="ghost" onClick={() => { setAction("all"); setWho("all"); setFrom(""); setTo(""); }}>{t.common.clear}</Button>}<span className="ml-auto text-xs text-muted-foreground">{tpl(t.audit.count, { n: fmtNum(rows.length, lang) })}</span>
    </div>{rows.length ? <div className="overflow-auto"><table className="w-full min-w-[980px] text-xs"><thead><tr className="border-b bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">{[t.audit.when, t.audit.person, t.audit.action, t.audit.record, t.audit.change].map(label => <th key={label} className="p-3 font-medium">{label}</th>)}</tr></thead><tbody>{rows.map(e => <tr key={e.id} className="border-b border-border/60 align-top hover:bg-muted/30"><td className="whitespace-nowrap p-3 text-muted-foreground tabular">{fmtDateTime(e.at, t)}</td><td className="p-3"><p className="font-medium">{getPerson(e.personId).name}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{t.roles[e.role]}</p></td><td className="p-3"><span className="inline-block border bg-primary-soft px-1.5 py-1 text-[10px] font-medium text-primary">{t.actions[e.action]}</span></td><td className="p-3"><p>{recordText(e, t)}</p><p className="mt-1 font-mono text-[10px] text-muted-foreground">{e.record.id}</p></td><td className="max-w-[420px] p-3">{e.changes.length ? e.changes.map((change, index) => <p key={index} className="mb-1 break-words leading-relaxed"><span className="text-muted-foreground">{t.fields[change.field]}: </span>{change.before !== undefined && <><span className="text-muted-foreground line-through">{valueText(change, change.before, t, lang)}</span><span> → </span></>}<span>{valueText(change, change.after, t, lang)}</span></p>) : "—"}</td></tr>)}</tbody></table></div> : <EmptyState icon={<Lock className="size-5" />} title={t.audit.emptyTitle} body={t.audit.emptyBody} />}</Panel>
  </div>;
}
