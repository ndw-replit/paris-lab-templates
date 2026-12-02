import { useState, type ComponentType } from "react";
import { Check, Minus, RefreshCw } from "lucide-react";
import { SiFigma, SiJira } from "react-icons/si";
import { Bot, CalendarRange } from "lucide-react";
import { useI18n, type TKey } from "@/i18n";
import { useStore, refreshIntegration } from "@/store/store";
import type { IntegrationId } from "@/data/types";
import { Badge2, GateButton, PageHeader, Panel } from "@/components/common";
import { PERMISSION_LIST, PERMISSIONS, ROLES } from "@/lib/permissions";
import { people } from "@/data/seed";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const ICONS: Record<IntegrationId, ComponentType<{ className?: string }>> = { figma: SiFigma, jira: SiJira, m365: CalendarRange, ai: Bot };

export default function Admin() {
  const { t, dateTime, rel, num } = useI18n();
  const { toast } = useToast();
  const integrations = useStore((s) => s.integrations);
  const pid = useStore((s) => s.prefs.personId);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const refresh = (id: IntegrationId) => {
    setBusy((b) => ({ ...b, [id]: true }));
    setTimeout(() => {
      const r = refreshIntegration(id);
      setBusy((b) => ({ ...b, [id]: false }));
      if (r.ok) toast({ title: t("admin.refreshed", { name: t(`admin.int.${id}` as TKey) }), description: t("int.connected") });
      else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
    }, 2000);
  };
  const myRole = people.find((p) => p.id === pid)!.role;
  return (
    <div>
      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-3">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("admin.integrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("admin.roles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="fade-up">
          <div className="grid gap-3 md:grid-cols-2">
            {integrations.map((i, k) => {
              const Icon = ICONS[i.id]; const spinning = !!busy[i.id];
              return (
                <div key={i.id} className="rounded-lg border border-card-border bg-card p-4 fade-up" style={{ animationDelay: `${k * 60}ms` }} data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><span className="text-[14px] font-semibold">{t(`admin.int.${i.id}` as TKey)}</span><Badge2 code={spinning ? "syncing" : i.status} label={t(`int.${spinning ? "syncing" : i.status}` as TKey)} testId={`status-integration-${i.id}`} /></div>
                      <div className="text-[12px] text-muted-foreground">{t(`admin.int.${i.id}Desc` as TKey)}</div>
                    </div>
                    <GateButton perm="integration.refresh" size="sm" variant="outline" disabled={spinning} onClick={() => refresh(i.id)} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn("h-3.5 w-3.5", spinning && "animate-spin")} />{spinning ? t("admin.refreshing") : t("admin.refresh")}
                    </GateButton>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-[12px]">
                    <div><dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("admin.lastSync")}</dt><dd className="mt-0.5 tabular" title={dateTime(i.lastSync)}>{dateTime(i.lastSync)} <span className="text-muted-foreground">· {rel(i.lastSync)}</span></dd></div>
                    <div><dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("admin.records")}</dt><dd className="mt-0.5 text-[15px] font-semibold tabular">{num(i.records)}</dd></div>
                  </dl>
                </div>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="fade-up">
          <Panel bodyClass="p-0" subtitle={t("admin.matrixNote")} title={t("admin.roles")}>
            <div className="overflow-x-auto">
              <table className="w-full text-[12.5px]" data-testid="table-permissions">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="h-10 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("admin.matrix")}</th>
                    {ROLES.map((r) => {
                      const p = people.find((x) => x.role === r)!;
                      return <th key={r} className={cn("px-3 py-2 text-center", r === myRole && "bg-accent/25")}><div className="text-[12px] font-semibold">{t(`role.${r}` as TKey)}</div><div className="text-[11px] font-normal text-muted-foreground">{p.name}</div></th>;
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_LIST.map((perm, i) => (
                    <tr key={perm} className="border-b border-border/60 last:border-0 fade-up" style={{ animationDelay: `${i * 25}ms` }}>
                      <td className="px-4 py-2">{t(`perm.${perm}` as TKey)}</td>
                      {ROLES.map((r) => {
                        const yes = PERMISSIONS[perm].includes(r);
                        return (
                          <td key={r} className={cn("px-3 py-2 text-center", r === myRole && "bg-accent/10")}>
                            {yes ? <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"><Check className="h-3 w-3" />{t("common.yes")}</span>
                              : <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Minus className="h-3 w-3" />{t("common.no")}</span>}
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
