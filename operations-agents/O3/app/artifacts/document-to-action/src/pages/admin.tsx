import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Check, Minus, AlertTriangle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { ROLES, ROLE_PERSON, personName, type Integration } from '@/data/seed';
import { PERM_ACTIONS, can } from '@/lib/permissions';
import { Initials, PageHeader, PermButton, usePageTitle } from '@/components/common';
import { cn } from '@/lib/utils';

export default function AdminPage() {
  usePageTitle('nav.admin');
  const ws = useWorkspace();
  const { t } = useT();
  return (
    <div>
      <PageHeader eyebrow={t('nav.admin')} title={t('admin.heading')} />
      <Tabs defaultValue="integrations">
        <TabsList data-testid="tabs-admin">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-4">
          <p className="mb-3 text-[12.5px] text-muted-foreground">{t('admin.simulated')}</p>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {ws.integrations.map((i, idx) => <IntegrationCard key={i.id} i={i} idx={idx} />)}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="mt-4">
          <p className="mb-3 text-[12.5px] text-muted-foreground">{t('admin.matrixSub')}</p>
          <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[820px] text-[12.5px]" data-testid="table-permissions">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted-foreground">{t('field.action')}</th>
                  {ROLES.map((r) => (
                    <th key={r} className={cn('px-3 py-3 text-center', ws.role === r && 'bg-accent/20')}>
                      <div className="flex flex-col items-center gap-1">
                        <Initials id={ROLE_PERSON[r]} size="md" />
                        <span className="text-[12px] font-semibold">{t(`role.${r}`)}</span>
                        <span className="text-[11px] font-normal text-muted-foreground">{personName(ROLE_PERSON[r])}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {PERM_ACTIONS.map((a) => (
                  <tr key={a} className="row-hover" data-testid={`perm-row-${a}`}>
                    <td className="px-4 py-2.5 font-medium">{t(`permAction.${a}`)}</td>
                    {ROLES.map((r) => {
                      const res = can(r, a);
                      return (
                        <td key={r} className={cn('px-3 py-2.5 text-center', ws.role === r && 'bg-accent/10')} title={res.reasonKey ? t(res.reasonKey) : t('perm.allowed')} data-testid={`perm-${a}-${r}`}>
                          {res.allowed ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[hsl(var(--ok-soft))] text-[hsl(var(--ok))]" aria-label={t('perm.allowed')}><Check className="h-3.5 w-3.5" /></span>
                          ) : (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground/60" aria-label={t('perm.denied')}><Minus className="h-3.5 w-3.5" /></span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function IntegrationCard({ i, idx }: { i: Integration; idx: number }) {
  const ws = useWorkspace();
  const { t, dateTime, num } = useT();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const tone = {
    connected: 'bg-[hsl(var(--ok-soft))] text-[hsl(var(--ok))]',
    syncing: 'bg-[hsl(var(--info-soft))] text-[hsl(var(--info))]',
    warning: 'bg-[hsl(var(--warn-soft))] text-[hsl(var(--warn))]',
  }[i.status];
  const refresh = () => {
    setBusy(true);
    window.setTimeout(() => {
      ws.refreshIntegration(i.id);
      setBusy(false);
      toast({ title: t('admin.refreshed', { name: i.name }), description: t('admin.refreshedBody') });
    }, 2000);
  };
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} className="rounded-xl border bg-card p-4 shadow-sm" data-testid={`card-integration-${i.id}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary font-mono text-[11px] font-semibold text-accent">{i.monogram}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[14px] font-semibold">{i.name}</div>
            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', tone)} data-testid={`status-integration-${i.id}`}>
              <span className={cn('h-1.5 w-1.5 rounded-full bg-current', i.status === 'syncing' && 'animate-pulse')} />
              {t(`int.${i.status}`)}
            </span>
          </div>
          <div className="text-[12px] text-muted-foreground">{t(i.purposeKey)}</div>
        </div>
      </div>
      {i.warningKey && i.status === 'warning' && (
        <div className="mt-3 flex items-start gap-2 rounded-md bg-[hsl(var(--warn-soft))] p-2.5 text-[12px] text-foreground/85">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--warn))]" />
          {t(i.warningKey)}
        </div>
      )}
      <div className="mt-3 flex items-end justify-between gap-3 border-t pt-3">
        <dl className="grid grid-cols-2 gap-6 text-[12px]">
          <div>
            <dt className="text-muted-foreground">{t('field.lastSync')}</dt>
            <dd className="font-medium num" data-testid={`text-last-sync-${i.id}`}>{dateTime(i.lastSync)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('field.recordsSynced')}</dt>
            <dd className="font-medium num" data-testid={`text-records-${i.id}`}>{num(i.records)}</dd>
          </div>
        </dl>
        <PermButton action="refreshIntegration" size="sm" variant="outline" onClick={refresh} disabled={busy} data-testid={`button-refresh-${i.id}`}>
          <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />
          {busy ? t('admin.refreshing') : t('admin.refresh')}
        </PermButton>
      </div>
    </motion.div>
  );
}
