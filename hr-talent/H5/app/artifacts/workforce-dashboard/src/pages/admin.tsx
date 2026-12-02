import { Bot, Check, Database, FileSpreadsheet, Loader2, Mail, Minus, RefreshCw, TriangleAlert } from "lucide-react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GatedButton, IntegrationBadge, PageHeader, Panel } from "@/components/common/ui-bits";
import { people } from "@/data/seed";
import type { IntegrationId } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { fmtDateTime, fmtNum } from "@/lib/format";
import { can, MATRIX, PERM_ACTIONS, ROLES, type Gate } from "@/lib/permissions";
import { actions, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const icons: Record<IntegrationId, typeof Database> = { workday: Database, xero: FileSpreadsheet, m365: Mail, replit_ai: Bot };

export default function Admin() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const base = can(person, "refresh_integrations");

  return (
    <div>
      <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t.admin.tabIntegrations}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t.admin.tabRoles}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations">
          <div className="grid gap-3 md:grid-cols-2">
            {data.integrations.map((it, i) => {
              const Icon = icons[it.id];
              const syncing = it.status === "syncing";
              const gate: Gate = !base.allowed ? base : syncing ? { allowed: false, reasonKey: "syncing" } : base;
              return (
                <motion.div key={it.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                  className="rounded-lg border border-card-border bg-card p-4" data-testid={`card-integration-${it.id}`}>
                  <div className="flex items-start gap-3">
                    <div className="grid size-10 place-items-center rounded-md bg-primary-soft text-primary"><Icon className="size-5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><p className="text-[14px] font-semibold">{it.name}</p><IntegrationBadge status={it.status} /></div>
                      <p className="text-xs text-muted-foreground">{t.admin.integrations[it.id]}</p>
                    </div>
                    <GatedButton gate={gate} size="sm" variant="outline" data-testid={`button-refresh-${it.id}`} disabled={syncing}
                      onClick={() => {
                        const r = actions.refreshIntegration(it.id, () => toast({ title: tpl(t.toasts.refreshed, { name: it.name }) }));
                        if (!r.ok) toast({ title: t.toasts.denied, variant: "destructive" });
                      }}>
                      {syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />}{syncing ? t.admin.refreshing : t.admin.refresh}
                    </GatedButton>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-[12.5px]">
                    <div><p className="text-[11px] text-muted-foreground">{t.admin.lastSync}</p><p className="font-medium tabular" data-testid={`text-lastsync-${it.id}`}>{fmtDateTime(it.lastSync, t)}</p></div>
                    <div><p className="text-[11px] text-muted-foreground">{t.admin.recordsSynced}</p><p className="font-medium tabular">{fmtNum(it.records, lang)}</p></div>
                  </div>
                  {it.restingStatus === "warning" && (
                    <p className="mt-3 flex items-start gap-1.5 rounded-md bg-accent-soft px-2.5 py-2 text-[12px]"><TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />{t.admin.xeroWarning}</p>
                  )}
                </motion.div>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="roles">
          <Panel title={t.admin.matrixTitle} subtitle={t.admin.matrixSub}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="py-3 pl-4 pr-3 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.admin.people}</th>
                    {ROLES.map((r) => {
                      const p = people.find((x) => x.role === r)!;
                      return (
                        <th key={r} className={cn("px-3 py-3 text-left", person.role === r && "bg-primary-soft")}>
                          <p className="text-[13px] font-semibold text-foreground">{p.name}</p>
                          <p className="text-[11px] font-normal text-muted-foreground">{t.roles[r]}</p>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERM_ACTIONS.map((a) => (
                    <tr key={a} className="border-b border-border/60 last:border-0" data-testid={`row-perm-${a}`}>
                      <td className="py-2.5 pl-4 pr-3 font-medium">{t.admin.perms[a]}</td>
                      {ROLES.map((r) => {
                        const g = MATRIX[r][a];
                        return (
                          <td key={r} className={cn("px-3", person.role === r && "bg-primary-soft/60")}>
                            {g === "all" ? <span className="inline-flex items-center gap-1 text-success"><Check className="size-3.5" />{t.admin.allowed}</span>
                              : g === "lyon_grenoble" ? <span className="inline-flex items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 text-[11.5px] font-medium">{t.admin.lyonGrenoble}</span>
                              : <span className="inline-flex items-center gap-1 text-muted-foreground"><Minus className="size-3.5" />{t.admin.notAllowed}</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
