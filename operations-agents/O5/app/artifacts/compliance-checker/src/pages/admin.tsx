import { useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, GatedButton } from '@/components/common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PERM_ACTIONS, matrixValue } from '@/lib/permissions';
import type { IntegrationId, RoleCode } from '@/lib/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Database, FileSignature, Archive, Mail, Sparkles, RefreshCw, Check, Minus, FileLock2 } from 'lucide-react';

const ICONS: Record<IntegrationId, typeof Database> = { sap: Database, docusign: FileSignature, m365: Archive, gmail: Mail, ai: Sparkles };
const ROLES: RoleCode[] = ['director', 'analyst', 'legal', 'auditor'];

function Integrations() {
  const { t, tk, fmtDateTime, fmtNum } = useI18n();
  const store = useStore();
  const [spinning, setSpinning] = useState<Record<string, boolean>>({});
  const perm = store.can('refresh_integrations');
  const refresh = (id: IntegrationId) => {
    setSpinning((s) => ({ ...s, [id]: true }));
    setTimeout(() => {
      store.refreshIntegration(id);
      setSpinning((s) => ({ ...s, [id]: false }));
      toast.success(t('toast.refreshed', { name: tk('integ.' + id + '.name') }));
    }, 2000);
  };
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {store.state.integrations.map((ig, i) => {
        const Icon = ICONS[ig.id];
        const busy = !!spinning[ig.id];
        const status = busy ? 'syncing' : ig.status;
        return (
          <div key={ig.id} className="flex flex-col rounded-lg border border-card-border bg-card p-4 rise" style={{ animationDelay: i * 50 + 'ms' }} data-testid={'card-integration-' + ig.id}>
            <div className="flex items-start gap-3">
              <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground"><Icon className="size-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{tk('integ.' + ig.id + '.name')}</div>
                <div className="text-xs text-muted-foreground">{tk('integ.' + ig.id + '.role')}</div>
              </div>
              <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium', status === 'connected' ? 'border-ok/30 bg-ok/10 text-ok' : status === 'warning' ? 'border-brand-accent/60 bg-brand-accent/20 text-brand-accent-foreground' : 'border-primary/20 bg-secondary text-primary')} data-testid={'status-integration-' + ig.id}>
                <span className={cn('size-1.5 rounded-full bg-current', status === 'syncing' && 'animate-pulse')} />{tk('integStatus.' + status)}
              </span>
            </div>
            <p className="mt-3 flex-1 text-xs leading-relaxed text-muted-foreground">{tk('integ.' + ig.id + '.desc')}</p>
            {ig.status === 'warning' && !busy && <p className="mt-2 rounded bg-brand-accent/15 px-2 py-1 text-[11px]">{tk('integ.' + ig.id + '.warning')}</p>}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-xs">
              <div><div className="text-muted-foreground">{t('integ.lastSync')}</div><div className="font-medium tabular">{fmtDateTime(ig.lastSync)}</div></div>
              <div><div className="text-muted-foreground">{tk('integ.' + ig.id + '.unit')}</div><div className="font-medium tabular" data-testid={'text-records-' + ig.id}>{fmtNum(ig.records)}</div></div>
            </div>
            <GatedButton perm={perm} variant="outline" size="sm" className="mt-3 w-full" disabled={busy} onClick={() => refresh(ig.id)} data-testid={'button-refresh-' + ig.id}>
              <RefreshCw className={cn('size-3.5', busy && 'animate-spin')} />{busy ? t('integ.refreshing') : t('integ.refresh')}
            </GatedButton>
          </div>
        );
      })}
    </div>
  );
}

function Matrix() {
  const { t, tk } = useI18n();
  const store = useStore();
  return (
    <div className="overflow-hidden rounded-lg border border-card-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50">
          <tr className="border-b border-border text-left">
            <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('admin.action')}</th>
            {ROLES.map((r) => (
              <th key={r} className={cn('px-3 py-3 text-center text-xs font-semibold', store.me.role === r && 'bg-brand-accent/20')}>
                {tk('role.' + r)}
                {store.me.role === r && <div className="text-[10px] font-normal text-muted-foreground">{t('admin.you')}</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERM_ACTIONS.map((a) => (
            <tr key={a} className="row-hover border-b border-border/60 last:border-0" data-testid={'row-perm-' + a}>
              <td className="px-4 py-2.5 text-[13px]">{tk('perm.' + a)}</td>
              {ROLES.map((r) => {
                const v = matrixValue(r, a);
                return (
                  <td key={r} className={cn('px-3 py-2.5 text-center', store.me.role === r && 'bg-brand-accent/10')}>
                    {v === 'allowed' ? <span className="inline-flex items-center gap-1 text-xs font-medium text-ok"><Check className="size-3.5" />{t('admin.allowed')}</span>
                      : v === 'dpa_only' ? <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-primary"><FileLock2 className="size-3" />{t('admin.dpaOnly')}</span>
                      : <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Minus className="size-3.5" />{t('admin.denied')}</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-border bg-secondary/40 px-4 py-3 text-xs text-muted-foreground">{t('admin.sodNote')}</div>
    </div>
  );
}

export default function Admin() {
  const { t } = useI18n();
  const search = useSearch();
  const [, navigate] = useLocation();
  const tab = new URLSearchParams(search).get('tab') === 'roles' ? 'roles' : 'integrations';
  return (
    <div>
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <Tabs value={tab} onValueChange={(v) => navigate('/admin' + (v === 'roles' ? '?tab=roles' : ''), { replace: true })}>
        <TabsList className="mb-4 bg-muted/70">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrationsTab')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('admin.rolesTab')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations"><Integrations /></TabsContent>
        <TabsContent value="roles"><Matrix /></TabsContent>
      </Tabs>
    </div>
  );
}
