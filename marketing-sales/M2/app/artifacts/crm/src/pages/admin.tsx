import { useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { AlertTriangle, Check, CheckCircle2, Loader2, Minus, RefreshCw, ShieldCheck, Plug } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { useStore } from '@/lib/store';
import { PERMISSION_MATRIX } from '@/lib/permissions';
import { fmtDateTime } from '@/lib/format';
import { ACCOUNTS, ROLE_ORDER, ROLE_PEOPLE, type Integration, type IntegrationId } from '@/data/seed';
import { AsOfChip, GateButton, PageHeader, Panel, PersonAvatar } from '@/components/kit';
import { cn } from '@/lib/utils';

const MONO: Record<IntegrationId, string> = { hubspot: 'HS', gmail: 'GM', m365: 'M365', ai: 'AI' };

export default function Admin() {
  const store = useStore();
  const { t } = useLang();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const tab = new URLSearchParams(search).get('tab') === 'roles' ? 'roles' : 'integrations';

  const counts: Record<IntegrationId, number> = {
    hubspot: ACCOUNTS.length + store.ws.deals.length,
    gmail: store.ws.activities.length,
    m365: store.ws.tasks.length + store.ws.activities.filter((a) => a.type === 'meeting').length,
    ai: store.ws.audit.filter((e) => e.action === 'aiDraft').length,
  };

  return (
    <div>
      <PageHeader title={t.admin.title} subtitle={t.admin.subtitle} actions={<AsOfChip />} />
      <Tabs value={tab} onValueChange={(v) => setLocation(v === 'roles' ? '/admin?tab=roles' : '/admin')}>
        <TabsList className="mb-4 h-10 bg-muted/80 p-1">
          <TabsTrigger value="integrations" className="px-4" data-testid="tab-integrations">
            <Plug className="mr-1.5 h-4 w-4" /> {t.admin.tabIntegrations}
          </TabsTrigger>
          <TabsTrigger value="roles" className="px-4" data-testid="tab-roles">
            <ShieldCheck className="mr-1.5 h-4 w-4" /> {t.admin.tabRoles}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="integrations" className="mt-0">
          <p className="mb-4 text-sm text-muted-foreground">{t.integrations.managedBy}</p>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {store.ws.integrations.map((i, idx) => (
              <IntegrationCard key={i.id} integ={i} count={counts[i.id]} index={idx} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="roles" className="mt-0">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mb-2 text-sm text-muted-foreground">{t.admin.matrixNote}</p>
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-[hsl(var(--accent-strong)/0.25)] bg-accent-soft px-4 py-2.5 text-sm text-accent-strong">
              <ShieldCheck className="h-4 w-4 shrink-0" /> {t.admin.sodNote}
            </div>
            <Panel>
              <div className="overflow-x-auto scroll-thin">
                <table className="w-full min-w-[980px] text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40">
                      <th className="px-4 py-3 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t.admin.permission}</th>
                      {ROLE_ORDER.map((r) => {
                        const p = ROLE_PEOPLE.find((x) => x.role === r)!;
                        return (
                          <th key={r} className={cn('px-4 py-3 text-left', store.person.role === r && 'bg-accent-soft/60')}>
                            <span className="flex items-center gap-2">
                              <PersonAvatar name={p.name} size="sm" tone={store.person.role === r ? 'accent' : 'primary'} />
                              <span>
                                <span className="block text-[13px] font-semibold">{p.name}</span>
                                <span className="block text-[11px] font-normal text-muted-foreground">{t.roles[r]}</span>
                              </span>
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {PERMISSION_MATRIX.map((row) => (
                      <tr key={row.action} className="border-b border-border/70 last:border-0 hover:bg-muted/25" data-testid={`row-perm-${row.action}`}>
                        <td className="px-4 py-2.5 font-medium">{t.permissions[row.action]}</td>
                        {ROLE_ORDER.map((r) => {
                          const scope = row.scopes[r];
                          const allowed = scope !== 'denied';
                          return (
                            <td key={r} className={cn('px-4 py-2.5', store.person.role === r && 'bg-accent-soft/40')}>
                              <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', allowed ? 'text-success' : 'text-muted-foreground/70')}>
                                <span className={cn('flex h-5 w-5 items-center justify-center rounded-full', allowed ? 'bg-success-soft' : 'bg-muted')}>
                                  {allowed ? <Check className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                                </span>
                                {t.scopes[scope]}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function IntegrationCard({ integ, count, index }: { integ: Integration; count: number; index: number }) {
  const store = useStore();
  const { lang, t } = useLang();
  const { toast } = useToast();
  const [spinning, setSpinning] = useState(false);
  const meta = t.integrations[integ.id];
  const check = store.can('refreshIntegration');
  const status = spinning ? 'syncing' : integ.status;

  const refresh = () => {
    setSpinning(true);
    setTimeout(() => {
      store.refreshIntegration(integ.id);
      setSpinning(false);
      toast({ title: t.toasts.refreshed(meta.name) });
    }, 2000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Panel className="h-full p-5" data-testid={`card-integration-${integ.id}`}>
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-[11px] font-bold tracking-tight text-primary-foreground">{MONO[integ.id]}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold">{meta.name}</h3>
              <span className="text-xs text-muted-foreground">· {meta.scope}</span>
              <span
                className={cn(
                  'ml-auto inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                  status === 'connected' && 'bg-success-soft text-success',
                  status === 'syncing' && 'bg-primary-soft text-primary',
                  status === 'warning' && 'bg-warning-soft text-warning',
                )}
                data-testid={`status-integration-${integ.id}`}
              >
                {status === 'connected' && <CheckCircle2 className="h-3 w-3" />}
                {status === 'syncing' && <Loader2 className="h-3 w-3 animate-spin" />}
                {status === 'warning' && <AlertTriangle className="h-3 w-3" />}
                {t.integrations.status[status]}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{meta.desc}</p>
          </div>
        </div>
        {integ.status === 'warning' && integ.id === 'gmail' && (
          <div className="mt-4 flex gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t.integrations.gmailWarning}
          </div>
        )}
        <div className="mt-4 flex items-end justify-between gap-4 border-t border-border pt-4">
          <dl className="flex gap-8">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t.integrations.lastSync}</dt>
              <dd className="tabular mt-0.5 text-sm font-semibold">{fmtDateTime(integ.lastSync, lang)}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t.integrations.recordsSynced}</dt>
              <dd className="tabular mt-0.5 text-sm font-semibold" data-testid={`text-records-${integ.id}`}>
                {count}
              </dd>
            </div>
          </dl>
          <GateButton check={check} size="sm" variant="outline" className="bg-card" onClick={refresh} disabled={spinning} data-testid={`button-refresh-${integ.id}`}>
            <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', spinning && 'animate-spin')} />
            {spinning ? t.integrations.refreshing : t.integrations.refresh}
          </GateButton>
        </div>
      </Panel>
    </motion.div>
  );
}
