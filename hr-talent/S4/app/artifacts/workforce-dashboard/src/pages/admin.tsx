import { Bot, Check, Database, FileSpreadsheet, Loader2, Minus, RefreshCw, Truck } from "lucide-react";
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
const icons: Record<IntegrationId, typeof Database> = { payroll: Database, mobility: Truck, contractors: FileSpreadsheet, replit_ai: Bot };
export default function Admin() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const base = can(person, "refresh_integrations");
  return <div><PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
    <Tabs defaultValue="integrations"><TabsList className="mb-4"><TabsTrigger value="integrations">{t.admin.tabIntegrations}</TabsTrigger><TabsTrigger value="roles" data-testid="tab-roles">{t.admin.tabRoles}</TabsTrigger></TabsList>
      <TabsContent value="integrations"><div className="grid gap-4 md:grid-cols-2">{data.integrations.map(it => {
        const Icon = icons[it.id];
        const syncing = it.status === "syncing";
        const gate: Gate = !base.allowed ? base : syncing ? { allowed: false, reasonKey: "syncing" } : base;
        return <Panel key={it.id}><div className="p-4"><div className="flex items-start gap-3"><div className="grid size-10 shrink-0 place-items-center bg-primary-soft text-primary"><Icon className="size-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{t.admin.integrations[it.id]}</h2><IntegrationBadge status={it.status} /></div><p className="mt-1 text-xs text-muted-foreground">{t.admin.descriptions[it.id]}</p></div><GatedButton gate={gate} size="sm" variant="outline" data-testid={`refresh-${it.id}`} onClick={() => { const r = actions.refreshIntegration(it.id, () => toast({ title: tpl(t.toasts.refreshed, { name: t.admin.integrations[it.id] }) })); if (!r.ok) toast({ title: t.toasts.denied }); }}>{syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />}{syncing ? t.admin.refreshing : t.admin.refresh}</GatedButton></div><div className="mt-4 grid grid-cols-2 gap-3 border-t pt-3 text-xs"><div><p className="text-muted-foreground">{t.admin.lastSync}</p><p className="mt-1 font-medium tabular">{fmtDateTime(it.lastSync, t)}</p></div><div><p className="text-muted-foreground">{t.admin.recordsSynced}</p><p className="mt-1 font-medium tabular">{fmtNum(it.records, lang)}</p></div></div></div></Panel>;
      })}</div><p className="mt-4 border-l-2 border-primary bg-primary-soft p-3 text-xs text-muted-foreground">{t.admin.localNotice}</p></TabsContent>
      <TabsContent value="roles"><Panel title={t.admin.matrixTitle} subtitle={t.admin.matrixSub}><div className="overflow-auto"><table className="w-full min-w-[900px] text-xs"><thead><tr className="border-b bg-muted/40"><th className="p-4 text-left text-muted-foreground">{t.admin.people}</th>{ROLES.map(role => <th key={role} className={cn("p-4 text-left", person.role === role && "bg-primary-soft")}><p className="font-semibold">{people.find(p => p.role === role)!.name}</p><p className="mt-1 text-[11px] font-normal text-muted-foreground">{t.roles[role]}</p></th>)}</tr></thead><tbody>{PERM_ACTIONS.map(action => <tr className="border-b border-border/60" key={action}><td className="p-4 font-medium">{t.admin.perms[action]}</td>{ROLES.map(role => <td key={role} className={cn("p-4", person.role === role && "bg-primary-soft/60")}>{MATRIX[role][action] === "none" ? <span className="inline-flex items-center gap-1 text-muted-foreground"><Minus className="size-3" />{t.admin.notAllowed}</span> : MATRIX[role][action] === "saudi" ? <span className="border border-primary/20 bg-primary-soft px-2 py-1 text-primary">{t.admin.scoped}</span> : <span className="inline-flex items-center gap-1 text-success"><Check className="size-3" />{t.admin.allowed}</span>}</td>)}</tr>)}</tbody></table></div></Panel></TabsContent>
    </Tabs>
  </div>;
}
