import type React from 'react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Check, Info, Minus, PenLine, RefreshCw } from 'lucide-react';
import { SiGmail, SiHubspot, SiReplit, SiXero } from 'react-icons/si';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GuardedButton, IntegrationBadge, PageHeader, Panel } from '@/components/kit';
import { priceList } from '@/data/seed';
import type { IntegrationId } from '@/data/types';
import { useI18n } from '@/i18n';
import { ACTIONS, PERMISSIONS, ROLES } from '@/lib/permissions';
import { roleCheck } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

const icons: Record<IntegrationId, React.ComponentType<{ className?: string }>> = { xero: SiXero, hubspot: SiHubspot, gmail: SiGmail, docusign: PenLine, ai: SiReplit };

export default function AdminPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const refreshCheck = roleCheck(ws.me, 'refreshIntegration');

  const refresh = (id: IntegrationId) => {
    setBusy((b) => ({ ...b, [id]: true }));
    window.setTimeout(() => {
      const after = ws.refreshIntegration(id);
      setBusy((b) => ({ ...b, [id]: false }));
      toast.success(t('admin.refreshedToast', { name: after.name }), { description: t('admin.refreshedBody', { n: after.records }) });
    }, 2000);
  };

  return (
    <div>
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList>
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.tabIntegrations')}</TabsTrigger>
          <TabsTrigger value="permissions" data-testid="tab-permissions">{t('admin.tabPermissions')}</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="mt-4">
          <p className="mb-3 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <Info className="h-3.5 w-3.5" /> {t('admin.simulated')}
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {ws.state.integrations.map((i, idx) => {
              const Icon = icons[i.id];
              const spinning = !!busy[i.id];
              const status = spinning ? 'syncing' : i.status;
              return (
                <motion.div
                  key={i.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={cn('flex flex-col rounded-lg border bg-card p-4', status === 'warning' && 'border-[hsl(var(--warning)/0.4)]')}
                  data-testid={`card-integration-${i.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-background text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-[14px] font-semibold text-primary">{i.name}</div>
                        <div className="text-[11.5px] text-muted-foreground">{t(`admin.integ.${i.id}`)}</div>
                      </div>
                    </div>
                    <IntegrationBadge status={status} />
                  </div>
                  {status === 'warning' && i.id === 'docusign' && (
                    <p className="mt-3 rounded bg-[hsl(var(--warning)/0.08)] px-2.5 py-1.5 text-[11.5px] text-[hsl(var(--warning))]">{t('admin.warn.docusign')}</p>
                  )}
                  {i.status === 'syncing' && !spinning && i.id === 'gmail' && (
                    <p className="mt-3 rounded bg-secondary px-2.5 py-1.5 text-[11.5px] text-primary">{t('admin.warn.gmail')}</p>
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-[12px]">
                    <div>
                      <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('admin.lastSync')}</dt>
                      <dd className="tnum mt-0.5 font-medium" data-testid={`text-last-sync-${i.id}`}>{fmt.dateTime(i.lastSync)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('admin.records')}</dt>
                      <dd className="tnum mt-0.5 font-medium">{fmt.number(i.records)}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex justify-end">
                    <GuardedButton size="sm" variant="outline" check={refreshCheck} disabled={spinning} onClick={() => refresh(i.id)} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', spinning && 'animate-spin')} />
                      {spinning ? t('admin.refreshing') : t('admin.refresh')}
                    </GuardedButton>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
            <Panel title={t('admin.priceList')} subtitle="Xero" bodyClassName="p-0">
              <table className="w-full text-[12.5px]">
                <tbody>
                  {priceList.map((p) => (
                    <tr key={p.id} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2 font-medium">{t(`service.${p.id}`)}</td>
                      <td className="px-3 py-2 text-muted-foreground">{t(`unit.${p.unitCode}`)}</td>
                      <td className="tnum px-4 py-2 text-right font-semibold text-primary">{fmt.money(p.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
            <Panel title={t('admin.policy')} subtitle="Xero">
              <p className="rounded border-l-2 border-accent bg-background px-3 py-2 text-[12.5px] italic">“{t('policy.text')}”</p>
              <p className="mt-2 text-[11.5px] text-muted-foreground">{t('builder.finalAlways')}</p>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="permissions" className="mt-4">
          <p className="mb-3 text-[12px] text-muted-foreground">{t('admin.permIntro')}</p>
          <div className="overflow-hidden rounded-lg border border-card-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[12.5px]" data-testid="table-permissions">
                <thead className="border-b bg-secondary/40">
                  <tr>
                    <th className="px-4 py-2.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('admin.permAction')}</th>
                    {ROLES.map((r) => (
                      <th key={r} className={cn('px-3 py-2.5 text-center text-[11.5px] font-semibold text-primary', ws.me.role === r && 'bg-accent/25')}>
                        {t(`role.${r}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ACTIONS.map((a) => (
                    <tr key={a} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-2 font-medium">{t(`perm.${a}`)}</td>
                      {ROLES.map((r) => {
                        const ok = PERMISSIONS[r][a];
                        return (
                          <td key={r} className={cn('px-3 py-2 text-center', ws.me.role === r && 'bg-accent/10')}>
                            {ok ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground" title={t('admin.allowed')}>
                                <Check className="h-3 w-3" />
                              </span>
                            ) : (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border text-muted-foreground/50" title={t('admin.denied')}>
                                <Minus className="h-3 w-3" />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t('perm.sodNote')}</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
