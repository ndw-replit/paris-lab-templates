import { useState } from 'react';
import { Check, Minus, RefreshCw, TriangleAlert } from 'lucide-react';
import { SiHubspot, SiJira, SiReplit } from 'react-icons/si';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Gate, IntegrationBadge, PageHeader, Panel } from '@/components/bits';
import { emailFor } from '@/config/brand';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { dateTime, initials } from '@/lib/format';
import { MATRIX, PERMISSIONS, ROLES, deny } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';
import type { Integration } from '@/types';

function Mark({ id }: { id: Integration['id'] }) {
  const cls = 'size-5';
  if (id === 'hubspot') return <SiHubspot className={cn(cls, 'text-[#d96c4f]')} />;
  if (id === 'jira') return <SiJira className={cn(cls, 'text-primary')} />;
  if (id === 'replit_ai') return <SiReplit className={cn(cls, 'text-[#c8743c]')} />;
  return <span className="grid size-5 place-items-center rounded-sm bg-primary text-[9px] font-bold text-primary-foreground">365</span>;
}

export default function Admin() {
  const { t, lang } = useLanguage();
  const { state, me, people, refreshIntegration } = useStore();
  const { toast } = useToast();
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const refreshDeny = deny(me.role, 'refresh_integrations');

  const refresh = (i: Integration) => {
    if (refreshDeny || busy[i.id]) return;
    setBusy((b) => ({ ...b, [i.id]: true }));
    setTimeout(() => {
      refreshIntegration(i.id);
      setBusy((b) => ({ ...b, [i.id]: false }));
      toast({ title: t('toast.refreshed', { name: i.name }), description: t('toast.refreshedBody', { n: i.records }) });
    }, 2000);
  };

  return (
    <div>
      <PageHeader eyebrow={t('nav.section2')} title={t('ad.title')} subtitle={t('ad.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList className="h-9">
          <TabsTrigger value="integrations" className="text-xs" data-testid="tab-integrations">{t('ad.tab.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" className="text-xs" data-testid="tab-roles">{t('ad.tab.roles')}</TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="page-in mt-4">
          <div className="grid gap-3 md:grid-cols-2">
            {state.integrations.map((i, idx) => (
              <div key={i.id} className="fade-up rounded-lg border bg-card p-4" style={{ animationDelay: `${idx * 50}ms` }} data-testid={`card-integration-${i.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-md border bg-background"><Mark id={i.id} /></div>
                    <div>
                      <div className="text-[14px] font-semibold">{i.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">{t(`ad.purpose.${i.id}` as TKey)}</div>
                    </div>
                  </div>
                  <span key={i.status} className="pop"><IntegrationBadge status={busy[i.id] ? 'syncing' : i.status} /></span>
                </div>
                {i.status === 'warning' && i.id === 'm365' && !busy[i.id] && (
                  <div className="mt-3 flex items-center gap-2 rounded bg-[hsl(var(--risk-at-risk)/0.08)] px-2.5 py-1.5 text-[11.5px] text-[hsl(var(--risk-at-risk))]">
                    <TriangleAlert className="size-3.5" />{t('ad.warn.m365')}
                  </div>
                )}
                <div className="mt-3 grid grid-cols-2 gap-3 border-t pt-3 text-[12px]">
                  <div><div className="text-[10.5px] text-muted-foreground">{t('ad.lastSync')}</div><div className="tabular font-medium" data-testid={`text-last-sync-${i.id}`}>{dateTime(i.lastSync, lang)}</div></div>
                  <div><div className="text-[10.5px] text-muted-foreground">{t('ad.records')}</div><div className="tabular font-medium">{i.records}</div></div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10.5px] text-muted-foreground">{t('ad.simulated')}</span>
                  <Gate reason={refreshDeny}>
                    <Button size="sm" variant="outline" onClick={() => refresh(i)} disabled={!!refreshDeny || busy[i.id]} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn(busy[i.id] && 'animate-spin')} />{busy[i.id] ? t('ad.refreshing') : t('ad.refresh')}
                    </Button>
                  </Gate>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="roles" className="page-in mt-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {people.map((p, idx) => (
              <div key={p.id} className={cn('fade-up rounded-lg border bg-card p-4', p.id === me.id && 'border-primary ring-1 ring-primary')} style={{ animationDelay: `${idx * 40}ms` }} data-testid={`card-person-${p.id}`}>
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{initials(p.name)}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold">{p.name}{p.id === me.id && <span className="rounded bg-accent px-1 text-[9.5px] font-bold uppercase text-accent-foreground">{t('ad.youAre')}</span>}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t(`role.${p.role}` as TKey)}</div>
                  </div>
                </div>
                <div className="mt-2 truncate text-[11.5px] tabular text-muted-foreground">{emailFor(p.name)}</div>
                <p className="mt-2 text-[11.5px] leading-snug">{t(`roleDesc.${p.role}` as TKey)}</p>
              </div>
            ))}
          </div>
          <Panel title={t('ad.tab.roles')} sub={t('ad.matrixNote')}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]" data-testid="table-permissions">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="h-10 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t('ad.permission')}</th>
                    {ROLES.map((r) => {
                      const p = people.find((x) => x.role === r)!;
                      return (
                        <th key={r} className={cn('px-3 text-center', me.role === r && 'bg-primary/5')}>
                          <div className="text-[12px] font-semibold">{p.name}</div>
                          <div className="text-[10.5px] font-normal text-muted-foreground">{t(`role.${r}` as TKey)}</div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map((perm, i) => (
                    <tr key={perm} className="fade-up border-b last:border-0" style={{ animationDelay: `${i * 25}ms` }}>
                      <td className="px-4 py-2.5">{t(`perm.${perm}` as TKey)}</td>
                      {ROLES.map((r) => {
                        const ok = MATRIX[r].includes(perm);
                        return (
                          <td key={r} className={cn('text-center', me.role === r && 'bg-primary/5')} aria-label={ok ? t('ad.allowed') : t('ad.notAllowed')} data-testid={`cell-${perm}-${r}`}>
                            {ok ? <Check className="mx-auto size-4 text-[hsl(var(--risk-on-track))]" /> : <Minus className="mx-auto size-3.5 text-muted-foreground/50" />}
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
