import { useState } from 'react';
import { AlertTriangle, Check, Minus, RefreshCw } from 'lucide-react';
import { SiHubspot, SiReplit, SiXero } from 'react-icons/si';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { PEOPLE } from '@/data/seed';
import { PERMISSIONS, ROLES, can } from '@/lib/permissions';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Integration } from '@/store/types';
import { GatedButton, Initials, Note, PageHeader, Panel, StatusBadge, useDeny } from '@/components/common';

const DESC_KEYS = ['hubspot', 'm365', 'xero', 'replit_ai'] as const;

function Logo({ id }: { id: string }) {
  const cls = 'h-5 w-5';
  if (id === 'hubspot') return <SiHubspot className={cls} />;
  if (id === 'xero') return <SiXero className={cls} />;
  if (id === 'replit_ai') return <SiReplit className={cls} />;
  return (
    <span className="grid h-4 w-4 grid-cols-2 gap-[2px]">
      <span className="bg-current" /><span className="bg-current opacity-70" /><span className="bg-current opacity-70" /><span className="bg-current opacity-50" />
    </span>
  );
}

function IntegrationCard({ integ, i }: { integ: Integration; i: number }) {
  const { t, dateTime, n } = useI18n();
  const { refreshIntegration, state } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const descKey = (DESC_KEYS as readonly string[]).includes(integ.id) ? (integ.id as (typeof DESC_KEYS)[number]) : 'hubspot';
  const records = integ.id === 'replit_ai' ? state.audit.filter((e) => e.action === 'ai_draft').length : integ.records;

  return (
    <div className={`rise rise-${i + 1} flex flex-col rounded-xl border border-card-border bg-card p-4 transition-shadow hover:shadow-[0_10px_30px_-20px_hsl(var(--primary)/0.5)]`} data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary"><Logo id={integ.id} /></span>
          <div>
            <div className="font-semibold">{integ.name}</div>
            <div className="text-xs text-muted-foreground">{t.admin.desc[descKey]}</div>
          </div>
        </div>
        <StatusBadge tone={integ.status} testId={`status-integration-${integ.id}`}>{t.integrationStatus[integ.status]}</StatusBadge>
      </div>
      {integ.status === 'warning' && integ.warningRef && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-accent/20 px-3 py-2 text-xs text-accent-foreground">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
          {fmt(t.admin.xeroWarning, { ref: integ.warningRef })}
        </div>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t.admin.lastSync}</dt>
          <dd className="mt-0.5 text-sm tabular" data-testid={`text-lastsync-${integ.id}`}>{dateTime(integ.lastSync)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t.admin.recordsSynced}</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular" data-testid={`text-records-${integ.id}`}>{n(records)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex justify-end">
        <GatedButton
          size="sm"
          variant="outline"
          reason={deny('refresh_integrations')}
          disabled={busy}
          data-testid={`button-refresh-${integ.id}`}
          onClick={() => {
            setBusy(true);
            setTimeout(() => {
              refreshIntegration(integ.id);
              setBusy(false);
              toast({ title: fmt(t.admin.refreshed, { name: integ.name }) });
            }, 2000);
          }}
        >
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', busy && 'animate-spin')} />
          {busy ? t.admin.refreshing : t.admin.refresh}
        </GatedButton>
      </div>
    </div>
  );
}

export default function Admin() {
  const { t } = useI18n();
  const { state, person } = useStore();
  return (
    <div className="space-y-5">
      <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t.admin.tabIntegrations}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t.admin.tabRoles}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-0">
          <div className="grid gap-4 md:grid-cols-2">
            {state.integrations.map((integ, i) => <IntegrationCard key={integ.id} integ={integ} i={i} />)}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="mt-0 space-y-3">
          <Panel bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t.admin.permission}</th>
                    {ROLES.map((r) => {
                      const p = PEOPLE.find((x) => x.role === r)!;
                      return (
                        <th key={r} className={cn('px-3 py-3 text-center font-normal', person.role === r && 'bg-accent/20')}>
                          <div className="flex flex-col items-center gap-1">
                            <Initials name={p.name} className="h-6 w-6 text-[9px]" />
                            <span className="text-[12px] font-semibold text-foreground">{p.name}</span>
                            <span className="text-[10px] text-muted-foreground">{t.roles[r]}</span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map((perm) => (
                    <tr key={perm} className="border-b border-border/60 last:border-0 hover:bg-secondary/30" data-testid={`row-perm-${perm}`}>
                      <td className="px-4 py-2.5">{t.perms[perm]}</td>
                      {ROLES.map((r) => (
                        <td key={r} className={cn('px-3 py-2.5 text-center', person.role === r && 'bg-accent/10')}>
                          {can(r, perm) ? (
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
          <Note icon={AlertTriangle}>{t.admin.matrixNote}</Note>
        </TabsContent>
      </Tabs>
    </div>
  );
}
