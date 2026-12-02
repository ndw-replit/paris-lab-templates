import { useState } from "react";
import { ArrowDown, ArrowUp, Download, ScrollText, ShieldCheck } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { brand } from "@/config/brand";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { TODAY } from "@/data/seed";
import { personName } from "@/lib/domain";
import { formatChange } from "@/lib/audit-format";
import { downloadFile } from "@/lib/export-brief";
import { EmptyState, GuardedButton, PageHeader, Panel, Pill, PersonAvatar, usePerm, type Tone } from "@/components/shared";
import type { AuditAction } from "@/data/types";

const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "complete", "role_switch", "integration_refresh", "reset", "export"];
const actionTone: Record<AuditAction, Tone> = {
  create: "navy",
  edit: "blue",
  ai_draft: "gold",
  submit: "gold",
  approve: "green",
  reject: "red",
  complete: "green",
  role_switch: "grey",
  integration_refresh: "blue",
  reset: "red",
  export: "grey",
};

type SortKey = "at" | "person" | "action" | "record";

export default function Audit() {
  const { ws, actions } = useWorkspace();
  const i18n = useI18n();
  const { t, tx, fmtDateTime } = i18n;
  const perm = usePerm();
  const { toast } = useToast();
  const [action, setAction] = useState("all");
  const [person, setPerson] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "at", dir: -1 });

  const rows = ws.audit
    .filter((a) => action === "all" || a.action === action)
    .filter((a) => person === "all" || a.personId === person)
    .filter((a) => !from || a.at.slice(0, 10) >= from)
    .filter((a) => !to || a.at.slice(0, 10) <= to)
    .sort((a, b) => {
      const v = (x: typeof a) => (sort.key === "at" ? x.at : sort.key === "person" ? personName(ws, x.personId) : sort.key === "action" ? tx(`audit.action.${x.action}`) : x.recordLabel);
      return v(a).localeCompare(v(b)) * sort.dir;
    });

  const peopleIds = [...new Set(ws.audit.map((a) => a.personId))];
  const anyFilter = action !== "all" || person !== "all" || from || to;

  const exportCsv = () => {
    const head = [t("audit.col.when"), t("audit.col.person"), t("audit.col.role"), t("audit.col.action"), t("audit.col.record"), t("audit.col.changes")];
    const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = rows.map((a) =>
      [
        a.at,
        personName(ws, a.personId),
        a.roleId ? tx(`role.${a.roleId}`) : "",
        tx(`audit.action.${a.action}`),
        `${tx(`audit.record.${a.recordType}`)}: ${a.recordLabel}`,
        a.changes.map((c) => formatChange(c, ws, i18n)).join(" | "),
      ]
        .map(q)
        .join(","),
    );
    downloadFile(`${brand.shortName}-audit-trail-${TODAY}.csv`, "\uFEFF" + [head.map(q).join(","), ...lines].join("\n"), "text/csv;charset=utf-8");
    actions.logExport("audit", t("audit.title"), "CSV", rows.length);
    toast({ title: t("audit.exported"), description: t("audit.exportedBody", { count: rows.length }) });
  };

  const Th = ({ k, label }: { k: SortKey; label: string }) => (
    <th className="px-3 py-2 font-medium">
      <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? ((s.dir * -1) as 1 | -1) : 1 }))} className="inline-flex items-center gap-1 hover:text-foreground" data-testid={`sort-audit-${k}`}>
        {label}
        {sort.key === k && (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        title={t("audit.title")}
        subtitle={t("audit.subtitle")}
        actions={
          <GuardedButton perm={perm("audit.export")} size="sm" onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-audit">
            <Download /> {t("audit.export")}
          </GuardedButton>
        }
      />
      <div className="rise mb-3 flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <div className="label-caps">{t("audit.filter.action")}</div>
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-8 w-[190px] bg-card text-[12.5px]" data-testid="filter-audit-action">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              {ACTIONS.map((a) => (
                <SelectItem key={a} value={a}>
                  {tx(`audit.action.${a}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <div className="label-caps">{t("audit.filter.person")}</div>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger className="h-8 w-[180px] bg-card text-[12.5px]" data-testid="filter-audit-person">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              {peopleIds.map((p) => (
                <SelectItem key={p} value={p}>
                  {personName(ws, p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <div className="label-caps">{t("audit.filter.from")}</div>
          <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] bg-card text-[12.5px]" data-testid="filter-audit-from" />
        </div>
        <div className="space-y-1">
          <div className="label-caps">{t("audit.filter.to")}</div>
          <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] bg-card text-[12.5px]" data-testid="filter-audit-to" />
        </div>
        {anyFilter && (
          <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => { setAction("all"); setPerson("all"); setFrom(""); setTo(""); }} data-testid="button-clear-audit-filters">
            {t("common.clearFilters")}
          </Button>
        )}
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> {t("audit.appendOnly")} · {t("audit.entries", { count: rows.length })}
        </span>
      </div>
      <Panel className="rise overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={ScrollText} title={t("audit.empty")} hint={t("audit.emptyHint")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-[12.5px]">
              <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                <tr>
                  <Th k="at" label={t("audit.col.when")} />
                  <Th k="person" label={t("audit.col.person")} />
                  <Th k="action" label={t("audit.col.action")} />
                  <Th k="record" label={t("audit.col.record")} />
                  <th className="px-3 py-2 font-medium">{t("audit.col.changes")}</th>
                </tr>
              </thead>
              <tbody className="stagger">
                {rows.map((a) => (
                  <tr key={a.id} className="border-b border-border/60 align-top last:border-0" data-testid={`row-audit-${a.id}`}>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px] text-muted-foreground">{fmtDateTime(a.at)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <PersonAvatar name={personName(ws, a.personId)} size={22} />
                        <div className="leading-tight">
                          <div className="font-medium">{personName(ws, a.personId)}</div>
                          <div className="text-[11px] text-muted-foreground">{a.roleId ? tx(`role.${a.roleId}`) : ""}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Pill t={actionTone[a.action]}>{tx(`audit.action.${a.action}`)}</Pill>
                    </td>
                    <td className="px-3 py-2">
                      <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{tx(`audit.record.${a.recordType}`)}</div>
                      <div className="font-medium">{a.recordLabel}</div>
                    </td>
                    <td className="px-3 py-2">
                      {a.changes.length === 0 ? (
                        <span className="text-muted-foreground">–</span>
                      ) : (
                        <ul className="space-y-0.5">
                          {a.changes.map((c, i) => (
                            <li key={i} className="text-[12px]">
                              {formatChange(c, ws, i18n)}
                            </li>
                          ))}
                        </ul>
                      )}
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
