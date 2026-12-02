import { Briefcase, Check, Minus, PlugZap, RefreshCw, ShieldCheck, TriangleAlert } from 'lucide-react';
import { SiGmail } from 'react-icons/si';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { IntegrationBadge } from '@/components/badges';
import { PEOPLE, PERMISSIONS } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { fmtDateTime } from '@/lib/format';
import { can, gate } from '@/lib/permissions';
import type { Integration } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

function IntegrationMark({ id }: { id: Integration['id'] }) {
  const cls = 'h-5 w-5';
  if (id === 'workday') return <Briefcase className={cls} />;
  if (id === 'gmail') return <SiGmail className={cls} />;
  if (id === 'm365') return <span className="text-[11px] font-bold">365</span>;
  return <span className="text-[11px] font-bold">AI</span>;
}

function IntegrationCard({ integ }: { integ: Integration }) {
  const { t, lang } = useI18n();
  const { person, syncing, refreshIntegration, ws } = useStore();
  const isSyncing = !!syncing[integ.id];
  const status = isSyncing ? 'syncing' : integ.status;
  const records = integ.id === 'replit_ai' ? ws.aiDraftCount : integ.records;
  return (
    <div className="flex flex-col rounded-lg border border-card-border bg-card shadow-xs transition-shadow hover:shadow-md" data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start gap-3 p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
          <IntegrationMark id={integ.id} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] font-semibold">{integ.name}</p>
            <IntegrationBadge status={status} />
          </div>
          <p className="text-[12px] text-muted-foreground">{t(`integration.purpose.${integ.id}`)}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-px border-y border-border/70 bg-border/60">
        <div className="bg-card px-4 py-2">
          <dt className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{t('integration.lastSync')}</dt>
          <dd className={cn('text-[12.5px] font-medium tabular transition-opacity', isSyncing && 'opacity-40')} data-testid={`text-last-sync-${integ.id}`}>{fmtDateTime(integ.lastSync, lang)}</dd>
        </div>
        <div className="bg-card px-4 py-2">
          <dt className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{t(integ.id === 'replit_ai' ? 'integration.drafts' : 'integration.records')}</dt>
          <dd className="text-[12.5px] font-medium tabular" data-testid={`text-records-${integ.id}`}>{records}</dd>
        </div>
      </dl>
      {integ.status === 'warning' && (
        <div className="mx-4 mt-3 flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2 text-[11.5px] leading-snug text-foreground">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
          {t(`integration.warning.${integ.id}`)}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 px-4 py-3">
        <span className="text-[11px] text-muted-foreground">{t('integration.readOnly')}</span>
        <GuardedButton gate={gate(person, 'refresh_integration')} size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={() => refreshIntegration(integ.id)} disabled={isSyncing} data-testid={`button-refresh-${integ.id}`}>
          <RefreshCw className={cn('h-3.5 w-3.5', isSyncing && 'animate-spin')} />
          {isSyncing ? t('integration.syncing') : t('integration.refresh')}
        </GuardedButton>
      </div>
    </div>
  );
}

export default function Admin() {
  const { t } = useI18n();
  const { ws, person } = useStore();
  return (
    <div>
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.title')} description={t('admin.description')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 bg-muted">
          <TabsTrigger value="integrations" className="gap-1.5 text-[12.5px]" data-testid="tab-integrations">
            <PlugZap className="h-3.5 w-3.5" />
            {t('admin.tab.integrations')}
          </TabsTrigger>
          <TabsTrigger value="roles" className="gap-1.5 text-[12.5px]" data-testid="tab-roles">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('admin.tab.roles')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="rise-in">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {ws.integrations.map((i) => (
              <IntegrationCard key={i.id} integ={i} />
            ))}
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t('integration.footnote')}</p>
        </TabsContent>
        <TabsContent value="roles" className="rise-in">
          <div className="overflow-x-auto rounded-lg border border-card-border bg-card shadow-xs">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/60">
                  <th className="px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('perm.permission')}</th>
                  {PEOPLE.map((p) => (
                    <th key={p.id} className={cn('px-3 py-2.5 text-center align-bottom', p.id === person.id && 'bg-accent-soft')}>
                      <span className="block text-[12.5px] font-semibold">{p.name}</span>
                      <span className="block text-[11px] font-normal text-muted-foreground">{t(`role.${p.role}`)}</span>
                      {p.id === person.id && <span className="mt-1 inline-block rounded bg-accent px-1.5 text-[10px] font-semibold text-accent-foreground">{t('perm.you')}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((perm) => (
                  <tr key={perm} className="border-b border-border/50 last:border-0 hover:bg-muted/30" data-testid={`row-perm-${perm}`}>
                    <td className="px-3 py-2">
                      <span className="block font-medium">{t(`perm.${perm}`)}</span>
                      <span className="block text-[11px] text-muted-foreground">{t(`perm.${perm}.desc`)}</span>
                    </td>
                    {PEOPLE.map((p) => (
                      <td key={p.id} className={cn('px-3 py-2 text-center', p.id === person.id && 'bg-accent-soft/50')}>
                        {can(p, perm) ? (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-success-soft text-success" aria-label={t('perm.granted')}>
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        ) : (
                          <span className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground/50" aria-label={t('perm.notGranted')}>
                            <Minus className="h-3 w-3" />
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">{t('perm.footnote')}</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
