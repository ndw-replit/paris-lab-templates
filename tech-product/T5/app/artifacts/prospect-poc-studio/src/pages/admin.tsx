import type { ComponentType } from 'react';
import { useState } from 'react';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { SiFigma, SiReplit } from 'react-icons/si';
import { Building2, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Guard } from '@/components/common/guard';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { PersonAvatar } from '@/components/common/person-chip';
import { PERMISSION_MATRIX, PERMISSIONS } from '@/data/permissions';
import { PEOPLE } from '@/data/seed';
import type { IntegrationId, IntegrationStatus } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { refreshIntegration } from '@/store/actions';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';

const ICONS: Record<IntegrationId, ComponentType<{ className?: string }>> = {
  salesforce: Cloud,
  figma: SiFigma,
  microsoft365: Building2,
  replitai: SiReplit,
};
const STATUS_STYLE: Record<IntegrationStatus, string> = {
  connected: 'bg-[hsl(var(--st-approved-bg))] text-[hsl(var(--st-approved))]',
  warning: 'bg-amber-100 text-amber-800',
  syncing: 'bg-[hsl(var(--st-submitted-bg))] text-[hsl(var(--st-submitted))]',
};

export default function AdminPage() {
  const s = useAppState();
  const { t, fmtDateTime, fmtRelative } = useI18n();
  const { can, reason } = usePermissions();
  const { toast } = useToast();
  const [spinning, setSpinning] = useState<Record<string, boolean>>({});

  const refresh = (id: IntegrationId, name: string) => {
    setSpinning((x) => ({ ...x, [id]: true }));
    window.setTimeout(() => {
      refreshIntegration(id);
      setSpinning((x) => ({ ...x, [id]: false }));
      toast({ title: t('toast.refreshed', { name }), description: t('toast.refreshedBody') });
    }, 2000);
  };

  return (
    <div>
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('nav.admin')} description={t('admin.description')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="animate-in fade-in-50 duration-300">
          <div className="grid gap-3 lg:grid-cols-2">
            {s.integrations.map((i) => {
              const Icon = ICONS[i.id];
              const busy = !!spinning[i.id];
              return (
                <div key={i.id} className="rounded-xl border border-card-border bg-card p-4" data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/[0.07] text-primary"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold">{i.name}</span>
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold', STATUS_STYLE[busy ? 'syncing' : i.status])} data-testid={`status-integration-${i.id}`}>
                          {(busy || i.status === 'syncing') && <RefreshCw className="h-2.5 w-2.5 animate-spin" />}
                          {t(`integration.status.${busy ? 'syncing' : i.status}`)}
                        </span>
                      </div>
                      <div className="text-[12px] text-muted-foreground">{t(`integration.purpose.${i.id}`)}</div>
                    </div>
                    <Guard blocked={!can('refreshIntegrations')} reason={reason('refreshIntegrations')}>
                      <Button size="sm" variant="outline" disabled={!can('refreshIntegrations') || busy} onClick={() => refresh(i.id, i.name)} data-testid={`button-refresh-${i.id}`}>
                        <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', busy && 'animate-spin')} />{busy ? t('admin.refreshing') : t('admin.refresh')}
                      </Button>
                    </Guard>
                  </div>
                  {i.status === 'warning' && !busy && <div className="mt-3 rounded-md bg-amber-50 px-3 py-1.5 text-[12px] text-amber-900">{t('integration.figmaWarning')}</div>}
                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border/60 pt-3">
                    <div>
                      <dt className="text-[11px] text-muted-foreground">{t('admin.lastSync')}</dt>
                      <dd className="text-[12.5px] font-medium tabular-nums" data-testid={`text-last-sync-${i.id}`}>{fmtDateTime(i.lastSync)} <span className="font-normal text-muted-foreground">· {fmtRelative(i.lastSync)}</span></dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted-foreground">{t('admin.records')}</dt>
                      <dd className="text-[12.5px] font-medium tabular-nums" data-testid={`text-records-${i.id}`}>{i.records}</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t('admin.integrationsNote')}</p>
        </TabsContent>
        <TabsContent value="roles" className="animate-in fade-in-50 duration-300">
          <Panel title={t('admin.matrix')} subtitle={t('admin.matrixSub')} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t('admin.permission')}</th>
                    {PEOPLE.map((p) => (
                      <th key={p.id} className={cn('px-3 py-2.5 text-center', s.currentPerson === p.id && 'bg-[hsl(var(--accent-soft))]')}>
                        <div className="flex flex-col items-center gap-1">
                          <PersonAvatar id={p.id} />
                          <span className="text-[12px] font-semibold">{p.firstName} {p.lastName}</span>
                          <span className="text-[10.5px] font-normal text-muted-foreground">{t(`role.${p.role}`)}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map((perm) => (
                    <tr key={perm} className="border-b border-border/60 last:border-0" data-testid={`row-perm-${perm}`}>
                      <td className="px-4 py-2">{t(`perm.${perm}`)}</td>
                      {PEOPLE.map((p) => {
                        const yes = PERMISSION_MATRIX[perm].includes(p.id);
                        return (
                          <td key={p.id} className={cn('px-3 py-2 text-center', s.currentPerson === p.id && 'bg-[hsl(var(--accent-soft))]/60')}>
                            {yes ? (
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[hsl(var(--st-approved-bg))] text-[hsl(var(--st-approved))]" aria-label={t('common.yes')}><Check className="h-3 w-3" strokeWidth={3} /></span>
                            ) : (
                              <span className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground/50" aria-label={t('common.no')}><Minus className="h-3 w-3" /></span>
                            )}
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
