import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { AlertTriangle, Check, Minus, RefreshCw, ShieldCheck, Target } from 'lucide-react';
import type { Integration } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { CAPABILITIES, PERMISSIONS, ROLES, can } from '@/lib/permissions';
import { costCentreById } from '@/lib/finance';
import { PageHeader } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { Initials } from '@/components/person-chip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function Admin() {
  const { t } = useI18n();
  const search = useSearch();
  const [, navigate] = useLocation();
  const tab = new URLSearchParams(search).get('tab') === 'roles' ? 'roles' : 'integrations';
  return (
    <div>
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('nav.admin')} description={t('admin.subtitle')} />
      <Tabs value={tab} onValueChange={(v) => navigate(`/admin?tab=${v}`, { replace: true })}>
        <TabsList className="h-9 bg-muted/70">
          <TabsTrigger value="integrations" className="text-[12.5px]" data-testid="tab-integrations">{t('admin.tabIntegrations')}</TabsTrigger>
          <TabsTrigger value="roles" className="text-[12.5px]" data-testid="tab-roles">{t('admin.tabRoles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-4"><Integrations /></TabsContent>
        <TabsContent value="roles" className="mt-4"><RolesMatrix /></TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const { state } = useStore();
  return (
    <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {state.integrations.map((i, idx) => <IntegrationCard key={i.id} integ={i} index={idx} />)}
    </div>
  );
}

function IntegrationCard({ integ, index }: { integ: Integration; index: number }) {
  const { t, f } = useI18n();
  const { user, refreshIntegration } = useStore();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const check = can(user, 'integration.refresh');

  const refresh = () => {
    setBusy(true);
    timer.current = setTimeout(() => {
      refreshIntegration(integ.id);
      setBusy(false);
      toast({ title: t('toast.refreshTitle', { name: integ.name }), description: t('toast.refreshDesc') });
    }, 2000);
  };

  const status = busy ? 'syncing' : integ.status;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="flex flex-col rounded-lg border bg-card p-4" data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[14px] font-bold text-primary-foreground shadow-sm" style={{ background: `hsl(${integ.tint})` }}>{integ.mark}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold">{integ.name}</span>
            <IntegrationBadge status={status} />
          </div>
          <div className="text-[12px] text-muted-foreground">{t(`integration.${integ.id}.kind`)}</div>
        </div>
      </div>
      <p className="mt-3 flex-1 text-[12.5px] leading-snug text-foreground/80">{t(`integration.${integ.id}.desc`)}</p>
      {integ.status === 'warning' && integ.warningCount && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-[hsl(var(--accent)/0.8)] bg-[hsl(var(--accent)/0.14)] px-2.5 py-2 text-[12px] text-accent-foreground">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" /> {t('integration.salesforce.warning', { n: integ.warningCount })}
        </div>
      )}
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-[12px]">
        <div>
          <dt className="text-muted-foreground">{t('admin.lastSync')}</dt>
          <dd className="font-medium tabular-nums" data-testid={`text-last-sync-${integ.id}`}>
            <motion.span key={integ.lastSync} initial={{ opacity: 0, y: -3 }} animate={{ opacity: 1, y: 0 }} className="inline-block">{f.dateTime(integ.lastSync)}</motion.span>
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t('admin.records')}</dt>
          <dd className="font-medium tabular-nums">{f.num(integ.records)} <span className="font-normal text-muted-foreground">{t(`integration.${integ.id}.unit`)}</span></dd>
        </div>
      </dl>
      <div className="mt-3 flex justify-end">
        <GuardedButton check={check} variant="outline" size="sm" onClick={refresh} disabled={busy} data-testid={`button-refresh-${integ.id}`}>
          <RefreshCw className={cn(busy && 'animate-spin')} /> {busy ? t('admin.refreshing') : t('admin.refresh')}
        </GuardedButton>
      </div>
    </motion.div>
  );
}

function IntegrationBadge({ status }: { status: Integration['status'] }) {
  const { t } = useI18n();
  const style = status === 'connected' ? 'text-[hsl(var(--ok))] border-[hsl(var(--ok)/0.35)] bg-[hsl(var(--ok)/0.1)]' : status === 'syncing' ? 'text-primary border-[hsl(var(--primary)/0.25)] bg-secondary' : 'text-accent-foreground border-[hsl(var(--accent)/0.8)] bg-[hsl(var(--accent)/0.25)]';
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-[1px] text-[11px] font-medium', style)}>
      <span className={cn('h-1.5 w-1.5 rounded-full bg-current', status === 'syncing' && 'animate-pulse')} />
      {t(`integration.status.${status}`)}
    </span>
  );
}

function RolesMatrix() {
  const { t } = useI18n();
  const { user, users } = useStore();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {users.map((p) => (
          <div key={p.id} className={cn('rounded-lg border bg-card p-3', p.id === user.id && 'border-primary ring-1 ring-primary/20')} data-testid={`card-role-${p.id}`}>
            <div className="flex items-center gap-2.5">
              <Initials person={p} size="md" />
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold">{p.name}</div>
                <div className="truncate text-[11.5px] text-muted-foreground">{t(`role.${p.roleId ?? 'audit'}`)}</div>
              </div>
            </div>
            <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{t(`roleDesc.${p.roleId ?? 'audit'}`)}</p>
            {p.id === user.id && <div className="mt-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-primary">{t('admin.you')}</div>}
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]" data-testid="table-permissions">
            <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">{t('admin.capability')}</th>
                {ROLES.map((r) => {
                  const p = users.find((u) => u.roleId === r);
                  return (
                    <th key={r} className={cn('px-3 py-2.5 text-center font-medium', user.roleId === r && 'text-primary')}>
                      <div>{t(`role.${r}`)}</div>
                      <div className="text-[10.5px] font-normal normal-case tracking-normal">{p?.name}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((cap) => (
                <tr key={cap} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{t(`cap.${cap}`)}</div>
                  </td>
                  {ROLES.map((r) => {
                    const g = PERMISSIONS[r][cap];
                    const owner = users.find((u) => u.roleId === r);
                    return (
                      <td key={r} className={cn('px-3 py-2.5 text-center', user.roleId === r && 'bg-secondary/40')}>
                        {g === 'yes' ? (
                          <Check className="mx-auto h-4 w-4 text-[hsl(var(--ok))]" strokeWidth={2.5} />
                        ) : g === 'scoped' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--accent)/0.25)] px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                            <Target className="h-3 w-3" /> {costCentreById(owner?.costCentreId ?? '')?.name ?? t('admin.scoped')}
                          </span>
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-muted-foreground/50" />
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

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex gap-3 rounded-lg border border-[hsl(var(--accent)/0.8)] bg-[hsl(var(--accent)/0.12)] p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-foreground" />
          <div>
            <div className="text-[13px] font-semibold">{t('admin.sodTitle')}</div>
            <p className="mt-1 text-[12.5px] leading-snug text-foreground/80">{t('admin.sodBody')}</p>
          </div>
        </div>
        <div className="flex gap-3 rounded-lg border bg-card p-4">
          <Target className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <div className="text-[13px] font-semibold">{t('admin.scopeTitle')}</div>
            <p className="mt-1 text-[12.5px] leading-snug text-foreground/80">{t('admin.scopeBody')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
