import { Fragment, type ReactNode } from 'react';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { SiJira, SiReplit } from 'react-icons/si';
import { useApp } from '@/store/store';
import { PERMISSIONS, PERM_GROUPS, ROLES } from '@/lib/permissions';
import { GuardedButton, PageHeader, Panel, StatusBadge, integrationTone } from '@/components/common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fmtDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IntegrationId } from '@/data/types';

function MsMark() {
  return (
    <span className="grid h-4 w-4 grid-cols-2 gap-[1.5px]">
      <span className="bg-[#E2603A]" />
      <span className="bg-[#7CB342]" />
      <span className="bg-[#2E8BD6]" />
      <span className="bg-[#E9B730]" />
    </span>
  );
}
function EntraMark() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
      <path d="M8 1.5 14 8l-6 6.5L2 8z" fill="#2E8BD6" />
      <path d="M8 4.5 11.2 8 8 11.5 4.8 8z" fill="#7FC4F2" />
    </svg>
  );
}
const ICONS: Record<IntegrationId, ReactNode> = {
  m365: <MsMark />,
  entra: <EntraMark />,
  jira: <SiJira className="h-4 w-4 text-[#2684FF]" />,
  replit_ai: <SiReplit className="h-4 w-4 text-[#E36B2C]" />,
};

export default function AdminPage() {
  const { state, t, lang, gate, person, refreshIntegration } = useApp();
  const g = gate('refreshIntegration');
  const noBackup = state.sheets.filter((s) => s.status !== 'live' && !s.backupOwner).length;

  return (
    <div>
      <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t.admin.tabIntegrations}</TabsTrigger>
          <TabsTrigger value="permissions" data-testid="tab-permissions">{t.admin.tabPermissions}</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {state.integrations.map((i) => {
              const syncing = i.status === 'syncing';
              return (
                <div key={i.id} className="rounded-lg border bg-card p-4" data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md border bg-background">{ICONS[i.id]}</div>
                      <div>
                        <div className="text-[14px] font-semibold">{t.admin.systems[i.id].name}</div>
                        <div className="text-[12px] text-muted-foreground">{t.admin.systems[i.id].scope}</div>
                      </div>
                    </div>
                    <StatusBadge tone={integrationTone[i.status]} testId={`status-integration-${i.id}`}>
                      {t.integrationStatus[i.status]}
                    </StatusBadge>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-[12px]">
                    <div>
                      <dt className="text-muted-foreground">{t.admin.lastSync}</dt>
                      <dd className="mt-0.5 font-medium num">{fmtDateTime(i.lastSync, lang)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t.admin.records}</dt>
                      <dd className="mt-0.5 text-[20px] font-semibold text-primary num" data-testid={`text-records-${i.id}`}>
                        {i.records}
                      </dd>
                    </div>
                  </dl>
                  {i.id === 'entra' && i.status === 'warning' && <p className="mt-2 text-[12px] text-[hsl(35_70%_30%)]">{t.admin.entraWarning(noBackup)}</p>}
                  <div className="mt-3 flex justify-end border-t pt-3">
                    <GuardedButton gate={g} size="sm" variant="outline" disabled={syncing} onClick={() => refreshIntegration(i.id)} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn(syncing && 'animate-spin')} /> {syncing ? t.admin.syncing : t.admin.refresh}
                    </GuardedButton>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="permissions">
          <Panel hint={t.admin.matrixHint} title={t.admin.tabPermissions} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-[12.5px]">
                <thead className="border-b bg-muted/50 text-[11.5px] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">{t.admin.action}</th>
                    {ROLES.map((r) => (
                      <th key={r} className={cn('px-3 py-2 text-center font-medium', person.role === r && 'bg-accent/25 text-foreground')}>
                        {t.roles[r]}
                        {person.role === r && <div className="text-[10px] font-semibold uppercase tracking-wider text-primary">{t.admin.current}</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERM_GROUPS.map((grp) => (
                    <Fragment key={grp.group}>
                      <tr className="border-b bg-background/70">
                        <td colSpan={5} className="px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                          {t.perm.groups[grp.group]}
                        </td>
                      </tr>
                      {grp.actions.map((a) => (
                        <tr key={a} className="border-b" data-testid={`row-perm-${a}`}>
                          <td className="px-4 py-2">{t.perm.actions[a]}</td>
                          {ROLES.map((r) => {
                            const ok = PERMISSIONS[a].includes(r);
                            return (
                              <td key={r} className={cn('px-3 py-2 text-center', person.role === r && 'bg-accent/10')}>
                                {ok ? (
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground" title={t.admin.allowed}>
                                    <Check className="h-3 w-3" strokeWidth={3} />
                                  </span>
                                ) : (
                                  <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/50" aria-label={t.admin.notAllowed} />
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
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
