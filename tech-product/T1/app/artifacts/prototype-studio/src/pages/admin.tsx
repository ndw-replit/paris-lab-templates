import { Fragment } from 'react';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GButton, IntegrationBadge, PageHeader, PersonAvatar } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { PERMISSION_GROUPS, roleCan } from '@/lib/permissions';
import { useWorkspace } from '@/lib/store';
import type { IntegrationId, RoleKey } from '@/lib/types';
import { cn } from '@/lib/utils';

const MARK: Record<IntegrationId, { bg: string; fg: string; label: string }> = {
  figma: { bg: 'bg-[hsl(14_75%_94%)]', fg: 'text-[hsl(14_70%_45%)]', label: 'Fi' },
  jira: { bg: 'bg-[hsl(214_80%_94%)]', fg: 'text-[hsl(214_75%_40%)]', label: 'Ji' },
  hubspot: { bg: 'bg-[hsl(18_90%_93%)]', fg: 'text-[hsl(16_85%_48%)]', label: 'Hs' },
  m365: { bg: 'bg-[hsl(200_70%_93%)]', fg: 'text-[hsl(205_70%_38%)]', label: 'M' },
  replitAi: { bg: 'bg-[hsl(43_80%_90%)]', fg: 'text-[hsl(30_75%_38%)]', label: 'AI' },
};
const ROLES: RoleKey[] = ['itDirector', 'productManager', 'customerServiceLead', 'internalAudit'];

export default function AdminPage() {
  const { data, refreshing, actions, person } = useWorkspace();
  const { t, date } = useT();
  return (
    <div>
      <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
      <Tabs defaultValue="integrations">
        <TabsList>
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t.admin.tabIntegrations}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t.admin.tabRoles}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-4">
          <div className="stagger grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.integrations.map((i) => {
              const busy = refreshing.includes(i.id);
              const m = MARK[i.id];
              return (
                <div key={i.id} className="panel flex flex-col p-4 transition-shadow hover:shadow-[0_6px_18px_-10px_hsl(var(--primary)/0.3)]" data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start gap-3">
                    <span className={cn('flex size-10 items-center justify-center rounded-lg text-[13px] font-bold', m.bg, m.fg)}>{m.label}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-semibold">{i.name}</div>
                      <div className="text-[12px] text-muted-foreground">{t.integrations.purpose[i.id]}</div>
                    </div>
                    {busy ? <IntegrationBadge status="syncing" /> : <IntegrationBadge status={i.status} />}
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
                    <div className="rounded-md bg-muted/40 px-2.5 py-2">
                      <dt className="text-[11px] text-muted-foreground">{t.integrations.lastSync}</dt>
                      <dd className="font-medium tnum">{date(i.lastSync, 'dateTime')}</dd>
                    </div>
                    <div className="rounded-md bg-muted/40 px-2.5 py-2">
                      <dt className="text-[11px] text-muted-foreground">{t.integrations.records}</dt>
                      <dd className="text-[15px] font-semibold tnum">{i.recordsSynced}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex justify-end">
                    <GButton perm="integration.refresh" size="sm" variant="outline" disabled={busy} onClick={() => actions.refreshIntegration(i.id)} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn(busy && 'animate-spin')} />
                      {busy ? t.integrations.refreshing : t.integrations.refresh}
                    </GButton>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t.integrations.simulatedNote}</p>
        </TabsContent>
        <TabsContent value="roles" className="mt-4">
          <div className="panel overflow-x-auto rise">
            <table className="w-full text-[12.5px]" data-testid="table-permissions">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t.admin.permission}</th>
                  {ROLES.map((r) => {
                    const p = data.people.find((x) => x.role === r);
                    return (
                      <th key={r} className={cn('px-3 py-3 text-center', p?.id === person.id && 'bg-accent/20')}>
                        <div className="flex flex-col items-center gap-1">
                          <PersonAvatar person={p} size="sm" />
                          <span className="text-[12px] font-semibold">{p?.name}</span>
                          <span className="text-[11px] font-normal text-muted-foreground">{t.roles[r]}</span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_GROUPS.map((g) => (
                  <Fragment key={g.group}>
                    <tr key={g.group} className="bg-muted/20">
                      <td colSpan={5} className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/80">{t.permissionGroups[g.group] ?? g.group}</td>
                    </tr>
                    {g.permissions.map((perm) => (
                      <tr key={perm} className="row-hover border-b border-border/50">
                        <td className="px-4 py-1.5">
                          <div>{t.permissionNames[perm]}</div>
                          <div className="font-mono text-[10.5px] text-muted-foreground">{perm}</div>
                        </td>
                        {ROLES.map((r) => {
                          const ok = roleCan(r, perm);
                          const p = data.people.find((x) => x.role === r);
                          return (
                            <td key={r} className={cn('px-3 py-1.5 text-center', p?.id === person.id && 'bg-accent/10')} title={ok ? t.admin.allowed : t.admin.denied}>
                              {ok ? (
                                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" /></span>
                              ) : (
                                <Minus className="mx-auto size-3.5 text-muted-foreground/50" />
                              )}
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
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t.admin.matrixNote}</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
