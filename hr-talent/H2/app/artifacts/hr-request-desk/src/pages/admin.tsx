import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { motion } from "framer-motion";
import { AlertTriangle, Check, Minus, RefreshCw, Scale, Workflow, Cloud } from "lucide-react";
import { SiGmail, SiReplit } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Gated, Initials, PageHeader } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/context";
import { emailFor } from "@/config/brand";
import { PEOPLE } from "@/data/seed";
import { can, MATRIX, PERMISSION_ROWS, ROLE_ORDER, type Cell } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Integration, IntegrationId } from "@/lib/types";

const LOGO: Record<IntegrationId, { icon: typeof SiGmail; tone: string }> = {
  workday: { icon: Workflow, tone: "bg-[#F5A623]/15 text-[#B86E00]" },
  gmail: { icon: SiGmail, tone: "bg-[#EA4335]/10 text-[#C5221F]" },
  m365: { icon: Cloud, tone: "bg-[#0078D4]/10 text-[#0B5CAD]" },
  ai: { icon: SiReplit, tone: "bg-[#F26207]/10 text-[#C04D00]" },
};

function IntegrationCard({ int, index }: { int: Integration; index: number }) {
  const { t, fmtDateTime } = useT();
  const { me, refreshIntegration } = useStore();
  const { toast } = useToast();
  const block = can(me.id, "refresh");
  const syncing = int.status === "syncing";
  const L = LOGO[int.id];
  const statusTone = int.status === "connected" ? "bg-success/10 text-success border-success/30" : int.status === "warning" ? "bg-accent/25 text-accent-foreground border-accent" : "bg-primary/[0.07] text-primary border-primary/25";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="flex flex-col rounded-lg border border-border bg-card p-5" data-testid={`card-integration-${int.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-md", L.tone)}><L.icon className="h-5 w-5" /></div>
          <div>
            <p className="text-[14px] font-semibold">{int.name}</p>
            <p className="text-[12px] text-muted-foreground">{t(`int.${int.id}.purpose`)}</p>
          </div>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium", statusTone)} data-testid={`status-integration-${int.id}`}>
          {syncing ? <RefreshCw className="h-3 w-3 animate-spin" /> : <span className={cn("h-1.5 w-1.5 rounded-full", int.status === "connected" ? "bg-success" : "bg-warning")} />}
          {t(`intStatus.${int.status}`)}
        </span>
      </div>
      {int.baseStatus === "warning" && (
        <p className="mt-3 flex items-start gap-2 rounded-md bg-accent/15 px-3 py-2 text-[12px] text-accent-foreground"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t("int.m365.warning")}</p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-[12.5px]">
        <div><dt className="text-[11px] text-muted-foreground">{t("int.lastSync")}</dt><dd className="font-medium tabular-nums" data-testid={`text-last-sync-${int.id}`}>{fmtDateTime(int.lastSync)}</dd></div>
        <div><dt className="text-[11px] text-muted-foreground">{t("int.synced")}</dt><dd className="font-medium">{t(`int.${int.id}.count`, { n: int.records })}</dd></div>
      </dl>
      <div className="mt-4 flex justify-end border-t border-border/60 pt-3">
        <Gated reason={block ? t(block) : null}>
          <Button size="sm" variant="outline" disabled={!!block || syncing} className="gap-1.5" data-testid={`button-refresh-${int.id}`}
            onClick={() => refreshIntegration(int.id, () => toast({ title: t("toast.refreshed", { name: int.name }) }))}>
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />{syncing ? t("int.refreshing") : t("int.refresh")}
          </Button>
        </Gated>
      </div>
    </motion.div>
  );
}

function CellView({ cell, note }: { cell: Cell; note?: string }) {
  const { t } = useT();
  if (cell === "no") return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Minus className="h-3.5 w-3.5" />{t("cell.no")}{note && <span className="text-[11px] italic">· {note}</span>}</span>
  );
  if (cell === "yes" || cell === "all") return (
    <span className="inline-flex items-center gap-1.5 font-medium text-success"><Check className="h-3.5 w-3.5" />{cell === "all" ? t("cell.all") : t("cell.yes")}</span>
  );
  return (
    <span className="inline-flex items-start gap-1.5 text-accent-foreground"><Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" /><span className="text-[12px] leading-snug">{t(`cell.${cell}`)}</span></span>
  );
}

export default function Admin() {
  const { t } = useT();
  const { state, me } = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const initial = new URLSearchParams(search).get("tab") === "roles" ? "roles" : "integrations";
  const [tab, setTab] = useState(initial);
  const currentTab = new URLSearchParams(search).get("tab") ?? tab;

  return (
    <div>
      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
      <Tabs value={currentTab === "roles" ? "roles" : "integrations"} onValueChange={(v) => { setTab(v); navigate(`/admin?tab=${v}`, { replace: true }); }}>
        <TabsList className="mb-4 bg-muted">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("admin.tabIntegrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("admin.tabRoles")}</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="mt-0">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {state.integrations.map((i, idx) => <IntegrationCard key={i.id} int={i} index={idx} />)}
          </div>
          <p className="mt-4 text-[12px] text-muted-foreground">{t("int.note")}</p>
        </TabsContent>

        <TabsContent value="roles" className="mt-0 space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {PEOPLE.map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className={cn("rounded-lg border bg-card p-4", p.id === me.id ? "border-accent ring-1 ring-accent" : "border-border")} data-testid={`card-person-${p.id}`}>
                <div className="flex items-center gap-3">
                  <Initials name={p.name} className="h-9 w-9" />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold">{p.name}</p>
                    <p className="text-[12px] text-primary">{t(`role.${p.roleId}`)}</p>
                  </div>
                </div>
                <p className="mt-2 font-mono text-[11px] text-muted-foreground">{emailFor(p.name)}</p>
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{t(`roleDesc.${p.roleId}`)}</p>
              </motion.div>
            ))}
          </div>

          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border px-5 py-3">
              <h2 className="text-[14px] font-semibold">{t("perm.title")}</h2>
              <p className="text-[12px] text-muted-foreground">{t("perm.subtitle")}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-[12.5px]" data-testid="table-permissions">
                <thead className="bg-muted/50">
                  <tr className="border-b border-border text-left">
                    <th className="w-[30%] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("perm.action")}</th>
                    {ROLE_ORDER.map((r) => {
                      const p = PEOPLE.find((x) => x.roleId === r)!;
                      return (
                        <th key={r} className={cn("px-3 py-2.5", p.id === me.id && "bg-accent/15")}>
                          <p className="text-[12px] font-semibold">{p.name}</p>
                          <p className="text-[11px] font-normal text-muted-foreground">{t(`role.${r}`)}</p>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_ROWS.map((row) => (
                    <tr key={row} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                      <td className="px-5 py-2.5 font-medium">{t(`perm.${row}`)}</td>
                      {ROLE_ORDER.map((r) => {
                        const p = PEOPLE.find((x) => x.roleId === r)!;
                        return (
                          <td key={r} className={cn("px-3 py-2.5 align-top", p.id === me.id && "bg-accent/[0.08]")}>
                            <CellView cell={MATRIX[row][r]} note={row === "grant" ? t("perm.grantNote") : undefined} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-start gap-3 border-t border-border bg-primary/[0.03] px-5 py-3">
              <Scale className="mt-0.5 h-4 w-4 text-primary" />
              <div>
                <p className="text-[12.5px] font-semibold text-primary">{t("perm.sodTitle")}</p>
                <p className="text-[12px] text-muted-foreground">{t("perm.sodBody")}</p>
              </div>
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
