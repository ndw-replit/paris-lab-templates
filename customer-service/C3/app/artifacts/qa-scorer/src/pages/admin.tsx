import { useRef } from 'react';
import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';
import { SiHubspot } from 'react-icons/si';
import { CalendarDays, Users, Sparkles } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { ACTIONS, ROLES, can, check } from '@/lib/permissions';
import { PEOPLE, type IntegrationId } from '@/data/seed';
import { Guarded, IntBadge, PageHeader, Panel } from '@/components/common';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import type { TKey } from '@/i18n/translations';
import { translate } from '@/i18n/translations';
import { cn } from '@/lib/utils';

const ICONS: Record<IntegrationId, React.ComponentType<{ className?: string }>> = { hubspot: SiHubspot, m365: CalendarDays, workday: Users, ai: Sparkles };

export default function Admin() {
  const { t, state, person, startRefresh, finishRefresh, fmtDateTime, lang } = useWorkspace();
  const langRef = useRef(lang);
  langRef.current = lang;
  const refreshCheck = check(person, 'refresh_integrations', t);

  const recordsOf = (id: IntegrationId, base: number) =>
    id === 'm365' ? state.coaching.filter((c) => c.sessionDate).length : id === 'ai' ? state.aiDrafts : base;

  const refresh = (id: IntegrationId) => {
    startRefresh(id);
    const n = recordsOf(id, state.integrations.find((i) => i.id === id)!.records);
    setTimeout(() => {
      finishRefresh(id);
      const l = langRef.current;
      toast({ title: translate(l, 'toast_refreshed', { system: translate(l, `int_${id}` as TKey) }), description: translate(l, 'toast_refreshed_desc', { n }) });
    }, 2000);
  };

  return (
    <div>
      <PageHeader title={t('ad_title')} sub={t('ad_sub')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('tab_integrations')}</TabsTrigger>
          <TabsTrigger value="permissions" data-testid="tab-permissions">{t('tab_permissions')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {state.integrations.map((i) => {
              const Icon = ICONS[i.id];
              const syncing = i.status === 'syncing';
              return (
                <div key={i.id} className={cn('flex flex-col rounded-lg border bg-card p-4 transition-shadow hover:shadow-md', i.status === 'warning' ? 'border-accent' : 'border-card-border')} data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/8 bg-secondary text-primary"><Icon className="h-5 w-5" /></div>
                    <IntBadge status={i.status} />
                  </div>
                  <div className="mt-3 text-[14px] font-semibold">{t(`int_${i.id}` as TKey)}</div>
                  <div className="text-[12px] text-muted-foreground">{t(`int_${i.id}_desc` as TKey)}</div>
                  {i.id === 'workday' && (
                    <div className="mt-2 flex items-center gap-1.5 rounded bg-accent/20 px-2 py-1 text-[11.5px] text-accent-foreground"><AlertTriangle className="h-3 w-3" />{t('workday_warning')}</div>
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3 text-[12px]">
                    <div><dt className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t('last_sync')}</dt><dd className="mt-0.5 font-medium tnum">{fmtDateTime(i.lastSync)}</dd></div>
                    <div><dt className="text-[10.5px] uppercase tracking-wider text-muted-foreground">{t('records')}</dt><dd className="mt-0.5 font-medium tnum" data-testid={`text-records-${i.id}`}>{recordsOf(i.id, i.records)}</dd></div>
                  </dl>
                  <div className="mt-auto pt-3">
                    <Guarded variant="outline" size="sm" className="w-full" check={syncing ? { allowed: false, reason: t('int_syncing') } : refreshCheck} onClick={() => refresh(i.id)} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', syncing && 'animate-spin')} />{syncing ? t('int_syncing') : t('refresh')}
                    </Guarded>
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="permissions">
          <Panel title={t('perm_title')} sub={t('perm_sub')} bodyClass="p-0">
            <table className="w-full text-[12.5px]" data-testid="table-permissions">
              <thead className="border-b border-border bg-secondary/40">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('perm_action')}</th>
                  {ROLES.map((r) => {
                    const p = PEOPLE.find((x) => x.role === r)!;
                    return (
                      <th key={r} className={cn('px-3 py-2.5 text-center', p.id === person && 'bg-accent/20')}>
                        <div className="text-[12px] font-semibold">{t(`role_${r}` as TKey)}</div>
                        <div className="text-[11px] font-normal text-muted-foreground">{p.name}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map((a) => (
                  <tr key={a} className="border-b border-border/60 last:border-0 hover:bg-secondary/30">
                    <td className="px-4 py-2">{t(`perm_${a}` as TKey)}</td>
                    {ROLES.map((r) => {
                      const ok = can(r, a);
                      const p = PEOPLE.find((x) => x.role === r)!;
                      return (
                        <td key={r} className={cn('px-3 py-2 text-center', p.id === person && 'bg-accent/10')}>
                          {ok ? <Check className="mx-auto h-4 w-4 text-[hsl(165_45%_32%)]" /> : <X className="mx-auto h-4 w-4 text-muted-foreground/40" />}
                        </td>
                      );
                    })}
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
