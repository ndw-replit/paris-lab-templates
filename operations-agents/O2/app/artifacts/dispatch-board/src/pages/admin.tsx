import { useState, type ComponentType } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Check, Minus, RefreshCw } from "lucide-react";
import { SiGmail, SiSap } from "react-icons/si";
import { Bot, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PEOPLE } from "@/data/seed";
import { ACTIONS, ROLES, can as canDo } from "@/lib/permissions";
import { formatDateTime } from "@/lib/clock";
import { refreshIntegration, useAppState } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { Gate, Initials, PageHeader, Panel, usePermission } from "@/components/kit";
import { emailFor } from "@/config/brand";
import { cn } from "@/lib/utils";

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  m365: CalendarDays,
  sap: SiSap,
  gmail: SiGmail,
  ai: Bot,
};

export default function Admin() {
  const t = useT();
  const { integrations, lang } = useAppState();
  const { can, reason } = usePermission();
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});

  const refresh = (id: string, name: string) => {
    setSyncing((s) => ({ ...s, [id]: true }));
    setTimeout(() => {
      refreshIntegration(id);
      setSyncing((s) => ({ ...s, [id]: false }));
      toast.success(t("ad.refreshed", { name }));
    }, 2000);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader title={t("ad.title")} subtitle={t("ad.subtitle")} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">
            {t("ad.tabIntegrations")}
          </TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">
            {t("ad.tabRoles")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="integrations">
          <div className="grid gap-3 md:grid-cols-2">
            {integrations.map((i, idx) => {
              const Icon = ICONS[i.id] ?? Bot;
              const isSync = !!syncing[i.id];
              const status = isSync ? "syncing" : i.status;
              const tone = { connected: "bg-pass/10 text-pass border-pass/30", warning: "bg-pending/10 text-pending border-pending/30", syncing: "bg-primary/10 text-primary border-primary/30" }[status];
              return (
                <motion.div
                  key={i.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="rounded-lg border border-card-border bg-card p-4"
                  data-testid={`card-integration-${i.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-md bg-primary text-accent">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[14px] font-semibold text-primary">{i.name}</div>
                        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold", tone)} data-testid={`status-integration-${i.id}`}>
                          {isSync ? <RefreshCw className="spin size-3" /> : <span className={cn("size-1.5 rounded-full", status === "warning" ? "bg-pending" : "bg-pass")} />}
                          {t(status === "syncing" ? "ad.syncing" : status === "warning" ? "ad.warning" : "ad.connected")}
                        </span>
                      </div>
                      <div className="text-[12px] text-muted-foreground">{t(i.purposeKey as TKey)}</div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-[12px]">
                    <div className="bg-background/60 px-3 py-2">
                      <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t("ad.lastSync")}</div>
                      <div className="font-mono font-medium">{formatDateTime(i.lastSync, lang)}</div>
                    </div>
                    <div className="bg-background/60 px-3 py-2">
                      <div className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t("ad.records")}</div>
                      <div className="font-mono font-medium">{i.id === "ai" ? "—" : i.records}</div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className={cn("text-[12px]", i.messageKey ? "text-pending" : "text-muted-foreground")}>{t((i.messageKey ?? "int.ok") as TKey)}</span>
                    <Gate blocked={!can("refresh_integration")} reason={reason("refresh_integration")}>
                      <Button size="sm" variant="outline" disabled={!can("refresh_integration") || isSync} onClick={() => refresh(i.id, i.name)} data-testid={`button-refresh-${i.id}`}>
                        <RefreshCw className={cn(isSync && "spin")} />
                        {t("ad.refresh")}
                      </Button>
                    </Gate>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Panel title={t("ad.matrixTitle")} hint={t("ad.matrixBody")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[12.5px]">
                <thead>
                  <tr className="bg-muted/50 text-left">
                    <th className="px-4 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("au.action")}</th>
                    {ROLES.map((r) => (
                      <th key={r} className="px-3 py-2.5 text-center text-[11.5px] font-semibold text-primary">
                        {t(`role.${r}` as TKey)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ACTIONS.map((a) => (
                    <tr key={a} className="border-t border-border/60" data-testid={`row-perm-${a}`}>
                      <td className="px-4 py-2 font-medium">{t(`action.${a}` as TKey)}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="px-3 py-2 text-center">
                          {canDo(r, a) ? (
                            <span className="inline-grid size-5 place-items-center rounded-full bg-primary text-accent">
                              <Check className="size-3" />
                            </span>
                          ) : (
                            <Minus className="mx-auto size-4 text-muted-foreground/50" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title={t("ad.people")}>
            <ul className="grid gap-px bg-border/60 sm:grid-cols-2 xl:grid-cols-4">
              {PEOPLE.map((p) => (
                <li key={p.id} className="flex items-center gap-3 bg-card px-4 py-3">
                  <Initials name={p.name} className="size-9" />
                  <div className="min-w-0 leading-tight">
                    <div className="truncate text-[13px] font-semibold">{p.name}</div>
                    <div className="truncate text-[11.5px] text-primary">{t(`role.${p.role}` as TKey)}</div>
                    <div className="truncate text-[11px] text-muted-foreground">{emailFor(p.name)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
