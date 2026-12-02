import { Fragment, useState } from "react";
import { Check, Minus, RefreshCw, ShieldCheck } from "lucide-react";
import { SiHubspot, SiJira, SiGmail, SiReplit } from "react-icons/si";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GatedButton, IntegrationBadge, PageHeader, Panel } from "@/components/kit";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import { MATRIX, PERMISSION_GROUPS } from "@/lib/permissions";
import { ROLE_ORDER, USERS, type Integration } from "@/data/seed";
import { cn } from "@/lib/utils";

const ICONS = { hubspot: SiHubspot, jira: SiJira, gmail: SiGmail, replit_ai: SiReplit };

function IntegrationCard({ ig, delay }: { ig: Integration; delay: number }) {
  const { t, fmtTime } = useI18n();
  const store = useStore();
  const [busy, setBusy] = useState(false);
  const Icon = ICONS[ig.key];
  const refresh = () => {
    if (!store.can("integration.refresh")) return;
    setBusy(true);
    setTimeout(() => { store.refreshIntegration(ig.key); setBusy(false); }, 2000);
  };
  return (
    <Panel className="rise flex flex-col p-4" style={{ animationDelay: `${delay}ms` }} data-testid={`card-integration-${ig.key}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/8 text-primary"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{ig.name}</div><div className="text-[12px] text-muted-foreground">{t(`ad.purpose.${ig.key}`)}</div></div>
        <IntegrationBadge status={ig.status} />
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">{t(`ad.note.${ig.key}`)}</p>
      <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-muted/60 p-3 text-[12px]">
        <div><dt className="text-muted-foreground">{t("ad.lastSync")}</dt><dd className={cn("tnum font-semibold transition-colors", busy && "text-muted-foreground")}>{fmtTime(ig.lastSync)}</dd></div>
        <div><dt className="text-muted-foreground">{t("ad.records")}</dt><dd className="tnum font-semibold">{ig.records}{ig.key === "replit_ai" ? ` ${t("ad.draftsUnit")}` : ""}</dd></div>
      </dl>
      <div className="mt-3 flex justify-end">
        <GatedButton perm="integration.refresh" size="sm" variant="outline" disabled={busy} onClick={refresh} data-testid={`button-refresh-${ig.key}`}>
          <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} />{busy ? t("ad.refreshing") : t("ad.refresh")}
        </GatedButton>
      </div>
    </Panel>
  );
}

export default function Admin() {
  const { t } = useI18n();
  const { state, role } = useStore();
  return (
    <div className="mx-auto max-w-[1300px]">
      <PageHeader title={t("ad.title")} subtitle={t("ad.subtitle")} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 bg-muted">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("ad.tabIntegrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("ad.tabRoles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.integrations.map((ig, i) => <IntegrationCard key={ig.key} ig={ig} delay={i * 60} />)}
          </div>
        </TabsContent>
        <TabsContent value="roles">
          <Panel className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-[12px] text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" />{t("ad.matrixNote")}</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead className="bg-muted/80 text-[11.5px] text-muted-foreground">
                  <tr><th className="px-4 py-2.5 text-left font-medium">{t("ad.permission")}</th>
                    {ROLE_ORDER.map((r) => <th key={r} className={cn("px-3 py-2.5 text-center font-medium", r === role && "bg-[hsl(var(--brand-accent-soft))] text-foreground")}>{t(`role.${r}`)}<div className="text-[10.5px] font-normal">{USERS[r].name}</div></th>)}</tr>
                </thead>
                <tbody>
                  {PERMISSION_GROUPS.map((g) => (
                    <Fragment key={g.group}>
                      <tr><td colSpan={5} className="bg-background px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t(`permgroup.${g.group}`)}</td></tr>
                      {g.perms.map((p) => {
                        const label = t(`perm.${p}`);
                        return (
                          <tr key={p} className="border-b border-border/60 hover:bg-muted/30">
                            <td className="px-4 py-2 first-letter:uppercase">{label}<span className="ml-2 font-mono text-[10.5px] text-muted-foreground">{p}</span></td>
                            {ROLE_ORDER.map((r) => (
                              <td key={r} className={cn("px-3 py-2 text-center", r === role && "bg-[hsl(var(--brand-accent-soft))]/50")}>
                                {MATRIX[p].includes(r) ? <Check className="mx-auto h-4 w-4 text-[hsl(152_45%_32%)]" /> : <Minus className="mx-auto h-4 w-4 text-muted-foreground/40" />}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-border bg-[hsl(var(--brand-accent-soft))]/50 px-4 py-3 text-[12px] font-medium text-[hsl(38_60%_24%)]">{t("ad.sod")}</div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
