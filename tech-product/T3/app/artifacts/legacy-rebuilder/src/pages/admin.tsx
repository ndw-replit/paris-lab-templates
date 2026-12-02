import { Bot, Check, FileSpreadsheet, Landmark, Minus, RefreshCw, ShieldCheck, Ticket, UserRound } from 'lucide-react';
import { useSearch, useLocation } from 'wouter';
import { toast } from 'sonner';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { CAPABILITIES, MATRIX, ROLES, canRefreshIntegrations, fullName, type Grant } from '@/lib/permissions';
import { personEmail } from '@/lib/people';
import type { IntegrationId } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GuardedButton, IntegrationBadge, PageHeader, Panel, Th } from '@/components/common';
import { cn } from '@/lib/utils';

const ICONS: Record<IntegrationId, typeof Bot> = { m365: FileSpreadsheet, xero: Landmark, jira: Ticket, ai: Bot };

export default function Admin() {
  const store = useStore();
  const { state, me, syncing } = store;
  const { t, dateTime, num, role } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const tab = new URLSearchParams(search).get('tab') ?? 'integrations';
  const refreshCheck = canRefreshIntegrations(me);

  const grantCell = (g: Grant) => {
    if (g === 'none') return <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/50" />;
    return (
      <span className={cn('inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium', g === 'all' ? 'bg-[hsl(160_40%_92%)] text-[hsl(160_50%_24%)]' : 'bg-[hsl(var(--accent-soft))] text-[hsl(35_70%_28%)]')}>
        <Check className="h-3 w-3" />{t(`grant.${g}`)}
      </span>
    );
  };

  return (
    <div>
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <Tabs value={tab} onValueChange={(v) => navigate(`/admin?tab=${v}`)}>
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('tab.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('tab.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-0">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {state.integrations.map((it) => {
              const Icon = ICONS[it.id];
              const busy = !!syncing[it.id];
              return (
                <div key={it.id} className="rounded-lg border border-card-border bg-card p-4 shadow-sm" data-testid={`card-integration-${it.id}`}>
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-accent"><Icon className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold">{it.name}</span>
                        <IntegrationBadge status={busy ? 'syncing' : it.status} />
                      </div>
                      <div className="text-xs text-muted-foreground">{t(`integration.purpose.${it.id}`)}</div>
                    </div>
                    <GuardedButton
                      check={refreshCheck}
                      size="sm"
                      variant="outline"
                      className="bg-card"
                      disabled={busy}
                      onClick={async () => {
                        await store.refreshIntegration(it.id);
                        toast.success(t('toast.refreshed', { name: it.name }));
                      }}
                      data-testid={`button-refresh-${it.id}`}
                    >
                      <RefreshCw className={cn(busy && 'animate-spin')} />{busy ? t('integration.syncing') : t('integration.refresh')}
                    </GuardedButton>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-xs">
                    <div className="bg-card px-3 py-2"><div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t('integration.lastSync')}</div><div className="num font-medium" data-testid={`text-lastsync-${it.id}`}>{dateTime(it.lastSync)}</div></div>
                    <div className="bg-card px-3 py-2"><div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{t(it.id === 'ai' ? 'integration.notes' : 'integration.records')}</div><div className="num font-medium" data-testid={`text-records-${it.id}`}>{num(it.records)}</div></div>
                  </div>
                  {it.status === 'warning' && <div className="mt-2 rounded bg-[hsl(var(--accent-soft))] px-2.5 py-1.5 text-[11px] text-[hsl(35_70%_26%)]">{t(`integration.warning.${it.id}`)}</div>}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">{t('integration.footnote')}</p>
        </TabsContent>
        <TabsContent value="roles" className="mt-0 space-y-4">
          <Panel title={t('roles.matrixTitle')} description={t('roles.matrixSub')} bodyClassName="p-0">
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full text-[13px]">
                <thead>
                  <tr>
                    <Th>{t('roles.permission')}</Th>
                    {ROLES.map((r) => <Th key={r} className={cn('text-center', me.role === r && 'text-primary')}>{role(r)}</Th>)}
                  </tr>
                </thead>
                <tbody>
                  {CAPABILITIES.map((c) => (
                    <tr key={c} className="row-hover border-t border-border/70" data-testid={`row-perm-${c}`}>
                      <td className="px-3 py-2">{t(`perm.${c}`)}</td>
                      {ROLES.map((r) => <td key={r} className={cn('px-3 py-2 text-center', me.role === r && 'bg-[hsl(var(--accent-soft)/0.35)]')}>{grantCell(MATRIX[c][r])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />{t('sod.rule')}</div>
          </Panel>
          <Panel title={t('roles.peopleTitle')} bodyClassName="p-0">
            <table className="w-full text-[13px]">
              <thead><tr><Th>{t('roles.name')}</Th><Th>{t('roles.email')}</Th><Th>{t('roles.role')}</Th><Th>{t('col.site')}</Th></tr></thead>
              <tbody>
                {state.people.map((p) => (
                  <tr key={p.id} className="border-t border-border/70">
                    <td className="px-3 py-2"><span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4 text-muted-foreground" />{fullName(p)}{p.id === me.id && <span className="rounded bg-accent px-1.5 text-[10px] font-semibold text-accent-foreground">{t('roles.you')}</span>}</span></td>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{personEmail(p)}</td>
                    <td className="px-3 py-2">{role(p.role)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{p.site ?? t('common.allSites')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
