import { useMemo, useState } from "react";
import { Download, Lock, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, GatedButton, Initials, NativeSelect, PageHeader, Panel, ScopeLabel, useAuditValue } from "@/components/kit";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import type { ActionType } from "@/data/seed";

const ACTIONS: ActionType[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "role_switch", "integration_refresh", "reset"];

export default function Audit() {
  const { t, fmtDateTime, locale } = useI18n();
  const store = useStore();
  const val = useAuditValue();
  const [action, setAction] = useState("");
  const [person, setPerson] = useState("");
  const [date, setDate] = useState("");
  const all = store.state.audit;
  const people = [...new Set(all.map((e) => e.person))];
  const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(iso));
  const dates = [...new Set(all.map((e) => dayOf(e.ts)))];
  const rows = useMemo(() => all.filter((e) => (!action || e.action === action) && (!person || e.person === person) && (!date || dayOf(e.ts) === date)).slice().reverse(), [all, action, person, date]);
  const change = (e: (typeof rows)[number]) => e.field ? `${t(`field.${e.field}`)}: ${val(e, e.before)} → ${val(e, e.after)}` : "";

  const exportCsv = () => {
    if (!store.exportAudit()) return;
    const head = [t("au.time"), "ID", t("au.person"), t("au.role"), t("au.action"), t("au.record"), t("au.change"), t("au.note")];
    const lines = rows.map((e) => [fmtDateTime(e.ts), e.id, e.person, t(`role.${e.role}`), t(`action.${e.action}`), `${t(`rec.${e.recordType}`)} ${e.recordId}`, change(e), e.note ?? ""]);
    const csv = [head, ...lines].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `audit-trail-${store.state.audit.length}-${locale}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader title={t("au.title")} subtitle={t("au.subtitle")} eyebrow={<ScopeLabel>{t("au.scope", { n: rows.length, total: all.length })}</ScopeLabel>}
        actions={<GatedButton perm="audit.export" data-testid="button-export-csv" onClick={exportCsv}><Download className="h-4 w-4" />{t("au.export")}</GatedButton>} />
      <Panel className="rise overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <NativeSelect data-testid="select-audit-action" value={action} onChange={(e) => setAction(e.target.value)} className="w-52">
            <option value="">{t("au.allActions")}</option>{ACTIONS.map((a) => <option key={a} value={a}>{t(`action.${a}`)}</option>)}
          </NativeSelect>
          <NativeSelect data-testid="select-audit-person" value={person} onChange={(e) => setPerson(e.target.value)} className="w-44">
            <option value="">{t("au.allPeople")}</option>{people.map((p) => <option key={p} value={p}>{p}</option>)}
          </NativeSelect>
          <NativeSelect data-testid="select-audit-date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40">
            <option value="">{t("au.allDates")}</option>{dates.map((d) => <option key={d} value={d}>{new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${d}T12:00:00`))}</option>)}
          </NativeSelect>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><Lock className="h-3.5 w-3.5" />{t("au.immutable")}</span>
        </div>
        {rows.length === 0 ? <EmptyState icon={ScrollText} title={t("au.emptyTitle")} body={t("au.emptyBody")} action={<Button variant="outline" size="sm" onClick={() => { setAction(""); setPerson(""); setDate(""); }}>{t("common.clear")}</Button>} /> : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[1000px] text-[12.5px]">
              <thead className="bg-muted/80 text-[11.5px] text-muted-foreground"><tr>{[t("au.time"), t("au.person"), t("au.action"), t("au.record"), t("au.change"), t("au.note")].map((h) => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} data-testid={`row-audit-${e.id}`} className="border-b border-border/70 align-top last:border-0 hover:bg-muted/30">
                    <td className="whitespace-nowrap px-3 py-2 tnum text-muted-foreground">{fmtDateTime(e.ts)}<div className="font-mono text-[10.5px] opacity-70">{e.id}</div></td>
                    <td className="px-3 py-2"><div className="flex items-center gap-2"><Initials name={e.person} /><div><div className="font-medium">{e.person}</div><div className="text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</div></div></div></td>
                    <td className="px-3 py-2"><span className="rounded bg-secondary px-1.5 py-0.5 text-[11.5px] font-medium text-secondary-foreground">{t(`action.${e.action}`)}</span></td>
                    <td className="px-3 py-2"><div className="text-muted-foreground">{t(`rec.${e.recordType}`)}</div><div className="font-mono text-[11.5px] text-primary">{e.recordId}</div></td>
                    <td className="max-w-[360px] px-3 py-2 break-words">{change(e) || "—"}</td>
                    <td className="max-w-[220px] px-3 py-2 italic text-foreground/80">{e.note ?? ""}</td>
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
