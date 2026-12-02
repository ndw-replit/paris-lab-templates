import { Fragment, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { RefreshCw, Check, Minus, X, AlertTriangle, Database, Mail, Calendar, Landmark, Sparkles } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { PERMISSION_GROUPS, PERMISSION_MATRIX, ROLES, type PermLevel } from "@/lib/permissions";
import { GuardedButton, IntegrationBadge, PageHeader, Panel, usePerm } from "@/components/shared";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Database> = { hubspot: Database, gmail: Mail, m365: Calendar, xero: Landmark, "replit-ai": Sparkles };

export default function Admin() {
  const search = useSearch();
  const [, navigate] = useLocation();
  const tab = new URLSearchParams(search).get("tab") ?? "integrations";
  const { t } = useI18n();
  return (
    <div>
      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
      <Tabs value={tab} onValueChange={(v) => navigate(`/admin?tab=${v}`, { replace: true })}>
        <TabsList className="mb-3 h-9 bg-muted/70">
          <TabsTrigger value="integrations" className="text-[12.5px]" data-testid="tab-integrations">
            {t("admin.tab.integrations")}
          </TabsTrigger>
          <TabsTrigger value="roles" className="text-[12.5px]" data-testid="tab-roles">
            {t("admin.tab.roles")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="integrations">
          <Integrations />
        </TabsContent>
        <TabsContent value="roles">
          <Matrix />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const { ws, actions } = useWorkspace();
  const { t, tx, fmtDateTime, fmtNumber } = useI18n();
  const perm = usePerm();
  const { toast } = useToast();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const p = perm("integration.refresh");
  const refresh = (id: string, name: string) => {
    setBusy((b) => ({ ...b, [id]: true }));
    setTimeout(() => {
      const n = actions.refreshIntegration(id);
      setBusy((b) => ({ ...b, [id]: false }));
      toast({ title: t("admin.refreshed", { name }), description: t("admin.refreshedBody", { count: fmtNumber(n) }) });
    }, 2000);
  };
  return (
    <div className="stagger grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {ws.integrations.map((i) => {
        const Icon = ICONS[i.id] ?? Database;
        const spinning = !!busy[i.id];
        return (
          <div key={i.id} className="relative overflow-hidden rounded-lg border border-card-border bg-card p-4" data-testid={`card-integration-${i.id}`}>
            {i.status === "warning" && <span className="absolute inset-x-0 top-0 h-[2px] bg-accent" />}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/[0.07] text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[14px] font-semibold">{i.name}</div>
                  <div className="text-[11.5px] text-muted-foreground">{tx(i.scopeKey)}</div>
                </div>
              </div>
              <span className={cn("transition-opacity", spinning && "opacity-60")}>{spinning ? <IntegrationBadge status="syncing" /> : <IntegrationBadge status={i.status} />}</span>
            </div>
            {i.messageKey && (
              <div className="mt-3 flex items-start gap-1.5 rounded-md bg-accent/15 px-2.5 py-1.5 text-[11.5px]">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-[hsl(38_60%_35%)]" /> {tx(i.messageKey)}
              </div>
            )}
            <dl className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
              <div>
                <dt className="label-caps">{t("admin.lastSync")}</dt>
                <dd className="mt-0.5 font-medium tnum" data-testid={`text-last-sync-${i.id}`}>
                  {fmtDateTime(i.lastSync)}
                </dd>
              </div>
              <div>
                <dt className="label-caps">{t("admin.records")}</dt>
                <dd className="mt-0.5 font-medium tnum" data-testid={`text-records-${i.id}`}>
                  {fmtNumber(i.records)}
                </dd>
              </div>
            </dl>
            <GuardedButton perm={p} variant="outline" size="sm" className="mt-3 w-full" disabled={spinning} onClick={() => refresh(i.id, i.name)} data-testid={`button-refresh-${i.id}`}>
              <RefreshCw className={cn(spinning && "animate-spin")} /> {spinning ? t("admin.refreshing") : t("admin.refresh")}
            </GuardedButton>
          </div>
        );
      })}
    </div>
  );
}

function Matrix() {
  const { t, tx } = useI18n();
  const { role } = useWorkspace();
  const cellCls: Record<PermLevel, string> = {
    allowed: "bg-[hsl(152_35%_93%)] text-[hsl(152_45%_26%)]",
    limited: "bg-accent/25 text-[hsl(38_60%_28%)]",
    denied: "bg-muted text-muted-foreground",
  };
  const icon = (l: PermLevel) => (l === "allowed" ? <Check className="h-3 w-3" /> : l === "limited" ? <Minus className="h-3 w-3" /> : <X className="h-3 w-3" />);
  return (
    <Panel title={t("admin.matrixTitle")} subtitle={t("admin.matrixSubtitle")}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-[12.5px]" data-testid="table-permissions">
          <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
            <tr>
              <th className="w-[300px] px-4 py-2 font-medium">{t("admin.action")}</th>
              {ROLES.map((r) => (
                <th key={r} className={cn("px-3 py-2 font-medium", r === role && "text-primary")}>
                  {tx(`roleShort.${r}`)}
                  {r === role && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map((g) => (
              <Fragment key={g.key}>
                <tr className="bg-background">
                  <td colSpan={5} className="px-4 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-primary">
                    {t(g.key)}
                  </td>
                </tr>
                {g.actions.map((a) => (
                  <tr key={a} className="border-b border-border/60">
                    <td className="px-4 py-2 font-medium">{tx(`perm.action.${a}`)}</td>
                    {ROLES.map((r) => {
                      const c = PERMISSION_MATRIX[a][r];
                      return (
                        <td key={r} className={cn("px-3 py-2", r === role && "bg-accent/[0.06]")}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span tabIndex={0} className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium", cellCls[c.level])} data-testid={`perm-${a}-${r}`}>
                                {icon(c.level)} {t(`perm.${c.level}` as "perm.allowed")}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent className="text-xs">{tx(`role.${r}`)}</TooltipContent>
                          </Tooltip>
                          {c.scopeKey && <div className="mt-0.5 text-[10.5px] text-muted-foreground">{t(c.scopeKey)}</div>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
