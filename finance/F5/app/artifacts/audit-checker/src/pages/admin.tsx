import { useState } from "react";
import { AlertTriangle, Check, Minus, RefreshCw } from "lucide-react";
import { ActionButton, Avatar, PageHeader, Panel } from "@/components/common";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import * as seed from "@/data/seed";
import { useToast } from "@/hooks/use-toast";
import { useT } from "@/i18n/translations";
import { emailFor, fmtDateTime } from "@/lib/format";
import { can, PERMISSION_ACTIONS, PERMISSION_MATRIX } from "@/lib/permissions";
import type { Integration, RoleId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/store/workspace";

const ROLES: RoleId[] = ["cfo", "hr_lead", "expense_accountant", "internal_audit"];
const LOGO: Record<Integration["id"], string> = { xero: "XE", workday: "WD", microsoft365: "M365", replit_ai: "AI" };

export default function Admin() {
  const t = useT();
  return (
    <div>
      <PageHeader title={t("admin.title")} subtitle={t("admin.subtitle")} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 bg-muted/70">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t("admin.integrations")}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t("admin.roles")}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations"><Integrations /></TabsContent>
        <TabsContent value="roles"><Roles /></TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const ws = useWorkspace();
  const t = useT();
  const lang = ws.data.language;
  const { toast } = useToast();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const check = can(ws.user, "refresh_integration");

  const refresh = (i: Integration) => {
    const restore = ws.startSync(i.id);
    setBusy((b) => ({ ...b, [i.id]: true }));
    window.setTimeout(() => {
      ws.finishSync(i.id, restore);
      setBusy((b) => ({ ...b, [i.id]: false }));
      toast({ title: t("toast.refreshed", { name: i.name }), description: t("toast.refreshedBody") });
    }, 2000);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {ws.data.integrations.map((i, idx) => (
          <Panel key={i.id} className="p-4" style={{ animationDelay: `${idx * 60}ms` }}>
            <div className="flex items-start gap-3" data-testid={`card-integration-${i.id}`}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary font-mono text-[11px] font-bold text-accent">{LOGO[i.id]}</div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-primary">{i.name}</span>
                  <span className={cn("st", `st-${i.status}`)} data-testid={`status-integration-${i.id}`}>{i.status === "syncing" && <RefreshCw className="h-3 w-3 animate-spin" />}{t(`integrations.status.${i.status}`)}</span>
                </div>
                <div className="text-[12.5px] text-muted-foreground">{t(`integrations.scope.${i.scopeKey}`)}</div>
              </div>
              <ActionButton check={check} size="sm" variant="outline" disabled={!!busy[i.id]} onClick={() => refresh(i)} data-testid={`button-refresh-${i.id}`}>
                <RefreshCw className={busy[i.id] ? "animate-spin" : ""} />{t("integrations.refresh")}
              </ActionButton>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-md bg-muted/50 px-3 py-2"><div className="text-[11px] text-muted-foreground">{t("integrations.lastSync")}</div><div key={i.lastSyncAt} className="pop num text-[13px] font-medium">{fmtDateTime(i.lastSyncAt, lang)}</div></div>
              <div className="rounded-md bg-muted/50 px-3 py-2"><div className="text-[11px] text-muted-foreground">{t("integrations.records")}</div><div className="num text-[13px] font-medium">{i.recordsSynced}</div></div>
            </div>
            {i.warningKey && (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-accent/70 bg-accent/15 px-3 py-2 text-[12.5px]"><AlertTriangle className="h-4 w-4 shrink-0 text-[hsl(36_70%_35%)]" />{t(`integrations.warning.${i.warningKey}`, i.warningParams)}</div>
            )}
          </Panel>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">{t("integrations.simulated")}</p>
    </>
  );
}

function Roles() {
  const ws = useWorkspace();
  const t = useT();
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <Panel title={t("admin.matrix")}>
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead><tr className="border-b border-border text-left text-[11.5px] text-muted-foreground">
              <th className="px-3 py-2 font-medium">{t("admin.action")}</th>
              {ROLES.map((r) => <th key={r} className={cn("px-3 py-2 font-medium", ws.user.role === r && "bg-accent/15 text-primary")}>{t(`roles.${r}`)}</th>)}
            </tr></thead>
            <tbody>
              {PERMISSION_ACTIONS.map((a) => (
                <tr key={a} className="row-hover border-b border-border/60">
                  <td className="px-3 py-1.5 font-medium">{t(`admin.actions.${a}`)}</td>
                  {ROLES.map((r) => {
                    const s = PERMISSION_MATRIX[r][a];
                    return (
                      <td key={r} className={cn("px-3 py-1.5", ws.user.role === r && "bg-accent/10")} data-testid={`perm-${r}-${a}`}>
                        <span className={cn("inline-flex items-center gap-1", s === "none" ? "text-muted-foreground" : s === "all" ? "text-[hsl(160_45%_28%)]" : "text-primary")}>
                          {s === "none" ? <Minus className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}{t(`admin.scope.${s}`)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t("admin.people")}>
        <ul className="divide-y divide-border/70">
          {seed.users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar initials={u.initials} className="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[13px] font-medium">{u.name}{u.id === ws.user.id && <span className="rounded bg-accent px-1.5 text-[10px] font-semibold text-accent-foreground">{t("admin.current")}</span>}</div>
                <div className="text-[11.5px] text-muted-foreground">{t(`roles.${u.role}`)}</div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">{emailFor(u.name)}</div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
