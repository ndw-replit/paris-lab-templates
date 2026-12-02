import { useMemo, useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Download, Lock, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PEOPLE, type AuditAction, type AuditEntry, type AuditValue } from "@/data/seed";
import { formatDateTime } from "@/lib/clock";
import { personById, useAppState } from "@/store";
import { translate, useT, type TKey } from "@/i18n/translations";
import type { Lang } from "@/store";
import { EmptyState, Gate, Initials, Mono, PageHeader, Panel, usePermission } from "@/components/kit";
import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

const ACTIONS: AuditAction[] = ["create", "edit", "ai_draft", "submit", "approve", "reject", "role_switch", "integration_refresh", "reset", "progress_update"];

const actionTone: Partial<Record<AuditAction, string>> = {
  approve: "bg-pass/10 text-pass border-pass/30",
  reject: "bg-fail/10 text-fail border-fail/30",
  submit: "bg-accent/25 text-accent-foreground border-accent",
  ai_draft: "bg-accent/15 text-accent-foreground border-accent/60",
  reset: "bg-fail/5 text-fail border-fail/20",
};

export function fmtValue(lang: Lang, key: string, v: AuditValue): string {
  if (v === null || v === "") return "—";
  if (typeof v === "boolean") return translate(lang, v ? "common.yes" : "common.no");
  if (key === "status") return translate(lang, `status.${v}` as TKey);
  if (key === "progress") return translate(lang, `progress.${v}` as TKey);
  if (key === "role") return translate(lang, `role.${v}` as TKey);
  if (key === "skill") return translate(lang, `skill.${v}` as TKey);
  if (key === "lastSync" && typeof v === "string") return formatDateTime(v, lang);
  return String(v);
}
export function fmtKey(lang: Lang, key: string): string {
  if (key.startsWith("dep:")) return translate(lang, "field.dep", { id: key.slice(4) });
  const k = `field.${key}` as TKey;
  return translate(lang, k) === k ? key : translate(lang, k);
}
function fmtObj(lang: Lang, o?: Record<string, AuditValue>) {
  if (!o) return "";
  return Object.entries(o)
    .map(([k, v]) => `${fmtKey(lang, k)}: ${fmtValue(lang, k, v)}`)
    .join("; ");
}

function KV({ o }: { o?: Record<string, AuditValue> }) {
  const { lang } = useAppState();
  if (!o || Object.keys(o).length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="space-y-0.5">
      {Object.entries(o).map(([k, v]) => (
        <div key={k} className="flex gap-1 text-[11.5px] leading-snug">
          <span className="shrink-0 text-muted-foreground">{fmtKey(lang, k)}:</span>
          <span className="line-clamp-2 break-words font-medium">{fmtValue(lang, k, v)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Audit() {
  const t = useT();
  const { audit, lang } = useAppState();
  const { can, reason } = usePermission();
  const [action, setAction] = useState<string>("all");
  const [person, setPerson] = useState<string>("all");
  const [from, setFrom] = useState("2026-11-27");
  const [to, setTo] = useState("2026-11-27");

  const rows = useMemo(
    () =>
      [...audit]
        .filter((e) => (action === "all" || e.action === action) && (person === "all" || e.personId === person))
        .filter((e) => (!from || e.ts.slice(0, 10) >= from) && (!to || e.ts.slice(0, 10) <= to))
        .sort((a, b) => b.ts.localeCompare(a.ts) || b.id.localeCompare(a.id)),
    [audit, action, person, from, to],
  );

  const exportCsv = () => {
    const head = [t("au.when"), t("au.person"), t("au.role"), t("au.action"), t("au.record"), t("au.before"), t("au.after")];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = rows.map((e: AuditEntry) =>
      [e.ts, personById(e.personId).name, t(`role.${e.role}` as TKey), t(`act.${e.action}` as TKey), e.record, fmtObj(lang, e.before), fmtObj(lang, e.after)].map(esc).join(","),
    );
    const blob = new Blob(["\ufeff" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${brand.shortName.toLowerCase()}-audit-${from || "all"}-${to || "all"}-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("au.exported", { n: rows.length }));
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader
        title={t("au.title")}
        subtitle={t("au.subtitle")}
        eyebrow={
          <span className="inline-flex items-center gap-1 text-primary">
            <Lock className="size-3" />
            {t("au.immutable")}
          </span>
        }
      >
        <Gate blocked={!can("export_audit")} reason={reason("export_audit")}>
          <Button onClick={exportCsv} disabled={!can("export_audit") || rows.length === 0} data-testid="button-export-audit">
            <Download />
            {t("au.export")}
          </Button>
        </Gate>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-9 w-[200px] bg-card" data-testid="filter-audit-action">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("au.allActions")}</SelectItem>
            {ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {t(`act.${a}` as TKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-9 w-[190px] bg-card" data-testid="filter-audit-person">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("au.allPeople")}</SelectItem>
            {PEOPLE.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t("au.from")}
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px] bg-card" data-testid="input-audit-from" />
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t("au.to")}
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px] bg-card" data-testid="input-audit-to" />
        </label>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">{t("au.entries", { n: rows.length })}</span>
      </div>

      <Panel className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<ScrollText className="size-5" />} title={t("au.empty")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[12.5px]">
              <thead className="bg-muted/50 text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t("au.when")}</th>
                  <th className="px-3 py-2 font-semibold">{t("au.person")}</th>
                  <th className="px-3 py-2 font-semibold">{t("au.action")}</th>
                  <th className="px-3 py-2 font-semibold">{t("au.record")}</th>
                  <th className="px-3 py-2 font-semibold">{t("au.before")}</th>
                  <th className="px-3 py-2 font-semibold">{t("au.after")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => {
                  const p = personById(e.personId);
                  return (
                    <motion.tr
                      key={e.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i, 20) * 0.02 }}
                      className="border-t border-border/60 align-top"
                      data-testid={`row-audit-${e.id}`}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <Mono>{formatDateTime(e.ts, lang)}</Mono>
                        <div className="font-mono text-[10px] text-muted-foreground">{e.id}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <Initials name={p.name} className="size-6 text-[10px]" />
                          <div className="leading-tight">
                            <div className="font-medium">{p.name}</div>
                            <div className="text-[11px] text-muted-foreground">{t(`role.${e.role}` as TKey)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={cn("inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium", actionTone[e.action] ?? "border-border bg-secondary text-secondary-foreground")}>
                          {t(`act.${e.action}` as TKey)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <Mono className="font-semibold text-primary">{e.record}</Mono>
                      </td>
                      <td className="max-w-[280px] px-3 py-2.5">
                        <KV o={e.before} />
                      </td>
                      <td className="max-w-[280px] px-3 py-2.5">
                        <KV o={e.after} />
                      </td>
                    </motion.tr>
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
