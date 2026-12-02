import { Check, CheckCircle2, Clock, Minus, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Gated, PageHeader, Panel, Pill, useNotify } from '@/components/common';
import { PEOPLE } from '@/data/seed';
import { useI18n } from '@/i18n';
import { PERMISSIONS, ROLES, roleCan } from '@/lib/permissions';
import { refreshIntegration, useAppState, useCurrentUser } from '@/lib/store';
import type { Integration, IntegrationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATUS_TONE: Record<IntegrationStatus, 'ok' | 'accent' | 'danger'> = { connected: 'ok', syncing: 'accent', warning: 'danger' };
const STATUS_ICON = { connected: CheckCircle2, syncing: RefreshCw, warning: TriangleAlert };

export default function AdminPage() {
  const i18n = useI18n();
  const { data, refreshing } = useAppState();
  const { person, role, can } = useCurrentUser();
  const notify = useNotify();
  const refreshReason = !can('integrations.refresh') ? i18n.denyPermission('integrations.refresh', role) : null;

  const refresh = async (it: Integration) => {
    const res = await refreshIntegration(it.id);
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(i18n.t('admin.toastRefreshed', { name: it.name }));
  };

  return (
    <div className="rise-in">
      <PageHeader eyebrow={i18n.t('admin.eyebrow')} title={i18n.t('admin.title')} subtitle={i18n.t('admin.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList>
          <TabsTrigger value="integrations" data-testid="tab-integrations">{i18n.t('admin.tab.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{i18n.t('admin.tab.roles')}</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="mt-4">
          <div className="stagger grid gap-3 md:grid-cols-2">
            {data.integrations.map((it) => {
              const spinning = refreshing.includes(it.id);
              const Icon = STATUS_ICON[it.status];
              return (
                <section key={it.id} className="relative overflow-hidden rounded-lg border border-card-border bg-card p-4 shadow-xs" data-testid={`card-integration-${it.id}`}>
                  <span className={cn('absolute inset-x-0 top-0 h-[3px]', it.status === 'connected' ? 'bg-ok' : it.status === 'syncing' ? 'bg-accent' : 'bg-destructive')} />
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-secondary text-[12px] font-bold text-primary">{it.name.slice(0, 2).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-semibold">{it.name}</h3>
                        <Pill tone={spinning ? 'accent' : STATUS_TONE[it.status]} icon={spinning ? RefreshCw : Icon} testId={`status-integration-${it.id}`}>
                          {spinning ? i18n.tk('integrationStatus.syncing') : i18n.tk(`integrationStatus.${it.status}`)}
                        </Pill>
                      </div>
                      <p className="text-[12.5px] text-muted-foreground">{i18n.tk(`integration.purpose.${it.id}`)}</p>
                    </div>
                    <Gated reason={refreshReason}>
                      <Button variant="outline" size="sm" disabled={!!refreshReason || spinning} onClick={() => refresh(it)} data-testid={`button-refresh-${it.id}`}>
                        <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', spinning && 'animate-spin')} />
                        {spinning ? i18n.t('admin.refreshing') : i18n.t('admin.refresh')}
                      </Button>
                    </Gated>
                  </div>
                  {it.warningKey && (
                    <div className="mt-3 flex items-center gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-[12px] text-destructive">
                      <TriangleAlert className="h-3.5 w-3.5" />{i18n.tk(`integration.warning.${it.warningKey}`)}
                    </div>
                  )}
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border/70 pt-3 text-[12px]">
                    <div>
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('admin.lastSync')}</div>
                      <div className="mt-0.5 flex items-center gap-1.5"><Clock className="h-3 w-3 text-muted-foreground" />{i18n.formatDateTime(it.lastSync)}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{i18n.t('admin.recordsSynced')}</div>
                      <div className="num mt-0.5 font-semibold">{i18n.formatNumber(it.recordsSynced)}</div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="roles" className="mt-4 space-y-4">
          <Panel title={i18n.t('admin.matrixTitle')} subtitle={i18n.t('admin.matrixSubtitle', { role: i18n.roleName(role) })} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[12.5px]">
                <thead className="bg-muted/80 text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">{i18n.t('admin.permission')}</th>
                    {ROLES.map((r) => (
                      <th key={r} className={cn('px-3 py-2 text-center font-medium normal-case tracking-normal', r === role && 'bg-accent/30 text-primary')}>
                        {i18n.roleName(r)}
                        {r === role && <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-ink">{i18n.t('admin.you')}</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {PERMISSIONS.map((p) => (
                    <tr key={p} className="hover:bg-muted/30" data-testid={`row-perm-${p}`}>
                      <td className="px-4 py-1.5">
                        <div>{i18n.tk(`perm.${p}`)}</div>
                        <div className="font-mono text-[10.5px] text-muted-foreground">{p}</div>
                      </td>
                      {ROLES.map((r) => (
                        <td key={r} className={cn('px-3 py-1.5 text-center', r === role && 'bg-accent/15')}>
                          {roleCan(r, p) ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" strokeWidth={3} /></span>
                          ) : (
                            <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/50" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title={i18n.t('admin.peopleTitle')} bodyClassName="p-0">
            <ul className="divide-y divide-border/60">
              {PEOPLE.map((p) => (
                <li key={p.id} className={cn('flex items-center gap-3 px-4 py-2.5', p.id === person.id && 'bg-accent/10')} data-testid={`row-person-${p.id}`}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{p.initials}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium">{p.name} {p.id === person.id && <span className="ml-1 text-[11px] text-accent-ink">({i18n.t('admin.you')})</span>}</div>
                    <div className="text-[11.5px] text-muted-foreground">{p.email}</div>
                  </div>
                  <Pill tone={p.role === 'auditor' ? 'neutral' : p.role === 'director' ? 'primary' : 'accent'}>{i18n.roleName(p.role)}</Pill>
                </li>
              ))}
            </ul>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
