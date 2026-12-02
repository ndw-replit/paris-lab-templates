import { useEffect, useRef, useState } from "react";
import { useSearch } from "wouter";
import { SiGmail, SiGoogleanalytics, SiHubspot, SiReplit } from "react-icons/si";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Gate, IntegrationStatusBadge, PageHeader, Panel } from "@/components/common";
import { useI18n } from "@/i18n";
import { useStore, INTEGRATION_LABEL } from "@/store";
import { can, MATRIX, PERM_ACTIONS, ROLES } from "@/lib/permissions";
import { useToast } from "@/hooks/use-toast";
import type { Integration, IntegrationId } from "@/store/types";
import { AlertTriangle, Check, Minus, RefreshCw, ShieldCheck, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<IntegrationId, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  hubspot: { icon: SiHubspot, color: "#FF7A59" },
  gmail: { icon: SiGmail, color: "#D44638" },
  ga: { icon: SiGoogleanalytics, color: "#E37400" },
  m365: { icon: CalendarDays, color: "#0F6CBD" },
  replit_ai: { icon: SiReplit, color: "#F26207" },
};

function IntegrationCard({ it, delay }: { it: Integration; delay: number }) {
  const { person, completeRefresh } = useStore();
  const { t, num, dateTime } = useI18n();
  const { toast } = useToast();
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const perm = can(person, "refresh_integrations");
  const { icon: Icon, color } = ICONS[it.id];
  return (
    <div className="rise flex flex-col rounded-lg border bg-card p-4 transition-shadow hover:shadow-[0_6px_24px_-14px_hsl(var(--primary)/.35)]" style={{ animationDelay: `${delay}ms` }} data-testid={`card-integration-${it.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-secondary/40"><span style={{ color }}><Icon className="h-5 w-5" /></span></span>
          <div>
            <p className="text-sm font-semibold">{INTEGRATION_LABEL[it.id]}</p>
            <p className="text-xs text-muted-foreground">{t(`integration.${it.id}.purpose`)}</p>
          </div>
        </div>
        <span data-testid={`status-integration-${it.id}`}><IntegrationStatusBadge status={spinning ? "syncing" : it.status} /></span>
      </div>
      {it.status === "warning" && (
        <p className="mt-3 flex items-start gap-2 rounded-md border border-accent bg-accent/15 px-2.5 py-2 text-xs"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t("integration.m365.warning")}</p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-xs">
        <div><dt className="text-muted-foreground">{t("integration.lastSync")}</dt><dd className="mt-0.5 font-medium tnum" data-testid={`text-last-sync-${it.id}`}>{dateTime(it.lastSync)}</dd></div>
        <div><dt className="text-muted-foreground">{t("integration.records")}</dt><dd className="mt-0.5 font-medium tnum" data-testid={`text-records-${it.id}`}>{num(it.records, 0)} <span className="font-normal text-muted-foreground">{t(`integration.${it.id}.unit`)}</span></dd></div>
      </dl>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">{t("integration.simulated")}</span>
        <Gate result={perm}>
          <Button
            size="sm"
            variant="outline"
            disabled={!perm.ok || spinning}
            onClick={() => {
              setSpinning(true);
              timer.current = window.setTimeout(() => {
                completeRefresh(it.id);
                setSpinning(false);
                toast({ title: t("toast.refreshed", { name: INTEGRATION_LABEL[it.id] }), description: it.id === "m365" ? t("integration.m365.warning") : undefined });
              }, 2000);
            }}
            data-testid={`button-refresh-${it.id}`}
          >
            <RefreshCw className={cn(spinning && "animate-spin")} /> {spinning ? t("integration.refreshing") : t("integration.refresh")}
          </Button>
        </Gate>
      </div>
    </div>
  );
}

export default function Admin() {
  const { state, person, people } = useStore();
  const { t } = useI18n();
  const search = useSearch();
  const [tab, setTab] = useState(new URLSearchParams(search).get("tab") === "roles" ? "roles" : "integrations");
  return (
    <div>
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("nav.admin")} description={t("admin.description")} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("admin.tabIntegrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("admin.tabRoles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {state.integrations.map((it, i) => <IntegrationCard key={it.id} it={it} delay={i * 50} />)}
          </div>
        </TabsContent>
        <TabsContent value="roles">
          <Panel className="rise" title={t("admin.matrixTitle")} subtitle={t("admin.matrixSub")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm" data-testid="table-permissions">
                <thead className="bg-secondary/40">
                  <tr className="border-b text-left">
                    <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t("admin.action")}</th>
                    {ROLES.map((r) => {
                      const p = people.find((x) => x.role === r);
                      return (
                        <th key={r} className={cn("px-3 py-3 text-center", person.role === r && "bg-accent/25")}>
                          <span className="block text-xs font-semibold">{t(`role.${r}`)}</span>
                          <span className="block text-[11px] font-normal text-muted-foreground">{p?.firstName} {p?.lastName}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERM_ACTIONS.map((a) => (
                    <tr key={a} className="border-b last:border-0 hover:bg-secondary/30" data-testid={`perm-row-${a}`}>
                      <td className="px-4 py-2.5 text-[13px]">{t(`perm.${a}`)}</td>
                      {ROLES.map((r) => {
                        const g = MATRIX[a][r];
                        return (
                          <td key={r} className={cn("px-3 py-2.5 text-center", person.role === r && "bg-accent/10")}>
                            {g === "yes" ? (
                              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-3.5 w-3.5" /></span>
                            ) : g === "assigned" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary"><Check className="h-3 w-3" />{t("admin.assignedOnly")}</span>
                            ) : (
                              <Minus className="mx-auto h-4 w-4 text-muted-foreground/40" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-start gap-2 border-t bg-secondary/30 px-4 py-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>{t("admin.sodRule")}</span>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
