import { useState } from "react";
import { Bot, CalendarDays, Check, Database, Mail, Minus, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { emailFor } from "@/config/brand";
import { PEOPLE } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { ACTIONS, PERMISSIONS, ROLES, type Grant } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { IntegrationKey } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Guarded } from "@/components/common/guarded";
import { IntegrationBadge } from "@/components/common/badges";
import { PageHeader, Panel, PersonAvatar } from "@/components/common/layout-bits";

const ICONS: Record<IntegrationKey, LucideIcon> = { workday: Database, m365: CalendarDays, gmail: Mail, replitAi: Bot };

function GrantCell({ g }: { g: Grant }) {
  const { t } = useT();
  if (g === "all") return <span className="inline-grid size-6 place-items-center rounded-full bg-success/12 text-success"><Check className="size-3.5" /></span>;
  if (g === "none") return <Minus className="size-3.5 text-muted-foreground/50 mx-auto" />;
  return <span className="rounded-full bg-accent-soft border border-accent/50 px-2 py-0.5 text-[10.5px] font-medium text-accent-strong whitespace-nowrap">{t(`grant_${g}`)}</span>;
}

export default function Admin() {
  const { t, fmt } = useT();
  const ws = useWorkspace();
  const [spinning, setSpinning] = useState<IntegrationKey | null>(null);
  const refresh = (key: IntegrationKey) => {
    if (ws.can("refreshIntegrations")) return;
    setSpinning(key);
    setTimeout(() => {
      const name = t(`int_${key}`);
      if (ws.refreshIntegration(key, name)) toast.success(t("int_refreshed", { name }));
      setSpinning(null);
    }, 2000);
  };

  return (
    <div>
      <PageHeader title={t("ad_title")} subtitle={t("ad_subtitle")} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("ad_tabIntegrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("ad_tabRoles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="space-y-3">
          <div className="grid md:grid-cols-2 gap-3">
            {ws.data.integrations.map((i) => {
              const Icon = ICONS[i.key];
              const records = i.key === "replitAi" ? ws.data.answers.length : i.records;
              return (
                <div key={i.key} className="rounded-xl border bg-card p-4 flex flex-col gap-3 transition-shadow hover:shadow-[0_12px_28px_-20px_hsl(var(--primary)/0.5)]" data-testid={`card-integration-${i.key}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-primary text-primary-foreground"><Icon className="size-5" /></span>
                    <div className="flex-1"><div className="text-[14px] font-semibold">{t(`int_${i.key}`)}</div><div className="text-xs text-muted-foreground">{t(`int_${i.key}Desc`)}</div></div>
                    <IntegrationBadge status={i.status} />
                  </div>
                  <dl className="grid grid-cols-2 gap-px rounded-lg bg-border overflow-hidden text-[12px]">
                    <div className="bg-muted/40 px-3 py-2"><dt className="text-muted-foreground text-[11px]">{t("int_lastSync")}</dt><dd className="font-medium tabular mt-0.5" data-testid={`text-sync-${i.key}`}>{i.key === "replitAi" ? t("int_live") : fmt(i.lastSync, "datetime")}</dd></div>
                    <div className="bg-muted/40 px-3 py-2"><dt className="text-muted-foreground text-[11px]">{t("int_records")}</dt><dd className="font-medium tabular mt-0.5">{records} {t(`int_unit_${i.key}`)}</dd></div>
                  </dl>
                  {i.key === "gmail" && <p className="text-xs text-warning">{t("int_gmailNote")}</p>}
                  <div className="flex justify-end mt-auto">
                    <Guarded denial={ws.can("refreshIntegrations")}>
                      <Button size="sm" variant="outline" disabled={spinning !== null} onClick={() => refresh(i.key)} data-testid={`button-refresh-${i.key}`}>
                        <RefreshCw className={cn(spinning === i.key && "animate-spin")} />{t("int_refresh")}
                      </Button>
                    </Guarded>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t("int_simulated")}</p>
        </TabsContent>
        <TabsContent value="roles" className="space-y-4">
          <Panel title={t("matrix_title")} hint={t("matrix_hint")} bodyClassName="p-0">
            <table className="w-full text-[13px]" data-testid="table-permissions">
              <thead className="bg-muted/50 text-[11.5px] text-muted-foreground border-b">
                <tr><th className="px-4 py-2.5 text-left font-medium">{t("matrix_permission")}</th>{ROLES.map((r) => <th key={r} className={cn("px-3 py-2.5 text-center font-medium w-[150px]", ws.me.role === r && "text-primary bg-primary-soft")}>{t(`role_${r}`)}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {ACTIONS.map((a) => (
                  <tr key={a} className="hover:bg-muted/30">
                    <td className="px-4 py-2">{t(`perm_${a}`)}</td>
                    {ROLES.map((r) => <td key={r} className={cn("px-3 py-2 text-center", ws.me.role === r && "bg-primary-soft/50")}><GrantCell g={PERMISSIONS[a][r]} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <div>
            <h3 className="text-[13px] font-semibold mb-2">{t("people_title")}</h3>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
              {PEOPLE.map((p) => (
                <div key={p.id} className={cn("rounded-xl border bg-card p-4 flex flex-col gap-2", ws.me.id === p.id && "border-primary/40 ring-1 ring-primary/20")} data-testid={`card-person-${p.id}`}>
                  <div className="flex items-center gap-2.5"><PersonAvatar name={p.name} /><div><div className="text-[13px] font-semibold">{p.name}</div><div className="text-[11px] text-muted-foreground">{t(`role_${p.role}`)}</div></div></div>
                  <div className="text-[11px] font-mono text-muted-foreground truncate">{emailFor(p.name)}</div>
                  <p className="text-xs text-foreground/80 flex-1">{t(`roleDesc_${p.role}`)}</p>
                  {ws.me.id === p.id ? <span className="text-xs text-primary font-medium">{t("people_current")}</span> :
                    <Button size="sm" variant="outline" onClick={() => ws.switchPerson(p.id)} data-testid={`button-act-as-${p.id}`}>{t("people_actAs")}</Button>}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
